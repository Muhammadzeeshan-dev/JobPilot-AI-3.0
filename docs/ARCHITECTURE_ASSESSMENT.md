# Architecture assessment

## Current system

JobPilot is a single Next.js App Router application. Server-rendered pages and client components share domain helpers under `src/lib`; route handlers under `src/app/api` expose JSON operations. Drizzle maps the schema in `src/lib/db/schema.ts` to PostgreSQL. `src/lib/db/index.ts` selects Neon HTTP when `DATABASE_URL` exists and otherwise uses persistent PGlite. Startup applies migrations and runs idempotent bootstrap/seed behavior. Authentication uses application-managed password hashes, cookie-backed sessions, and per-route role checks.

## Current intelligence boundary

`computeMatch` is an explainable, deterministic rubric (skills 50, experience 20, education 10, Pakistan eligibility 15, preferences 5). Separately, the integrated loopback service in `ml_engine/src/ranking.py` uses TF-IDF and cosine similarity to rank job text. It has no relevance-labelled training/evaluation data and its scores are not calibrated hiring probabilities. `analyzeResume` remains a deterministic checklist/keyword heuristic. Skill-gap tasks derive from the current fictional job catalogue. `offlineReply` selects canned assistant text.

## Recommended target architecture

1. Keep auth, user-owned data, product pages and existing PostgreSQL schema in Next.js.
2. Add a separate, optional Python `ml_engine` package/service for deterministic document extraction, normalization, skill extraction, TF-IDF vectors, cosine ranking, evaluation, and reproducible artifacts. Keep its dependencies separate from web dependencies.
3. Define typed request/response schemas and a model/version identifier at the boundary. Fail clearly when the model is unavailable; retain the current heuristic as an explicitly labeled fallback only when the user can see which mode was used.
4. Do not send resumes to a third-party provider by default. Keep processing local unless the user explicitly opts into a configured provider.
5. Separate eligibility as a hard constraint from relevance ranking; retain dated evidence and source provenance for eligibility.
6. Use managed PostgreSQL for production and object storage with private, short-lived access for any future uploaded resumes.
7. Keep dataset snapshots and private resumes out of Git. Store manifests/checksums and obtain the data through documented authorized steps.

## Integration contract to define before implementation

- Request: normalized candidate resume/profile text, active job text/requirements, user preferences, and requested model version.
- Response: ranked job IDs; lexical similarity (0–1); skill coverage and exact matched/missing skills; data availability; model/version and processing mode; human-readable reasons. Do not name this a hiring probability.
- Errors: unsupported/empty input, unavailable artifact/service, invalid schema, timeout, and model version mismatch.
- Privacy: omit direct identifiers from ML payloads unless required; do not persist raw uploaded documents in logs.
- Compatibility: current deterministic match can continue to provide non-ML facets while text relevance comes from the retrieval baseline. Its existing weights must be clearly labeled unvalidated until calibrated on a suitable reviewed set.

## Constraints and risks

- Python 3.14.7 is installed, but scikit-learn/pandas and document parsers were absent at audit time. Confirm dependency wheel/runtime compatibility before choosing deployable versions.
- Current jobs are demo examples. Their descriptions are not a reliable training corpus.
- No user relevance labels exist. Offline ranking metrics would be misleading until a documented relevance set is reviewed.
- Local PGlite is useful for development, not for multi-instance production persistence.
