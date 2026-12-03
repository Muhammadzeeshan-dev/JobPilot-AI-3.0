import unittest

from ml_engine.src.ranking import MODEL_VERSION, rank, tokenize


class RankingTests(unittest.TestCase):
    def test_preserves_common_technical_tokens(self):
        tokens = tokenize("C++ C# .NET Node.js React.js CI/CD")
        for token in ("c++", "c#", ".net", "node.js", "react.js", "ci/cd"):
            self.assertIn(token, tokens)

    def test_filters_common_stop_words_from_shared_term_explanations(self):
        jobs = [{"id": "web", "title": "Frontend Developer", "description": "Build React applications with TypeScript"}]
        result = rank("Build a frontend application with React and TypeScript", jobs)
        shared = result["results"][0]["sharedTerms"]
        self.assertTrue(any("react" in term or "typescript" in term for term in shared))
        self.assertFalse(any(term in {"and", "with", "the", "for"} for term in shared))

    def test_relevant_text_ranks_ahead_of_unrelated_text(self):
        jobs = [
            {"id": "web", "title": "Frontend Developer", "description": "Build React applications with TypeScript and Node.js APIs", "requiredSkills": ["React", "TypeScript"]},
            {"id": "finance", "title": "Accountant", "description": "Prepare tax filings, payroll and financial reconciliations", "requiredSkills": ["Accounting"]},
        ]
        result = rank("Frontend engineer with React, TypeScript and Node.js project experience", jobs)
        self.assertEqual(result["status"], "ok")
        self.assertEqual(result["modelVersion"], MODEL_VERSION)
        self.assertEqual(result["results"][0]["jobId"], "web")
        self.assertGreater(result["results"][0]["similarity"], result["results"][1]["similarity"])
        self.assertTrue(result["results"][0]["sharedTerms"])

    def test_empty_candidate_is_not_given_a_misleading_zero_score(self):
        result = rank(" \n ", [{"id": "one", "title": "Developer"}])
        self.assertEqual(result["status"], "insufficient_text")
        self.assertEqual(result["results"], [])

    def test_out_of_vocabulary_candidate_is_explicit(self):
        result = rank("xylophone zephyr", [{"id": "one", "title": "Python developer"}])
        self.assertEqual(result["status"], "no_vocabulary_overlap")
        self.assertEqual(result["results"], [])

    def test_corpus_fingerprint_is_reproducible_and_order_independent(self):
        first = [{"id": "b", "title": "Data Engineer"}, {"id": "a", "title": "Teacher"}]
        second = list(reversed(first))
        a = rank("data engineering", first)
        b = rank("data engineering", second)
        self.assertEqual(a["corpusFingerprint"], b["corpusFingerprint"])


if __name__ == "__main__":
    unittest.main()
