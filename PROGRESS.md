# JobPilot AI 3.0 — Current project status

Updated: 2026-12-02. This is a local demonstration build, not a public production launch.

## Working product areas

- Next.js application with public pages, authentication, candidate dashboard, profile/onboarding, job discovery, profile-fit recommendations, saved jobs, applications, notifications and settings.
- Resume drafting and heuristic ATS checklist; skill-gap roadmap; offline career assistant; interview practice; cover-letter/application tools; job alerts; and admin overview/users/jobs/reports/messages/audit pages.
- Local PGlite development database and fictional sample catalog: 16 sample companies, 44 sample jobs, 123 skills and a demo candidate. This data is not a live vacancy feed.
- Optional local-only Python TF-IDF/cosine retrieval baseline (`tfidf-cosine-v2`) alongside deterministic profile-fit rules. It is not a trained model or hiring-probability estimate.
- Local relevance-evaluation CLI with private JSONL input, provenance manifest and checksum verification. It produces no project-quality result until approved labelled data is supplied.
- Browser notification delivery, external AI, email sending, file upload/storage and scheduled job alert delivery are not connected. Settings discloses relevant limitations.

## Latest verification

- `npm run typecheck` — passed.
- `npm test` — passed, 19 tests across 5 files (including Zod-upgrade and bounded-JSON/CSRF regressions).
- `npm run test:ml` — passed, 11 Python tests.
- `npm run smoke` — passed against the local production preview and loopback NLP service: web home 200, four security headers present, 44 demo jobs returned, NLP v2 available, relevant fixture ranked above unrelated fixture.
- `npm run build` — passed; 66 routes generated.
- `npm audit` — passed with zero vulnerabilities after upgrading Zod to 4.6.7 and Vitest to 5.1.2, and pinning compatible patched PostCSS 8.5.34 and esbuild 0.28.2 versions. The CI workflow now runs the audit on each push and pull request.
- Clean `npm ci` plus `npm audit --audit-level=high` — passed in an isolated temporary directory using the committed lockfile.
- API hardening: JSON request bodies are limited to 256 KiB even when `Content-Length` is absent; account session revocation is owner-scoped and cross-site protected; direct JSON API parsing has been removed in favor of the bounded parser.
- `npx drizzle-kit --version` — passed after the esbuild override.
- Fresh isolated PGlite database check passed. The pre-existing `.pglite` directory was not changed.

## Local preview

- Web: `http://127.0.0.1:3010`
- NLP health: `http://127.0.0.1:8020/health` (loopback only)
- The web preview uses isolated temporary demo data at `%TEMP%\\jobpilot-dev-preview-20261202`.
- The web address is reachable only from this computer; no public deployment or share link is configured.

## Deferred by user direction

- Do not download or install the large model in this continuation. Revisit model selection, licensing, hardware needs and evaluation after the other work is complete.

## Remaining before genuine production launch

- Configure persistent managed PostgreSQL, production secrets, backups and restore checks.
- Connect and verify authorized job listings, email delivery, private resume storage/parsing, external AI (only if desired), monitoring and scheduled alerts.
- Remove fictional seed content from public environments and establish job freshness/expiry controls.
- Complete full browser regression, ownership/security/accessibility/load checks, deployment/rollback and incident procedures.
- Obtain an approved resume-job relevance dataset with independent labels, freeze evaluation splits, and report reproducible results before making quality claims.

No real-world ranking metric or trained-model performance claim is currently available. See `docs/ACCEPTANCE_MATRIX.md`, `docs/TEST_REPORT.md`, `docs/PRODUCTION_READINESS.md`, `docs/MODEL_EVALUATION.md`, `docs/DATASET_SELECTION.md` and `docs/LOCAL_TEST_GUIDE.md` for detail.
