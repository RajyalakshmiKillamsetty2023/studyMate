"""
topic_extractor.py — Improved topic extraction for StudyMate

Problems with the original:
1. KeyBERT on raw chunk text returns low-level n-grams like "students learn",
   "figure shows", "table 2" — noise from PDF boilerplate.
2. Topics were all-lowercase raw keyphrases — looked messy in the UI.
3. No deduplication of near-duplicate topics.
4. 8 topics was too many — 5-6 clean ones are better.

Fixes:
1. Pre-filter boilerplate sentences before passing to KeyBERT.
2. Post-process: title-case, deduplicate by stem overlap, filter junk patterns.
3. Fall back to section headings extracted from the PDF when KeyBERT quality is low.
4. Cap at 6 topics.
"""

import re
from keybert import KeyBERT
from typing import List, Dict

# ── Boilerplate patterns to strip before topic extraction ────────────────────
_BOILERPLATE = re.compile(
    r'\b(figure|table|equation|section|chapter|page|et al|ibid|see also|'
    r'above|below|following|note that|example|exercise|problem|solution|'
    r'refer to|shown in|given in|defined as|as follows|we can|we have|'
    r'it is|this is|there is|there are|can be|may be|will be)\b',
    re.IGNORECASE,
)

# ── Junk topic patterns (too generic to be useful) ───────────────────────────
_JUNK = re.compile(
    r'^(the |a |an |and |or |of |in |to |for |with |this |these |those |'
    r'such |each |all |both |some |many |more |most |other |also |thus |'
    r'hence |since |given |using |used |based |study|studies|result|results|'
    r'method|methods|approach|data|value|values|number|numbers|different|'
    r'various|several|include|includes|including|provide|provides|consider|'
    r'analysis|example|examples|paper|document|text|figure|table|chapter|'
    r'section|page|shows|shown|found|use|uses|make|makes|two|three|first|'
    r'second|third|new|high|low|large|small|good|best|important|main|key)',
    re.IGNORECASE,
)

kw_model = None


def get_model(embedder_model=None) -> KeyBERT:
    global kw_model
    if kw_model is None:
        if embedder_model is not None:
            kw_model = KeyBERT(model=embedder_model)
        else:
            kw_model = KeyBERT()
    return kw_model


def _clean_text_for_topics(chunks: List[Dict]) -> str:
    """
    Combine chunk texts, remove boilerplate-heavy sentences,
    and trim to a safe length for KeyBERT.
    """
    sentences = []
    for chunk in chunks:
        for sentence in re.split(r'(?<=[.!?])\s+', chunk['text']):
            s = sentence.strip()
            # Keep sentences that are substantive (not boilerplate-dominated)
            if len(s) < 20:
                continue
            boilerplate_words = len(_BOILERPLATE.findall(s))
            total_words = len(s.split())
            if boilerplate_words / max(total_words, 1) < 0.4:  # < 40% boilerplate
                sentences.append(s)

    combined = ' '.join(sentences)
    # Trim to 8000 chars — enough signal, fast enough for CPU
    return combined[:8000]


def _extract_headings(chunks: List[Dict]) -> List[str]:
    """
    Heuristic: lines that are short (< 8 words), title-cased, and not ending
    with punctuation are likely section headings — high-quality topic seeds.
    """
    heading_pattern = re.compile(r'^[A-Z][A-Za-z\s\-:]{3,50}$')
    headings = []
    seen = set()

    for chunk in chunks:
        for line in chunk['text'].split('\n'):
            line = line.strip()
            words = line.split()
            if (
                2 <= len(words) <= 7
                and heading_pattern.match(line)
                and not line.endswith(('.', ',', ';', ':', '?', '!'))
                and line.lower() not in seen
            ):
                seen.add(line.lower())
                headings.append(line)

    return headings[:4]  # max 4 headings as seeds


def _to_title_case(phrase: str) -> str:
    """Title-case a keyphrase, preserving known acronyms."""
    stop_words = {'a', 'an', 'the', 'and', 'or', 'but', 'in', 'on', 'at',
                  'to', 'for', 'of', 'with', 'by', 'from', 'as', 'is', 'was'}
    words = phrase.split()
    result = []
    for i, word in enumerate(words):
        if word.upper() == word and len(word) > 1:
            result.append(word)  # preserve acronyms: DNA, CPU, AI
        elif i == 0 or word.lower() not in stop_words:
            result.append(word.capitalize())
        else:
            result.append(word.lower())
    return ' '.join(result)


def _deduplicate(topics: List[str]) -> List[str]:
    """
    Remove near-duplicates: if one topic is a substring of another,
    keep the more specific (longer) one.
    """
    topics_lower = [t.lower() for t in topics]
    keep = []
    for i, t in enumerate(topics):
        dominated = False
        for j, other in enumerate(topics_lower):
            if i != j and topics_lower[i] in other:
                # t is a substring of another topic — other is more specific
                dominated = True
                break
        if not dominated:
            keep.append(t)
    return keep


def _is_junk(phrase: str) -> bool:
    words = phrase.strip().split()
    if len(words) < 1:
        return True
    # Single generic words
    if len(words) == 1 and len(phrase) < 5:
        return True
    # Starts with a junk pattern
    if _JUNK.match(phrase.strip()):
        return True
    # Contains digits only (page numbers, equations)
    if re.match(r'^[\d\s\.\-]+$', phrase):
        return True
    return False


def extract_topics(
    chunks: List[Dict],
    top_n: int = 6,
    embedder_model=None
) -> List[str]:
    """
    Extracts up to top_n clean, meaningful topic labels from document chunks.

    Pipeline:
    1. Clean text — remove boilerplate sentences
    2. Extract headings as high-quality seeds
    3. Run KeyBERT with MMR diversity on cleaned text
    4. Post-process: title-case, filter junk, deduplicate
    5. Merge headings + KeyBERT results, cap at top_n
    """
    model = get_model(embedder_model)
    cleaned_text = _clean_text_for_topics(chunks)

    if len(cleaned_text) < 100:
        # Document too short or all boilerplate — return empty
        return []

    # KeyBERT extraction — ask for more than we need so filtering has room
    raw_keywords = model.extract_keywords(
        cleaned_text,
        keyphrase_ngram_range=(1, 3),   # up to trigrams for richer topics
        stop_words='english',
        use_mmr=True,
        diversity=0.6,                  # higher diversity = more varied topics
        top_n=top_n * 2,                # extract 2× to survive filtering
    )

    # Convert to title-cased strings and filter junk
    kb_topics = []
    for phrase, score in raw_keywords:
        phrase = phrase.strip()
        if not _is_junk(phrase) and score > 0.15:  # min relevance threshold
            kb_topics.append(_to_title_case(phrase))

    # Extract section headings as high-confidence seeds
    headings = [_to_title_case(h) for h in _extract_headings(chunks)]

    # Merge: headings first (high quality), then KeyBERT
    merged = []
    seen_lower = set()
    for topic in headings + kb_topics:
        key = topic.lower()
        if key not in seen_lower:
            seen_lower.add(key)
            merged.append(topic)

    # Deduplicate near-duplicates
    deduped = _deduplicate(merged)

    return deduped[:top_n]