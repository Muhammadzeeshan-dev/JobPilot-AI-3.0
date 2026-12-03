# Relevance evaluation input format

The evaluation harness accepts locally stored JSONL and a provenance manifest. No labelled resume data is included in the repository. Obtain permission, review terms and privacy constraints, remove direct identifiers, define the relevance rubric, and freeze the split before preparing an evaluation file.

## One JSON object per query

```json
{
  "query_id": "anonymous-query-001",
  "split": "test",
  "candidate_text": "...approved and de-identified candidate text...",
  "jobs": [
    {
      "id": "job-001",
      "title": "...",
      "description": "...",
      "requiredSkills": ["..."],
      "preferredSkills": ["..."],
      "relevance": 3
    }
  ]
}
```

`split` is `train`, `dev` or `test`; only `test` queries contribute to reported metrics. Each query must have unique job IDs, relevance judgements for every job in its candidate pool, and at least one positive judgement. Relevance is an integer from 0 (not relevant) to 3 (highly relevant). Use one stable anonymized query ID per candidate and do not repeat a candidate across splits. `candidate_text` must not contain names, emails, phone numbers, addresses or other direct identifiers.

The adjacent JSON manifest must contain non-empty strings for `schema_version` (`1.0`), `dataset_source`, `dataset_version`, `license`, `split_method` and `data_sha256`. The harness verifies the raw JSONL SHA-256 against this manifest. The `license` field is provenance documentation only; the script cannot determine whether a source's terms permit the experiment.

## Run

```powershell
python -m ml_engine.src.evaluate --input <private-file.jsonl> --manifest <private-manifest.json> --k 5
```

The report includes the model version, K, test-query count, macro-averaged Precision@K, Recall@K, MAP@K and nDCG@K, plus manifest provenance and digest. Precision@K uses K as its denominator; MAP@K divides by `min(number of relevant jobs, K)`. Query IDs and candidate text are not printed. Store data and reports in approved private storage; never add resume text or labels to this repository or public logs.

The synthetic evaluator unit tests only validate formulas and input safeguards. They are not a JobPilot relevance experiment. Until a suitable approved dataset and independent labels are available, there are no project ranking-quality metrics to report.
