# Dataset quality report

**State:** No external data file has been locally inspected. This is an access/provenance report, not an EDA result.

## Candidate CareerCorpus

The repository reports 302 resume records across six near-balanced categories and dual expert annotations; it also reports category-level annotator disagreement. The associated article describes English-only, professionally crafted resumes for five categories, with Research Assistant records sourced from publicly viewable LinkedIn profiles; its authors note limitations in sample size, category coverage, generalization, and commercial use of source materials. These figures and caveats come from the source, not a local recalculation.

The Mendeley page exposed a disabled `Download All` control and no file entries during the audit. Consequently the following remain **unknown**: exact workbook name/sheets/schema, bytes, missing values, duplicates, encoding/format errors, actual text lengths, residual identifiers, label distributions as encoded, and whether it can be processed without registration. No preprocessing or model training used this data.

## Kaggle candidates

Official dataset pages for the two prompt-suggested Kaggle sources did not expose readable file/license metadata in this session. No Kaggle CLI or downloaded dataset was available. Record counts and license status remain unknown; neither source is selected.

## JobPilot catalog

The development bootstrap reports 44 sample jobs across 16 fictional companies. This catalog is suitable for deterministic UI/retrieval smoke tests only. It has no real source population, no employer-approved relevance labels and no statistical representativeness; it must not be used to report labor-market trends or benchmark model quality.

## Required next quality pass

Once authorized source files are locally available: compute actual record counts and hashes; inspect sheets/columns; measure nulls and exact/near duplicates; inspect text and label distributions; check for PII and source leakage; document exclusions; preserve source splits; then generate reproducible train/validation/test files without committing the raw source data.
