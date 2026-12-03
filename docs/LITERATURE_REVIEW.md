# Literature review — initial verified sources

This is a short source-backed starting point, not a completed systematic review. The paper results below belong to their authors' benchmarks and must not be attributed to JobPilot.

## Sentence representations and semantic retrieval

Reimers and Gurevych (2019), *Sentence-BERT: Sentence Embeddings using Siamese BERT-Networks*, EMNLP-IJCNLP, DOI [10.18653/v1/D19-1410](https://aclanthology.org/D19-1410/). The authors introduce siamese/triplet fine-tuning to create fixed-size sentence embeddings that can be compared using cosine similarity. They motivate this as a more efficient retrieval approach than repeatedly passing sentence pairs through a cross-encoder. Their published results are from semantic textual similarity and transfer benchmarks, not resume-job matching in Pakistan. This supports treating sentence embeddings as a later candidate, only after comparison on a relevant evaluation set.

## Resume-to-job ranking and lexical baselines

K. et al. (2022), *Design and development of machine learning based resume ranking system*, Global Transitions Proceedings 3(2), DOI [10.1016/j.gltp.2021.10.002](https://doi.org/10.1016/j.gltp.2021.10.002). The authors describe content-based resume/job ranking using cosine similarity and K-nearest neighbors. It motivates a transparent lexical baseline, but the abstract alone is not evidence that the same method performs well on JobPilot's data; any transferred design requires local evaluation.

Relevance caveat: the existing JobPilot score is a manually weighted rule set, not either paper's implementation. The initial baseline should report TF-IDF/cosine as lexical retrieval and retain skills, experience and eligibility as separately named product rules. A high cosine score is text similarity, not a hiring probability.

## Research still needed

- Compare TF-IDF retrieval with at least one semantic embedding model only if a compatible, licensed model can be evaluated locally.
- Find a resume-job dataset with actual relevance/application labels and suitable reuse rights; a resume-category corpus alone cannot validate job ranking.
- Review recruitment ranking bias/privacy and security risks before deployment. An embedding model is not automatically fair, private, or more accurate for this domain.

## References

1. Reimers, N. & Gurevych, I. (2019). Sentence-BERT: Sentence Embeddings using Siamese BERT-Networks. In *Proceedings of EMNLP-IJCNLP 2019*, 3982–3992. [ACL Anthology](https://aclanthology.org/D19-1410/). DOI: 10.18653/v1/D19-1410.
2. K., T., Umadevi, V., Kadiwal, S. M., & Revanna, S. (2022). Design and development of machine learning based resume ranking system. *Global Transitions Proceedings, 3*(2), 371–375. [DOI](https://doi.org/10.1016/j.gltp.2021.10.002).
3. Chowdhury, M. S., Chowdhury, A. F., Banu, A., & Hossain, R. (2026). CareerCorpus: A comprehensive dataset of annotated resumes. *Data in Brief*. [Article and provenance notes](https://pmc.ncbi.nlm.nih.gov/articles/PMC13080643/); [dataset](https://data.mendeley.com/datasets/wzzwn37gmd/1). Used only to assess dataset candidate limitations, not as evidence of JobPilot results.
