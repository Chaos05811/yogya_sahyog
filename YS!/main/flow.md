# YS Farm Fusion — System Flow, Architecture, and Tech Stack

Presentation reference for the full project: what it does, how layers talk, how the **brain** orchestrates specialists, and how a farmer question becomes advice.

---

## 1. One-line pitch

A farmer asks a question (and optionally uploads a leaf photo). A **fusion brain** detects intent, calls only the required models (**CNN**, **tabular prediction**, **RAG**), filters the JSON to what was asked, and an **LLM layer** writes a simple answer for the frontend. Numbers always come from models, not from the LLM inventing them.

---

## 2. What the product can do (features)

| Farmer need | What runs | What they get |
|---|---|---|
| Which crop should I grow? | Prediction best-crop + RAG | Ranked crops, top pick, reasons, fertilizer/yield of the winner |
| Fertilizer / NPK / cost / yield for a named crop | Prediction advisory + RAG | Suitability, fertilizer name + N/P/K kg/ha, budget, yield, profit, warnings |
| Leaf looks sick | CNN (EfficientNet-B0) + RAG | Disease class **or** Unknown if confidence &lt; 0.6, plus treatment context from knowledge |
| Schemes / how-to / agronomy | RAG retrieve | Catalogue snippets + official URLs (eligibility is never promised) |
| Mixed question (e.g. leaf + wheat in Agra) | CNN + advisory + RAG together | Plant health **separate** from yield numbers, then one farmer-facing write-up |

**Guardrails**

- CNN never forces a class: softmax always picks something; a **fixed 0.6 confidence floor** turns weak guesses into `Unknown / Uncertain`.
- LLM **must not invent** yield, MSP, fertilizer dose, or scheme eligibility.
- If prediction numbers and RAG text conflict, **prediction JSON wins** for numbers.
- If location or weather is missing when numbers are needed, fusion records `missing` instead of hallucinating.

---

## 3. Tech stack

### 3.1 Runtime and APIs

| Piece | Technology |
|---|---|
| Language | Python 3 |
| Service APIs | FastAPI + Uvicorn |
| Frontend | Static HTML / CSS / JS (`frontend/`) |
| Frontend static server | Python `ThreadingHTTPServer` (`frontend/serve.py`) |
| Process supervisor | `python -m main` (`main/run.py`) |
| Config | Single root `.env` via `python-dotenv` (`main/config.py`) |
| HTTP between services | `httpx` |
| CORS | Enabled on every FastAPI app (`allow_origins=["*"]`) |

### 3.2 Models

| Layer | Model | Library / format |
|---|---|---|
| Leaf disease | EfficientNet-B0 transfer learning | PyTorch, timm, torchvision, `.pt` checkpoint |
| Crop suitability (M1) | XGBoost regressor | `m1_suitability.json` |
| Fertilizer name (M2) | XGBoost classifier | `m2_fertilizer.json` + `meta.joblib` encoder |
| N / P / K dose (M3) | Three XGBoost regressors | `m3_n.json`, `m3_p.json`, `m3_k.json` |
| Budget (M4) | XGBoost regressor | `m4_budget.json` |
| Yield (M5) | XGBoost regressor | `m5_yield.json` |
| Intent + farmer text | Local LLM (Ollama) | Default `qwen3:8b` at `http://localhost:11434` |
| Embeddings for RAG | Chroma default embedder | MiniLM-family (`EMBED_MODEL=all-MiniLM-L6-v2` in env) |
| Vector store | ChromaDB persistent | `rag/vectordb/chroma` |

### 3.3 Data and knowledge

| Source | Role |
|---|---|
| `location_soil_gw.csv` | Soil + groundwater lookup by state / district / town |
| `crop_profile.csv` | Crop requirements, ICAR doses, typical price / MSP |
| `district_crop_history.csv` | District-level crop history features |
| `rag/data/knowledge/*.md` | Agronomy notes + fusion usage rules |
| `rag/data/index.csv` | MyScheme catalogue (name + official URL) |
| Weather (current) | Typed in the UI (API hook planned; schema already stored) |

