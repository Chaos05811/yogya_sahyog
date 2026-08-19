const NODES = window.YS_NODES;
const TIMEOUT_MS = window.YS_TIMEOUT_MS || 180000;

const $ = (id) => document.getElementById(id);
const nodesEl = $("nodes");
const errorEl = $("error");
const metaEl = $("meta");
const answerEl = $("answer");
const jsonEl = $("json");
const previewEl = $("preview");

function val(id) {
  const el = $(id);
  const v = (el.value || "").trim();
  return v === "" ? null : v;
}

function num(id) {
  const v = val(id);
  if (v === null) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function fields() {
  return {
    question: val("question") || "",
    state: val("state"),
    district: val("district"),
    town: val("town"),
    crop: val("crop"),
    temp: num("temp"),
    humidity: num("humidity"),
    rain: num("rain"),
    acres: num("acres"),
    season: val("season"),
  };
}

function compact(obj) {
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== null && v !== undefined && v !== "") out[k] = v;
  }
  return out;
}

function setError(msg) {
  errorEl.textContent = msg || "";
}

function setBusy(busy) {
  document.querySelectorAll("button").forEach((b) => {
    b.disabled = busy;
  });
}

function showJson(data) {
  jsonEl.textContent = JSON.stringify(data, null, 2);
}

function markNodes(names) {
  const want = new Set((names || []).map((n) => String(n).split(".")[0]));
  document.querySelectorAll(".node").forEach((el) => {
    const id = el.dataset.id;
    el.classList.toggle("active", want.has(id) || (id === "llm" && want.has("intent")));
  });
}

function renderNodes() {
  nodesEl.innerHTML = Object.entries(NODES)
    .filter(([id]) => id !== "frontend")
    .concat([["frontend", NODES.frontend]])
    .map(([id, node]) => {
      const self = id === "frontend";
      return `<div class="node ${self ? "live" : "wait"}" data-id="${id}">
        <div class="name">${node.label}</div>
        <div class="role">${node.role} · ${node.url.replace("http://", "")}</div>
        <div class="status"><span class="dot"></span><span class="txt">${self ? "this page" : "checking…"}</span></div>
      </div>`;
    })
    .join("");
}

async function pingOne(id) {
  const node = NODES[id];
  const el = document.querySelector(`.node[data-id="${id}"]`);
  if (!el || id === "frontend") return;
  const txt = el.querySelector(".txt");
  el.classList.remove("live", "off");
  el.classList.add("wait");
  txt.textContent = "checking…";
  try {
    const res = await fetch(`${node.url}/health`, { method: "GET" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.detail || res.statusText);
    el.classList.remove("wait");
    el.classList.add("live");
    txt.textContent = data.role || "ok";
  } catch (err) {
    el.classList.remove("wait");
    el.classList.add("off");
    txt.textContent = "offline";
  }
}

async function pingAll() {
  await Promise.all(["llm", "brain", "rag", "cnn", "prediction"].map(pingOne));
}

async function request(url, options) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { ...options, signal: ctrl.signal });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const detail = data.detail || data.error || res.statusText;
      throw new Error(typeof detail === "string" ? detail : JSON.stringify(detail));
    }
    return data;
  } finally {
    clearTimeout(timer);
  }
}

function imageFile() {
  return $("image").files[0] || null;
}

function appendFields(fd, extra = {}) {
  const body = { ...compact(fields()), ...extra };
  for (const [k, v] of Object.entries(body)) {
    if (v !== null && v !== undefined) fd.append(k, String(v));
  }
}

function calledFrom(data) {
  return data.models_called || data.fusion?.models_called || [];
}

