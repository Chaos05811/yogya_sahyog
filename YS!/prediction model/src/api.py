"""HTTP API so the fusion orchestrator can call farm advisory models.

    uvicorn src.api:app --app-dir "prediction model" --host 127.0.0.1 --port 8003
"""

from __future__ import annotations

import sys
from pathlib import Path
from typing import Any

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

SRC_DIR = Path(__file__).resolve().parent
PRED_ROOT = SRC_DIR.parent
YS_ROOT = PRED_ROOT.parent
sys.path.insert(0, str(SRC_DIR))
sys.path.insert(0, str(YS_ROOT))

from best_crop.predict_best_crop import run_best_crop  # noqa: E402
from predict_farm_advisory import run_advisory, run_budget  # noqa: E402

try:
    from main.config import HOST, PREDICTION_PORT
except Exception:  # pragma: no cover
    HOST, PREDICTION_PORT = "127.0.0.1", 8003

app = FastAPI(title="Farm Prediction", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class LocationWeather(BaseModel):
    state: str
    district: str
    town: str | None = None
    temp: float
    humidity: float
    rain: float = 0
    acres: float | None = None
    season: str | None = None
    year: int | None = None


class AdvisoryBody(LocationWeather):
    crop: str


class BudgetBody(AdvisoryBody):
    """Quick Help financial planner — budget model only."""

    available_budget: float
    crop_id: str | None = None
    crop_display_name: str | None = None
    area_input: float | None = None
    unit: str | None = "acre"


def _town(body: LocationWeather) -> str:
    return (body.town or body.district or "").strip()


@app.get("/health")
def health():
    return {"ok": True, "role": "prediction", "host": HOST, "port": PREDICTION_PORT}


@app.post("/advisory")
def advisory_endpoint(body: AdvisoryBody) -> dict[str, Any]:
    try:
        return run_advisory(
            state=body.state,
            district=body.district,
            town=_town(body),
            crop=body.crop,
            temp=body.temp,
            humidity=body.humidity,
            rain=body.rain,
            acres=body.acres,
            season=body.season,
            year=body.year,
            save=True,
        )
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except FileNotFoundError as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@app.post("/budget")
def budget_endpoint(body: BudgetBody) -> dict[str, Any]:
    """Independent financial planner for Quick Help. Runs M2→M3→M4 only."""
    if body.available_budget is None or body.available_budget <= 0:
        raise HTTPException(status_code=400, detail="available_budget must be a positive number")
    try:
        return run_budget(
            state=body.state,
            district=body.district,
            town=_town(body),
            crop=body.crop,
            temp=body.temp,
            humidity=body.humidity,
            rain=body.rain,
            acres=body.acres,
            season=body.season,
            year=body.year,
            available_budget=body.available_budget,
            crop_id=body.crop_id,
            crop_display_name=body.crop_display_name or body.crop,
            area_input=body.area_input if body.area_input is not None else body.acres,
            unit=body.unit or "acre",
            save=True,
        )
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except FileNotFoundError as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@app.post("/best-crop")
def best_crop_endpoint(body: LocationWeather) -> dict[str, Any]:
    try:
        return run_best_crop(
            state=body.state,
            district=body.district,
            town=_town(body),
            temp=body.temp,
            humidity=body.humidity,
            rain=body.rain,
            acres=body.acres,
            season=body.season,
            year=body.year,
            save=True,
        )
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except FileNotFoundError as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc
