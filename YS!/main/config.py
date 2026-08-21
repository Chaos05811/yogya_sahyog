"""Universal settings loaded from the repo-root .env and used by every service."""

from __future__ import annotations

import os
from pathlib import Path

from dotenv import load_dotenv

YS_ROOT = Path(__file__).resolve().parents[1]
load_dotenv(YS_ROOT / ".env")

HOST = os.getenv("HOST", "127.0.0.1")

LLM_BASE_URL = os.getenv("LLM_BASE_URL", "http://localhost:11434").rstrip("/")
LLM_MODEL = os.getenv("LLM_MODEL", "qwen3:8b")
LLM_TIMEOUT_S = float(os.getenv("LLM_TIMEOUT_S", "180"))
EMBED_MODEL = os.getenv("EMBED_MODEL", "all-MiniLM-L6-v2")

BRAIN_PORT = int(os.getenv("BRAIN_PORT", "8000"))
RAG_PORT = int(os.getenv("RAG_PORT", "8001"))
CNN_PORT = int(os.getenv("CNN_PORT", "8002"))
PREDICTION_PORT = int(os.getenv("PREDICTION_PORT", "8003"))
LLM_PORT = int(os.getenv("LLM_PORT", "8004"))
PLANNING_PORT = int(os.getenv("PLANNING_PORT", "8007"))
FRONTEND_PORT = int(os.getenv("FRONTEND_PORT", "8085"))


def _url(key: str, port: int) -> str:
    return os.getenv(key, f"http://{HOST}:{port}").rstrip("/")


BRAIN_URL = _url("BRAIN_URL", BRAIN_PORT)
RAG_URL = _url("RAG_URL", RAG_PORT)
CNN_URL = _url("CNN_URL", CNN_PORT)
PREDICTION_URL = _url("PREDICTION_URL", PREDICTION_PORT)
LLM_URL = _url("LLM_URL", LLM_PORT)
PLANNING_URL = _url("PLANNING_URL", PLANNING_PORT)
FRONTEND_URL = _url("FRONTEND_URL", FRONTEND_PORT)

CNN_CHECKPOINT = YS_ROOT / os.getenv("CNN_CHECKPOINT", "cnn/tomato_disease_model.pt")
CNN_CONFIDENCE_THRESHOLD = float(os.getenv("CNN_CONFIDENCE_THRESHOLD", "0.6"))
CNN_IMG_SIZE = int(os.getenv("CNN_IMG_SIZE", "224"))

PREDICTION_ROOT = YS_ROOT / "prediction model"
RAG_ROOT = YS_ROOT / "rag"
CNN_ROOT = YS_ROOT / "cnn"
BRAIN_ROOT = YS_ROOT / "brain"
LLM_ROOT = YS_ROOT / "llm"
PLANNING_ROOT = YS_ROOT / "planning"
FRONTEND_ROOT = YS_ROOT / "frontend"
BRAIN_OUTPUTS = BRAIN_ROOT / "outputs"
