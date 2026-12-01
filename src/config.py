"""
src/config.py - Centralized configuration and constants for Verity.
All hyperparameters, paths, and thresholds live here.
"""

from pathlib import Path
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Project root directory
PROJECT_ROOT = Path(__file__).resolve().parent.parent

# Paths
DATA_DIR = PROJECT_ROOT / "data"
RAW_DATA_DIR = DATA_DIR / "raw"
ANSWER_KEY_PATH = DATA_DIR / "answer_key.json"
CHROMA_PERSIST_DIR = PROJECT_ROOT / "chroma_db"
DB_PATH = DATA_DIR / "verity.db"

# LLM Configuration
DEFAULT_MODEL = os.getenv("VERITY_MODEL", os.getenv("GEMINI_MODEL", "gemini-3.1-flash-lite"))
LLM_PROVIDER = os.getenv("LLM_PROVIDER", "gemini").lower()
OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://127.0.0.1:11434").rstrip("/")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "qwen2.5:7b")
LLM_TEMPERATURE = 0.0
LLM_MAX_RETRIES = 3
LLM_TIMEOUT_SECONDS = 45

# Ingestion & Chunking
CHUNK_SIZE = 500  # characters / tokens per chunk
CHUNK_OVERLAP = 100

# Retrieval (RAG)
TOP_K_CHUNKS = 5

# Contradiction Detection
CONTRADICTION_VERIFICATION_PASSES = 2
