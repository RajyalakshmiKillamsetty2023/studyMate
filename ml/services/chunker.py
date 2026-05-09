import re
from typing import List, Dict


CHUNK_SIZE = 400      # target tokens per chunk (~1 token ≈ 4 chars)
CHUNK_OVERLAP = 80    # overlap tokens — preserves context across chunk boundaries
CHARS_PER_TOKEN = 4   # rough estimate


def estimate_tokens(text: str) -> int:
    return len(text) // CHARS_PER_TOKEN


def split_into_sentences(text: str) -> List[str]:
    """
    Split text on sentence boundaries.
    Keeps the delimiter attached to the sentence.
    """
    sentences = re.split(r'(?<=[.!?])\s+', text)
    return [s.strip() for s in sentences if s.strip()]


def chunk_page(page: Dict, chunk_size: int = CHUNK_SIZE, overlap: int = CHUNK_OVERLAP) -> List[Dict]:
    """
    Chunks a single page's text into overlapping windows.
    Each chunk remembers its page number.
    """
    sentences = split_into_sentences(page["text"])
    chunks = []
    current_sentences = []
    current_tokens = 0
    chunk_index = 0

    for sentence in sentences:
        sentence_tokens = estimate_tokens(sentence)

        if current_tokens + sentence_tokens > chunk_size and current_sentences:
            chunk_text = " ".join(current_sentences)
            chunks.append({
                "text": chunk_text,
                "page_number": page["page_number"],
                "chunk_index": chunk_index,
                "token_count": estimate_tokens(chunk_text)
            })
            chunk_index += 1

            # Overlap: keep last N tokens worth of sentences for context continuity
            overlap_sentences = []
            overlap_tokens = 0
            for s in reversed(current_sentences):
                t = estimate_tokens(s)
                if overlap_tokens + t <= overlap:
                    overlap_sentences.insert(0, s)
                    overlap_tokens += t
                else:
                    break

            current_sentences = overlap_sentences
            current_tokens = overlap_tokens

        current_sentences.append(sentence)
        current_tokens += sentence_tokens

    # Flush the last remaining chunk
    if current_sentences:
        chunk_text = " ".join(current_sentences)
        chunks.append({
            "text": chunk_text,
            "page_number": page["page_number"],
            "chunk_index": chunk_index,
            "token_count": estimate_tokens(chunk_text)
        })

    return chunks


def chunk_document(pages: List[Dict], source_file: str = "unknown") -> List[Dict]:
    """
    Runs chunking across all parsed pages.
    Adds a global chunk_id for FAISS indexing.
    Adds source_file so Express can store it in the Chunk MongoDB model.

    Args:
        pages: list of page dicts from pdf_parser
        source_file: original PDF filename — stored on each chunk for source attribution
    """
    all_chunks = []
    global_id = 0

    for page in pages:
        page_chunks = chunk_page(page)
        for chunk in page_chunks:
            chunk["chunk_id"] = global_id
            chunk["source_file"] = source_file  # ← matches Chunk model's sourceFile field
            all_chunks.append(chunk)
            global_id += 1

    return all_chunks
