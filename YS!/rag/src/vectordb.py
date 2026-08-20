from __future__ import annotations

import chromadb
from chromadb.utils import embedding_functions

from config import COLLECTION_NAME, VECTOR_DIR


def embedding_fn():
    return embedding_functions.DefaultEmbeddingFunction()


def get_collection(reset: bool = False):
    VECTOR_DIR.mkdir(parents=True, exist_ok=True)
    client = chromadb.PersistentClient(path=str(VECTOR_DIR))
    if reset:
        try:
            client.delete_collection(COLLECTION_NAME)
        except Exception:
            pass
    return client.get_or_create_collection(
        name=COLLECTION_NAME,
        embedding_function=embedding_fn(),
        metadata={"hnsw:space": "cosine"},
    )


def upsert_documents(ids: list[str], documents: list[str], metadatas: list[dict]) -> int:
    col = get_collection(reset=False)
    batch = 100
    n = 0
    for i in range(0, len(ids), batch):
        col.upsert(
            ids=ids[i : i + batch],
            documents=documents[i : i + batch],
            metadatas=metadatas[i : i + batch],
        )
        n += len(ids[i : i + batch])
    return n


def query_collection(question: str, top_k: int, where: dict | None = None) -> dict:
    col = get_collection(reset=False)
    kwargs = {"query_texts": [question], "n_results": top_k}
    if where:
        kwargs["where"] = where
    return col.query(**kwargs)


def get_documents(where: dict | None = None, limit: int | None = None) -> dict:
    """Return stored documents (optionally filtered). Used for schemes listing."""
    col = get_collection(reset=False)
    kwargs: dict = {"include": ["documents", "metadatas"]}
    if where:
        kwargs["where"] = where
    if limit is not None:
        kwargs["limit"] = limit
    return col.get(**kwargs)
