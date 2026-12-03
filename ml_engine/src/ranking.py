"""Local TF-IDF retrieval baseline. Scores are lexical similarity, not hiring odds."""

from __future__ import annotations

import hashlib
import json
import math
import re
import unicodedata
from collections import Counter
from typing import Any

MODEL_VERSION = "tfidf-cosine-v2"
MAX_FEATURES = 20_000
TOKEN_PATTERN = re.compile(
    r"(?i)(?:c\+\+|c#|\.net|node\.js|react\.js|ci/cd|[a-z0-9]+(?:[.+#/-][a-z0-9+#]+)*)"
)
STOP_WORDS = frozenset(
    "a about above after again against all am an and any are as at be because been before being below "
    "between both but by can could did do does doing down during each few for from further had has have "
    "having he her here hers herself him himself his how i if in into is it its itself just me more most "
    "my myself no nor not of off on once only or other our ours ourselves out over own same she should so "
    "some such than that the their theirs them themselves then there these they this those through to too "
    "under until up very was we were what when where which while who whom why will with would you your yours "
    "yourself yourselves".split()
)


def normalize_text(value: str) -> str:
    return " ".join(unicodedata.normalize("NFKC", value).split())


def tokenize(value: str) -> list[str]:
    return [
        token
        for match in TOKEN_PATTERN.findall(normalize_text(value))
        if (token := match.lower()) not in STOP_WORDS
    ]


def features(value: str) -> list[str]:
    words = tokenize(value)
    return words + [f"{left} {right}" for left, right in zip(words, words[1:])]


def tfidf_vector(term_counts: Counter[str], inverse_document_frequency: dict[str, float]) -> dict[str, float]:
    weighted = {
        term: (1.0 + math.log(count)) * inverse_document_frequency[term]
        for term, count in term_counts.items()
        if term in inverse_document_frequency
    }
    norm = math.sqrt(sum(weight * weight for weight in weighted.values()))
    return {term: weight / norm for term, weight in weighted.items()} if norm else {}


def job_text(job: dict[str, Any]) -> str:
    """Use job content/requirements only; exclude employer and location identifiers."""
    fields = [
        job.get("title", ""),
        job.get("description", ""),
        " ".join(job.get("requiredSkills", [])),
        " ".join(job.get("preferredSkills", [])),
    ]
    return normalize_text(" ".join(str(field) for field in fields if field))


def rank(candidate_text: str, jobs: list[dict[str, Any]]) -> dict[str, Any]:
    """Fit IDF on the supplied job corpus, then cosine-rank one candidate query."""
    corpus_docs = [job_text(job) for job in jobs]
    corpus_key = json.dumps(
        sorted(
            ((str(job.get("id", "")), doc) for job, doc in zip(jobs, corpus_docs)),
            key=lambda item: item[0],
        ),
        ensure_ascii=False,
        separators=(",", ":"),
    )
    fingerprint = hashlib.sha256(corpus_key.encode("utf-8")).hexdigest()
    if not jobs:
        return {"modelVersion": MODEL_VERSION, "corpusFingerprint": fingerprint, "status": "no_jobs", "results": []}
    if not tokenize(candidate_text):
        return {"modelVersion": MODEL_VERSION, "corpusFingerprint": fingerprint, "status": "insufficient_text", "results": []}
    tokenized_docs = [features(doc) for doc in corpus_docs]
    if not any(tokenized_docs):
        return {"modelVersion": MODEL_VERSION, "corpusFingerprint": fingerprint, "status": "no_job_text", "results": []}
    total_frequency = Counter(term for doc in tokenized_docs for term in doc)
    vocabulary = {term for term, _ in total_frequency.most_common(MAX_FEATURES)}
    document_frequency = Counter(term for doc in tokenized_docs for term in set(doc) if term in vocabulary)
    document_count = len(tokenized_docs)
    inverse_document_frequency = {
        term: math.log((1 + document_count) / (1 + count)) + 1.0
        for term, count in document_frequency.items()
    }
    job_vectors = [tfidf_vector(Counter(doc), inverse_document_frequency) for doc in tokenized_docs]
    query_vector = tfidf_vector(Counter(features(candidate_text)), inverse_document_frequency)
    if not query_vector:
        return {"modelVersion": MODEL_VERSION, "corpusFingerprint": fingerprint, "status": "no_vocabulary_overlap", "results": []}
    results = []
    for index, job in enumerate(jobs):
        contributions = [(term, query_weight * job_vectors[index].get(term, 0.0)) for term, query_weight in query_vector.items()]
        shared = sorted(((term, score) for term, score in contributions if score > 0), key=lambda item: (-item[1], item[0]))[:5]
        similarity = sum(score for _, score in contributions)
        results.append(
            {
                "jobId": str(job.get("id", "")),
                "similarity": round(min(1.0, max(0.0, similarity)), 6),
                "sharedTerms": [term for term, _ in shared],
            }
        )
    results.sort(key=lambda item: (-item["similarity"], item["jobId"]))
    return {"modelVersion": MODEL_VERSION, "corpusFingerprint": fingerprint, "status": "ok", "results": results}
