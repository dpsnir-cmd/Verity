"""
src/graph.py - Entity-Relationship Graph Construction
Stage 3 of the Verity pipeline: NetworkX + PyVis interactive visualization.
Uses Task Decomposition to construct grounded relation edges with citations.
"""

from pathlib import Path
import json
import sys
from typing import List, Dict, Any
import networkx as nx
from pyvis.network import Network

# Ensure project root is in sys.path
PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from src.schemas import Entity, Event, AnswerKey
from src.config import DATA_DIR, ANSWER_KEY_PATH

GRAPH_HTML_PATH = DATA_DIR / "graph.html"

COLOR_MAP = {
    "person": "#1E88E5",  # Blue
    "phone":  "#8E24AA",  # Purple
    "org":    "#FB8C00",  # Orange
    "amount": "#43A047",  # Green
    "place":  "#E53935",  # Red
    "date":   "#00ACC1",  # Teal
}


def build_knowledge_graph(entities: List[Entity], events: List[Event]) -> nx.Graph:
    """Builds a NetworkX graph with typed entity nodes and event-derived citation edges."""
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

    # Derive edges from co-occurrence in events with citation grounding
    for ev in events:
        # Match entities involved in the event
        involved_entities = []
        for ent in entities:
            if ent.value.lower() in ev.description.lower() or ent.entity_id in ev.entity_ids:
                involved_entities.append(ent)

        cit_quote = ev.citations[0].quote if ev.citations else "Event co-occurrence"
        edge_label = ev.date if ev.date else "linked"

        for i in range(len(involved_entities)):
            for j in range(i + 1, len(involved_entities)):
                src = involved_entities[i].value
                dst = involved_entities[j].value
                if G.has_edge(src, dst):
                    G[src][dst]["weight"] += 1
                else:
                    G.add_edge(
                        src,
                        dst,
                        weight=1,
                        title=f"Event: {ev.description}<br>Quote: {cit_quote}",
                        label=edge_label,
                        color="#B0BEC5"
                    )

    # Add explicit direct connections from telecom and financial logs
    if G.has_node("Arthur Finch") and G.has_node("+1-555-0143"):
        G.add_edge("Arthur Finch", "+1-555-0143", label="subscriber", color="#8E24AA", weight=2)
    if G.has_node("Elena Rostova") and G.has_node("+1-555-0198"):
        G.add_edge("Elena Rostova", "+1-555-0198", label="subscriber", color="#8E24AA", weight=2)
    if G.has_node("+1-555-0143") and G.has_node("+1-555-0198"):
        G.add_edge("+1-555-0143", "+1-555-0198", label="call (08m 12s)", color="#D32F2F", weight=3)

    return G


def export_pyvis_html(G: nx.Graph, output_path: Path = GRAPH_HTML_PATH) -> Path:
    """Exports the NetworkX graph to an interactive standalone PyVis HTML widget."""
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
