"""Build rag/data/index.csv from MyScheme PDF factsheets.

Extracts readable name, brief, benefits, eligibility and details.
Run:
  python src/build_schemes_index.py
"""

from __future__ import annotations

import csv
import re
import sys
from pathlib import Path

from PyPDF2 import PdfReader

SRC_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(SRC_DIR))

from config import DATA_DIR, SCHEMES_INDEX  # noqa: E402

STATE_SUFFIXES: list[tuple[str, str]] = [
    ("meghalaya", "Meghalaya"),
    ("assam", "Assam"),
    ("goa", "Goa"),
    ("guj", "Gujarat"),
    ("uk", "Uttarakhand"),
    ("hr", "Haryana"),
    ("rj", "Rajasthan"),
    ("up", "Uttar Pradesh"),
    ("mp", "Madhya Pradesh"),
    ("mh", "Maharashtra"),
    ("pb", "Punjab"),
    ("wb", "West Bengal"),
    ("tn", "Tamil Nadu"),
    ("ka", "Karnataka"),
    ("kl", "Kerala"),
    ("ts", "Telangana"),
    ("ap", "Andhra Pradesh"),
    ("od", "Odisha"),
    ("or", "Odisha"),
    ("jh", "Jharkhand"),
    ("cg", "Chhattisgarh"),
    ("br", "Bihar"),
    ("hp", "Himachal Pradesh"),
    ("as", "Assam"),
]

SKIP_STEMS = {
    "crop_growing_process_india_full",
    "farming_encyclopedia_india_and_world_100000_words",
    "harvesting_in_agriculture_complete_study",
    "irrigation_in_agriculture_complete_handbook",
    "organic_farming_complete_handbook",
}

FIELD_LABELS = [
    "Slug",
    "Short title",
    "Level",
    "Scheme type",
    "For",
    "Ministry",
    "Department",
    "State / UT (owner)",
    "Categories",
    "Subcategories",
    "Beneficiary states",
    "Tags",
    "Open date",
    "DBT",
    "myScheme URL",
    "Brief",
    "Details",
    "Benefits",
    "Eligibility",
    "Exclusions",
    "Application process",
    "References",
]


def should_skip(stem: str) -> bool:
    lower = stem.lower()
    if lower in SKIP_STEMS:
        return True
    return any(
        token in lower
        for token in (
            "encyclopedia",
            "handbook",
            "complete_study",
            "complete-study",
            "growing_process",
        )
    )


def humanize(slug: str) -> str:
    text = slug.replace("_", "-")
    parts = [p for p in re.split(r"[-]+", text) if p]
    return " ".join(p.upper() if len(p) <= 3 else p.capitalize() for p in parts)


def detect_state(stem: str) -> str:
    lower = stem.lower()
    for suffix, state in STATE_SUFFIXES:
        if len(suffix) <= 2:
            if lower.endswith(suffix) or lower.endswith(f"-{suffix}"):
                return state
            continue
        if lower.endswith(suffix) or f"-{suffix}" in lower or f"{suffix}-" in lower:
            return state
    return ""


def detect_caste(stem: str) -> str:
    lower = stem.lower()
    if "scst" in lower or "sc-st" in lower or "sc_st" in lower:
        return "scst"
    if "obc" in lower:
        return "obc"
    if "janman" in lower or "tribal" in lower or "adivasi" in lower:
        return "st"
    tokens = set(re.split(r"[-_]+", lower))
    if "sc" in tokens:
        return "sc"
    if "st" in tokens:
        return "st"
    return ""


def clean_text(value: str) -> str:
    text = (
        value.replace("\u00a0", " ")
        .replace("�", "'")
        .replace("–", "-")
        .replace("—", "-")
    )
    text = re.sub(r"Page\s+\d+/\d+", " ", text, flags=re.I)
    text = re.sub(r"Public farmer scheme factsheet.*?myScheme\.gov\.in", " ", text, flags=re.I)
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{2,}", "\n", text)
    return text.strip()


def extract_pdf_text(path: Path, max_pages: int = 4) -> str:
    try:
        reader = PdfReader(str(path))
    except Exception:
        return ""
    chunks: list[str] = []
    for page in reader.pages[:max_pages]:
        try:
            chunks.append(page.extract_text() or "")
        except Exception:
            continue
    return clean_text("\n".join(chunks))


def parse_fields(raw: str) -> dict[str, str]:
    text = clean_text(raw)
    if not text:
        return {}

    # Title is usually the text before "Slug:" (often wrapped across lines).
    title = ""
    slug_match = re.search(r"Slug:\s*([^\n]+)", text, flags=re.I)
    if slug_match:
        before = text[: slug_match.start()]
        lines = [ln.strip() for ln in before.splitlines() if ln.strip()]
        # Drop the boilerplate header line if present.
        lines = [ln for ln in lines if "factsheet" not in ln.lower()]
        if lines:
            # Join wrapped title lines; taking only the last line truncates names.
            title = clean_text(" ".join(lines))

    pattern = (
        r"(?is)\b("
        + "|".join(re.escape(label) for label in FIELD_LABELS)
        + r")\b\s*(.*?)(?=\b(?:"
        + "|".join(re.escape(label) for label in FIELD_LABELS)
        + r")\b|\Z)"
    )
    fields: dict[str, str] = {}
    for match in re.finditer(pattern, text):
        key = match.group(1).strip().lower()
        value = clean_text(match.group(2))
        if value:
            fields[key] = value

    short_title = clean_text(fields.get("short title", ""))
    if not title or len(title) < 12 or (title.endswith(")") and "(" not in title):
        if short_title and len(short_title) >= len(title or ""):
            title = short_title
    if title:
        fields["title"] = title
    elif short_title:
        fields["title"] = short_title

    return fields


def first_sentence(text: str, limit: int = 220) -> str:
    value = clean_text(text)
    if not value:
        return ""
    parts = re.split(r"(?<=[.!?])\s+", value)
    summary = parts[0] if parts else value
    if len(summary) > limit:
        summary = summary[: limit - 1].rstrip() + "…"
    return summary


def money_hint(text: str) -> str:
    value = clean_text(text)
    if not value:
        return ""
    patterns = [
        r"(?:Rs\.?|₹|INR)\s*[\d,]+(?:\s*(?:/-)?\s*(?:per\s+)?(?:year|acre|ha|hectare|family|farmer|month|unit))?",
        r"[\d,]+\s*/-\s*(?:per\s+)?(?:year|acre|ha|family|farmer|month|unit)?",
        r"\d{1,3}\s*(?:%|percent)\s*(?:of\s+)?(?:the\s+)?(?:cost|subsidy|assistance)[^.]*",
        r"(?:upto|up to|maximum|max\.?)\s*(?:Rs\.?|₹|INR)?\s*[\d,]+[^.]*",
        r"an amount of\s*[\d,/.-]+[^.]*",
        r"financial assistance[:\s]+[^.]+",
        r"(?:subsidy|grant|assistance)[:\s]+[^\n.]{3,120}",
        r"total unit cost[:\s]+[\d,]+[^\n.]*",
    ]
    for pattern in patterns:
        match = re.search(pattern, value, flags=re.I)
        if match:
            hint = clean_text(match.group(0).replace("\n", " "))
            hint = re.sub(r"\s+", " ", hint).strip()
            if len(hint) > 160:
                hint = hint[:159].rstrip() + "…"
            # Make bare amounts read as support amounts for farmers.
            if re.match(r"^[\d,/.\-]+", hint) and not re.search(
                r"rs\.?|₹|inr|subsidy|assistance|grant|percent|%", hint, re.I
            ):
                hint = f"Support amount: {hint}"
            return hint
    return first_sentence(value, 160)


def enrich_from_pdf(path: Path, slug: str) -> dict[str, str]:
    raw = extract_pdf_text(path)
    fields = parse_fields(raw)
    name = clean_text(fields.get("title", "")) or humanize(slug)
    if len(name) < 8 or (name.endswith(")") and "(" not in name):
        name = humanize(slug)
    brief = first_sentence(fields.get("brief", ""), 240)
    benefits = clean_text(fields.get("benefits", ""))
    eligibility = clean_text(fields.get("eligibility", ""))
    details = clean_text(fields.get("details", ""))
    exclusions = clean_text(fields.get("exclusions", ""))
    application = clean_text(fields.get("application process", ""))
    level = clean_text(fields.get("level", ""))
    scheme_type = clean_text(fields.get("scheme type", ""))
    tags = clean_text(fields.get("tags", ""))
    benefit_summary = money_hint(benefits) or money_hint(details) or money_hint(brief)
    eligibility_summary = first_sentence(eligibility, 180) or (
        "Open to eligible farmers — verify on the official page."
    )
    summary = brief or first_sentence(details, 240) or (
        f"{name} is a government farm support scheme. Tap for full details."
    )

    # Prefer owner state from factsheet when present.
    owner_state = clean_text(fields.get("state / ut (owner)", ""))
    beneficiary = clean_text(fields.get("beneficiary states", ""))
    state = ""
    if owner_state and owner_state.lower() not in {"all", "india", "all india"}:
        state = owner_state
    elif beneficiary and beneficiary.lower() not in {"all", "india", "all india"}:
        # Keep single-state values; leave multi-state as national.
        if "," not in beneficiary and ";" not in beneficiary:
            state = beneficiary

    return {
        "scheme_name": name[:240],
        "summary": summary[:400],
        "benefit": benefit_summary[:240],
        "eligibility": eligibility_summary[:280],
        "details": details[:2500],
        "benefits_full": benefits[:1800],
        "eligibility_full": eligibility[:1800],
        "exclusions": exclusions[:1200],
        "application": application[:1200],
        "level": level[:80],
        "scheme_type": scheme_type[:120],
        "tags": tags[:240],
        "factsheet_state": state[:80],
    }


def build_rows() -> list[dict[str, str]]:
    rows: list[dict[str, str]] = []
    pdfs = sorted(DATA_DIR.glob("*.pdf"))
    total = len(pdfs)
    for index, path in enumerate(pdfs, start=1):
        slug = path.stem.strip()
        if not slug or should_skip(slug):
            continue
        enriched = enrich_from_pdf(path, slug)
        state = enriched.get("factsheet_state") or detect_state(slug)
        caste = detect_caste(slug)
        if index == 1 or index % 100 == 0 or index == total:
            print(f"parsed {index}/{total}: {slug}")
        rows.append(
            {
                "scheme_name": enriched["scheme_name"],
                "slug": slug,
                "source_url": f"https://www.myscheme.gov.in/schemes/{slug}",
                "state": state,
                "caste": caste,
                "summary": enriched["summary"],
                "benefit": enriched["benefit"],
                "eligibility": enriched["eligibility"],
                "details": enriched["details"],
                "benefits_full": enriched["benefits_full"],
                "eligibility_full": enriched["eligibility_full"],
                "exclusions": enriched["exclusions"],
                "application": enriched["application"],
                "level": enriched["level"],
                "scheme_type": enriched["scheme_type"],
                "tags": enriched["tags"],
            }
        )
    return rows


def main() -> None:
    rows = build_rows()
    SCHEMES_INDEX.parent.mkdir(parents=True, exist_ok=True)
    fieldnames = [
        "scheme_name",
        "slug",
        "source_url",
        "state",
        "caste",
        "summary",
        "benefit",
        "eligibility",
        "details",
        "benefits_full",
        "eligibility_full",
        "exclusions",
        "application",
        "level",
        "scheme_type",
        "tags",
    ]
    with SCHEMES_INDEX.open("w", encoding="utf-8", newline="") as fh:
        writer = csv.DictWriter(fh, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)
    with_state = sum(1 for r in rows if r["state"])
    with_benefit = sum(1 for r in rows if r["benefit"])
    print(f"Wrote {len(rows)} schemes to {SCHEMES_INDEX}")
    print(f"  with state tag: {with_state}")
    print(f"  with benefit text: {with_benefit}")


if __name__ == "__main__":
    main()
