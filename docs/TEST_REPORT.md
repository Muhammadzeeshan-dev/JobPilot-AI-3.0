# Verification report

Run date: 2026-12-02. Scope: current local checkout, clean dependency installation, production build, local production preview and loopback NLP service.

| Check | Result | Evidence |
|---|---|---|
| Clean dependency installation | PASS | `npm ci` completed in an isolated temporary directory from the checked-in lockfile. |
| Dependency security audit | PASS | `npm audit --audit-level=high` reported 0 vulnerabilities after clean install. |
| TypeScript | PASS | `npm run typecheck` exited 0. |
| Web unit tests | PASS | `npm test`: 5 files, 19 tests passed, including Zod 4 behavior, bounded JSON parsing and cross-site mutation guard checks. |
| Python retrieval/evaluator tests | PASS | `npm run test:ml`: 11 tests passed. These validate code/formulas and synthetic fixtures, not recommendation quality on real candidates. |
| Production build | PASS | `npm run build` generated all 66 routes. |
| Local production smoke | PASS | `npm run smoke`: homepage 200, four security headers, 44 fictional demo jobs, local NLP `tfidf-cosine-v2`, relevant smoke fixture ranked above unrelated fixture. |
| Live endpoints | PASS | `http://127.0.0.1:3010` returned 200; `http://127.0.0.1:8020/health` returned `ok: true`. |
| Browser E2E journey suite | NOT RUN | Existing earlier manual preview checks are not a repeatable end-to-end suite. Add automated signup/profile/resume/job/application/admin journeys before public launch. |
| API/database authorization integration suite | NOT RUN | Ownership checks exist in route code, but cross-account database tests and deployed-environment tests are not present. |
| Accessibility and load tests | NOT RUN | No formal keyboard/screen-reader audit or load-test run is recorded. |
| Lint | NOT CONFIGURED | No lint script is present in `package.json`; build/typecheck are not a substitute for lint. |

## Limits of these results

The local catalog is fictional. Ranking checks use small hand-authored text fixtures, and the evaluator has no approved real relevance dataset to score. A successful local build or smoke test does not establish hosted production readiness, legal compliance, accessibility conformance, real job feed freshness, or ranking quality.
