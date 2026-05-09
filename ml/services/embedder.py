from sentence_transformers import SentenceTransformer
from typing import List, Dict
import numpy as np

MODEL_NAME = "all-MiniLM-L6-v2"  # fast, lightweight, good quality — perfect for CPU

model = None  # loaded once on first use — avoids reloading on every request


def get_model() -> SentenceTransformer:
    global model
    if model is None:
        model = SentenceTransformer(MODEL_NAME)
    return model


def embed_chunks(chunks: List[Dict]) -> List[Dict]:
    """
    Adds an 'embedding' key to each chunk.
    Batches all chunks in one call — much faster than one by one.
    """
    m = get_model()
    texts = [chunk["text"] for chunk in chunks]

    embeddings = m.encode(
        texts,
        batch_size=32,
        show_progress_bar=False,
        convert_to_numpy=True,
        normalize_embeddings=True  # needed for cosine similarity in FAISS
    )

    for i, chunk in enumerate(chunks):
        chunk["embedding"] = embeddings[i]

    return chunks


def embed_query(query: str) -> np.ndarray:
    """
    Embeds a single query string at search time.
    Must use same model + normalization as chunk embeddings.
    """
    m = get_model()
    embedding = m.encode(
        query,
        convert_to_numpy=True,
        normalize_embeddings=True
    )
    return embedding