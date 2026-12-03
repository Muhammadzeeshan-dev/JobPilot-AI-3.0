# Dataset selection record

**Status:** Dataset selection is deferred; no external dataset file was acquired or inspected locally on 2026-12-02.

The app's existing catalog is not a research dataset: its 44 job postings and 16 companies are fictional bootstrap examples. It can be used for local feature smoke tests only, and must not be called real labor-market data or used to claim model performance.

| Candidate | Intended task | Verified source information | License/access | Decision |
|---|---|---|---|---|
| [CareerCorpus, Mendeley Data](https://data.mendeley.com/datasets/wzzwn37gmd/1), DOI `10.17632/wzzwn37gmd.1` | Resume occupational-category classification; possibly exploratory skill extraction | Repository description states 302 anonymized English resumes in six near-balanced categories, with two expert annotations; one XLSX workbook | Repository reports CC BY 4.0. At audit time its **Download All** button was disabled and its file listing was empty, so the actual workbook, columns and data quality could not be inspected. The associated paper also cautions that source-site terms need review before commercial use. | Best candidate for a small academic resume-classification baseline after actual file access and column/PII/license review. Not a resume-job relevance dataset and not appropriate to train matching labels. Do not include it in the web catalog. |
| [Resume dataset named in the master prompt](https://www.kaggle.com/datasets/haidermaseeh/resume-dataset) | Resume classification | Kaggle page loaded without readable dataset metadata in this environment | License, files, actual count, columns and access not verified | Not selected until official metadata and downloaded files can be inspected. |
| [Job description dataset named in the master prompt](https://www.kaggle.com/datasets/ravindrasinghrana/job-description-dataset) | Job text corpus / requirements extraction | Kaggle page loaded without readable dataset metadata in this environment | License, files, actual count, columns and access not verified | Not selected until official metadata and files are inspected. |
| [Kaggle Job Recommendation Challenge](https://www.kaggle.com/competitions/job-recommendation/data) | Historical user-job application prediction | Kaggle describes user, job, history and application TSV files and a 13-week, time-windowed train/test design | Data is explicitly “Subject to Competition Rules”; the competition is closed and the data was not downloaded or inspected. The rules/data are not presumed reusable for a general product. | Methodologically interesting historical recommender benchmark if access and permitted academic use are confirmed; it is not resume text-to-job relevance ground truth. Not selected now. |

## Decision and acquisition gate

Use CareerCorpus only for a separately defined, limited resume classification experiment if the workbook becomes downloadable and source rights are confirmed. It cannot validate job-match scores. For resume-to-job ranking, continue searching for a properly licensed dataset with paired resume/job relevance labels or applications and job text. Before downloading: verify the current official license/terms, exact file list, schema, PII, duplicates, missing text, and whether use is academic-only or permits product redistribution. Keep the original data local and out of Git.

Kaggle's documented supported workflow is through the Kaggle CLI/API. If a selected Kaggle source requires authentication, follow its official setup, keep `kaggle.json` outside the repository, and never place tokens in logs or source. No Kaggle credentials were requested or inspected here.

## Source links

- [Mendeley dataset page](https://data.mendeley.com/datasets/wzzwn37gmd/1) — dataset-authored composition and CC BY 4.0 statement.
- [Associated Data in Brief article](https://pmc.ncbi.nlm.nih.gov/articles/PMC13080643/) — scope, method, limitations and warning about original source terms for commercial applications.
- [Kaggle competition data page](https://www.kaggle.com/competitions/job-recommendation/data) — data design and competition-rule license marker.
- [Kaggle dataset documentation](https://www.kaggle.com/docs/datasets) — formats and platform/license metadata guidance.

**No original dataset record counts, column names, missing-value counts, duplicates, or file sizes are claimed as locally inspected.** Repository-published figures in this document are attributed to the repository/paper and are not independent audit measurements.
