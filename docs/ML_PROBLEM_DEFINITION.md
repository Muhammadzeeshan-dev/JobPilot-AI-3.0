# ML problem definition

## Primary product retrieval task

**Task:** Given a candidate's authorized profile/resume text and a set of published job descriptions, rank descriptions by lexical textual relevance using a corpus-fitted TF-IDF representation and cosine similarity. Return match explanations and keep hard Pakistan eligibility filtering outside the text score.

**Inputs:** Profile-provided headline/bio, experience descriptions, education, projects, skills; job title, description and required/preferred skills. Do not include name, email, phone, demographic attributes, or employer identity in the retrieval text. Missing text is an explicit unavailable state, not a zero-ability inference.

**Outputs:** Ordered job IDs, cosine similarity in [0,1], a UI-friendly rounded similarity value, shared high-weight terms, model version/configuration, and a message that lexical similarity is not a probability of hiring. Keep deterministic eligibility and profile rubric components separately identified.

## Supervised classification experiment (conditional)

CareerCorpus could support a small six-class resume-category classification experiment if its workbook becomes accessible and its data/terms pass review. Its category labels do not identify whether a job is relevant to a candidate, and cannot train/evaluate the primary retrieval task. Inspect the actual file first; no classifier, split or metric is claimed yet.

## Assumptions and limits

- English lexical overlap can surface useful resume/job terms, but cannot understand all synonyms or context.
- JobPilot's currently available job records are fictional demo data, so app-integrated retrieval over them is a demonstration, not evidence of relevance quality on real vacancies.
- Fit IDF on the job corpus only; never include the candidate query as a fitted training document. Rebuild/version the corpus artifact when job data changes.
- Keep model score distinct from eligibility and from current rule-based `match.score`.
- No labels, calibrated thresholds, learned ranker, or empirical quality claim exist until a relevant annotated evaluation set is available.

## Evaluation plan

For primary ranking, use a documented resume/job relevance set with independent reviewer labels. Choose group/source and temporal split appropriate to the data; isolate the final test split; fit vocabulary and IDF on training/catalog data only. Report Precision@K, Recall@K, nDCG@K or ranking correlation only where the labels and sampling design justify those metrics. Include qualitative false-positive/false-negative review and source-population limitations.

For the conditional category classifier, split by unique resume/source, stratify classes only if source leakage is prevented, and report per-class precision/recall/F1 and confusion matrix. Compare a majority baseline and TF-IDF + Logistic Regression. Report results only after executing a reproducible run on the inspected corpus.
