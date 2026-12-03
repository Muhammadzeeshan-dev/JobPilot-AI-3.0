# Production readiness

**Current state: local demonstration, not ready for public launch.** The local application and its loopback retrieval service can run together, but multiple external services and operational controls are not configured or verified.

## Required before a public launch

- Provision persistent managed PostgreSQL, apply the reviewed Drizzle migration, run backup and restore checks, and verify data ownership constraints.
- Configure production secrets outside source control: strong first-admin credentials, email provider and sender domain, public app origin, and any selected AI/storage providers.
- Add private file storage, upload size/type checks, malware scanning, deletion/retention policy, and resume parsing before accepting resume files.
- Connect an authorized job source, track source and last-verified time, expire stale roles, and remove fictional seed data from public environments.
- Verify every auth and mutating API in the deployed environment, including cross-site request protections, rate limits, ownership checks and admin access.
- Local JSON endpoints now enforce a 256 KiB body limit; session revocation is scoped to the signed-in account. These code-level checks still need deployed API integration and authorization tests.
- Verify HTTPS/HSTS at the public edge and validate the configured browser security headers against the final deployment and any embedded/third-party integrations.
- Keep dependency audit clean as packages change. The current lockfile upgrades Zod to 4.6.7 and Vitest to 5.1.2, and pins compatible patched PostCSS 8.5.34 and esbuild 0.28.2 versions; the latest full `npm audit` reports zero vulnerabilities. Zod registration normalization, custom errors and field mapping have regression tests. CI now includes `npm audit --audit-level=high`.
- Add error monitoring, structured privacy-safe operational logs, alerting, scheduled jobs and a documented incident/rollback procedure.
- Complete responsive, keyboard and screen-reader checks; add end-to-end coverage, API ownership tests, load checks and security review.
- For any ML quality claim, obtain approved resume-job relevance labels, lock the evaluation split, run repeatable experiments and review errors and bias. Current local TF-IDF tests are functional tests only.
- Provide public privacy/terms contact details and review applicable privacy, employment and dataset rules with qualified counsel before launch.

## Current evidence

- TypeScript, Vitest, Python unit tests, local integration smoke and a fresh production build are the repository-level checks. Their latest results should be recorded in `PROGRESS.md` after each verification run.
- The local catalogue uses fictional listings. The demo experience is not a live job board.
- No trained matching model or real-world relevance metric is claimed.
- The Next.js app sets `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` and a restrictive `Permissions-Policy`; the local smoke check asserts these headers. HTTPS/HSTS must be verified at the hosting edge.
- A localhost preview URL is not available to users outside this computer. External hosting requires configured accounts and deployment infrastructure.
