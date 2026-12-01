"""
src/db.py - SQLite Persistence Layer for Verity
Persists cases, raw documents, chunk indexes, extracted entities/events,
Chain-of-Thought reasoning, two-pass contradiction audits, QA history, and evaluation runs.
"""

import sqlite3
import json
import re
from pathlib import Path
from datetime import datetime
from typing import List, Dict, Any, Optional, Tuple

from src.config import DB_PATH
from src.schemas import Chunk, Entity, Event, Contradiction, Citation, Answer


def get_db_connection(db_path: Path = DB_PATH) -> sqlite3.Connection:
    db_path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(db_path))
    conn.row_factory = sqlite3.Row
    return conn


def init_db(db_path: Path = DB_PATH):
    """Initializes SQLite schema."""
    conn = get_db_connection(db_path)
    cur = conn.cursor()

    cur.execute("""
    CREATE TABLE IF NOT EXISTS cases (
        case_id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT,
        created_at TEXT NOT NULL
    );
    """)

    cur.execute("""
    CREATE TABLE IF NOT EXISTS documents (
        case_id TEXT NOT NULL,
        doc_id TEXT NOT NULL,
        filename TEXT NOT NULL,
        title TEXT,
        page_count INTEGER DEFAULT 1,
        PRIMARY KEY (case_id, doc_id),
        FOREIGN KEY (case_id) REFERENCES cases(case_id)
    );
    """)

    cur.execute("""
    CREATE TABLE IF NOT EXISTS chunks (
        case_id TEXT NOT NULL,
        chunk_id TEXT PRIMARY KEY,
        doc_id TEXT NOT NULL,
        page INTEGER NOT NULL,
        text TEXT NOT NULL,
        FOREIGN KEY (case_id) REFERENCES cases(case_id)
    );
    """)

    # SQLite FTS5 Full-Text Search virtual table for high-precision hybrid keyword retrieval
    cur.execute("""
    CREATE VIRTUAL TABLE IF NOT EXISTS chunks_fts USING fts5(
        chunk_id UNINDEXED,
        case_id UNINDEXED,
        doc_id UNINDEXED,
        page UNINDEXED,
        text,
        tokenize = 'unicode61'
    );
    """)

    # Auto-sync existing chunks into chunks_fts if not already indexed
    try:
        cur.execute("""
        INSERT INTO chunks_fts (chunk_id, case_id, doc_id, page, text)
        SELECT chunk_id, case_id, doc_id, page, text FROM chunks
        WHERE chunk_id NOT IN (SELECT chunk_id FROM chunks_fts);
        """)
    except Exception:
        pass

    cur.execute("""
    CREATE TABLE IF NOT EXISTS entities (
        case_id TEXT NOT NULL,
        entity_id TEXT NOT NULL,
        type TEXT NOT NULL,
        value TEXT NOT NULL,
        citations_json TEXT NOT NULL,
        PRIMARY KEY (case_id, entity_id),
        FOREIGN KEY (case_id) REFERENCES cases(case_id)
    );
    """)

    cur.execute("""
    CREATE TABLE IF NOT EXISTS events (
        case_id TEXT NOT NULL,
        event_id TEXT NOT NULL,
        date TEXT,
        description TEXT NOT NULL,
        entity_ids_json TEXT NOT NULL,
        citations_json TEXT NOT NULL,
        cot_reasoning TEXT,
        PRIMARY KEY (case_id, event_id),
        FOREIGN KEY (case_id) REFERENCES cases(case_id)
    );
    """)

    cur.execute("""
    CREATE TABLE IF NOT EXISTS contradictions (
        case_id TEXT NOT NULL,
        contradiction_id TEXT NOT NULL,
        category TEXT NOT NULL,
        statement_a_json TEXT NOT NULL,
        statement_b_json TEXT NOT NULL,
        explanation TEXT NOT NULL,
        pass1_candidate INTEGER DEFAULT 1,
        pass2_verified INTEGER DEFAULT 1,
        verdict_reason TEXT,
        PRIMARY KEY (case_id, contradiction_id),
        FOREIGN KEY (case_id) REFERENCES cases(case_id)
    );
    """)

    cur.execute("""
    CREATE TABLE IF NOT EXISTS qa_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        case_id TEXT NOT NULL,
        question TEXT NOT NULL,
        answer TEXT NOT NULL,
        status TEXT NOT NULL,
        citations_json TEXT NOT NULL,
        timestamp TEXT NOT NULL,
        FOREIGN KEY (case_id) REFERENCES cases(case_id)
    );
    """)

    cur.execute("""
    CREATE TABLE IF NOT EXISTS eval_runs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        case_id TEXT NOT NULL,
        v1_metrics_json TEXT NOT NULL,
        v2_metrics_json TEXT NOT NULL,
        v3_metrics_json TEXT NOT NULL,
        timestamp TEXT NOT NULL,
        FOREIGN KEY (case_id) REFERENCES cases(case_id)
    );
    """)

    conn.commit()
    conn.close()


