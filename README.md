# JobPilot AI 3.0

JobPilot is a Next.js career platform for Pakistan-focused job discovery, profile-based recommendations, application tracking, resume drafting and career preparation. The built-in job catalog is demo data with fictional employers; it is not a live vacancy source.

## Run the web app

```powershell
npm install
npm run dev -- --hostname 127.0.0.1 --port 3010
```

By default the app uses local PGlite. For a clean demo database, set `PGLITE_DIR` to a new local folder before starting. Preserve any existing `.pglite` data; do not delete it to fix an initialization error. For production use a persistent managed Postgres database through `DATABASE_URL` and apply migrations after reviewing the target.

The bootstrap seeds clearly labelled fictional sample companies/jobs on an empty database, including production so a fresh deploy shows jobs (opt out with `SEED_SAMPLE_DATA=false`); development also seeds a demo candidate. Demo credentials are shown on the development login page only. Do not use demo defaults for a public deployment.

## Local NLP retrieval (optional)

The app includes a separate loopback-only TF-IDF/cosine retrieval baseline. See [ml_engine/README.md](ml_engine/README.md) for how to run the no-extra-dependency Python engine alongside Next.js. It returns lexical text similarity separately from deterministic profile-fit rules. Similarity is not a hiring probability. Without the local Python engine, rule-based recommendations continue.

## Checks

```powershell
npm run typecheck
npm audit --audit-level=high
npm test
npm run test:ml
npm run smoke
npm run build
```

Python retrieval and evaluator tests:

```powershell
python -m unittest discover -s ml_engine/tests -v
```

For the master brief cross-check, detailed test evidence, current status, and launch gaps, see [docs/ACCEPTANCE_MATRIX.md](docs/ACCEPTANCE_MATRIX.md), [docs/TEST_REPORT.md](docs/TEST_REPORT.md), [PROGRESS.md](PROGRESS.md), and [docs/PRODUCTION_READINESS.md](docs/PRODUCTION_READINESS.md). The current local preview is not a public deployment.

## Academic-data status

No external dataset has been inspected or used to claim model accuracy. The currently reviewed CareerCorpus source is a candidate for resume category classification only; its download was unavailable during review and it is not a resume-job relevance dataset. See `docs/DATASET_SELECTION.md`, `docs/MODEL_EVALUATION.md` and `docs/EXPERIMENT_RESULTS.md` before using any metric or data claim.

## Configuration

See `.env.example`. Keep secrets and Kaggle tokens in local environment files outside source control. Never commit private resumes, downloaded raw datasets, or model credentials.
