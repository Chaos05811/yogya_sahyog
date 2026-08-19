"""HTTP API so the fusion orchestrator can call RAG later.

    uvicorn src.api:app --app-dir rag --host 127.0.0.1 --port 8001
"""

from __future__ import annotations

import sys
from pathlib import Path
from typing import Any

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

SRC_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(SRC_DIR))

from config import LLM_BASE_URL, LLM_MODEL, TOP_K  # noqa: E402
from ingest import ingest  # noqa: E402
from query import query_rag  # noqa: E402

app = FastAPI(title="Farm RAG", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class QueryBody(BaseModel):
    question: str
    prediction_context: dict[str, Any] | None = None
    top_k: int = Field(default=TOP_K, ge=1, le=20)
    generate_answer: bool = True


@app.get("/health")
def health():
    return {
        "ok": True,
        "llm_base_url": LLM_BASE_URL,
        "llm_model": LLM_MODEL,
        "role": "rag",
    }


@app.post("/ingest")
def ingest_endpoint(reset: bool = True):
    return ingest(reset=reset)


@app.post("/query")
def query_endpoint(body: QueryBody):
    return query_rag(
        body.question,
        prediction_context=body.prediction_context,
        top_k=body.top_k,
        generate_answer=body.generate_answer,
    )