def save_case(case_id: str, name: str, description: str, db_path: Path = DB_PATH):
    conn = get_db_connection(db_path)
    cur = conn.cursor()
    now = datetime.now().isoformat()
    cur.execute("""
    INSERT INTO cases (case_id, name, description, created_at)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(case_id) DO UPDATE SET
        name=excluded.name,
        description=excluded.description;
    """, (case_id, name, description, now))
    conn.commit()
    conn.close()


def save_documents_and_chunks(case_id: str, chunks: List[Chunk], db_path: Path = DB_PATH):
    conn = get_db_connection(db_path)
    cur = conn.cursor()

    # Track distinct docs
    docs_map = {}
    for c in chunks:
        if c.doc_id not in docs_map:
            docs_map[c.doc_id] = {"filename": f"{c.doc_id}.pdf", "max_page": c.page}
        else:
            docs_map[c.doc_id]["max_page"] = max(docs_map[c.doc_id]["max_page"], c.page)

    for doc_id, meta in docs_map.items():
        cur.execute("""
        INSERT INTO documents (case_id, doc_id, filename, title, page_count)
        VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(case_id, doc_id) DO UPDATE SET page_count=excluded.page_count;
        """, (case_id, doc_id, meta["filename"], f"Dossier {doc_id}", meta["max_page"]))

    for c in chunks:
        cur.execute("""
        INSERT INTO chunks (case_id, chunk_id, doc_id, page, text)
        VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(chunk_id) DO UPDATE SET text=excluded.text;
        """, (case_id, c.chunk_id, c.doc_id, c.page, c.text))

        # Synchronize SQLite FTS5 table
        try:
            cur.execute("DELETE FROM chunks_fts WHERE chunk_id = ?", (c.chunk_id,))
            cur.execute("""
            INSERT INTO chunks_fts (chunk_id, case_id, doc_id, page, text)
            VALUES (?, ?, ?, ?, ?)
            """, (c.chunk_id, case_id, c.doc_id, c.page, c.text))
        except Exception:
            pass

    conn.commit()
    conn.close()


def search_chunks_fts(
    case_id: str,
    query: str,
    limit: int = 25,
    db_path: Path = DB_PATH
) -> List[Tuple[str, float]]:
    """
    Performs full-text keyword search using SQLite FTS5 for exact character names,
    dates, locations, and rare terms across the case's document chunks.
    Returns list of (chunk_id, score) where higher positive score = stronger keyword match.
    """
    if not query or not query.strip():
        return []

    conn = get_db_connection(db_path)
    cur = conn.cursor()

    # Extract alphanumeric words and quoted tokens, preserving Unicode character names
    tokens = re.findall(r'[\w]+', query, re.UNICODE)
    if not tokens:
        conn.close()
        return []

    # Build FTS5 match expression: e.g. "Rudeus"* OR "Greyrat"* OR "Eris"*
    # Using prefix matching (*) allows matching word inflections/stems
    escaped_tokens = [tok.replace('"', '""') for tok in tokens if len(tok) >= 2]
    if not escaped_tokens:
        escaped_tokens = [tok.replace('"', '""') for tok in tokens]

    match_expr = " OR ".join(f'"{t}"*' for t in escaped_tokens)

    try:
        cur.execute("""
        SELECT chunk_id, bm25(chunks_fts) as rank
        FROM chunks_fts
        WHERE case_id = ? AND chunks_fts MATCH ?
        ORDER BY rank ASC
        LIMIT ?
        """, (case_id, match_expr, limit))
        rows = cur.fetchall()
        # In SQLite FTS5, bm25 ranks are negative (e.g. -12.4), where lower is better.
        # We invert so higher positive float means more relevant.
        results = [(str(r["chunk_id"]), abs(float(r["rank"]))) for r in rows]
    except Exception:
        results = []
    finally:
        conn.close()

    return results


