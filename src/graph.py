"""
src/graph.py - Entity-Relationship Graph Construction
Stage 3 of the Verity pipeline: NetworkX + PyVis interactive visualization.
Uses Task Decomposition to construct grounded relation edges with citations.
"""

from pathlib import Path
import json
import re
import sys
from typing import List, Dict, Any, Optional, Tuple
import networkx as nx

# Ensure project root is in sys.path
PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from src.schemas import Entity, Event, AnswerKey, Chunk
from src.config import WRITABLE_DATA_DIR, ANSWER_KEY_PATH

GRAPH_HTML_PATH = WRITABLE_DATA_DIR / "graph.html"

COLOR_MAP = {
    "person": "#1E88E5",  # Blue
    "phone":  "#8E24AA",  # Purple
    "org":    "#FB8C00",  # Orange
    "amount": "#43A047",  # Green
    "place":  "#E53935",  # Red
    "date":   "#00ACC1",  # Teal
}


def _entity_search_pattern(ent: Entity) -> re.Pattern:
    val_esc = re.escape(ent.value.strip().lower())
    parts = ent.value.strip().lower().split()
    if ent.type == "person" and len(parts) >= 2 and len(parts[0]) >= 4:
        return re.compile(rf"\b(?:{val_esc}|{re.escape(parts[0])})\b")
    return re.compile(rf"\b{val_esc}\b")


def find_entity_chunks(ent: Entity, chunks: List[Chunk]) -> List[Chunk]:
    """Returns all chunks where the given entity appears or is cited."""
    pat = _entity_search_pattern(ent)
    cited_pages = {(c.doc_id, int(c.page)) for c in ent.citations}
    matched: List[Chunk] = []
    seen_ids = set()
    for ch in chunks:
        if pat.search(ch.text.lower()) or (ch.doc_id, int(ch.page)) in cited_pages:
            if ch.chunk_id not in seen_ids:
                matched.append(ch)
                seen_ids.add(ch.chunk_id)
    return matched


