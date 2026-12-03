# Local run and verification guide

## Open the running preview

On the same computer as the project, open [http://127.0.0.1:3010](http://127.0.0.1:3010). The catalog contains fictional sample listings. This address is local to the developer computer and is not a public deployment link. The running preview uses an isolated temporary database; the existing project `.pglite` directory is not used.

## Run checks

From the project folder, run:

```powershell
npm run typecheck
npm test
npm run test:ml
npm run smoke
```

The smoke command expects the web app at `http://127.0.0.1:3010` and the optional local NLP service at `http://127.0.0.1:8020`. Override these with `JOBPILOT_APP_URL` or `JOBPILOT_ML_ENGINE_URL` if using different ports. It checks the home page, job API, NLP health endpoint, and a small synthetic ranking example. It does not test ranking quality on real resumes.

To start the local NLP service, open a second PowerShell window in the project folder and run `python ml_engine/src/server.py`. Keep it bound to loopback; candidate profile text must not be sent to a public service.

## Candidate walkthrough

1. Open `/login` and sign in with the development demo account shown on that page.
2. Open `/jobs` and select a listing. Listings and employers in the local seed catalog are fictional examples.
3. Open Recommended Jobs to see the profile-fit and (when the local NLP service is running) separate text-similarity information.
4. Try Save, Applications, Resume Studio and Career Roadmap from the candidate navigation.
5. Use Settings → Export to inspect the account-data export; do not enter sensitive real resume data in a demo environment.

## What the checks do not prove

Local checks do not establish a live vacancy feed, external email delivery, a production database, privacy/legal compliance, accessibility conformance, model accuracy, security penetration-test status, or readiness to serve public users. See [PRODUCTION_READINESS.md](PRODUCTION_READINESS.md).
