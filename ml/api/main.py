"""
ml/api/main.py — StudyMate FastAPI ML Service

Endpoints:
  GET  /health          — keep-alive ping from Express (every 10 min)
  POST /process         — full PDF pipeline: parse → chunk → embed → index → summarize → topics
  POST /query           — FAISS semantic search for a question
  POST /page-chunks     — NEXT-3: return all chunks for a specific page number
  DELETE /index         — clean up FAISS index when chat is deleted
"""

import os
import tempfile
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional

from services.pdf_parser import parse_pdf
from services.chunker import chunk_document
from services.embedder import embed_chunks, embed_query, get_model as get_embedder
from services.retriever import build_index, search_index, delete_index
from services.summarizer import summarize_document
from services.topic_extractor import extract_topics

app = FastAPI(title="StudyMate ML Service")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# ─── Health check ─────────────────────────────────────────────────────────────
@app.get("/health")
def health():
    return {"status": "ok"}


# ─── POST /process ────────────────────────────────────────────────────────────
@app.post("/process")
async def process_pdf(
    file: UploadFile = File(...),
    chat_id: str = Form(...),
):
    """
    Full ML pipeline for a PDF upload.
    1. Save uploaded file to /tmp
    2. Parse pages with pdfplumber
    3. Chunk text with overlap
    4. Embed chunks with SentenceTransformers
    5. Build FAISS index and persist to /tmp/studymate_indexes/{chat_id}/
    6. Summarize (distilbart) + extract topics (KeyBERT)
    7. Return { chunk_count, summary, topics, suggested_questions }

    Note: chunks array is NOT returned — FAISS on /tmp is the sole store.
    Express never receives raw chunks (BUG-3 fix reference).
    """
    # Save upload to a temp file
    suffix = os.path.splitext(file.filename)[1] or ".pdf"
    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
        content = await file.read()
        tmp.write(content)
        tmp_path = tmp.name

    try:
        # 1. Parse
        pages = parse_pdf(tmp_path)
        if not pages:
            raise HTTPException(status_code=422, detail="Could not extract text from PDF. It may be image-only.")

        # 2. Chunk
        chunks = chunk_document(pages, source_file=file.filename)
        if not chunks:
            raise HTTPException(status_code=422, detail="No usable text chunks found in PDF.")

        # 3. Embed (loads model once, reused for topic extraction)
        embedder_model = get_embedder()
        chunks = embed_chunks(chunks)

        # 4. Build FAISS index
        build_index(chunks, chat_id)

        # 5. Summarize
        summary_result = summarize_document(chunks)

        # 6. Extract topics — pass embedder_model to avoid reloading
        topics = extract_topics(chunks, top_n=6, embedder_model=embedder_model)

        return {
            "chunk_count": len(chunks),
            "summary": summary_result["summary"],
            "suggested_questions": summary_result["suggested_questions"],
            "topics": topics,
        }

    finally:
        if os.path.exists(tmp_path):
            os.remove(tmp_path)


# ─── POST /query ──────────────────────────────────────────────────────────────
class QueryRequest(BaseModel):
    chat_id: str
    question: str
    top_k: int = 5


@app.post("/query")
def query(req: QueryRequest):
    """
    Semantic search: embed question → FAISS search → return top_k chunks.
    Raises 404 if index not found (HF Spaces restarted / index evicted).
    """
    try:
        query_embedding = embed_query(req.question)
        chunks = search_index(query_embedding, req.chat_id, top_k=req.top_k)
        return {"chunks": chunks}
    except FileNotFoundError as e:
        raise HTTPException(status_code=404, detail=str(e))


# ─── POST /page-chunks — NEXT-3 ───────────────────────────────────────────────
class PageChunksRequest(BaseModel):
    chat_id: str
    page_number: int


@app.post("/page-chunks")
def page_chunks(req: PageChunksRequest):
    """
    Returns all chunks belonging to a specific page number.
    Used by the SourcePageModal to show raw page content when user
    clicks a source chip.
    Raises 404 if index not found.
    """
    import pickle
    from services.retriever import get_chunks_path

    chunks_path = get_chunks_path(req.chat_id)
    if not os.path.exists(chunks_path):
        raise HTTPException(
            status_code=404,
            detail=f"No index found for chat {req.chat_id}. PDF may need re-uploading."
        )

    with open(chunks_path, "rb") as f:
        all_chunks = pickle.load(f)

    page_chunks_list = [
        c for c in all_chunks
        if c.get("page_number") == req.page_number
    ]

    return {
        "page_number": req.page_number,
        "chunks": page_chunks_list,
        "total_chunks": len(page_chunks_list),
    }


# ─── DELETE /index ────────────────────────────────────────────────────────────
class DeleteIndexRequest(BaseModel):
    chat_id: str


@app.delete("/index")
def remove_index(req: DeleteIndexRequest):
    """
    Called by Express chatController.deleteChat() to clean up FAISS files.
    Non-fatal if index already evicted.
    """
    try:
        delete_index(req.chat_id)
    except Exception:
        pass  # already gone — that's fine
    return {"deleted": True, "chat_id": req.chat_id}