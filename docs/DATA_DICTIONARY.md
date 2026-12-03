# Dataset dictionary status

No external dataset workbook/CSV has been obtained and examined, so a file-level data dictionary cannot honestly be written yet. The project seed job schema is application data, not a dataset.

## Candidate repository metadata: CareerCorpus

The Mendeley repository description says the workbook contains anonymized resume text, category labels, resume metadata and two annotator score columns. The record categories are Teacher (50), Finance (50), Apparel (50), Accountant (51), Banking (50), and Research Assistant (51), for a repository-reported total of 302. These are repository statements, not figures recounted from the file.

| Field | Type | Meaning | Observed in file? |
|---|---|---|---|
| Resume text | Unknown until workbook is accessed | Normalized/anonymized resume text according to repository | No |
| Occupation/category label | Unknown until workbook is accessed | One of six stated categories | No |
| Resume metadata | Unknown until workbook is accessed | Repository says metadata is present; exact columns not available | No |
| Annotator 1 score/label | Unknown until workbook is accessed | Independent expert annotation, exact name/scale unknown | No |
| Annotator 2 score/label | Unknown until workbook is accessed | Independent expert annotation, exact name/scale unknown | No |

## Required inspection before modeling

Record the actual filename, sheet names, row/column counts, exact column names/types, blank and duplicate counts, category counts, text-length distribution, encoding, and any PII detected. Keep annotator labels separate before selecting a documented consensus/soft-label strategy. Split by resume/source identity before vectorizer fitting. Never fit a text vocabulary using the test fold.
