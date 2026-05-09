import pdfplumber  
import re
from typing import List, Dict


def clean_text(text: str) -> str:
    # Remove excessive whitespace and newlines
    text = re.sub(r'\n{3,}', '\n\n', text)
    text = re.sub(r'[ \t]+', ' ', text)
    return text.strip()


def parse_pdf(file_path: str) -> List[Dict]:
    """
    Extract text from each page of a PDF.
    Returns a list of dicts: { page_number, text, char_count }
    Skips pages with no usable text (e.g. image-only pages).
    """
    pages = []

    with pdfplumber.open(file_path) as pdf:
        for i, page in enumerate(pdf.pages):
            raw_text = page.extract_text()

            if not raw_text:
                # Image-only page — skip silently
                continue

            cleaned = clean_text(raw_text)

            if len(cleaned) < 30:
                # Too short to be useful (headers, footers, page numbers)
                continue

            pages.append({
                "page_number": i + 1,   # 1-indexed for human readability
                "text": cleaned,
                "char_count": len(cleaned)
            })

    return pages


def get_pdf_metadata(file_path: str) -> Dict:
    """
    Returns basic metadata: page count, total chars, estimated word count.
    Called before chunking to give the pipeline a quick summary.
    """
    with pdfplumber.open(file_path) as pdf:
        total_pages = len(pdf.pages)

    pages = parse_pdf(file_path)
    total_chars = sum(p["char_count"] for p in pages)

    return {
        "total_pages": total_pages,
        "parsed_pages": len(pages),
        "total_chars": total_chars,
        "estimated_words": total_chars // 5
    }