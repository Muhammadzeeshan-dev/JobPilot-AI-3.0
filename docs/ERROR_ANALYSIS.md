# Error analysis plan

No relevance-labeled test set exists yet, so there is no measured false-positive/false-negative analysis. Do not infer an error rate from the small unit fixture.

Once reviewer judgments exist, inspect at minimum:

- High TF-IDF overlap caused by boilerplate or repeated generic words.
- A semantically suitable job missed because it uses synonyms/alternate skill names.
- Job descriptions that repeat a skill without requiring it.
- Candidate profile entries with skills but no supporting experience/project evidence.
- Empty or very short profiles and descriptions.
- Technical token preservation (`C++`, `C#`, `.NET`, `Node.js`, `React.js`, `CI/CD`).
- Differences by occupation, seniority and English fluency.
- Recommendations filtered by eligibility, and whether the displayed explanation separates eligibility from text relevance.

Do not feed demographic or sensitive personal attributes to the lexical ranker. Review the source and annotator disagreement before interpreting labels as objective truth.