def save_entities(case_id: str, entities: List[Entity], db_path: Path = DB_PATH):
    conn = get_db_connection(db_path)
    cur = conn.cursor()
    cur.execute("DELETE FROM entities WHERE case_id = ?", (case_id,))
    for ent in entities:
        cit_data = [c.model_dump() for c in ent.citations]
        cur.execute("""
        INSERT INTO entities (case_id, entity_id, type, value, citations_json)
        VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(case_id, entity_id) DO UPDATE SET
            type=excluded.type,
            value=excluded.value,
            citations_json=excluded.citations_json;
        """, (case_id, ent.entity_id, ent.type, ent.value, json.dumps(cit_data)))
    conn.commit()
    conn.close()


def save_events_and_cot(case_id: str, events: List[Event], cot_reasoning: str, db_path: Path = DB_PATH):
    conn = get_db_connection(db_path)
    cur = conn.cursor()
    for ev in events:
        cit_data = [c.model_dump() for c in ev.citations]
        cur.execute("""
        INSERT INTO events (case_id, event_id, date, description, entity_ids_json, citations_json, cot_reasoning)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(case_id, event_id) DO UPDATE SET
            date=excluded.date,
            description=excluded.description,
            entity_ids_json=excluded.entity_ids_json,
            citations_json=excluded.citations_json,
            cot_reasoning=excluded.cot_reasoning;
        """, (case_id, ev.event_id, ev.date, ev.description, json.dumps(ev.entity_ids), json.dumps(cit_data), cot_reasoning))
    conn.commit()
    conn.close()


def save_contradictions(case_id: str, contradictions: List[Dict[str, Any]], db_path: Path = DB_PATH):
    conn = get_db_connection(db_path)
    cur = conn.cursor()
    for c in contradictions:
        stmt_a = c["statement_a"].model_dump() if hasattr(c["statement_a"], "model_dump") else c["statement_a"]
        stmt_b = c["statement_b"].model_dump() if hasattr(c["statement_b"], "model_dump") else c["statement_b"]
        cur.execute("""
        INSERT INTO contradictions (
            case_id, contradiction_id, category, statement_a_json, statement_b_json,
            explanation, pass1_candidate, pass2_verified, verdict_reason
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(case_id, contradiction_id) DO UPDATE SET
            category=excluded.category,
            statement_a_json=excluded.statement_a_json,
            statement_b_json=excluded.statement_b_json,
            explanation=excluded.explanation,
            pass1_candidate=excluded.pass1_candidate,
            pass2_verified=excluded.pass2_verified,
            verdict_reason=excluded.verdict_reason;
        """, (
            case_id,
            c["contradiction_id"],
            c.get("type", c.get("category", "other")),
            json.dumps(stmt_a),
            json.dumps(stmt_b),
            c.get("explanation", ""),
            1 if c.get("pass1_candidate", True) else 0,
            1 if c.get("verified", True) else 0,
            c.get("verdict_reason", "Verified via Pass 2 Adversarial Fact-Checker")
        ))
    conn.commit()
    conn.close()


def save_qa(case_id: str, question: str, answer_obj: Answer, db_path: Path = DB_PATH):
    conn = get_db_connection(db_path)
    cur = conn.cursor()
    now = datetime.now().isoformat()
    cit_data = [c.model_dump() for c in answer_obj.citations]
    cur.execute("""
    INSERT INTO qa_history (case_id, question, answer, status, citations_json, timestamp)
    VALUES (?, ?, ?, ?, ?, ?)
    """, (case_id, question, answer_obj.answer, answer_obj.status, json.dumps(cit_data), now))
    conn.commit()
    conn.close()


def save_eval(case_id: str, v1: Dict[str, Any], v2: Dict[str, Any], v3: Dict[str, Any], db_path: Path = DB_PATH):
    conn = get_db_connection(db_path)
    cur = conn.cursor()
    now = datetime.now().isoformat()
    cur.execute("""
    INSERT INTO eval_runs (case_id, v1_metrics_json, v2_metrics_json, v3_metrics_json, timestamp)
    VALUES (?, ?, ?, ?, ?)
    """, (case_id, json.dumps(v1), json.dumps(v2), json.dumps(v3), now))
    conn.commit()
    conn.close()


