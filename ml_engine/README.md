# JobPilot local ML engine

This package supplies a real, deterministic lexical-retrieval baseline using TF-IDF and cosine similarity, implemented with Python's standard library. It runs locally and keeps candidate text out of logs. It is not a supervised resume-job match model, not a hiring-probability estimate, and has no measured job relevance quality yet.

## Install and run

From the repository root on Windows PowerShell:

```powershell
$env:JOBPILOT_ML_ENGINE_URL = "http://127.0.0.1:8020"
python ml_engine/src/server.py
```

In a second PowerShell window, start the web application with the same engine URL and normal database configuration:

```powershell
$env:JOBPILOT_ML_ENGINE_URL = "http://127.0.0.1:8020"
npm run dev -- --hostname 127.0.0.1 --port 3010
```

The ML HTTP adapter refuses to bind to non-loopback interfaces. Do not expose port 8020 publicly. The Next server sends only profile text fields and job title/description/skill requirements to the local adapter; names, emails, phone numbers, company names, and locations are excluded. No external AI provider is called.

The vectorizer is fitted on the current job-corpus descriptions for each ranking request. `corpusFingerprint` and model version make the configuration/input set identifiable. No resume text is written to an artifact or request log. When no engine is configured or the local engine is unavailable, the existing rule-based profile fit remains available and the UI does not pretend TF-IDF ran.

## Check

```powershell
python -m unittest discover -s ml_engine/tests -v
Invoke-RestMethod http://127.0.0.1:8020/health
```

## Reproducible relevance evaluation

An evaluator is available at `python -m ml_engine.src.evaluate`. It requires a locally approved JSONL set of anonymous candidate/job relevance judgements and a checksum/provenance manifest. No dataset is bundled, and no ranking-quality metric is currently claimed. See [the evaluation input format](../docs/EVALUATION_DATA_FORMAT.md).

## Relevance and data limits

JobPilot's current local catalog has fictional sample jobs. The integration demonstrates the retrieval path; it does not establish quality on real jobs. A licensed, reviewed resume-job relevance dataset and held-out labels are required before reporting ranking metrics. The currently reviewed CareerCorpus candidate is for resume category labels, not resume-job relevance, and its source download is not yet available in this working environment.
