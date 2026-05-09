import faiss
import numpy as np
import pickle
import os
from typing import List, Dict

# ─────────────────────────────────────────────────────────────────────────────
# HF Spaces storage note:
# Free tier has EPHEMERAL storage — files on disk are lost on sleep/restart.
# /tmp is available within a session and is safe for per-request FAISS indexes.
# This is acceptable for Phase 1: index is rebuilt on every PDF upload.
# Phase 2+ → move to Oracle Cloud VM which has persistent disk.
# ─────────────────────────────────────────────────────────────────────────────
INDEX_DIR = "/tmp/studymate_indexes"  # NOT data/indexes — that breaks on HF Spaces


def get_index_path(chat_id: str) -> str:
    return os.path.join(INDEX_DIR, chat_id, "index.faiss")


def get_chunks_path(chat_id: str) -> str:
    return os.path.join(INDEX_DIR, chat_id, "chunks.pkl")


def build_index(chunks: List[Dict], chat_id: str) -> None:
    """
    Builds a FAISS flat index from chunk embeddings.
    Saves both the index and the raw chunks (minus embeddings) to /tmp.
    One index per chat session — isolated per user upload.
    """
    os.makedirs(os.path.join(INDEX_DIR, chat_id), exist_ok=True)

    embeddings = np.array([c["embedding"] for c in chunks]).astype("float32")
    dimension = embeddings.shape[1]  # 384 for all-MiniLM-L6-v2

    # IndexFlatIP = inner product — equivalent to cosine sim when embeddings are L2-normalized
    index = faiss.IndexFlatIP(dimension)
    index.add(embeddings)

    faiss.write_index(index, get_index_path(chat_id))

    # Strip embeddings before pickling — saves space, not needed at query time
    chunks_to_save = [
        {k: v for k, v in c.items() if k != "embedding"}
        for c in chunks
    ]
    with open(get_chunks_path(chat_id), "wb") as f:
        pickle.dump(chunks_to_save, f)


def search_index(query_embedding: np.ndarray, chat_id: str, top_k: int = 5) -> List[Dict]:
    """
    Searches the FAISS index for the given chat session.
    Returns top_k most relevant chunks with similarity scores.
    """
    index_path = get_index_path(chat_id)
    chunks_path = get_chunks_path(chat_id)

    if not os.path.exists(index_path):
        raise FileNotFoundError(
            f"No index found for chat {chat_id}. "
            "PDF may not have been processed, or HF Space restarted (ephemeral storage)."
        )

    index = faiss.read_index(index_path)

    with open(chunks_path, "rb") as f:
        chunks = pickle.load(f)

    query = np.array([query_embedding]).astype("float32")
    scores, indices = index.search(query, top_k)

    results = []
    for score, idx in zip(scores[0], indices[0]):
        if idx == -1:
            continue  # FAISS pads with -1 when fewer results than top_k
        chunk = chunks[idx].copy()
        chunk["score"] = float(score)
        results.append(chunk)

    return results


def delete_index(chat_id: str) -> None:
    """
    Cleans up index files when a chat is deleted.
    Called from Express backend via DELETE /index.
    """
    for path in [get_index_path(chat_id), get_chunks_path(chat_id)]:
        if os.path.exists(path):
            os.remove(path)

    # Remove the per-chat directory if now empty
    chat_dir = os.path.join(INDEX_DIR, chat_id)
    if os.path.exists(chat_dir) and not os.listdir(chat_dir):
        os.rmdir(chat_dir)