async function runFull() {
  setError("");
  setBusy(true);
  metaEl.textContent = "Running full pipeline through LLM…";
  answerEl.textContent = "Waiting on brain + models + LLM…";
  markNodes(["llm", "brain"]);
  try {
    const file = imageFile();
    let data;
    if (file) {
      const fd = new FormData();
      appendFields(fd);
      fd.append("image", file);
      data = await request(`${NODES.llm.url}/chat-image`, { method: "POST", body: fd });
    } else {
      data = await request(`${NODES.llm.url}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(compact(fields())),
      });
    }
    answerEl.textContent = data.answer || "(no answer)";
    metaEl.textContent = `fusion_id=${data.fusion_id || "—"} · intents=${(data.intents || []).join(", ") || "—"} · called=${(data.models_called || []).join(", ") || "—"}`;
    showJson(data);
    markNodes(["llm", "brain", ...(data.models_called || [])]);
    pingAll();
  } catch (err) {
    setError(err.message);
    answerEl.textContent = "Request failed.";
    showJson({ error: err.message });
  } finally {
    setBusy(false);
  }
}

async function runBrain() {
  setError("");
  setBusy(true);
  metaEl.textContent = "Calling brain fuse (no farmer write-up)…";
  answerEl.textContent = "Brain returns filtered JSON only.";
  markNodes(["brain"]);
  try {
    const file = imageFile();
    let data;
    if (file) {
      const fd = new FormData();
      appendFields(fd);
      fd.append("image", file);
      data = await request(`${NODES.brain.url}/fuse-image`, { method: "POST", body: fd });
    } else {
      data = await request(`${NODES.brain.url}/fuse`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(compact(fields())),
      });
    }
    metaEl.textContent = `fusion_id=${data.fusion_id || "—"} · called=${(data.models_called || []).join(", ") || "—"}`;
    showJson(data);
    markNodes(["brain", ...calledFrom(data)]);
  } catch (err) {
    setError(err.message);
    showJson({ error: err.message });
  } finally {
    setBusy(false);
  }
}

async function runRag() {
  setError("");
  setBusy(true);
  markNodes(["rag"]);
  metaEl.textContent = "Calling RAG /query…";
  try {
    const data = await request(`${NODES.rag.url}/query`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        question: val("question") || "Give short farm advice for Uttar Pradesh.",
        generate_answer: true,
        top_k: 6,
      }),
    });
    answerEl.textContent = data.answer || "(retrieve only)";
    metaEl.textContent = `RAG model=${data.model || "—"} · sources=${(data.sources || []).length}`;
    showJson(data);
  } catch (err) {
    setError(err.message);
    showJson({ error: err.message });
  } finally {
    setBusy(false);
  }
}

async function runCnn() {
  const file = imageFile();
  if (!file) {
    setError("Choose a leaf photo first for CNN /predict.");
    return;
  }
  setError("");
  setBusy(true);
  markNodes(["cnn"]);
  metaEl.textContent = "Calling CNN /predict…";
  try {
    const fd = new FormData();
    fd.append("image", file);
    const data = await request(`${NODES.cnn.url}/predict`, { method: "POST", body: fd });
    answerEl.textContent = `${data.label}  (confidence ${(data.confidence * 100).toFixed(1)}%, cutoff ${(data.threshold * 100).toFixed(0)}%)`;
    metaEl.textContent = data.is_confident ? "CNN accepted the class." : "Below threshold — Unknown / Uncertain.";
    showJson(data);
  } catch (err) {
    setError(err.message);
    showJson({ error: err.message });
  } finally {
    setBusy(false);
  }
}

function locationWeather() {
  const body = compact(fields());
  delete body.question;
  return body;
}

async function runAdvisory() {
  const body = locationWeather();
  if (!body.crop) {
    setError("Crop is required for prediction /advisory.");
    return;
  }
  setError("");
  setBusy(true);
  markNodes(["prediction"]);
  metaEl.textContent = "Calling prediction /advisory…";
  try {
    const data = await request(`${NODES.prediction.url}/advisory`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    answerEl.textContent = `Crop ${data.inputs?.crop}: yield ${data.yield_q_per_acre} q/acre, fertilizer ${data.fertilizer?.name}, suitability ${data.suitability?.score}`;
    metaEl.textContent = "Direct prediction advisory JSON.";
    showJson(data);
  } catch (err) {
    setError(err.message);
    showJson({ error: err.message });
  } finally {
    setBusy(false);
  }
}

async function runBest() {
  const body = locationWeather();
  delete body.crop;
  setError("");
  setBusy(true);
  markNodes(["prediction"]);
  metaEl.textContent = "Calling prediction /best-crop…";
  try {
    const data = await request(`${NODES.prediction.url}/best-crop`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const best = data.best_crop || {};
    answerEl.textContent = `Best crop: ${best.crop || "—"}  (suitability ${best.suitability_score}, farmer score ${best.farmer_score})`;
    metaEl.textContent = "Direct best-crop ranking JSON.";
    showJson(data);
  } catch (err) {
    setError(err.message);
    showJson({ error: err.message });
  } finally {
    setBusy(false);
  }
}

$("image").addEventListener("change", () => {
  const file = imageFile();
  if (!file) {
    previewEl.style.display = "none";
    return;
  }
  previewEl.src = URL.createObjectURL(file);
  previewEl.style.display = "block";
});

$("btnFull").addEventListener("click", runFull);
$("btnBrain").addEventListener("click", runBrain);
$("btnPing").addEventListener("click", pingAll);
$("btnRag").addEventListener("click", runRag);
$("btnCnn").addEventListener("click", runCnn);
$("btnAdv").addEventListener("click", runAdvisory);
$("btnBest").addEventListener("click", runBest);

renderNodes();
pingAll();
