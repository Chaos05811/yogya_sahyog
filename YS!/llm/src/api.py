"""Frontend-facing LLM API. Pulls fusion JSON from the brain, then writes the reply.

    uvicorn src.api:app --app-dir llm --host 127.0.0.1 --port 8004
"""

from __future__ import annotations

import base64
import json
import sys
from pathlib import Path
from typing import Any, Iterator

import httpx
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

SRC_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(SRC_DIR))
sys.path.insert(0, str(SRC_DIR.parents[1]))

from config import BRAIN_URL, CLIENT_TIMEOUT_S, HOST, LLM_MODEL, LLM_PORT  # noqa: E402
from processor import (  # noqa: E402
    ensure_farmer_answer,
    humanize_fusion,
    humanize_fusion_stream,
    process_fusion,
)

app = FastAPI(title="Farm LLM Frontend", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class HistoryTurn(BaseModel):
    role: str
    content: str


class ChatBody(BaseModel):
    question: str
    state: str | None = None
    district: str | None = None
    town: str | None = None
    crop: str | None = None
    temp: float | None = None
    humidity: float | None = None
    rain: float | None = None
    acres: float | None = None
    season: str | None = None
    year: int | None = None
    budget: float | None = None
    fusion_id: str | None = None
    image_base64: str | None = None
    image_name: str | None = None
    conversation_history: list[HistoryTurn] | list[dict[str, Any]] | None = None
    conversation_id: str | None = None
    plans_summary: list[dict[str, Any]] | None = None
    uuid: str | None = None
    latitude: float | None = None
    longitude: float | None = None
    locationSource: str | None = None


def _brain_payload(body: ChatBody) -> dict[str, Any]:
    data = body.model_dump(
        exclude={
            "fusion_id",
            "image_base64",
            "image_name",
            "plans_summary",
            "uuid",
            "latitude",
            "longitude",
            "locationSource",
        }
    )
    history = data.get("conversation_history")
    if isinstance(history, list):
        cleaned = []
        for turn in history:
            if isinstance(turn, dict):
                role = str(turn.get("role") or "").strip()
                content = str(turn.get("content") or "").strip()
            else:
                continue
            if role and content:
                cleaned.append({"role": role, "content": content})
        data["conversation_history"] = cleaned or None
    return {k: v for k, v in data.items() if v is not None}


def _attach_plans(fusion: dict[str, Any], body: ChatBody) -> dict[str, Any]:
    if body.plans_summary:
        fusion = dict(fusion)
        fusion["plans_summary"] = body.plans_summary
    return fusion


def _sources(fusion: dict[str, Any]) -> list[dict[str, Any]]:
    sources = []
    rag = fusion.get("rag") or {}
    for hit in rag.get("sources") or []:
        sources.append(
            {
                "source": hit.get("source") or (hit.get("metadata") or {}).get("source"),
                "type": hit.get("type") or (hit.get("metadata") or {}).get("type"),
                "text": (hit.get("text") or "")[:400],
            }
        )
    return sources


def _done_payload(question: str, fusion: dict[str, Any], answer: str, model: str) -> dict[str, Any]:
    # Never put raw fusion JSON in `answer`. Keep fusion for backend metadata only.
    safe = ensure_farmer_answer(question, fusion, answer)
    return {
        "answer": safe,
        "model": model,
        "fusion_id": fusion.get("fusion_id"),
        "intents": (fusion.get("intent") or {}).get("intents") or [],
        "models_called": fusion.get("models_called") or [],
        "sources": _sources(fusion),
        "fusion": fusion,
        "question": question,
    }


def _sse(event: str, data: dict[str, Any]) -> str:
    return f"event: {event}\ndata: {json.dumps(data, ensure_ascii=False, default=str)}\n\n"


def _resolve_chat(body: ChatBody) -> tuple[str, dict[str, Any]]:
    if body.fusion_id:
        fusion = _pull_fusion(body.fusion_id)
        question = body.question or fusion.get("question") or ""
        return question, fusion

    fields = _brain_payload(body)
    image_b64 = (body.image_base64 or "").strip()
    if image_b64:
        try:
            image_bytes = base64.b64decode(image_b64)
        except Exception as exc:
            raise HTTPException(status_code=400, detail="Invalid image_base64") from exc
        if not image_bytes:
            raise HTTPException(status_code=400, detail="Empty image")
        fusion = _call_brain_image(fields, image_bytes, body.image_name or "leaf.jpg")
        return body.question, fusion

    fusion = _call_brain_json(fields)
    return body.question, fusion


def _yield_human_answer(
    question: str,
    fusion: dict[str, Any],
    conversation_history: list[dict[str, Any]] | None = None,
) -> Iterator[str]:
    """Pipeline: fusion JSON → humanizer LLM → stream chat prose token-by-token."""
    yield _sse("status", {"stage": "humanizing", "fusion_id": fusion.get("fusion_id")})
    streamed: list[str] = []
    for piece in humanize_fusion_stream(question, fusion, conversation_history):
        if not piece:
            continue
        streamed.append(piece)
        yield _sse("token", {"text": piece})
    raw = "".join(streamed)
    answer = ensure_farmer_answer(question, fusion, raw or None)
    # If nothing streamed (LLM failed before tokens), push the final answer once.
    if answer and not streamed:
        yield _sse("token", {"text": answer})
    yield _sse(
        "done",
        _done_payload(question, fusion, answer, LLM_MODEL),
    )


def _token_events(
    question: str,
    fusion: dict[str, Any],
    conversation_history: list[dict[str, Any]] | None = None,
) -> Iterator[str]:
    yield from _yield_human_answer(question, fusion, conversation_history)

def _history_from_body(body: ChatBody) -> list[dict[str, Any]] | None:
    raw = body.conversation_history
    if not raw:
        return None
    out: list[dict[str, Any]] = []
    for turn in raw:
        if isinstance(turn, dict):
            role = str(turn.get("role") or "").strip()
            content = str(turn.get("content") or "").strip()
        else:
            role = str(getattr(turn, "role", "") or "").strip()
            content = str(getattr(turn, "content", "") or "").strip()
        if role and content:
            out.append({"role": role, "content": content})
    return out or None


def _pull_fusion(fusion_id: str | None) -> dict[str, Any]:
    url = f"{BRAIN_URL}/outputs/{fusion_id}" if fusion_id else f"{BRAIN_URL}/latest"
    try:
        r = httpx.get(url, timeout=CLIENT_TIMEOUT_S)
        r.raise_for_status()
        return r.json()
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Could not pull fusion JSON: {exc}") from exc


def _call_brain_json(payload: dict[str, Any]) -> dict[str, Any]:
    try:
        r = httpx.post(f"{BRAIN_URL}/fuse", json=payload, timeout=CLIENT_TIMEOUT_S)
        r.raise_for_status()
        return r.json()
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Fusion engine failed: {exc}") from exc


def _call_brain_image(fields: dict[str, Any], image_bytes: bytes, filename: str) -> dict[str, Any]:
    data: dict[str, str] = {}
    for key, value in fields.items():
        if value is None:
            continue
        if key == "conversation_history":
            data[key] = json.dumps(value, ensure_ascii=False)
        else:
            data[key] = str(value)
    try:
        r = httpx.post(
            f"{BRAIN_URL}/fuse-image",
            data=data,
            files={"image": (filename, image_bytes, "application/octet-stream")},
            timeout=CLIENT_TIMEOUT_S,
        )
        r.raise_for_status()
        return r.json()
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Fusion engine failed: {exc}") from exc


@app.get("/health")
def health():
    brain = {"reachable": False}
    try:
        r = httpx.get(f"{BRAIN_URL}/health", timeout=5.0)
        r.raise_for_status()
        brain = r.json()
        brain["reachable"] = True
    except Exception as exc:
        brain = {"reachable": False, "error": str(exc)}
    return {
        "ok": True,
        "role": "llm",
        "model": LLM_MODEL,
        "host": HOST,
        "port": LLM_PORT,
        "brain": brain,
    }


@app.post("/chat")
def chat(body: ChatBody):
    """Fuse (if needed) then humanize fusion JSON into a farmer chat reply."""
    try:
        question, fusion = _resolve_chat(body)
        fusion = _attach_plans(fusion, body)
        return process_fusion(question, fusion, _history_from_body(body))
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc


class HumanizeBody(BaseModel):
    question: str | None = None
    fusion: dict[str, Any]
    conversation_history: list[dict[str, Any]] | None = None


@app.post("/humanize")
def humanize(body: HumanizeBody):
    """Explicit pipeline step: fusion JSON in → human-readable chat answer out."""
    try:
        fusion = body.fusion or {}
        question = body.question or fusion.get("question") or ""
        answer = humanize_fusion(question, fusion, body.conversation_history)
        answer = ensure_farmer_answer(question, fusion, answer)
        return {
            "answer": answer,
            "model": LLM_MODEL,
            "fusion_id": fusion.get("fusion_id"),
            "stage": "humanized",
        }
    except Exception as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc


@app.post("/chat-stream")
def chat_stream(body: ChatBody):
    """Fuse → humanize → stream only the farmer-facing text (never raw fusion)."""

    def events() -> Iterator[str]:
        yield _sse("status", {"stage": "fusing"})
        try:
            question, fusion = _resolve_chat(body)
            fusion = _attach_plans(fusion, body)
            history = _history_from_body(body)
            yield _sse(
                "status",
                {
                    "stage": "fused",
                    "fusion_id": fusion.get("fusion_id"),
                    "intents": (fusion.get("intent") or {}).get("intents") or [],
                    "models_called": fusion.get("models_called") or [],
                },
            )
            yield from _token_events(question, fusion, history)
        except HTTPException as exc:
            yield _sse("error", {"error": exc.detail if isinstance(exc.detail, str) else str(exc.detail)})
        except Exception as exc:
            yield _sse("error", {"error": str(exc)})

    return StreamingResponse(
        events(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@app.post("/chat-image")
async def chat_image(
    question: str = Form(""),
    state: str | None = Form(None),
    district: str | None = Form(None),
    town: str | None = Form(None),
    crop: str | None = Form(None),
    temp: float | None = Form(None),
    humidity: float | None = Form(None),
    rain: float | None = Form(None),
    acres: float | None = Form(None),
    season: str | None = Form(None),
    year: int | None = Form(None),
    image: UploadFile = File(...),
):
    image_bytes = await image.read()
    if not image_bytes:
        raise HTTPException(status_code=400, detail="Empty image upload")
    fields = {
        "question": question,
        "state": state,
        "district": district,
        "town": town,
        "crop": crop,
        "temp": temp,
        "humidity": humidity,
        "rain": rain,
        "acres": acres,
        "season": season,
        "year": year,
    }
    fusion = _call_brain_image(fields, image_bytes, image.filename or "leaf.jpg")
    try:
        return process_fusion(question, fusion)
    except Exception as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc


@app.post("/from-latest")
def from_latest(question: str | None = None):
    fusion = _pull_fusion(None)
    q = question or fusion.get("question") or ""
    try:
        return process_fusion(q, fusion)
    except Exception as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
