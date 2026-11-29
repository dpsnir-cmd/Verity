"""
tests/test_api.py - Backend Endpoint & SQLite Persistence Integration Tests
Validates that:
1. SQLite schema is created and initialized.
2. Summary, timeline, graph, contradictions, Q&A, and document endpoints work as expected.
3. Citation quote character offsets are correctly computed.
"""

from pathlib import Path
import sys
import os

# Enable deterministic test simulator mode for regression suite
os.environ["MOCK_LLM"] = "1"

from starlette.testclient import TestClient

PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from src.api import app
from src import db

def run_all_tests():
    with TestClient(app) as client:
        print("Running FastAPI integration tests...")
        
        # 1. Health
        res = client.get("/api/health")
        assert res.status_code == 200
        assert res.json()["status"] == "ok"
        print("Health test: PASSED")

        # 2. Summary
        res = client.get("/api/cases/blackwood-heist/summary")
        assert res.status_code == 200
        data = res.json()
        assert data["case_id"] == "blackwood-heist"
        assert data["document_count"] == 12
        assert data["entity_count"] >= 8
        assert data["event_count"] >= 9
        assert data["verified_contradictions"] >= 4
        assert data["eval_metrics"] is not None
        print("Summary test: PASSED")

        # 3. Timeline & CoT
        res = client.get("/api/cases/blackwood-heist/timeline")
        assert res.status_code == 200
        data = res.json()
        assert "events" in data
        assert len(data["events"]) >= 9
        assert "cot_reasoning" in data
        assert "### Chain-of-Thought Reasoning" in data["cot_reasoning"]
        print("Timeline & CoT test: PASSED")

        # 4. Contradictions
        res = client.get("/api/cases/blackwood-heist/contradictions")
        assert res.status_code == 200
        data = res.json()
        assert "verified_contradictions" in data
        assert len(data["verified_contradictions"]) >= 4
        assert "pruned_candidates" in data
        assert len(data["pruned_candidates"]) >= 1
        print("Contradictions test: PASSED")

        # 5. Graph
        res = client.get("/api/cases/blackwood-heist/graph")
        assert res.status_code == 200
        data = res.json()
        assert "nodes" in data
        assert "edges" in data
        assert len(data["nodes"]) >= 8
        assert len(data["edges"]) >= 10
        print("Graph test: PASSED")

        # 6. Q&A Answerable
        payload = {"question": "What was the authorized escrow payment amount and who signed the authorization?"}
        res = client.post("/api/cases/blackwood-heist/qa", json=payload)
        assert res.status_code == 200
        data = res.json()
        assert data["status"] == "answered"
        assert "$45,000" in data["answer"]
        assert len(data["citations"]) >= 1
        print("Q&A Answerable test: PASSED")

        # 7. Q&A Unanswerable
        payload = {"question": "What brand of laser cutter or thermal lance was used?"}
        res = client.post("/api/cases/blackwood-heist/qa", json=payload)
        assert res.status_code == 200
        data = res.json()
        assert data["status"] == "not_found"
        assert "not found in documents" in data["answer"].lower()
        print("Q&A Unanswerable test: PASSED")

        # 8. Document Highlight
        quote = "Arthur Finch - Chief Curator of Blackwood Gallery."
        res = client.get(f"/api/cases/blackwood-heist/documents/DOC-01/page/1?highlight={quote}")
        assert res.status_code == 200
        data = res.json()
        assert data["doc_id"] == "DOC-01"
        assert data["page"] == 1
        assert data["highlight_span"] is not None
        assert data["highlight_span"]["exact_match"] is True
        assert data["highlight_span"]["matched_text"] == quote
        print("Document Highlight test: PASSED")

        # 9. Dynamic Case Creation & PDF Upload (No Mocked Preloaded Lock-in)
        custom_case = "test-custom-upload"
        create_res = client.post("/api/cases", json={
            "case_id": custom_case,
            "name": "Custom Dynamic Test Case",
            "description": "Validation of dynamic user uploads"
        })
        assert create_res.status_code == 200
        print("Case Creation test: PASSED")

        # Upload a real PDF file
        sample_pdf = PROJECT_ROOT / "data" / "raw" / "DOC-01_incident_report.pdf"
        assert sample_pdf.exists(), "Sample PDF must exist for upload test"
        with open(sample_pdf, "rb") as f:
            upload_res = client.post(
                f"/api/cases/{custom_case}/upload",
                files=[("files", ("CUSTOM-01.pdf", f.read(), "application/pdf"))]
            )
        assert upload_res.status_code == 200
        upload_data = upload_res.json()
        assert upload_data["total_chunks"] >= 1
        print("PDF Upload & Dynamic Ingestion test: PASSED")

        # Run pipeline on uploaded case
        run_res = client.post(f"/api/cases/{custom_case}/run", json={})
        assert run_res.status_code == 200
        summary_res = client.get(f"/api/cases/{custom_case}/summary")
        assert summary_res.status_code == 200
        assert summary_res.json()["document_count"] >= 1
        print("Pipeline Execution on Uploaded Chunks: PASSED")

        # Dynamic Q&A on uploaded case
        qa_res = client.post(f"/api/cases/{custom_case}/qa", json={
            "question": "Who met with private dealer Elena Rostova regarding appraisal protocols?"
        })
        assert qa_res.status_code == 200
        qa_data = qa_res.json()
        print(f"Uploaded case QA result: {qa_data}")
        assert len(qa_data["citations"]) >= 1
        print("Live Dynamic Q&A on Uploaded Case: PASSED")

        print("ALL 10 API INTEGRATION TESTS PASSED 100%!")


if __name__ == "__main__":
    run_all_tests()
