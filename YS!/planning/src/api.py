"""YS planning pipeline — turn chat context into a structured crop plan.

    uvicorn src.api:app --app-dir planning --host 127.0.0.1 --port 8007
"""

from __future__ import annotations

import sys
from pathlib import Path
from typing import Any

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

SRC_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(SRC_DIR))
sys.path.insert(0, str(SRC_DIR.parents[1]))

from config import HOST, LLM_MODEL, PLANNING_PORT  # noqa: E402
from planner import plan_from_context  # noqa: E402

app = FastAPI(title="YS Planning Pipeline", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class HistoryTurn(BaseModel):
    role: str
    content: str


class PlanFromContextBody(BaseModel):
    conversation_history: list[HistoryTurn] | list[dict[str, Any]] | None = None
    state: str | None = None
    district: str | None = None
    town: str | None = None
    crop: str | None = None
    acres: float | None = None
    season: str | None = None
    temp: float | None = None
    humidity: float | None = None
    rain: float | None = None
    budget: float | str | None = None
    fusion_summary: dict[str, Any] | None = None
    question: str | None = None


@app.get("/health")
def health():
    return {
        "ok": True,
        "role": "planning",
        "model": LLM_MODEL,
        "host": HOST,
        "port": PLANNING_PORT,
    }


@app.post("/plan-from-context")
def plan_from_context_route(body: PlanFromContextBody):
    try:
        history: list[dict[str, Any]] = []
        for turn in body.conversation_history or []:
            if isinstance(turn, dict):
                role = str(turn.get("role") or "").strip()
                content = str(turn.get("content") or "").strip()
            else:
                role = str(getattr(turn, "role", "") or "").strip()
                content = str(getattr(turn, "content", "") or "").strip()
            if role and content:
                history.append({"role": role, "content": content})
        farm = {
            "state": body.state,
            "district": body.district,
            "town": body.town,
            "crop": body.crop,
            "acres": body.acres,
            "season": body.season,
            "temp": body.temp,
            "humidity": body.humidity,
            "rain": body.rain,
            "budget": body.budget,
            "question": body.question,
        }
        return plan_from_context(
            conversation_history=history or None,
            farm=farm,
            fusion_summary=body.fusion_summary,
        )
    except Exception as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
