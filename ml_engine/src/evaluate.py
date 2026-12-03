"""Evaluate the lexical ranker on manually labelled, licensed JSONL data.

This module deliberately contains no bundled relevance labels. Reports include only
aggregate metrics and a raw-file digest; candidate text and query identifiers are
never printed or written by this command.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import math
from pathlib import Path
from typing import Any

from .ranking import MODEL_VERSION, rank

SCHEMA_VERSION = "1.0"


def ranking_metrics(ranked_ids: list[str], relevances: dict[str, int], k: int) -> dict[str, float]:
    """Compute fixed-K precision, recall, MAP and graded nDCG for one query."""
    if k < 1:
        raise ValueError("k must be a positive integer")
    relevant_total = sum(1 for value in relevances.values() if value > 0)
    if relevant_total == 0:
        raise ValueError("Each evaluated query must contain at least one relevant job")

    top = ranked_ids[:k]
    hits = 0
    average_precision_sum = 0.0
    dcg = 0.0
    for position, job_id in enumerate(top, start=1):
        relevance = relevances.get(job_id, 0)
        if relevance > 0:
            hits += 1
            average_precision_sum += hits / position
        dcg += (2**relevance - 1) / math.log2(position + 1)

    ideal = sorted(relevances.values(), reverse=True)[:k]
    idcg = sum((2**relevance - 1) / math.log2(position + 1) for position, relevance in enumerate(ideal, start=1))
    return {
        f"precision@{k}": hits / k,
        f"recall@{k}": hits / relevant_total,
        f"map@{k}": average_precision_sum / min(relevant_total, k),
        f"ndcg@{k}": dcg / idcg if idcg else 0.0,
    }


def _validate_example(example: Any, line_number: int) -> dict[str, Any]:
    prefix = f"JSONL line {line_number}"
    if not isinstance(example, dict):
        raise ValueError(f"{prefix}: expected an object")
    if not isinstance(example.get("query_id"), str) or not example["query_id"].strip():
        raise ValueError(f"{prefix}: query_id must be a non-empty string")
    if example.get("split") not in {"train", "dev", "test"}:
        raise ValueError(f"{prefix}: split must be train, dev or test")
    if not isinstance(example.get("candidate_text"), str):
        raise ValueError(f"{prefix}: candidate_text must be a string")
    jobs = example.get("jobs")
    if not isinstance(jobs, list) or not jobs:
        raise ValueError(f"{prefix}: jobs must be a non-empty list")

    seen_ids: set[str] = set()
    for job in jobs:
        if not isinstance(job, dict) or not isinstance(job.get("id"), str) or not job["id"]:
            raise ValueError(f"{prefix}: each job needs a non-empty string id")
        if job["id"] in seen_ids:
            raise ValueError(f"{prefix}: duplicate job id {job['id']!r}")
        seen_ids.add(job["id"])
        relevance = job.get("relevance")
        if isinstance(relevance, bool) or not isinstance(relevance, int) or not 0 <= relevance <= 3:
            raise ValueError(f"{prefix}: relevance must be an integer from 0 to 3")
        for field in ("title", "description"):
            if field in job and not isinstance(job[field], str):
                raise ValueError(f"{prefix}: job {field} must be a string")
        for field in ("requiredSkills", "preferredSkills"):
            if field in job and (not isinstance(job[field], list) or not all(isinstance(item, str) for item in job[field])):
                raise ValueError(f"{prefix}: {field} must be a list of strings")

    return example


def evaluate_examples(examples: list[dict[str, Any]], k: int = 5) -> dict[str, Any]:
    """Macro-average test-split ranking metrics without returning example content."""
    if k < 1:
        raise ValueError("k must be a positive integer")
    seen_queries: set[str] = set()
    per_query: list[dict[str, float]] = []
    for line_number, raw in enumerate(examples, start=1):
        example = _validate_example(raw, line_number)
        query_id = example["query_id"]
        if query_id in seen_queries:
            raise ValueError(f"Duplicate query_id {query_id!r}")
        seen_queries.add(query_id)
        if example["split"] != "test":
            continue

        relevances = {job["id"]: job["relevance"] for job in example["jobs"]}
        result = rank(example["candidate_text"], example["jobs"])
        ranked_ids = [row["jobId"] for row in result["results"]] if result["status"] == "ok" else []
        per_query.append(ranking_metrics(ranked_ids, relevances, k))

    if not per_query:
        raise ValueError("No test-split queries were found")
    keys = per_query[0].keys()
    return {
        "modelVersion": MODEL_VERSION,
        "k": k,
        "testQueries": len(per_query),
        "metrics": {key: round(sum(row[key] for row in per_query) / len(per_query), 6) for key in keys},
    }


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    try:
        with path.open("rb") as source:
            for chunk in iter(lambda: source.read(1024 * 1024), b""):
                digest.update(chunk)
    except OSError as error:
        raise ValueError("Could not read the evaluation dataset") from error
    return digest.hexdigest()


def load_manifest(path: Path, data_sha256: str) -> dict[str, str]:
    try:
        manifest = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as error:
        raise ValueError("Could not read the dataset manifest") from error
    required = ("schema_version", "dataset_source", "dataset_version", "license", "split_method", "data_sha256")
    if not isinstance(manifest, dict) or any(not isinstance(manifest.get(key), str) or not manifest[key].strip() for key in required):
        raise ValueError(f"Manifest must contain non-empty string fields: {', '.join(required)}")
    if manifest["schema_version"] != SCHEMA_VERSION:
        raise ValueError(f"Unsupported schema_version; expected {SCHEMA_VERSION}")
    if manifest["data_sha256"].lower() != data_sha256:
        raise ValueError("Dataset SHA-256 does not match the manifest")
    return manifest


def read_jsonl(path: Path) -> list[dict[str, Any]]:
    examples = []
    try:
        with path.open("r", encoding="utf-8") as source:
            for line_number, line in enumerate(source, start=1):
                if not line.strip():
                    continue
                try:
                    examples.append(_validate_example(json.loads(line), line_number))
                except json.JSONDecodeError as error:
                    raise ValueError(f"JSONL line {line_number}: invalid JSON") from error
    except OSError as error:
        raise ValueError("Could not read the evaluation dataset") from error
    return examples


def main() -> None:
    parser = argparse.ArgumentParser(description="Evaluate TF-IDF ranking on an approved labelled JSONL test set.")
    parser.add_argument("--input", required=True, type=Path, help="Local labelled JSONL file")
    parser.add_argument("--manifest", required=True, type=Path, help="Local provenance and checksum JSON")
    parser.add_argument("--k", type=int, default=5, help="Ranking cutoff; default 5")
    args = parser.parse_args()
    try:
        data_sha256 = sha256_file(args.input)
        manifest = load_manifest(args.manifest, data_sha256)
        report = evaluate_examples(read_jsonl(args.input), args.k)
    except ValueError as error:
        parser.error(str(error))
    report["dataset"] = {
        "source": manifest["dataset_source"],
        "version": manifest["dataset_version"],
        "license": manifest["license"],
        "sha256": data_sha256,
        "splitMethod": manifest["split_method"],
    }
    print(json.dumps(report, indent=2, sort_keys=True))


if __name__ == "__main__":
    main()
