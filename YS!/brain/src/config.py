"""Brain / fusion settings (universal root .env)."""

from __future__ import annotations

import sys
from pathlib import Path

BRAIN_SRC = Path(__file__).resolve().parent
BRAIN_ROOT = BRAIN_SRC.parent
YS_ROOT = BRAIN_ROOT.parent
sys.path.insert(0, str(YS_ROOT))

from main.config import (  # noqa: E402
    BRAIN_OUTPUTS,
    BRAIN_PORT,
    BRAIN_URL,
    CNN_URL,
    HOST,
    LLM_MODEL,
    LLM_TIMEOUT_S,
    PREDICTION_URL,
    RAG_URL,
)

OUTPUTS_DIR = BRAIN_OUTPUTS
CLIENT_TIMEOUT_S = max(LLM_TIMEOUT_S, 180.0)
