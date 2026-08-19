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
from predict_farm_advisory import run_advisory  # noqa: E402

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
    town: str
    temp: float
    humidity: float
    rain: float
    acres: float | None = None
    season: str | None = None
    year: int | None = None


class AdvisoryBody(LocationWeather):
    crop: str


@app.get("/health")
def health():
    return {"ok": True, "role": "prediction", "host": HOST, "port": PREDICTION_PORT}


@app.post("/advisory")
def advisory_endpoint(body: AdvisoryBody) -> dict[str, Any]:
    try:
        return run_advisory(
            state=body.state,
            district=body.district,
            town=body.town,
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


@app.post("/best-crop")
def best_crop_endpoint(body: LocationWeather) -> dict[str, Any]:
    try:
        return run_best_crop(
            state=body.state,
            district=body.district,
            town=body.town,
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