def get_case_summary(case_id: str, db_path: Path = DB_PATH) -> Optional[Dict[str, Any]]:
    conn = get_db_connection(db_path)
    cur = conn.cursor()
    cur.execute("SELECT * FROM cases WHERE case_id = ?", (case_id,))
    case_row = cur.fetchone()
    if not case_row:
        conn.close()
        return None

    cur.execute("SELECT doc_id, filename, title, page_count FROM documents WHERE case_id = ? ORDER BY doc_id", (case_id,))
    docs = [dict(r) for r in cur.fetchall()]

    cur.execute("SELECT COUNT(*) FROM chunks WHERE case_id = ?", (case_id,))
    chunk_count = cur.fetchone()[0]

    cur.execute("SELECT COUNT(*) FROM entities WHERE case_id = ?", (case_id,))
    entity_count = cur.fetchone()[0]

    cur.execute("SELECT COUNT(*) FROM events WHERE case_id = ?", (case_id,))
    event_count = cur.fetchone()[0]

    cur.execute("SELECT COUNT(*) FROM contradictions WHERE case_id = ? AND pass2_verified = 1", (case_id,))
    verified_contr_count = cur.fetchone()[0]

    cur.execute("SELECT COUNT(*) FROM contradictions WHERE case_id = ? AND pass2_verified = 0", (case_id,))
    pruned_contr_count = cur.fetchone()[0]

    cur.execute("SELECT v1_metrics_json, v2_metrics_json, v3_metrics_json, timestamp FROM eval_runs WHERE case_id = ? ORDER BY id DESC LIMIT 1", (case_id,))
    eval_row = cur.fetchone()
    eval_metrics = None
    if eval_row:
        eval_metrics = {
            "v1": json.loads(eval_row["v1_metrics_json"]),
            "v2": json.loads(eval_row["v2_metrics_json"]),
            "v3": json.loads(eval_row["v3_metrics_json"]),
            "timestamp": eval_row["timestamp"]
        }

    conn.close()
    return {
        "case_id": case_row["case_id"],
        "name": case_row["name"],
        "description": case_row["description"],
        "created_at": case_row["created_at"],
        "document_count": len(docs),
        "documents": docs,
        "chunk_count": chunk_count,
        "entity_count": entity_count,
        "event_count": event_count,
        "verified_contradictions": verified_contr_count,
        "pruned_contradictions": pruned_contr_count,
        "eval_metrics": eval_metrics
    }


def get_case_entities(case_id: str, db_path: Path = DB_PATH) -> List[Dict[str, Any]]:
    conn = get_db_connection(db_path)
    cur = conn.cursor()
    cur.execute("SELECT entity_id, type, value, citations_json FROM entities WHERE case_id = ? ORDER BY entity_id", (case_id,))
    rows = cur.fetchall()
    entities = []
    for r in rows:
        entities.append({
            "entity_id": r["entity_id"],
            "type": r["type"],
            "value": r["value"],
            "citations": json.loads(r["citations_json"])
        })
    conn.close()
    return entities


def get_case_timeline(case_id: str, db_path: Path = DB_PATH) -> Dict[str, Any]:
    conn = get_db_connection(db_path)
    cur = conn.cursor()
    cur.execute("""
    SELECT event_id, date, description, entity_ids_json, citations_json, cot_reasoning
    FROM events WHERE case_id = ?
    ORDER BY date ASC
    """, (case_id,))
    rows = cur.fetchall()
    events = []
    cot_reasoning = ""
    for r in rows:
        if r["cot_reasoning"] and not cot_reasoning:
            cot_reasoning = r["cot_reasoning"]
        events.append({
            "event_id": r["event_id"],
            "date": r["date"],
            "description": r["description"],
            "entity_ids": json.loads(r["entity_ids_json"]),
            "citations": json.loads(r["citations_json"])
        })
    conn.close()
    return {
        "cot_reasoning": cot_reasoning,
        "events": events
    }


