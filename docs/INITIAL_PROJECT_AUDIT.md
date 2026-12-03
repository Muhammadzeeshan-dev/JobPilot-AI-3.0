# Initial project audit

**Audit date:** 2026-12-02  
**Scope:** Existing checkout at `D:\JobPoilet3.0`, source/configuration review, current local app smoke test, and baseline checks.  
**Verdict:** The product shell and many candidate workflows work locally. The requested NLP/ML academic system does not yet exist. Do not describe the current match score or ATS report as a trained model result.

## Repository and stack

- Next.js 15.5.29 App Router, React 19.1.1, TypeScript 5.9.3, Tailwind CSS 4.3.5.
- UI, API route handlers, authentication, application logic, and database access are in one Next.js application under `src/app`, `src/components`, and `src/lib`.
- Drizzle ORM 0.45.4 with PostgreSQL schema/migration. Local PGlite is the development fallback; Neon HTTP is selected through `DATABASE_URL`.
- Python 3.14.7 is available, but only NumPy was present among the checked ML/document packages. scikit-learn, pandas, spaCy, NLTK, sentence-transformers, PDF and DOCX extraction libraries were not installed at audit time.
- `package.json` has typecheck, unit test, build, dev, and DB scripts. There is no lint script, E2E runner, Python environment, README, or existing `docs/` directory.
- There is no `.git` directory in this checkout. Branch, commit history, and Git diff/status cannot be reported. The existing ignored `./.pglite` directory was left untouched; its contents are user data.

## Architecture and feature inventory

The app has public marketing/job pages, auth pages, candidate pages, admin pages, and JSON APIs. API routes cover authentication, profile/account, jobs, saved jobs, applications, interviews, notifications, resumes, cover letters, assistant, roadmaps, alerts, reports, contact, and admin actions. PostgreSQL schema covers users/sessions, profiles and profile sections, jobs/companies, resumes/analyses, applications/interviews, career tools, notifications, and administration.

| Feature | Status | Existing implementation | Problem / next action |
|---|---|---|---|
| Landing, information pages, responsive app shell | WORKING | Next.js pages, shared UI and navigation | Check page-level mobile/accessibility behavior with a formal test plan. |
| Registration, login, reset, sessions | WORKING (local demo flow) | Password hashing, sessions, token flows, rate limits, email outbox/Resend adapter | SMTP/provider configuration and production security review remain. |
| Onboarding/profile | WORKING (smoke-tested previously) | Profile and education/experience/skills/projects APIs and wizard | Add API integration and user-journey tests. |
| Job discovery | WORKING for sample data | Search/filter UI and 44 seeded example roles from 16 fictional companies | Not live vacancies; obtain and validate licensed/authorized feed before public job claims. |
| Profile fit / recommendations | PARTIALLY WORKING / heuristic | Hand-weighted skill, experience, education, eligibility and preference rubric in `src/lib/matching.ts` | Weights lack measured relevance labels; score is not a probability. |
| Text retrieval | WORKING locally / NOT EVALUATED | TF-IDF/cosine baseline in `ml_engine/src/ranking.py`, integrated through `src/lib/ml-engine.ts` | Functional tests only; demo jobs are synthetic and do not support quality claims. |
| Pakistan eligibility | PARTIALLY WORKING | Rule/evidence-based eligibility logic with unit tests | Job seed evidence is illustrative; verify against real, dated sources before production. |
| Saved jobs and applications | WORKING (implemented) | Owner-scoped APIs, list/board UI, status history | Full persistence/ownership regression suite is missing. |
| Resume Studio | PARTIALLY WORKING | Builds editable structured content from profile, saves versions and prints | No PDF/DOCX upload/parsing; content editor/history/template functionality is incomplete. |
| ATS analysis | MOCK / deterministic heuristic | Fixed rule/keyword checks over saved profile-built content | Not a learned ATS model or validated score; integrate NLP retrieval features and disclose limitations. |
| Skill gap/roadmap | PARTIALLY WORKING | Compares profile skill list with seeded job requirements and saves tasks | Exact skill overlap only; no validated related-skill or employer-demand evidence. |
| Career assistant | MOCK / offline rules | Canned routing/templates, provider recorded as offline | No configured LLM/AI provider or generated contextual answer. |
| Interview practice | PARTIALLY WORKING | Curated questions and deterministic feedback | No speech/text model or robust assessment; label as practice helper. |
| Cover letter toolkit | PARTIALLY WORKING | Saves editable drafts with placeholders | Requires user review; no generative AI provider. |
| Job alerts | PARTIALLY WORKING | Create/pause/delete and on-demand check | No scheduler or delivery worker/email. |
| Admin | PARTIALLY WORKING | Overview, users, jobs, reports, messages and audit views/actions | Source, taxonomy, announcement, platform settings, and complete job authoring controls remain. |
| Dataset / academic experiment | BLOCKED / NOT CLAIMED | Dataset, license and evaluation documentation exists in `docs/`; no dataset files were accepted or inspected | A suitable authorized resume-job relevance source and labels are still unavailable. No training or accuracy is claimed. |
| NLP/ML service | WORKING locally (baseline only) | Loopback Python retrieval service and typed Next adapter | No supervised model, semantic embeddings, relevance labels, or measured ranking performance. |
| Monitoring, CI, deployment | MISSING / NEEDS VERIFICATION | `.env.example` mentions optional Neon, Resend, Gemini; automated local checks are being added | Configure production infrastructure and run launch checks. |

## Baseline verification

| Check | Result | Evidence / limit |
|---|---|---|
| TypeScript | PASS | `npm run typecheck` exited 0 on 2026-12-02. |
| Existing unit tests | PASS | `npm test`: 3 files, 12 tests (eligibility, matching, resume). These are unit tests, not ML or API integration tests. |
| Production build | PASS (last recorded 2026-12-01) | Next build generated 66 routes after the login demo-credential visibility fix; rerun after current changes. |
| Lint | NOT AVAILABLE | No lint script or configured lint command in `package.json`. |
| Database health | PASS on an isolated disposable/check directory | Previous DB check seeded 16 fictional companies, 44 roles and 123 skills. The root `.pglite` failed to initialize in a prior check; it was preserved and not repaired/deleted. |
| Browser smoke | PASS for local development preview | On 2026-12-02: homepage and jobs page returned 200; `/api/jobs` returned 44 sample jobs; candidate demo sign-in reached dashboard and showed recommendation/application data. |
| API integration, E2E, ML evaluation | PARTIAL / NOT RUN | Repeatable local service smoke check is being added; dataset-based evaluation is blocked by unavailable approved labels. |

## Security and reliability observations

- Many mutating handlers explicitly call `rejectCrossSite`, validate JSON with Zod, and scope candidate records to the signed-in user's ID. Admin actions use a separate authorization helper. This source-pattern review is not a penetration test; verify every endpoint and object-ownership case.
- Session, reset and email behavior depends on environment configuration; provider delivery is not verified.
- The app's local fallback uses filesystem-backed PGlite, which is not a suitable persistent database for serverless production. Use managed Postgres.
- Demo credentials are restricted to non-production rendering in the login page. Sample data is fictional and should remain visibly labeled.
- No dedicated file upload/storage pipeline exists, so resume file access, malware checks, size limits, OCR, and PII retention controls are not implemented.
- No ground-truth relevance dataset or fairness/error analysis exists; do not use scores for automated hiring decisions.

## Scope boundary

This audit records observable source and command output. It does not claim dataset licensing, live listing provenance, model performance, accessibility conformance, penetration-test status, or production deployment readiness. These require separate evidence.
