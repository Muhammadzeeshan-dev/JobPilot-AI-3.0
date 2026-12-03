# Model architecture

## Baseline: TF-IDF retrieval

**Version:** `tfidf-cosine-v2`  
**Implementation:** `ml_engine/src/ranking.py`  
**Serving adapter:** loopback-only JSON HTTP service in `ml_engine/src/server.py`  
**Application adapter:** `src/lib/ml-engine.ts`; candidate data is sent only to an explicitly configured loopback address.

For job documents `D` in the current corpus, the vectorizer lowercases tokens, removes a small fixed English stop-word list, and uses uni- and bigrams. It preserves common technical tokens such as `C++`, `C#`, `.NET`, `Node.js`, `React.js`, and `CI/CD`. With smoothed IDF, a token's inverse document frequency is `log((1 + |D|)/(1 + df(t))) + 1`; sublinear term frequency is `1 + log(tf)`, and vectors are L2-normalized. Candidate profile text is transformed with the job-corpus vocabulary, and cosine similarity ranks jobs. The response includes the top shared weighted terms and a SHA-256 fingerprint of the ordered corpus content. The implementation uses Python standard-library counters/math so no model package download is required.

This is an unsupervised lexical information-retrieval baseline. It does not learn from application outcomes or employer relevance labels. Similarity is not a calibrated probability, does not indicate hiring chance, and may miss semantic equivalents. The current UI keeps its rule-based profile-fit score and TF-IDF text similarity separate. When the local engine is unavailable, current rule-based recommendations continue without implying that TF-IDF ran.

## Data boundary and privacy

- The local Python adapter binds to `127.0.0.1` by default and rejects external bind addresses.
- The Next adapter rejects non-loopback URLs. The service is server-to-server; it has no browser CORS interface.
- Raw candidate text is not logged or written to an artifact. Request size/text length/job count are bounded.
- Current deployment is a local development workflow. A remote/service deployment needs authenticated private networking, privacy/consent review, retention controls and an explicit threat model before enabling resume text transmission.

## Future model comparison

Sentence-BERT is a candidate only after a suitable relevance benchmark exists. Reimers and Gurevych's paper demonstrates sentence embedding retrieval on STS/transfer tasks; those results are not JobPilot results. Compare it with this TF-IDF baseline on the same leakage-safe relevance split, including latency/memory and qualitative errors. Do not add a semantic model just for a larger percentage.