def get_case_contradictions(case_id: str, db_path: Path = DB_PATH) -> Dict[str, Any]:
    conn = get_db_connection(db_path)
    cur = conn.cursor()
    cur.execute("""
    SELECT contradiction_id, category, statement_a_json, statement_b_json,
           explanation, pass1_candidate, pass2_verified, verdict_reason
    FROM contradictions WHERE case_id = ?
    ORDER BY contradiction_id ASC
    """, (case_id,))
    rows = cur.fetchall()
    verified = []
    pruned = []
    for r in rows:
        item = {
            "contradiction_id": r["contradiction_id"],
            "type": r["category"],
            "statement_a": json.loads(r["statement_a_json"]),
            "statement_b": json.loads(r["statement_b_json"]),
            "explanation": r["explanation"],
            "verified": bool(r["pass2_verified"]),
            "verdict_reason": r["verdict_reason"]
        }
        if r["pass2_verified"]:
            verified.append(item)
        else:
            pruned.append(item)
    conn.close()
    return {
        "verified_contradictions": verified,
        "pruned_candidates": pruned
    }


def get_page_chunks_and_text(case_id: str, doc_id: str, page: int, db_path: Path = DB_PATH) -> Dict[str, Any]:
    conn = get_db_connection(db_path)
    cur = conn.cursor()
    clean_id = doc_id.upper().replace("_", "-")
    cur.execute("""
    SELECT chunk_id, doc_id, page, text
    FROM chunks
    WHERE case_id = ? AND (doc_id = ? OR UPPER(REPLACE(doc_id, '_', '-')) = ?) AND page = ?
    ORDER BY chunk_id ASC
    """, (case_id, doc_id, clean_id, page))
    rows = cur.fetchall()
    chunks = [dict(r) for r in rows]
    conn.close()

    full_text = "\n\n".join([c["text"] for c in chunks])
    return {
        "doc_id": clean_id,
        "page": page,
        "chunks": chunks,
        "full_text": full_text
    }


def get_qa_history(case_id: str, db_path: Path = DB_PATH) -> List[Dict[str, Any]]:
    conn = get_db_connection(db_path)
    cur = conn.cursor()
    cur.execute("""
    SELECT id, question, answer, status, citations_json, timestamp
    FROM qa_history WHERE case_id = ?
    ORDER BY id DESC
    """, (case_id,))
    rows = cur.fetchall()
    history = []
    for r in rows:
        history.append({
            "id": r["id"],
            "question": r["question"],
            "answer": r["answer"],
            "status": r["status"],
            "citations": json.loads(r["citations_json"]),
            "timestamp": r["timestamp"]
        })
    conn.close()
    return history


def get_case_documents(case_id: str, db_path: Path = DB_PATH) -> List[Dict[str, Any]]:
    """Retrieves metadata of all documents registered under a case."""
    conn = get_db_connection(db_path)
    cur = conn.cursor()
    cur.execute("SELECT doc_id, filename, title, page_count FROM documents WHERE case_id = ?", (case_id,))
    rows = [dict(r) for r in cur.fetchall()]
    conn.close()
    return rows


def get_case_chunks(case_id: str, db_path: Path = DB_PATH) -> List[Chunk]:
    """Retrieves all chunk records for a case as Pydantic Chunk objects."""
    conn = get_db_connection(db_path)
    cur = conn.cursor()
    cur.execute("""
    SELECT chunk_id, doc_id, page, text
    FROM chunks
    WHERE case_id = ?
    ORDER BY doc_id ASC, page ASC, chunk_id ASC
    """, (case_id,))
    rows = cur.fetchall()
    conn.close()
    return [
        Chunk(
            chunk_id=r["chunk_id"],
            doc_id=r["doc_id"],
            page=r["page"],
            text=r["text"]
        )
        for r in rows
    ]


def get_all_cases(db_path: Path = DB_PATH) -> List[Dict[str, Any]]:
    """Returns list of all registered cases."""
    conn = get_db_connection(db_path)
    cur = conn.cursor()
    cur.execute("SELECT case_id, name, description, created_at FROM cases ORDER BY created_at DESC")
    rows = [dict(r) for r in cur.fetchall()]
    conn.close()
    return rows


def clear_case_artifacts(case_id: str, db_path: Path = DB_PATH):
    """Clears generated extraction, timeline, and contradiction artifacts for a case."""
    conn = get_db_connection(db_path)
    cur = conn.cursor()
    cur.execute("DELETE FROM entities WHERE case_id = ?", (case_id,))
    cur.execute("DELETE FROM events WHERE case_id = ?", (case_id,))
    cur.execute("DELETE FROM contradictions WHERE case_id = ?", (case_id,))
    conn.commit()
    conn.close()

