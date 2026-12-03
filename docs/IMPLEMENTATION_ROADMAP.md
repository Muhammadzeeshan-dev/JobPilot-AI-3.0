# Implementation roadmap

This roadmap follows the user's master prompt while preserving the existing Next.js project and database. “Complete” requires evidence; an unavailable credential or license remains a named blocker.

| Stage | Deliverable | Exit evidence | State |
|---|---|---|---|
| A. Audit | Architecture, feature, risk, baseline records | `INITIAL_PROJECT_AUDIT.md`, this document and related assessments | COMPLETE |
| B. Data selection | Candidate dataset review, license/access decision, schema and quality report | Official source/license and inspected local file manifest/statistics | IN PROGRESS; source access/license not verified |
| C. NLP definition | Input/output, privacy, normalization, exact skills and failure modes | Problem definition and preprocessing tests | PLANNED |
| D. Retrieval baseline | TF-IDF + cosine ranking, reproducible configuration and model version | Tests for ranking and edge cases; reproducible artifacts | PLANNED |
| E. Evaluation | Leakage-safe split or reviewed relevance set, ranking metrics, error analysis | Actual evaluation output and documented limitations | BLOCKED on appropriate labeled/provenance-reviewed data |
| F. Product integration | Separate text relevance, rule facets, reasons, mode/version | Candidate workflow uses real engine output and handles failures | PLANNED |
| G. Upload parsing | TXT/PDF/DOCX extraction, private storage, PII/retention controls | Format/size/corrupt/empty/scanned-PDF tests | BLOCKED on storage/privacy design |
| H. Product gaps | Real job sources, alert scheduler, remaining admin controls | Operations and UI workflow tests | PLANNED; real feed authorization/config required |
| I. Verification | Unit/API/E2E, security, accessibility/responsive, load, build | Repeatable CI or test report with actual evidence | PARTIAL; 12 unit tests and local smoke only |
| J. Academic package | Dataset, methodology, model, evaluation, SRS, architecture, API/security, guide, viva | All documents trace to verified source/output | PARTIAL; audit artifacts now created, research/results remain |
| K. Production operations | Managed DB, approved mail/AI/storage, monitoring, deployment, backups | Staging deployment, secrets names/config, restore/health checks | BLOCKED on service configuration and deployment target |

## Execution rule

First complete the dataset/license gate and ML problem definition; then build a small TF-IDF baseline. Do not move to a transformer merely for appearance. Do not label synthetic or rule-generated examples as Kaggle data or employer relevance labels. Do not present ranking similarity as a probability or as validated hiring quality.
