# NLP preprocessing

## Implemented in the local TF-IDF baseline

- Unicode NFKC normalization and whitespace collapsing.
- Lowercased lexical tokens with a fixed English stop-word list and explicit preservation for `C++`, `C#`, `.NET`, `Node.js`, `React.js`, and `CI/CD`.
- Unigrams and bigrams, sublinear term frequency, smoothed inverse document frequency, L2 normalization, and cosine similarity implemented in the Python standard library.
- The vectorizer vocabulary/IDF is fitted only on the current job corpus; the candidate profile is transformed as a query and is not used to fit the vocabulary.
- Job representation uses title, description, required skills and preferred skills; it excludes employer and location. Candidate representation uses headline, bio, experience title/description, education degree/field, project title/description/technologies, certifications and skills; it excludes name, contact, employer name and location.
- Empty profile, empty job corpus and no-vocabulary-overlap conditions are distinct statuses. An unavailable service does not produce a fabricated zero or a pretend model score.
- The engine sends no data to an external AI provider and omits resume text from request logs. The HTTP service refuses non-loopback binding.

## Not implemented yet

- TXT/PDF/DOCX upload and extraction.
- Scanned-PDF detection/OCR and parser error recovery.
- Section-aware extraction from arbitrary uploaded resumes.
- Confidence/source-span evidence for extracted skills.
- Non-English and multilingual normalization evaluation.
- Semantic embeddings or a supervised job relevance model.

The current model input is user-entered profile data only; it is not a file parser. Skill names added manually to the profile are treated as candidate-provided facts, not independently verified credentials.
