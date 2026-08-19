"""Retrieve from the vector DB and optionally generate with DeepSeek R1 8B.

This is the function the fusion orchestrator should call later.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path
from typing import Any

SRC_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(SRC_DIR))

from config import TOP_K  # noqa: E402
from llm import generate  # noqa: E402
from vectordb import query_collection  # noqa: E402

SYSTEM = (
    "You are an agriculture assistant for farmers in Uttar Pradesh and Gujarat. "
    "Use only the retrieved knowledge and any prediction JSON the user provides. "
    "Do not invent yield, price, fertilizer dose, or scheme eligibility. "
    "If a number is missing, say it is not in the context. "
    "Write short, clear advice. Mention official scheme URLs when you cite a scheme."
)


def retrieve(question: str, top_k: int = TOP_K) -> list[dict[str, Any]]:
    raw = query_collection(question, top_k=max(top_k * 3, 12))
    docs = (raw.get("documents") or [[]])[0]
    metas = (raw.get("metadatas") or [[]])[0]
    dists = (raw.get("distances") or [[]])[0]
    ids = (raw.get("ids") or [[]])[0]
    hits = []
    for i, doc in enumerate(docs):
        hits.append(
            {
                "id": ids[i] if i < len(ids) else None,
                "text": doc,
                "metadata": metas[i] if i < len(metas) else {},
                "distance": dists[i] if i < len(dists) else None,
            }
        )
    preferred = {"knowledge", "crop_profile", "schema"}
    agronomy = [h for h in hits if (h.get("metadata") or {}).get("type") in preferred]
    other = [h for h in hits if h not in agronomy]
    mixed = agronomy[: max(3, top_k - 2)] + other
    seen = set()
    ordered = []
    for h in mixed:
        key = h.get("id")
        if key in seen:
            continue
        seen.add(key)
        ordered.append(h)
        if len(ordered) >= top_k:
            break
    return ordered


def build_prompt(question: str, hits: list[dict], prediction_context: dict | None) -> str:
    blocks = []
    for i, hit in enumerate(hits, start=1):
        src = (hit.get("metadata") or {}).get("source", "")
        blocks.append(f"[{i}] ({src}) {hit['text']}")
    kb = "\n\n".join(blocks) if blocks else "(no knowledge retrieved)"
    extra = ""
    if prediction_context:
        extra = "\n\nPrediction model JSON (authoritative numbers):\n" + json.dumps(
            prediction_context, ensure_ascii=False, indent=2, default=str
        )[:8000]
    return (
        f"Question:\n{question}\n\nRetrieved knowledge:\n{kb}{extra}\n\n"
        "Answer the farmer using the knowledge and prediction JSON. "
        "If they conflict, prefer the prediction JSON for numbers."
    )


def query_rag(
    question: str,
    prediction_context: dict | None = None,
    top_k: int = TOP_K,
    generate_answer: bool = True,
) -> dict[str, Any]:
    """Fusion entrypoint: retrieve + DeepSeek answer."""
    hits = retrieve(question, top_k=top_k)
    result: dict[str, Any] = {
        "question": question,
        "sources": hits,
        "answer": None,
        "model": None,
    }
    if not generate_answer:
        return result
    from config import LLM_MODEL

    prompt = build_prompt(question, hits, prediction_context)
    result["answer"] = generate(prompt, system=SYSTEM)
    result["model"] = LLM_MODEL
    return result


def main() -> None:
    import argparse

    p = argparse.ArgumentParser(description="Query the farm RAG knowledge base.")
    p.add_argument("question")
    p.add_argument("--top-k", type=int, default=TOP_K)
    p.add_argument("--retrieve-only", action="store_true")
    p.add_argument("--prediction-json", type=Path, default=None, help="Optional advisory/best-crop JSON")
    args = p.parse_args()
    ctx = None
    if args.prediction_json:
        ctx = json.loads(args.prediction_json.read_text(encoding="utf-8"))
    out = query_rag(args.question, prediction_context=ctx, top_k=args.top_k, generate_answer=not args.retrieve_only)
    print(json.dumps(out, indent=2, ensure_ascii=False, default=str))


if __name__ == "__main__":
    main()