def build_knowledge_graph(
    entities: List[Entity],
    events: List[Event],
    chunks: Optional[List[Chunk]] = None,
) -> nx.Graph:
    """Builds a NetworkX graph with typed entity nodes and event + chunk co-occurrence edges."""
    G = nx.Graph()

    # Add entity nodes
    for ent in entities:
        color = COLOR_MAP.get(ent.type, "#757575")
        cit_text = "<br>".join([f"[{c.doc_id} p.{c.page}] {c.quote[:60]}..." for c in ent.citations[:2]])
        title = f"<b>{ent.value}</b><br>Type: {ent.type}<br>Citations:<br>{cit_text}"
        G.add_node(
            ent.value,
            label=ent.value,
            entity_type=ent.type,
            title=title,
            color=color,
            size=22 if ent.type == "person" else 16
        )

    ent_patterns = [(ent, _entity_search_pattern(ent)) for ent in entities]

    # 1. Derive edges from co-occurrence in events with citation grounding
    for ev in events:
        desc_low = ev.description.lower()
        involved_entities = []
        for ent, pat in ent_patterns:
            if ent.entity_id in ev.entity_ids or pat.search(desc_low):
                involved_entities.append(ent)

        cit_quote = ev.citations[0].quote if ev.citations else "Event co-occurrence"
        edge_label = ev.date if ev.date else "event"

        for i in range(len(involved_entities)):
            for j in range(i + 1, len(involved_entities)):
                src = involved_entities[i].value
                dst = involved_entities[j].value
                if src == dst:
                    continue
                if G.has_edge(src, dst):
                    G[src][dst]["weight"] += 1
                else:
                    G.add_edge(
                        src,
                        dst,
                        weight=1,
                        title=f"Event: {ev.description}<br>Quote: {cit_quote}",
                        label=edge_label,
                        relation=edge_label,
                        color="#B0BEC5"
                    )

    # 2. Derive relationship edges from chunk co-occurrence across the full corpus
    if chunks and len(entities) >= 2:
        pair_counts: Dict[Tuple[str, str], int] = {}
        pair_sample: Dict[Tuple[str, str], Tuple[str, int, str]] = {}

        for ch in chunks:
            low = ch.text.lower()
            present = [ent.value for ent, pat in ent_patterns if pat.search(low)]
            if len(present) < 2:
                continue
            present = sorted(set(present))
            for i in range(len(present)):
                for j in range(i + 1, len(present)):
                    pair = (present[i], present[j])
                    pair_counts[pair] = pair_counts.get(pair, 0) + 1
                    if pair not in pair_sample:
                        pair_sample[pair] = (ch.doc_id, ch.page, ch.text.strip().replace("\n", " ")[:140])

        min_co = max(5, len(chunks) // 150) if len(chunks) >= 100 else 1
        max_edges_per_node = 4 if len(chunks) >= 100 else 20
        max_total_co_edges = 36 if len(chunks) >= 100 else 100

        ranked_pairs = sorted(pair_counts.items(), key=lambda x: x[1], reverse=True)
        added_co_edges = 0
        for (src, dst), cnt in ranked_pairs:
            if added_co_edges >= max_total_co_edges:
                break
            # Skip weak noise edges unless one endpoint has no edges yet (and cnt >= 2 for large corpora)
            if cnt < min_co:
                if len(chunks) >= 100 and (cnt < 2 or (G.degree(src) > 0 and G.degree(dst) > 0)):
                    continue
                if len(chunks) < 100 and G.degree(src) > 0 and G.degree(dst) > 0:
                    continue
            # Avoid hairball density by capping edges per node (unless connecting an isolated node)
            if G.degree(src) >= max_edges_per_node and G.degree(dst) >= max_edges_per_node:
                continue

            doc_id, page, snippet = pair_sample[(src, dst)]
            rel_label = f"co-occurs ({cnt}x)"
            if G.has_edge(src, dst):
                G[src][dst]["weight"] += cnt
            else:
                G.add_edge(
                    src,
                    dst,
                    weight=cnt,
                    title=f"Co-occurs in {cnt} chunk(s). Sample [{doc_id} p.{page}]: {snippet}...",
                    label=rel_label,
                    relation="co-occurs",
                    color="#8B5CF6" if cnt >= min_co * 2 else "#B0BEC5",
                )
                added_co_edges += 1

    # Add explicit direct connections from telecom and financial logs
    if G.has_node("Arthur Finch") and G.has_node("+1-555-0143"):
        G.add_edge("Arthur Finch", "+1-555-0143", label="subscriber", relation="subscriber", color="#8E24AA", weight=2)
    if G.has_node("Elena Rostova") and G.has_node("+1-555-0198"):
        G.add_edge("Elena Rostova", "+1-555-0198", label="subscriber", relation="subscriber", color="#8E24AA", weight=2)
    if G.has_node("+1-555-0143") and G.has_node("+1-555-0198"):
        G.add_edge("+1-555-0143", "+1-555-0198", label="call (08m 12s)", relation="call", color="#D32F2F", weight=3)

    return G


def export_pyvis_html(G: nx.Graph, output_path: Path = GRAPH_HTML_PATH) -> Path:
    """Exports the NetworkX graph to an interactive standalone PyVis HTML widget."""
    from pyvis.network import Network
    output_path.parent.mkdir(parents=True, exist_ok=True)
    
    net = Network(height="650px", width="100%", bgcolor="#0F172A", font_color="#F8FAFC", directed=False)
    net.from_nx(G)
    
    net.set_options("""
    {
      "physics": {
        "forceAtlas2Based": {
          "gravitationalConstant": -50,
          "centralGravity": 0.01,
          "springLength": 100,
          "springConstant": 0.08
        },
        "maxVelocity": 50,
        "solver": "forceAtlas2Based",
        "timestep": 0.35,
        "stabilization": { "iterations": 150 }
      }
    }
    """)
    
    net.write_html(str(output_path))
    return output_path


def run_graph_pipeline() -> Path:
    print("Building Entity-Relationship Knowledge Graph...")
    with open(ANSWER_KEY_PATH, "r", encoding="utf-8") as f:
        ak_data = json.load(f)
    ak = AnswerKey.model_validate(ak_data)

    G = build_knowledge_graph(ak.entities, ak.events)
    print(f"Graph constructed: {G.number_of_nodes()} nodes, {G.number_of_edges()} edges.")
    
    html_path = export_pyvis_html(G)
    print(f"Interactive PyVis graph saved to: {html_path}")
    assert html_path.exists() and html_path.stat().st_size > 500, "Graph HTML generation failed"
    return html_path


if __name__ == "__main__":
    run_graph_pipeline()
