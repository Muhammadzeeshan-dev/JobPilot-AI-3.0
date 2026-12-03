# Risk register

| ID | Risk | Likelihood / impact | Mitigation / status |
|---|---|---|---|
| R1 | Current percentage match is mistaken for learned model output or probability | High / High | Label current rubric as deterministic heuristic; separate any future TF-IDF relevance and report its model version. |
| R2 | Fictional seed jobs are mistaken for live vacancies | High / High | Clearly label sample listings; add provenance, verification date and source licensing before live launch. |
| R3 | Dataset license/access is not established | High / High | Do not download/re-distribute until official dataset page and license are verified; document manual acquisition if authenticated. |
| R4 | No relevance labels means performance claims cannot be defended | High / High | Find a suitable licensed labeled corpus or create a small reviewer-documented gold set; no fabricated metrics. |
| R5 | Resume PII leaks through dataset, logs, AI or public storage | Medium / Critical | No upload pipeline today. Before adding it, minimize/strip identifiers, obtain consent, use private storage, retention/deletion rules, and avoid raw text logging. |
| R6 | Production PGlite filesystem state is ephemeral/non-shared | High / High | Use managed PostgreSQL and migration/backup/restore validation in production. |
| R7 | External email, AI, storage and scheduler behavior is unconfigured | High / High | Keep fallback behavior explicit; configure/test approved providers and workers in staging. |
| R8 | Hand-set matching weights produce misleading/unfair ranking | High / High | Keep rationale visible, analyze counterexamples/fairness, calibrate only on relevant reviewed data, and keep eligibility constraints separate. |
| R9 | API route misses cross-site protection, ownership checks, or admin guards | Medium / High | Source pattern review is positive but incomplete; build route matrix and integration tests, then security review. |
| R10 | Dependency/runtime drift (Node 26, Python 3.14) breaks build or ML wheels | Medium / Medium | Pin supported runtimes/dependencies and reproduce setup in clean environments. |
| R11 | No Git history/status makes existing-change attribution impossible | High / Medium | Preserve files, do not reset/commit; note checkout is not a Git repository and request/restore a tracked origin when available. |
| R12 | Existing `.pglite` may contain data and has previously failed initialization | Medium / High | Left untouched; use isolated disposable DB for tests, investigate via copy/backup before any repair. |
| R13 | Current 12 unit tests miss auth/database/API/UI journeys | High / High | Add integration and browser E2E suites; report smoke tests separately from automated coverage. |
| R14 | Low accessibility/mobile coverage | Medium / Medium | Perform keyboard, screen-reader semantic, viewport and contrast checks before release. |
