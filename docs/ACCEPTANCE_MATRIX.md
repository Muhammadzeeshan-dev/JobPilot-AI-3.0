# Master brief acceptance matrix

Updated 2026-12-02. This matrix checks the actual project against the attached JobPilot product vision and master prompt. A passing local functional check does not establish hosted production readiness.

| Acceptance area | Current status | Evidence and remaining work |
|---|---|---|
| Public site, candidate authentication, profile/onboarding and dashboard | Implemented for local demo | Pages and APIs exist under `src/app`; candidate flows were previously checked in the local production preview. Validate with full browser journeys on a production database before launch. |
| Job discovery, saved jobs, application tracker and eligibility | Partially implemented | Search, filters, saved jobs, tracking and eligibility rules exist. The catalog is fictional demo data; authorized live job sources, source freshness checks and production ownership tests remain. |
| Resume builder, resume upload and parsing | Partially implemented | Editable profile-based builder and heuristic ATS analysis exist. PDF/DOC/DOCX upload, private storage, parsing, review-before-profile-import and malware/retention controls are missing. |
| Recommendations and skill gaps | Implemented as transparent baseline/rules | Profile-fit rules, missing-skill view and local TF-IDF/cosine retrieval are connected. TF-IDF is lexical information retrieval, not a trained ranking model or calibrated probability. |
| NLP/ML evidence | Partially implemented; data blocked | Deterministic preprocessing/ranking and a private relevance evaluator exist. No authorized resume-job relevance set or independent labels are available; training, held-out metrics and quality claims are therefore incomplete. Large model download remains paused per user direction. |
| Career assistant, interview practice and cover letters | Implemented as offline/heuristic tools | Features are present, but no external AI provider is connected. Output must be reviewed by the user and must not be represented as model-generated advice. |
| Backend security and dependency health | Improved locally; deployment verification pending | Bounded 256 KiB JSON parsing, CSRF checks, owner-scoped session revocation, four response headers and zero findings in the current full `npm audit`. Production edge configuration, database security review and deployed authorization testing remain. |
| Automated tests and build | Local checks pass; coverage incomplete | Typecheck, 19 web tests, 11 Python tests, clean `npm ci`, full dependency audit, 66-route production build and local service smoke pass. Full browser E2E, API/database authorization integration, accessibility and load tests remain. |
| Academic documentation | Partially complete | Audit, architecture, dataset provenance, problem definition, preprocessing, model selection/evaluation and limitations are documented. A verified dataset experiment, complete SRS/use cases, consolidated test report, and final results/report remain. |
| Public production deployment | Not ready | No public deployment or share URL is configured. Managed database, production credentials, authorized feed, email/storage/monitoring/scheduler and operational procedures are not configured. |

## Current verdict

**PARTIALLY COMPLETE.** The local demonstration product is functional and the current checks pass. The master brief's upload/parser, real-data evaluation, production integrations, complete regression testing and public deployment criteria are not met. Do not label the project complete or production-ready until those rows have evidence.
