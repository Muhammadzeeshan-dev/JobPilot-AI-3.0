import unittest
import hashlib
import json
import subprocess
import sys
import tempfile
from pathlib import Path

from ml_engine.src.evaluate import evaluate_examples, load_manifest, ranking_metrics


class EvaluationTests(unittest.TestCase):
    def test_ranking_metrics_use_fixed_k_and_graded_ndcg(self):
        result = ranking_metrics(["a", "b", "c"], {"a": 3, "b": 0, "c": 1, "d": 2}, 3)
        self.assertAlmostEqual(result["precision@3"], 2 / 3)
        self.assertAlmostEqual(result["recall@3"], 2 / 3)
        self.assertAlmostEqual(result["map@3"], (1 + 2 / 3) / 3)
        self.assertGreater(result["ndcg@3"], 0)
        self.assertLessEqual(result["ndcg@3"], 1)

    def test_evaluator_uses_only_test_queries_and_returns_aggregate_metadata(self):
        examples = [
            {"query_id": "private-train-id", "split": "train", "candidate_text": "React", "jobs": [
                {"id": "train", "title": "React Developer", "relevance": 3},
            ]},
            {"query_id": "private-test-id", "split": "test", "candidate_text": "React frontend engineer", "jobs": [
                {"id": "web", "title": "React Frontend Developer", "description": "Build web apps", "relevance": 3},
                {"id": "finance", "title": "Accountant", "description": "Tax and payroll", "relevance": 0},
            ]},
        ]
        result = evaluate_examples(examples, k=2)
        self.assertEqual(result["testQueries"], 1)
        self.assertEqual(result["k"], 2)
        self.assertNotIn("private-test-id", str(result))
        self.assertEqual(result["metrics"]["precision@2"], 0.5)

    def test_requires_positive_relevance_for_every_test_query(self):
        examples = [{"query_id": "q", "split": "test", "candidate_text": "Python", "jobs": [
            {"id": "a", "title": "Python Developer", "relevance": 0},
        ]}]
        with self.assertRaisesRegex(ValueError, "at least one relevant job"):
            evaluate_examples(examples)

    def test_manifest_must_match_the_raw_dataset_digest(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            data = root / "labels.jsonl"
            manifest_path = root / "manifest.json"
            data.write_text('{"query_id":"q"}\n', encoding="utf-8")
            digest = hashlib.sha256(data.read_bytes()).hexdigest()
            manifest_path.write_text(json.dumps({
                "schema_version": "1.0",
                "dataset_source": "approved internal study",
                "dataset_version": "2026-01",
                "license": "reviewed terms on file",
                "split_method": "grouped by candidate",
                "data_sha256": digest,
            }), encoding="utf-8")
            self.assertEqual(load_manifest(manifest_path, digest)["dataset_version"], "2026-01")
            with self.assertRaisesRegex(ValueError, "does not match"):
                load_manifest(manifest_path, "0" * 64)

    def test_cli_emits_aggregate_report_without_echoing_candidate_text(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            candidate_text = "synthetic private candidate text"
            data_path = root / "unit.jsonl"
            data_path.write_text(json.dumps({
                "query_id": "synthetic-query",
                "split": "test",
                "candidate_text": candidate_text,
                "jobs": [
                    {"id": "frontend", "title": "Frontend React Developer", "relevance": 3},
                    {"id": "accounting", "title": "Accountant", "relevance": 0},
                ],
            }) + "\n", encoding="utf-8")
            digest = hashlib.sha256(data_path.read_bytes()).hexdigest()
            manifest_path = root / "unit.manifest.json"
            manifest_path.write_text(json.dumps({
                "schema_version": "1.0",
                "dataset_source": "synthetic unit test",
                "dataset_version": "fixture-1",
                "license": "synthetic fixture only",
                "split_method": "unit test",
                "data_sha256": digest,
            }), encoding="utf-8")
            repo_root = Path(__file__).resolve().parents[2]
            result = subprocess.run(
                [sys.executable, "-m", "ml_engine.src.evaluate", "--input", str(data_path), "--manifest", str(manifest_path), "--k", "2"],
                cwd=repo_root,
                capture_output=True,
                text=True,
                check=False,
            )
            self.assertEqual(result.returncode, 0, result.stderr)
            report = json.loads(result.stdout)
            self.assertEqual(report["testQueries"], 1)
            self.assertEqual(report["dataset"]["sha256"], digest)
            self.assertNotIn(candidate_text, result.stdout)


if __name__ == "__main__":
    unittest.main()
