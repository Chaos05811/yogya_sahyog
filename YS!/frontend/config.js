/* Dummy frontend — URLs must match the root .env */
window.YS_NODES = {
  frontend: { label: "Frontend", url: "http://127.0.0.1:8085", role: "ui" },
  llm: { label: "LLM", url: "http://127.0.0.1:8004", role: "reply" },
  brain: { label: "Brain", url: "http://127.0.0.1:8000", role: "orchestrator" },
  rag: { label: "RAG", url: "http://127.0.0.1:8001", role: "knowledge" },
  cnn: { label: "CNN", url: "http://127.0.0.1:8002", role: "leaf" },
  prediction: { label: "Prediction", url: "http://127.0.0.1:8003", role: "advisory" },
};
window.YS_TIMEOUT_MS = 180000;
