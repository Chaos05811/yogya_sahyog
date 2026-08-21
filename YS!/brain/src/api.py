"""HTTP API for the fusion orchestrator.

    uvicorn src.api:app --app-dir brain --host 127.0.0.1 --port 8000
"""

from __future__ import annotations

import json
import sys
from pathlib import Path
from typing import Any

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

SRC_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(SRC_DIR))
sys.path.insert(0, str(SRC_DIR.parents[1]))

from clients import ping  # noqa: E402
from config import BRAIN_PORT, CNN_URL, HOST, OUTPUTS_DIR, PREDICTION_URL, RAG_URL  # noqa: E402
from orchestrator import fuse  # noqa: E402

app = FastAPI(title="Farm Fusion Brain", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class FuseBody(BaseModel):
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
    conversation_history: list[dict[str, Any]] | None = None
    conversation_id: str | None = None


def _fields_from_body(body: FuseBody) -> dict[str, Any]:
    data = body.model_dump(exclude={"question"})
    return {k: v for k, v in data.items() if v is not None}


@app.get("/health")
def health():
    return {
        "ok": True,
        "role": "brain",
        "host": HOST,
        "port": BRAIN_PORT,
        "deps": {
            "rag": ping(RAG_URL),
            "cnn": ping(CNN_URL),
            "prediction": ping(PREDICTION_URL),
        },
    }


@app.post("/fuse")
def fuse_json(body: FuseBody):
    return fuse(question=body.question, **_fields_from_body(body))


@app.post("/fuse-image")
async def fuse_image(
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
    conversation_history: str | None = Form(None),
    conversation_id: str | None = Form(None),
    image: UploadFile = File(...),
):
    image_bytes = await image.read()
    if not image_bytes:
        raise HTTPException(status_code=400, detail="Empty image upload")
    history = None
    if conversation_history:
        try:
            parsed = json.loads(conversation_history)
            if isinstance(parsed, list):
                history = parsed
        except json.JSONDecodeError:
            history = None
    return fuse(
        question=question,
        image_bytes=image_bytes,
        image_name=image.filename or "leaf.jpg",
        state=state,
        district=district,
        town=town,
        crop=crop,
        temp=temp,
        humidity=humidity,
        rain=rain,
        acres=acres,
        season=season,
        year=year,
        conversation_history=history,
        conversation_id=conversation_id,
    )


@app.get("/latest")
def latest():
    path = OUTPUTS_DIR / "latest.json"
    if not path.exists():
        raise HTTPException(status_code=404, detail="No fusion output yet")
    return json.loads(path.read_text(encoding="utf-8"))


@app.get("/outputs/{fusion_id}")
def get_output(fusion_id: str):
    matches = sorted(OUTPUTS_DIR.glob(f"*_{fusion_id}.json"))
    if not matches:
        raise HTTPException(status_code=404, detail=f"Unknown fusion_id: {fusion_id}")
    return json.loads(matches[-1].read_text(encoding="utf-8"))
