"""Frontend-facing LLM API. Pulls fusion JSON from the brain, then writes the reply.

    uvicorn src.api:app --app-dir llm --host 127.0.0.1 --port 8004
"""

from __future__ import annotations

import sys
from pathlib import Path
from typing import Any

import httpx
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

SRC_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(SRC_DIR))
sys.path.insert(0, str(SRC_DIR.parents[1]))

from config import BRAIN_URL, CLIENT_TIMEOUT_S, HOST, LLM_MODEL, LLM_PORT  # noqa: E402
from processor import process_fusion  # noqa: E402

app = FastAPI(title="Farm LLM Frontend", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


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
    fusion_id: str | None = None


def _brain_payload(body: ChatBody) -> dict[str, Any]:
    data = body.model_dump(exclude={"fusion_id"})
    return {k: v for k, v in data.items() if v is not None}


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
    data = {k: str(v) for k, v in fields.items() if v is not None}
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
    """Frontend entry: run fusion (or pull a saved JSON), then generate the reply."""
    if body.fusion_id:
        fusion = _pull_fusion(body.fusion_id)
        question = body.question or fusion.get("question") or ""
    else:
        fusion = _call_brain_json(_brain_payload(body))
        question = body.question
    try:
        return process_fusion(question, fusion)
    except Exception as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc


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