### 3.4 Ports (from root `.env`)

```
Frontend     8080
Brain        8000   orchestrator
RAG          8001   knowledge retrieve
CNN          8002   leaf classify
Prediction   8003   advisory + best-crop
LLM service  8004   farmer-facing write-up
Ollama LLM   11434  qwen3:8b
```

---

## 4. Multilayer architecture

The stack is **not one model**. It is six processes plus a local LLM, in four logical layers.

```mermaid
flowchart TB
  subgraph L1["Layer 1 — Experience"]
    UI["Frontend :8080<br/>question, farm, weather, optional leaf photo"]
  end

  subgraph L2["Layer 2 — Language gateway"]
    LLM["LLM service :8004<br/>POST /chat and /chat-image<br/>writes farmer text from fusion JSON"]
  end

  subgraph L3["Layer 3 — Fusion brain"]
    BRAIN["Brain :8000<br/>intent → route → filter → save JSON"]
  end

  subgraph L4["Layer 4 — Specialist engines"]
    CNN["CNN :8002<br/>EfficientNet-B0 tomato leaf"]
    PRED["Prediction :8003<br/>XGBoost M1–M5 chain"]
    RAG["RAG :8001<br/>Chroma retrieve only"]
  end

  subgraph L5["Layer 5 — Shared intelligence"]
    OLLAMA["Ollama :11434<br/>qwen3:8b"]
    LOOK["Lookups + vector DB + .pt + XGBoost files"]
  end

  UI -->|JSON or multipart| LLM
  LLM -->|forward same payload| BRAIN
  BRAIN -->|intent JSON| OLLAMA
  BRAIN -->|image| CNN
  BRAIN -->|location + weather + crop| PRED
  BRAIN -->|question + prediction/CNN JSON| RAG
  PRED --> LOOK
  RAG --> LOOK
  CNN --> LOOK
  BRAIN -->|filtered fusion JSON| LLM
  LLM -->|final answer generation| OLLAMA
  LLM -->|answer + fact cards + fusion| UI
```

### Why multilayer (talking point)

1. **UI never talks to CNN / XGBoost / Chroma directly.** One entry: LLM service.
2. **Brain never writes farmer sentences.** It only routes and emits JSON.
3. **Specialists stay replaceable.** Swap CNN checkpoint or retrain XGBoost without touching the UI.
4. **LLM is used twice, for two jobs:** (a) structured intent JSON, (b) simple-language answer. It is **not** used to invent farm numbers.
5. **Shared `.env`** (`main/config.py`) is the only place ports, model name, and CNN threshold live.

### Folder map

```
YS/
  .env                      universal config
  main/                     supervisor + shared LLM client + this document
  frontend/                 farmer UI
  llm/                      pull fusion JSON → farmer reply
  brain/                    fusion orchestrator
  cnn/                      tomato_disease_model.pt + FastAPI inference
  rag/                      ingest + Chroma + /query
  prediction model/         lookups, XGBoost files, /advisory, /best-crop
```

---

## 5. End-to-end request (happy path)

This is the slide to walk first.

