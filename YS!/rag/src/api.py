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
from query import retrieve, query_rag  # noqa: E402
from vectordb import query_collection  # noqa: E402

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


class SchemesBody(BaseModel):
    state: str
    top_k: int = Field(default=40, ge=1, le=80)
    generate_answer: bool = False


def _hits_from_raw(raw: dict[str, Any]) -> list[dict[str, Any]]:
    docs = (raw.get("documents") or [[]])[0]
    metas = (raw.get("metadatas") or [[]])[0]
    dists = (raw.get("distances") or [[]])[0]
    ids = (raw.get("ids") or [[]])[0]
    hits = []
    for i, doc in enumerate(docs):
        hits.append(
            {
                "id": ids[i] if i < len(ids) else None,
                "text": doc,
                "metadata": metas[i] if i < len(metas) else {},
                "distance": dists[i] if i < len(dists) else None,
            }
        )
    return hits


def _scheme_name(hit: dict[str, Any]) -> str:
    meta = hit.get("metadata") or {}
    name = str(meta.get("scheme_name") or "").strip()
    if name:
        return name
    text = str(hit.get("text") or "")
    if text.lower().startswith("government scheme:"):
        rest = text.split(".", 1)[0]
        return rest.split(":", 1)[-1].strip() or "Government scheme"
    source = str(meta.get("source") or "").strip()
    if source and source != "index.csv":
        return source
    return "Government scheme"


def schemes_for_state(state: str, top_k: int = 40) -> dict[str, Any]:
    state = (state or "").strip()
    question = (
        f"Government farm schemes, subsidies, crop insurance, irrigation and "
        f"farmer support available in {state}, India."
    )
    hits: list[dict[str, Any]] = []
    try:
        raw = query_collection(question, top_k=min(top_k, 12), where={"type": "scheme"})
        hits = _hits_from_raw(raw)
    except Exception:
        hits = []
    if not hits:
        hits = retrieve(question, top_k=min(top_k, 20))

    preferred = [h for h in hits if (h.get("metadata") or {}).get("type") == "scheme"]
    ordered = preferred or hits
    schemes = []
    seen: set[str] = set()
    for hit in ordered:
        name = _scheme_name(hit)
        url = str((hit.get("metadata") or {}).get("source") or "").strip()
        key = f"{name}|{url}|{hit.get('id')}"
        if key in seen:
            continue
        seen.add(key)
        schemes.append(
            {
                "id": hit.get("id") or key,
                "name": name,
                "url": url if url.startswith("http") else "",
                "text": hit.get("text") or "",
                "type": (hit.get("metadata") or {}).get("type") or "scheme",
            }
        )
    return {
        "state": state,
        "question": question,
        "schemes": schemes,
        "sources": ordered,
    }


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


@app.post("/schemes")
def schemes_endpoint(body: SchemesBody):
    state = (body.state or "").strip()
    if not state:
        return {"state": "", "question": "", "schemes": [], "sources": []}
    return schemes_for_state(state, top_k=body.top_k)
