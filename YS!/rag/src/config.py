"""RAG settings. LLM host/model come from the universal root .env."""

from __future__ import annotations

import sys
from pathlib import Path

RAG_ROOT = Path(__file__).resolve().parents[1]
YS_ROOT = RAG_ROOT.parent
sys.path.insert(0, str(YS_ROOT))

from main.config import EMBED_MODEL, LLM_BASE_URL, LLM_MODEL, LLM_TIMEOUT_S  # noqa: E402

DATA_DIR = RAG_ROOT / "data"
KNOWLEDGE_DIR = DATA_DIR / "knowledge"
SCHEMES_INDEX = DATA_DIR / "index.csv"
PREDICTION_LOOKUPS = YS_ROOT / "prediction model" / "data" / "lookups"

VECTOR_DIR = RAG_ROOT / "vectordb" / "chroma"
COLLECTION_NAME = "farm_knowledge"

CHUNK_CHARS = 900
CHUNK_OVERLAP = 120
TOP_K = 6
