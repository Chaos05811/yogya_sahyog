"""Load the trained tomato disease checkpoint and classify one image.

Confidence threshold is a server-side constant. Softmax always picks a class,
so anything below the cutoff is returned as Unknown / Uncertain instead of a
forced guess (wrong plant, blurry photo, untrained condition).
"""

from __future__ import annotations

import os

os.environ.setdefault("KMP_DUPLICATE_LIB_OK", "TRUE")

from typing import Any

import torch
import torch.nn.functional as F
from PIL import Image
from torchvision import transforms

try:
    import timm
except ImportError as exc:  # pragma: no cover
    raise ImportError("Install timm to run the CNN: pip install timm torch torchvision pillow") from exc

from config import CNN_CHECKPOINT, CNN_CONFIDENCE_THRESHOLD, CNN_IMG_SIZE

IMAGENET_MEAN = [0.485, 0.456, 0.406]
IMAGENET_STD = [0.229, 0.224, 0.225]

MODEL = None
CLASS_NAMES: list[str] = []
DEVICE = None
IMG_SIZE = CNN_IMG_SIZE
MODEL_NAME = "efficientnet_b0"
OTHER_CLASS_ALIASES = {"other", "others"}


def is_other_class(name: str | None) -> bool:
    """True when the checkpoint class is the non-leaf / non-identical bucket."""
    normalized = str(name or "").strip().lower().replace("_", " ").replace("-", " ")
    return normalized in OTHER_CLASS_ALIASES or normalized.startswith("other ")


def build_model(num_classes: int, model_name: str = "efficientnet_b0"):
    return timm.create_model(model_name, pretrained=False, num_classes=num_classes)


def _load_checkpoint(path, device):
    try:
        return torch.load(path, map_location=device, weights_only=False)
    except TypeError:
        return torch.load(path, map_location=device)


def load_runtime(checkpoint=None, threshold: float | None = None) -> dict[str, Any]:
    global MODEL, CLASS_NAMES, DEVICE, IMG_SIZE, MODEL_NAME

    DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    ckpt_path = checkpoint or CNN_CHECKPOINT
    if not ckpt_path.exists():
        raise FileNotFoundError(f"CNN checkpoint not found: {ckpt_path}")

    ckpt = _load_checkpoint(ckpt_path, DEVICE)
    CLASS_NAMES = list(ckpt["class_names"])
    MODEL_NAME = ckpt.get("model_name", "efficientnet_b0")
    IMG_SIZE = int(ckpt.get("img_size", CNN_IMG_SIZE))
    saved_threshold = ckpt.get("confidence_threshold", CNN_CONFIDENCE_THRESHOLD)
    active_threshold = CNN_CONFIDENCE_THRESHOLD if threshold is None else threshold

    MODEL = build_model(len(CLASS_NAMES), MODEL_NAME).to(DEVICE)
    MODEL.load_state_dict(ckpt["model_state_dict"])
    MODEL.eval()

    return {
        "checkpoint": str(ckpt_path),
        "classes": CLASS_NAMES,
        "model_name": MODEL_NAME,
        "img_size": IMG_SIZE,
        "device": str(DEVICE),
        "threshold": float(active_threshold),
        "checkpoint_threshold": float(saved_threshold),
    }


def predict_image(
    image_path: str,
    *,
    confidence_threshold: float | None = None,
) -> dict[str, Any]:
    if MODEL is None or DEVICE is None:
        load_runtime()

    cutoff = CNN_CONFIDENCE_THRESHOLD if confidence_threshold is None else confidence_threshold
    tf = transforms.Compose(
        [
            transforms.Resize((IMG_SIZE, IMG_SIZE)),
            transforms.ToTensor(),
            transforms.Normalize(IMAGENET_MEAN, IMAGENET_STD),
        ]
    )
    image = Image.open(image_path).convert("RGB")
    tensor = tf(image).unsqueeze(0).to(DEVICE)

    MODEL.eval()
    with torch.no_grad():
        outputs = MODEL(tensor)
        probs = F.softmax(outputs, dim=1)[0]
        confidence, pred_idx = probs.max(dim=0)
        confidence = float(confidence.item())
        pred_idx = int(pred_idx.item())

    raw_class = CLASS_NAMES[pred_idx]
    other = is_other_class(raw_class)
    is_confident = (not other) and confidence >= cutoff
    if other:
        label = raw_class
    elif is_confident:
        label = raw_class
    else:
        label = "Unknown / Uncertain"
    return {
        "label": label,
        "raw_predicted_class": raw_class,
        "confidence": confidence,
        "is_confident": is_confident,
        "is_other": other,
        "threshold": cutoff,
        "class_probabilities": {c: float(probs[i].item()) for i, c in enumerate(CLASS_NAMES)},
    }
