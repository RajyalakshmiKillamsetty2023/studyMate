"""
summarizer.py — Improved summarizer for StudyMate

Problems with the original:
1. extract_questions_from_summary used brittle regex heuristics that produced
   generic, low-quality questions like "What does the document explain about
   the first four words?"
2. Questions were derived only from the summary, not the full chunk context,
   missing important concepts only present in later sections.
3. No variety in question types — all were "What is X?" style.

Fixes:
1. New extract_questions_from_chunks() reads directly from chunks, not summary.
2. Questions are seeded from section headings + key noun phrases for variety.
3. Three distinct question templates: definition, process/mechanism, significance.
4. Fallback to summary-based questions only if chunk extraction fails.
"""

from transformers import pipeline
from typing import List, Dict
import re

MODEL_NAME = "sshleifer/distilbart-cnn-12-6"

summarizer = None


def get_summarizer():
    global summarizer
    if summarizer is None:
        summarizer = pipeline(
            "summarization",
            model=MODEL_NAME,
            device=-1  # CPU only
        )
    return summarizer


def build_summary_input(chunks: List[Dict], max_chars: int = 2000) -> str:
    """
    Use the first N chunks for summarization — they contain intro/abstract.
    Trim to 2000 chars to stay within distilbart's effective window.
    """
    combined = " ".join([c["text"] for c in chunks])
    return combined[:max_chars]


def _extract_key_concepts(chunks: List[Dict], max_concepts: int = 6) -> List[str]:
    """
    Extract candidate concepts for question generation directly from chunks.

    Strategy:
    1. Find short, title-cased lines (likely section headings / key terms)
    2. Extract noun phrases matching "X is/are/refers to Y" patterns
    3. Find bolded or emphasized terms (** or CAPS in text)
    """
    concepts = []
    seen = set()

    # Pattern: "X is Y" / "X are Y" / "X refers to Y"
    definition_pattern = re.compile(
        r'\b([A-Z][a-zA-Z\s\-]{2,30}?)\s+(?:is|are|refers to|means|defined as)\s',
    )
    # Short title-cased phrases (headings / key terms)
    heading_pattern = re.compile(r'^[A-Z][A-Za-z\s\-]{3,40}$')

    for chunk in chunks[:8]:  # focus on first 8 chunks (intro/body)
        text = chunk['text']

        # Find definition-style concepts
        for match in definition_pattern.finditer(text):
            concept = match.group(1).strip()
            key = concept.lower()
            if 2 <= len(concept.split()) <= 5 and key not in seen:
                seen.add(key)
                concepts.append(concept)

        # Find heading-like lines
        for line in text.split('\n'):
            line = line.strip()
            words = line.split()
            if (
                2 <= len(words) <= 6
                and heading_pattern.match(line)
                and not line.endswith(('.', ',', ';', ':', '?', '!'))
                and line.lower() not in seen
            ):
                seen.add(line.lower())
                concepts.append(line)

        if len(concepts) >= max_concepts:
            break

    return concepts[:max_concepts]


def _build_questions_from_concepts(concepts: List[str]) -> List[str]:
    """
    Turn extracted concepts into three distinct question types:
    - Definition: "What is X and why is it important?"
    - Process: "How does X work?"
    - Significance: "What are the key characteristics of X?"

    Rotates through templates for variety.
    """
    templates = [
        lambda c: f"What is {c} and why is it important?",
        lambda c: f"How does {c} work?",
        lambda c: f"What are the key characteristics of {c}?",
        lambda c: f"What role does {c} play in this topic?",
        lambda c: f"Can you explain {c} in simple terms?",
    ]

    questions = []
    for i, concept in enumerate(concepts[:5]):
        template = templates[i % len(templates)]
        questions.append(template(concept))

    return questions[:3]


def extract_questions_from_summary(summary: str) -> List[str]:
    """
    Fallback: derive questions from summary when chunk extraction yields nothing.
    Improved vs original — uses sentence-level topic identification.
    """
    sentences = [
        s.strip() for s in re.split(r'(?<=[.!?])\s+', summary)
        if len(s.strip()) > 25
    ]

    questions = []
    for sentence in sentences[:5]:
        # "X is/are Y" → "What is X?"
        m = re.match(
            r'^([A-Z][a-zA-Z\s\-]{2,30}?)\s+(?:is|are|was|were|refers to|means)\s',
            sentence
        )
        if m:
            subject = m.group(1).strip().rstrip(',')
            if 1 <= len(subject.split()) <= 5:
                questions.append(f"What is {subject} and how is it relevant here?")
                if len(questions) == 3:
                    break
                continue

        # "X can/may/will Y" → "How does X Y?"
        m = re.match(
            r'^([A-Z][a-zA-Z\s\-]{2,25}?)\s+(?:can|may|will|could|should)\s+(.+?)[\.,]',
            sentence
        )
        if m:
            subject = m.group(1).strip()
            verb_phrase = m.group(2).strip()
            if 1 <= len(subject.split()) <= 4:
                questions.append(f"How does {subject} {verb_phrase}?")
                if len(questions) == 3:
                    break
                continue

        # Generic fallback using first meaningful noun phrase
        words = sentence.split()
        if len(words) >= 4:
            noun_phrase = ' '.join(words[:4]).rstrip('.,;:')
            questions.append(f"What does this document say about {noun_phrase.lower()}?")
            if len(questions) == 3:
                break

    # Hard fallbacks
    fallback = [
        "What is the main topic of this document?",
        "What are the key concepts explained in this material?",
        "What conclusions or findings does this document present?",
    ]
    while len(questions) < 3:
        questions.append(fallback[len(questions)])

    return questions[:3]


def summarize_document(chunks: List[Dict]) -> Dict:
    """
    Generates:
    - summary: 3-5 sentence overview (distilbart)
    - suggested_questions: 3 study questions seeded from actual document concepts

    Returns dict with both keys.
    """
    pipe = get_summarizer()
    input_text = build_summary_input(chunks)

    summary_output = pipe(
        input_text,
        max_length=130,
        min_length=50,
        do_sample=False,
    )
    summary = summary_output[0]["summary_text"]

    # Try concept-based questions first (better quality)
    concepts = _extract_key_concepts(chunks)
    if concepts:
        suggested_questions = _build_questions_from_concepts(concepts)
    else:
        # Fall back to summary-based extraction
        suggested_questions = extract_questions_from_summary(summary)

    return {
        "summary": summary,
        "suggested_questions": suggested_questions,
    }