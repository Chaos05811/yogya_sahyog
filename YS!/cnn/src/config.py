"""CNN service settings (universal root .env)."""

from __future__ import annotations

import sys
from pathlib import Path

CNN_SRC = Path(__file__).resolve().parent
CNN_ROOT = CNN_SRC.parent
YS_ROOT = CNN_ROOT.parent
sys.path.insert(0, str(YS_ROOT))

from main.config import (  # noqa: E402
    CNN_CHECKPOINT,
    CNN_CONFIDENCE_THRESHOLD,
    CNN_IMG_SIZE,
    CNN_PORT,
    HOST,
)
