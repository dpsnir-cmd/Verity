"""
src/ingest.py - PDF Document Ingestion and Chunking
Stage 1 of the Verity pipeline: Plain code PDF -> Chunks with doc_id + page.
NO LLM is used in this stage.
"""

from pathlib import Path
from typing import List, Generator, Optional
import pymupdf
import re
import sys

# Ensure project root is in sys.path
PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from src.schemas import Chunk
from src.config import RAW_DATA_DIR, CHUNK_SIZE, CHUNK_OVERLAP


def clean_text(text: str) -> str:
    """Normalize whitespace and strip spurious control characters."""
    text = re.sub(r"\r\n", "\n", text)
    text = re.sub(r"[ \t]+", " ", text)
    return text.strip()


def chunk_text(text: str, chunk_size: int = CHUNK_SIZE, overlap: int = CHUNK_OVERLAP) -> List[str]:
    """
    Sliding window chunker on paragraph/word boundaries.
    """
    if len(text) <= chunk_size:
        return [text] if text else []
    
    chunks = []
    start = 0
    text_len = len(text)
    
    while start < text_len:
        end = min(start + chunk_size, text_len)
        
        # If not at the end of text, attempt to break at a newline or space
        if end < text_len:
            last_break = max(text.rfind("\n", start, end), text.rfind(" ", start, end))
            if last_break > start + (chunk_size // 2):
                end = last_break
                
        chunk = text[start:end].strip()
        if chunk:
            chunks.append(chunk)
            
        if end >= text_len:
            break
            
        start = max(end - overlap, start + 1)
        
    return chunks


def ingest_document(pdf_path: Path, doc_id: Optional[str] = None) -> List[Chunk]:
    """
    Extracts text from each page of a single PDF and emits Chunk objects.
    Preserves doc_id and 1-based page numbers.
    """
    if not doc_id:
        stem = pdf_path.stem
        if stem.upper().startswith("DOC-"):
            doc_id = stem.split("_")[0]
        else:
            clean_stem = re.sub(r"[^A-Za-z0-9\-]", "-", stem).strip("-")
            doc_id = clean_stem.upper() if clean_stem else "DOC-01"
            
    chunks: List[Chunk] = []
    
    doc = pymupdf.open(str(pdf_path))
    for page_idx, page in enumerate(doc):
        page_num = page_idx + 1
        raw_text = page.get_text()
        cleaned = clean_text(raw_text)
        
        page_chunks = chunk_text(cleaned)
        for chunk_idx, chunk_str in enumerate(page_chunks):
            chunk_id = f"{doc_id}-P{page_num}-C{chunk_idx+1:02d}"
            chunks.append(
                Chunk(
                    chunk_id=chunk_id,
                    doc_id=doc_id,
                    page=page_num,
                    text=chunk_str,
                )
            )
    doc.close()
    return chunks


def ingest_all(raw_dir: Path = RAW_DATA_DIR) -> List[Chunk]:
    """Ingest all PDFs found in RAW_DATA_DIR sorted by name."""
    pdf_files = sorted(list(raw_dir.glob("*.pdf")))
    all_chunks: List[Chunk] = []
    for pdf_path in pdf_files:
        all_chunks.extend(ingest_document(pdf_path))
    return all_chunks


if __name__ == "__main__":
    print("Ingesting all raw documents from:", RAW_DATA_DIR)
    chunks = ingest_all()
    print(f"Total chunks produced: {len(chunks)}")
    if chunks:
        sample = chunks[0]
        print("\n--- SAMPLE CHUNK ---")
        print(f"Chunk ID: {sample.chunk_id}")
        print(f"Doc ID:   {sample.doc_id}")
        print(f"Page:     {sample.page}")
        print(f"Text:\n{sample.text}")
        print("--------------------")