```mermaid
sequenceDiagram
  autonumber
  actor Farmer
  participant UI as Frontend :8080
  participant LLM as LLM service :8004
  participant Brain as Brain :8000
  participant Intent as Intent LLM :11434
  participant CNN as CNN :8002
  participant Pred as Prediction :8003
  participant RAG as RAG :8001
  participant Disk as brain/outputs
  participant Writer as Answer LLM :11434

  Farmer->>UI: Question + location + weather + optional photo
  UI->>LLM: POST /chat or /chat-image
  LLM->>Brain: POST /fuse or /fuse-image
  Brain->>Intent: Classify intents, wants, flags
  Intent-->>Brain: JSON route plan

  alt needs_cnn and photo present
    Brain->>CNN: POST /predict (image)
    CNN-->>Brain: label, confidence, is_confident
  end

  alt needs_prediction and location+weather present
    opt no crop named
      Brain->>Pred: POST /best-crop
      Pred-->>Brain: ranked_crops + best_crop
    end
    opt crop known (given or taken from best)
      Brain->>Pred: POST /advisory
      Pred-->>Brain: suitability, NPK, budget, yield, profit
    end
  end

  alt needs_rag
    Brain->>RAG: POST /query generate_answer=false
    Note over RAG: retrieve chunks only; no second essay yet
    RAG-->>Brain: sources
  end

  Brain->>Brain: filter fields to farmer "wants"
  Brain->>Disk: latest.json + timestamped fusion_id.json
  Brain-->>LLM: filtered fusion JSON
  LLM->>Writer: fusion JSON is the only allowed context
  Writer-->>LLM: short farmer answer + next steps
  LLM-->>UI: answer, fact cards, fusion, sources
  UI-->>Farmer: Simple advice
```

---

## 6. Brain (fusion orchestrator) — the core

**Role:** decide *what* to run, call it, keep only *what the farmer asked*, persist JSON.

**Not the brain’s job:** talking to the farmer in sentences. That is the LLM service.

### 6.1 Brain internals

```mermaid
flowchart LR
  IN["User payload<br/>question + fields + optional image"] --> I["intent.py<br/>LLM JSON + keyword fallback"]
  I --> R{"Route flags"}
  R -->|needs_cnn| C["clients.call_cnn"]
  R -->|needs_prediction| P["best-crop and/or advisory"]
  R -->|needs_rag| K["clients.call_rag<br/>generate_answer=false"]
  C --> M["Merge raw fusion dict"]
  P --> M
  K --> M
  M --> F["filter.py<br/>keep wanted field groups"]
  F --> S["Save brain/outputs/<br/>latest.json"]
  S --> OUT["Return JSON to LLM service"]
```

### 6.2 Intent contract

The intent step returns a **router plan**, not an answer:

```json
{
  "intents": ["disease" | "advisory" | "best_crop" | "knowledge"],
  "wants": ["fertilizer", "yield", "budget", "suitability", "groundwater",
            "warnings", "disease", "best_crop", "knowledge", "full"],
  "needs_cnn": true,
  "needs_prediction": true,
  "needs_rag": true,
  "prediction_mode": "advisory" | "best_crop" | "none",
  "extracted": { "state": "...", "crop": "...", "temp": null },
  "via": "llm" | "fallback"
}
```

- **intents** = which engines may run (can be several at once).
- **wants** = which JSON fields to keep after the engines return.
- **extracted** = values parsed from the sentence, merged under form fields (form wins if both exist).
- If the LLM JSON parse fails, **keyword fallback** still routes (fertilizer, yield, blight, schemes, “which crop”, etc.).
- A leaf image **forces** `needs_cnn` and the `disease` intent.

### 6.3 Intent decision tree

```mermaid
flowchart TD
  Q["Farmer question + has_image?"] --> LLMJ["Ask local LLM for route JSON"]
  LLMJ --> OK{"Parse JSON OK?"}
  OK -->|no| KW["Keyword fallback"]
  OK -->|yes| N["Normalize intents and wants"]
  KW --> N
  N --> IMG{"Image attached?"}
  IMG -->|yes| CNN1["Force needs_cnn + disease"]
  IMG -->|no| MODE
  CNN1 --> MODE{"prediction_mode"}

  MODE -->|best_crop| BC["Rank every crop for this weather + soil"]
  MODE -->|advisory| AD["Named-crop advisory chain"]
  MODE -->|advisory but no crop| BC2["best-crop first, then advisory on winner"]
  MODE -->|none| SKIP["Skip prediction"]

  BC --> RAGQ{"needs_rag?"}
  AD --> RAGQ
  BC2 --> RAGQ
  SKIP --> RAGQ
  RAGQ -->|yes| RET["Chroma retrieve with prediction/CNN JSON as context"]
  RAGQ -->|no| FILT
  RET --> FILT["Filter to wants"]
  FILT --> SAVE["Write fusion JSON"]
```

### 6.4 Prediction routing inside the brain

```mermaid
flowchart TD
  A["needs_prediction == true"] --> B{"state, district, town present?"}
  B -->|no| M1["missing: location required"]
  B -->|yes| C{"temp, humidity, rain present?"}
  C -->|no| M2["missing: weather required"]
  C -->|yes| D{"mode == best_crop<br/>OR advisory with no crop?"}
  D -->|yes| E["POST /best-crop"]
  E --> F["If crop still empty, take best_crop.crop"]
  D -->|no| G
  F --> G{"mode == advisory<br/>OR best_crop plus advisory intent?"}
  G -->|yes| H{"crop now known?"}
  H -->|yes| I["POST /advisory"]
  H -->|no| M3["missing: crop required for advisory"]
  G -->|no| J["Prediction done"]
  I --> J
```

### 6.5 Output filter (what the user actually asked)

After specialists return, `filter.py` keeps:

- Always: `fusion_id`, time, question, intent, inputs, `models_called`, errors, save path.
- Then field groups:

| want | Kept keys |
|---|---|
| fertilizer | fertilizer, nutrient_gaps |
| yield | yield_q_per_acre, price, profit |
| budget | budget |
| suitability | suitability |
| groundwater | groundwater |
| warnings | warnings |
| disease | cnn_health |
| best_crop | best_crop, ranked_crops (top 5), also |
| knowledge | rag sources |
| full | everything |

So “only fertilizer for wheat” does **not** dump a 20-crop ranking into the LLM prompt.

### 6.6 Brain HTTP surface

| Method | Path | Use |
|---|---|---|
| GET | `/health` | Brain up + pings RAG, CNN, prediction |
| POST | `/fuse` | JSON question + farm fields |
| POST | `/fuse-image` | Multipart + leaf file |
| GET | `/latest` | Last fusion JSON |
| GET | `/outputs/{fusion_id}` | Replay a saved run |

Saved files: `brain/outputs/latest.json` and `brain/outputs/<UTC>_<fusion_id>.json`.

---

## 7. Specialist: CNN (plant health)

**Input:** leaf image. **Output:** class label + confidence. **Threshold:** `CNN_CONFIDENCE_THRESHOLD=0.6` (server-side only; UI cannot override).

```mermaid
flowchart TD
  IMG["JPEG / PNG leaf"] --> TF["Resize 224, ImageNet normalize"]
  TF --> NET["EfficientNet-B0<br/>tomato_disease_model.pt"]
  NET --> SM["Softmax over 15 tomato classes"]
  SM --> MAX["argmax + confidence"]
  MAX --> TH{"confidence >= 0.6?"}
  TH -->|yes| LAB["label = class name"]
  TH -->|no| UNK["label = Unknown / Uncertain<br/>raw_predicted_class still stored"]
  LAB --> JSON["JSON to brain"]
  UNK --> JSON
```

Talking point: softmax **always** names a class. The threshold is what stops a blurry banana photo from becoming “Early blight”.

---

## 8. Specialist: prediction (tabular farm advisory)

**Inputs the farmer provides:** location + weather (+ crop if they already chose one).  
**Looked up, not typed:** soil tests, groundwater, crop profile, district history.

### 8.1 Lookup then chained models

```mermaid
flowchart TD
  U["state, district, town, temp, humidity, rain, acres, crop?"] --> L1["Lookup location_soil_gw.csv<br/>town → district → state fallback"]
  L1 --> L2["Lookup crop_profile.csv"]
  L2 --> L3["Lookup district_crop_history.csv"]
  L3 --> D["Derive gaps:<br/>temp/humidity/rain vs crop need<br/>N/P/K soil vs crop need<br/>pH deviation"]

  D --> M1["M1 suitability score 0–100"]
  M1 --> CAT["Low / Medium / High"]
  D --> M2["M2 fertilizer name"]
  M2 --> M3["M3 N, P2O5, K2O kg/ha"]
  M3 --> M4["M4 cost INR / acre"]
  M3 --> M5["M5 yield q / acre"]
  M4 --> P["profit = yield × market price − cost"]
  M5 --> P
  CAT --> W["Warnings:<br/>groundwater, salinity, heat, rain short"]
  P --> OUT["Advisory JSON"]
  W --> OUT
```

M2 output is fed as a feature into later stages (chained, not independent).

### 8.2 Best-crop mode (no crop named)

```mermaid
flowchart TD
  ALL["Every crop in crop_profile.csv"] --> LOOP["Run the same advisory chain per crop"]
  LOOP --> RANK["Sort by suitability, then farmer_score"]
  RANK --> BEST["best_crop = rank 1"]
  BEST --> FS["farmer_score = 0.65×suitability + 0.35×scaled profit"]
  FS --> JSON["ranked_crops + best_crop JSON"]
```

If the farmer asked for a full advisory but left crop empty, the brain **ranks first**, then runs advisory on the winner.

---

## 9. Specialist: RAG (knowledge, not numbers)

Brain calls RAG with `generate_answer=false`. RAG **retrieves**; the LLM service **writes**.

```mermaid
flowchart TD
  Q["Question + optional prediction/CNN JSON"] --> EMB["Embed question"]
  EMB --> CH["Chroma query<br/>over-fetch then mix agronomy + schemes"]
  CH --> SRC["Top-k chunks:<br/>crops.md, soil notes, crop_profile, MyScheme URLs"]
  SRC --> BACK["Return sources only"]
```

Ingest pipeline (offline / `/ingest`): markdown + schemes CSV + crop profiles + weather schema → chunk (~900 chars, 120 overlap) → Chroma collection `farm_knowledge`.

**Rule for the presentation:** RAG explains *why* and *what scheme exists*. It does not invent kg/ha or ₹/acre.

---

## 10. LLM service (farmer-facing layer)

The frontend **only** calls this layer.

| Method | Path | When |
|---|---|---|
| POST | `/chat` | Text question |
| POST | `/chat-image` | Question + leaf |
| POST | `/from-latest` | Re-write last fusion JSON |
| GET | `/health` | LLM up + brain reachable |

```mermaid
flowchart TD
  IN["Frontend payload"] --> F{"fusion_id provided?"}
  F -->|yes| PULL["GET brain /outputs/id"]
  F -->|no| FUSE["POST brain /fuse or /fuse-image"]
  PULL --> GEN
  FUSE --> GEN["Prompt: question + fusion JSON only"]
  GEN --> RULES["Do not invent numbers<br/>Cite scheme URLs only if in sources<br/>Mention CNN separately from yield<br/>If CNN not confident, say so<br/>End with 2–5 next steps"]
  RULES --> OUT["{ answer, fusion_id, intents, models_called, sources, fusion }"]
```

Local LLM client (`main/llm_client.py`): OpenAI-compatible `/v1/chat/completions`, then Ollama native `/api/chat`. Strips `<think>` blocks so routing JSON stays parseable.

---

## 11. Frontend flow (what the farmer sees)

```mermaid
flowchart TD
  OPEN["Open http://127.0.0.1:8080"] --> CHIP["Tap a chip or type a question"]
  CHIP --> FARM["Confirm state, district, village, acres, season"]
  FARM --> WX["Confirm temperature, humidity, rain"]
  WX --> PIC{"Sick leaf?"}
  PIC -->|yes| UP["Add photo"]
  PIC -->|no| GO
  UP --> GO["Get advice"]
  GO --> WAIT["LLM → brain → specialists → write-up"]
  WAIT --> CARD["Fact cards: crop, fertilizer, yield, leaf"]
  CARD --> TXT["Plain-language answer"]
```

UI does not expose CNN / RAG / brain buttons. One action runs the full stack.

---

## 12. Scenario walkthroughs (use these in the demo)

### 12.1 “Which crop should I grow in Agra?”

```mermaid
flowchart LR
  A["best_crop + knowledge"] --> B["Brain: prediction_mode=best_crop"]
  B --> C["POST /best-crop"]
  C --> D["RAG retrieve with ranking JSON"]
  D --> E["Filter wants: best_crop + knowledge"]
  E --> F["LLM: name the winner, why, 2–5 steps"]
```

### 12.2 “What fertilizer for wheat?”

```mermaid
flowchart LR
  A["advisory + wants fertilizer"] --> B["POST /advisory crop=Wheat"]
  B --> C["Keep fertilizer + nutrient_gaps"]
  C --> D["RAG for how to apply, not new kg/ha"]
  D --> E["LLM quotes M3 doses from JSON"]
```

### 12.3 Leaf photo + “is my tomato sick?”

```mermaid
flowchart LR
  A["disease + knowledge"] --> B["POST CNN /predict"]
  B --> C{"confidence >= 0.6?"}
  C -->|yes| D["Named disease"]
  C -->|no| E["Unknown / Uncertain"]
  D --> F["RAG treatment notes"]
  E --> F
  F --> G["LLM: health first, never mix with yield"]
```

### 12.4 Photo + wheat + Agra (combined)

```mermaid
flowchart TD
  A["intents: disease + advisory + knowledge"] --> B["CNN and advisory both run"]
  B --> C["advisory.cnn_health attached"]
  C --> D["RAG gets both number JSON and leaf label"]
  D --> E["One answer: leaf paragraph then wheat numbers"]
```

---

## 13. Data contract (what fusion JSON contains)

```mermaid
flowchart TB
  ROOT["fusion JSON"] --> META["fusion_id, generated_at, question, inputs"]
  ROOT --> PLAN["intent, models_called, missing, errors, notes"]
  ROOT --> ADV["advisory: suitability, fertilizer, budget, yield, profit, groundwater, warnings"]
  ROOT --> BC["best_crop: winner + ranked_crops"]
  ROOT --> CNN["cnn_health: label, confidence, is_confident, class_probabilities"]
  ROOT --> RAG["rag: sources only"]
```

**Authoritative numbers** live under `advisory` / `best_crop`. **Authoritative leaf call** lives under `cnn_health`. **Citations** live under `rag.sources`.

---

## 14. Process startup order

`python -m main` starts, in order:

```mermaid
flowchart LR
  A["RAG :8001"] --> B["CNN :8002"]
  B --> C["Prediction :8003"]
  C --> D["Brain :8000"]
  D --> E["LLM :8004"]
  E --> F["Frontend :8080"]
```

Specialists first, then brain (which pings them), then LLM (which pings brain), then UI.

Shared client: `main/llm_client.py`. Shared settings: `main/config.py` ← root `.env`.

---

## 15. Trust and anti-hallucination (closing slide)

```mermaid
flowchart LR
  N["Numbers<br/>yield, ₹, NPK, MSP"] --> P["Only XGBoost + lookups"]
  H["Leaf class"] --> C["Only CNN + 0.6 cutoff"]
  K["Schemes / how-to"] --> R["Only retrieved chunks"]
  T["Sentences"] --> L["LLM, constrained by the JSON above"]
```

**Presentation closer**

> Fusion is not “one big AI.” It is an orchestrator: the brain chooses tools, models produce facts, the LLM only explains those facts to the farmer.
