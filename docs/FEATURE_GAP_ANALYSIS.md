# Feature gap analysis

Status meanings: WORKING = observed or directly implemented; PARTIALLY WORKING = useful flow with a material missing capability; BROKEN = observed failure; MISSING = no implementation found; MOCK = intentionally deterministic/sample behavior; NEEDS VERIFICATION = source exists but runtime behavior or operational evidence is absent.

| Feature | Status | Evidence in current project | Gap |
|---|---|---|---|
| Public marketing pages and app navigation | WORKING | `src/app/(site)` and `src/components` | Formal responsive/accessibility QA remains. |
| Candidate auth and account recovery | WORKING locally | `src/app/(auth)`, `/api/auth/*`, `src/lib/auth.ts` | Email provider and production config need verification. |
| Candidate onboarding/profile | WORKING | `(app)/onboarding`, `/profile`, `/api/profile` | Integration and full journey automation missing. |
| Search/filter/sample catalog | WORKING for demonstration | `src/lib/jobs.ts`, `/jobs`, `/api/jobs`, `seed-data.ts` | 44 synthetic/fictional sample roles; no real vacancy feed or freshness process. |
| Explainable profile fit | PARTIALLY WORKING / heuristic | `src/lib/matching.ts` | Fixed weights are not evaluated and are not a probability. |
| Text relevance retrieval | WORKING locally / NEEDS EVALUATION | `ml_engine/src/ranking.py`, `src/lib/ml-engine.ts` | TF-IDF/cosine is integrated as a separately labelled lexical score; only synthetic functional fixtures exist, so no real-world quality claim is supported. |
| Eligibility assessment | PARTIALLY WORKING | `src/lib/eligibility.ts` | Validate evidence source/date on real posts. |
| Saved jobs and application tracker | PARTIALLY WORKING | `/api/saved-jobs`, `/api/applications`, board UI | No integration/E2E tests. |
| Resume build/print | PARTIALLY WORKING | `/api/resumes`, `resume-studio` UI | No upload, parser, robust content editing, or full template system. |
| Resume ATS report | MOCK / heuristic | `src/lib/resume.ts`, `/api/resumes/analyze` | Rules/keyword coverage only; no learned or externally validated ATS score. |
| NLP document extraction and skill extraction | MISSING | No parser pipeline found | TXT/PDF/DOCX extraction, section-aware skills with evidence/confidence. |
| TF-IDF / cosine retrieval | WORKING locally | `ml_engine/src/ranking.py`, `ml_engine/tests/test_ranking.py` | Deterministic baseline and edge handling are tested; integration smoke is available for the local services. |
| Dataset-based evaluation | HARNESS IMPLEMENTED / DATA BLOCKED | `ml_engine/src/evaluate.py`, `docs/EVALUATION_DATA_FORMAT.md` | Metric code and checksum manifest are tested; no authorized resume-job relevance dataset or labels are available, so no project metrics are reported. |
| Semantic model comparison | MISSING | No embeddings or model artifacts | Consider only after baseline and reviewed evaluation set; check licensing/hardware. |
| Skill-gap roadmap | PARTIALLY WORKING | `/career/skill-gap`, `/api/career/roadmap` | Exact overlap only; no frequency-based evidence or validated related skills. |
| Career assistant | MOCK | `/api/assistant` reports provider `offline` | No contextual AI provider integration. |
| Interview practice | PARTIALLY WORKING | Curated question/STAR feedback | Heuristic, limited bank; not an assessment model. |
| Cover-letter drafts | PARTIALLY WORKING | `/api/cover-letters`, toolkit | Placeholder-based draft must be edited/reviewed; no LLM. |
| Alerts | PARTIALLY WORKING | `/api/job-alerts` | Manual check only; no scheduled runner or email delivery verification. |
| Browser notifications | NOT IMPLEMENTED / NOW DISCLOSED | Settings explains that only in-app notifications are available | No browser permission or push-delivery workflow is connected. |
| Browser security headers | CONFIGURED / LOCALLY VERIFIED | `next.config.ts`, `scripts/smoke-check.mjs` | Four headers are asserted locally; verify HTTPS/HSTS and CSP policy at the chosen host. |
| Admin portal | PARTIALLY WORKING | `/admin/*`, `/api/admin/actions` | Source, settings, taxonomy and announcement control surface incomplete. |
| Automated testing | PARTIALLY WORKING | Vitest and Python standard-library unit suites; local smoke script | API/database ownership integration, full browser E2E, accessibility, load and hosted environment checks remain. |
| Quality CI | CONFIGURED / NOT RUN ON HOSTED CI | `.github/workflows/quality.yml` | GitHub repository is not connected in this checkout, so hosted workflow status is unverified. |
| Production deployment | MISSING / NEEDS VERIFICATION | `.env.example`; no production credentials/environment | Managed DB, provider secrets, monitoring, worker/scheduler, deployment and restore procedures. |

## Priority order

1. Verify dataset provenance and license; do not download or publish data without authorization.
2. Obtain access to an approved resume-job relevance dataset and inspect its actual files and terms.
3. Define a human-reviewed evaluation set. Until then, report functional checks only, not accuracy/precision/recall.
4. Improve API/database integration, full journey, accessibility and operational tests.
5. Integrate a licensed real job feed and establish expiry/source provenance before public launch.
6. Add upload/parsing only after private storage, retention and PII controls are designed.
7. Complete API/E2E/security/mobile and operational production readiness checks.
