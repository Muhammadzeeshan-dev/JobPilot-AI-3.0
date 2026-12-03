# Model evaluation plan and current evidence

## Current evaluation state

There is no authorized, locally inspected resume-job relevance dataset. No Precision@K, Recall@K, MAP, nDCG, accuracy, F1, or performance improvement is claimed for JobPilot. The existing 44 demo jobs are fictional and have no human relevance labels. A standard-library evaluation harness now exists in `ml_engine/src/evaluate.py`; it has not been run on project relevance data because none is available.

The Python tests check implementation and metric-formula properties only: technical-token preservation, known relevant-vs-unrelated ranking order on a tiny hand-authored smoke fixture, explicit empty/unknown-vocabulary handling, deterministic corpus fingerprinting, fixed-K metric formulas and manifest checksum enforcement. These tests do not estimate real-world recommendation quality. See `docs/EVALUATION_DATA_FORMAT.md` for the private input format and CLI.

## Evaluation required for a quality claim

1. Obtain an approved, provenance-documented set of resume/job pairs with independent relevance judgments or temporal application outcomes.
2. Define a relevance rubric before modeling; do not treat applications as a perfect measure of relevance.
3. Deduplicate and group by source/person/job as needed; split chronologically or by group to avoid leakage.
4. For the current unsupervised baseline, fit vocabulary/IDF only on each query's candidate job pool as the deployed retriever does; never use relevance labels to build that pool. Keep final test judgements hidden during any model or rubric choices.
5. Compare a simple baseline with TF-IDF; only compare semantic models on the same split.
6. Report Precision@K, Recall@K, nDCG@K or ranking correlation as appropriate; include per-domain analysis, confidence/limitations, and error review.
7. Audit for misleading lexical overlaps, source bias, privacy leakage, and adverse effects before product release.

## Reproducibility fields to capture

Record dataset source/version/checksum, access license, preprocessing version, exact split IDs, Python and dependency versions, model configuration, random seeds (if supervised training is later used), corpus fingerprint, metric definitions, and results. Keep raw resume text out of public logs/artifacts.
