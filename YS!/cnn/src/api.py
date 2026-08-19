"""HTTP API so the fusion orchestrator can classify a leaf image.

    uvicorn src.api:app --app-dir cnn --host 127.0.0.1 --port 8002
"""

from __future__ import annotations

import os
import sys
import tempfile
from contextlib import asynccontextmanager
from pathlib import Path

os.environ.setdefault("KMP_DUPLICATE_LIB_OK", "TRUE")

SRC_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(SRC_DIR))
sys.path.insert(0, str(SRC_DIR.parents[1]))

from fastapi import FastAPI, File, HTTPException, UploadFile  # noqa: E402
from fastapi.middleware.cors import CORSMiddleware  # noqa: E402

from config import CNN_CONFIDENCE_THRESHOLD, CNN_PORT, HOST  # noqa: E402
from model import CLASS_NAMES, load_runtime, predict_image  # noqa: E402

RUNTIME: dict = {}


@asynccontextmanager
async def lifespan(_app: FastAPI):
    global RUNTIME
    RUNTIME = load_runtime()
    print(
        f"CNN loaded {RUNTIME['checkpoint']} "
        f"classes={len(RUNTIME['classes'])} threshold={RUNTIME['threshold']} "
        f"device={RUNTIME['device']}"
    )
    yield


app = FastAPI(title="Farm CNN", version="1.0.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {
        "ok": True,
        "role": "cnn",
        "classes": CLASS_NAMES or RUNTIME.get("classes", []),
        "threshold": CNN_CONFIDENCE_THRESHOLD,
        "device": RUNTIME.get("device"),
        "checkpoint": RUNTIME.get("checkpoint"),
        "host": HOST,
        "port": CNN_PORT,
    }


@app.post("/predict")
async def predict(image: UploadFile = File(...)):
    if not image.filename:
        raise HTTPException(status_code=400, detail="No image file uploaded (expected form field 'image')")
    tmp_path = None
    try:
        suffix = Path(image.filename).suffix or ".jpg"
        with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as tmp:
            tmp.write(await image.read())
            tmp_path = tmp.name
        result = predict_image(tmp_path, confidence_threshold=CNN_CONFIDENCE_THRESHOLD)
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc
    finally:
        if tmp_path and os.path.exists(tmp_path):
            os.remove(tmp_path)
    return result
