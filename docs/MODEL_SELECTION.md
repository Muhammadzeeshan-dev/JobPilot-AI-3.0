# Model selection record

## Selected first baseline

Select TF-IDF + cosine similarity because it is compact, explainable through shared terms, supports no-label retrieval, is CPU-friendly for the current small catalog, and can be fitted on the active job corpus without exporting a private resume. It is implemented with Python's standard library and runs in a separate local process; web code calls only a loopback URL.

## Alternatives and current decision

| Method | Decision | Reason |
|---|---|---|
| Existing weighted rules | Keep as separate profile-fit facet | Useful deterministic checks (skills/experience/education/eligibility/preferences) but weights are not empirically calibrated and are not ML. |
| TF-IDF + cosine | Implement as first lexical retrieval baseline | Transparent; no paired relevance labels required to compute similarity, but quality cannot be claimed without reviewed judgments. |
| Sentence-BERT embeddings | Defer | Requires model/license/runtime review and a relevant evaluation set to establish benefit over TF-IDF. |
| Supervised resume-job classifier/ranker | Defer | No resume-job labels or authorized paired dataset inspected. |
| Resume category classifier | Conditional future experiment | CareerCorpus candidate has category labels, but the actual file is currently unavailable; it would not measure resume-job relevance. |

## Weighting and interpretation

Within TF-IDF, IDF is corpus-derived from job text; TF sublinear scaling, smoothed IDF, uni/bigrams, and L2 normalization are standard vectorization settings, not tuned on test labels. No learned combination with the current profile-fit score is introduced. Recommendations sort on lexical cosine when the local model is available, with rule-fit as a tie-break; Pakistan ineligibility is filtered separately. Neither score predicts employer decisions.

## Selection limitations

No local measured runtime benchmark beyond functional smoke tests is available yet. No model-comparison metric is reported because the relevant human-reviewed resume-job set does not exist in the checkout.
