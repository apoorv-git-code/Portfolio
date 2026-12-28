"""Small, invented pools. No access to JTH or the Reborn checkout required."""
import csv
import hashlib
from math import log, log2
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import numpy as np

import evaluate as ev


class RetrievalTests(unittest.TestCase):
    def test_normalization(self):
        row = dict(skills=" SQL ; ;Java;_rare_skill_", llm_hard_skills="sql",
                   llm_programming_languages="Java; C++", llm_tools_technologies="Git")
        self.assertEqual(ev.skills(row), ["c++", "git", "java", "sql"])
        for band, expected in [("", None), ("0-2 years", 0), ("3-6 years", 3), ("+6 years", 6)]:
            self.assertEqual(ev.years({"years_experience": band}), expected)

    def test_binary_bm25_length_and_rarity(self):
        scores = ev.lexical([["a"], ["a", "b"], ["c"]], ["a", "b"])
        np.testing.assert_array_equal(scores["overlap"], [1, 2, 0])
        a, b = log(4 / 2.5), log(4 / 1.5)
        expected = [a * 2.2 / (1.3 + .9 * .75), (a + b) * 2.2 / (1.3 + .9 * 1.5), 0]
        np.testing.assert_allclose(scores["bm25"], expected)
        np.testing.assert_allclose(scores["hybrid"], expected / np.max(expected) + scores["lsa"])

    def test_lsa_against_direct_truncated_svd(self):
        # Ten distinct directions, so the eight-component limit is active.
        docs = [[str(j) for j in range(i + 1)] for i in range(10)]
        query = ["0", "4", "9"]
        matrix = np.tril(np.ones((10, 10)))
        weights = 1 + np.log(11 / (1 + matrix.sum(axis=0)))
        matrix *= weights
        matrix /= np.linalg.norm(matrix, axis=1, keepdims=True)
        vector = weights * np.isin(np.arange(10), [0, 4, 9])
        vector /= np.linalg.norm(vector)
        left, singular, right = np.linalg.svd(matrix, full_matrices=False)
        expected = (left[:, :8] * singular[:8]) @ right[:8] @ vector
        np.testing.assert_allclose(ev.lexical(docs, query)["lsa"], expected, atol=1e-9)

    def test_no_matches_and_empty_vocabulary(self):
        for docs, query in [([[], []], []), ([["x"], []], ["y"]), ([["z"]], [])]:
            for scores in ev.lexical(docs, query).values():
                np.testing.assert_array_equal(scores, np.zeros(len(docs)))

    def test_exact_contract_and_stable_ties(self):
        self.assertIsNone(ev.contract("", "perm"))
        self.assertIs(ev.contract("temp;perm", "perm"), True)
        self.assertIs(ev.contract("perm", "per"), False)
        with self.assertRaises(ValueError):
            ev.contract("perm", "")
        self.assertEqual(ev.top([0] * 6, [4, 5, 0, 1, 3, 2]), [4, 5, 0, 1, 3])


class MetricTests(unittest.TestCase):
    def test_inconsistent_counts(self):
        for labels, positives in [([], 0), ([True, True], 1), ([False] * 6, 1)]:
            with self.assertRaises(ValueError):
                ev.metrics(labels, positives)

    def test_short_list_uses_fixed_budget_and_unfiltered_ideal(self):
        ideal = 1 + 1 / log2(3) + 1 / log2(4)
        np.testing.assert_allclose(ev.metrics([False, True], 3),
                                   [.2, 1 / 3, (1 / log2(3)) / ideal, .4])

    def test_empty_and_perfect_lists(self):
        np.testing.assert_allclose(ev.metrics([], 2), [0, 0, 0, 0])
        np.testing.assert_allclose(ev.metrics([True] * 5, 8), [1, 5 / 8, 1, 1])
        np.testing.assert_allclose(ev.metrics([True, False, False, False, False], 1),
                                   [.2, 1, 1, 1])


class RecordingScorer:
    """Prefer nonmatches by eligibility, despite lower points."""

    def __init__(self):
        self.calls = []

    def fit_score_detail(self, profile, req):
        self.calls.append((profile, req))
        match = "python" in profile["skills"]
        return dict(eligible=not match, points=100 if match else 10, reasons=[])


def fixture(directory, reverse=False):
    fields = dict(llm_hard_skills="", llm_programming_languages="", llm_tools_technologies="")
    people = [
        dict(fields, candidate_id=str(i), skills="python" if i < 5 else "java",
             years_experience="" if i == 9 else "3-6 years",
             contract_type="temp;perm" if i == 0 else "" if i == 1 else "temp")
        for i in range(10)
    ]
    jobs = [dict(fields, job_id=j, skills="python", years_experience="", contract_type="perm")
            for j in ("a", "b", "small", "none")]
    blank = {f"{n}_interview_date": "" for n in ("1st", "2nd", "3rd", "4th")}
    history = [
        dict(blank, job_id=j["job_id"], candidate_id=str(i),
             job_offer_proposed_date=" ", job_offer_accepted_date="")
        for j in jobs for i in range(9 if j["job_id"] == "small" else 10)
    ]
    # Only the duplicate has an event. Reversing the rows must preserve that hit.
    for index, event in [(9, "4th_interview_date"), (10, "job_offer_accepted_date"),
                         (11, "1st_interview_date"), (20, "2nd_interview_date")]:
        history.append(dict(history[index], **{event: "2020-01-01"}))
    for i, row in enumerate(history):
        row["application_id"] = str(i)
    for name, rows in [("jobs", jobs), ("candidates", people), ("history", history)]:
        with (directory / (name + ".csv")).open("w", encoding="utf-8-sig", newline="") as stream:
            writer = csv.DictWriter(stream, fieldnames=list(rows[0]))
            writer.writeheader()
            writer.writerows(reversed(rows) if reverse else rows)


class PoolTests(unittest.TestCase):
    def run_pool(self, reverse=False):
        scorer = RecordingScorer()
        with tempfile.TemporaryDirectory() as temp:
            fixture(Path(temp), reverse)
            hashes = {f.stem: hashlib.sha256(f.read_bytes()).hexdigest()
                      for f in Path(temp).glob("*.csv")}
            with patch.dict(ev.HASHES, hashes):
                return ev.evaluate(Path(temp), scorer), scorer.calls

    def test_integrity_and_key_checks(self):
        with tempfile.TemporaryDirectory() as temp:
            fixture(Path(temp))
            with self.assertRaisesRegex(ValueError, "Unexpected JTH"):
                list(ev.read(Path(temp), "jobs"))
        for keys in [["a", "a"], [""]]:
            with self.assertRaises(ValueError):
                ev.index([dict(job_id=j) for j in keys], "job_id")

    def test_selection_deduplication_ties_and_scorer_inputs(self):
        result, calls = self.run_pool()
        self.assertEqual((result["vacancies"], result["pairs"], result["positives"]), (2, 20, 3))
        self.assertEqual(len(calls), 20)
        self.assertEqual(sum("experience_years" not in p for p, _ in calls), 2)
        for profile, req in calls:
            self.assertEqual(req, {"required_skills": ["python"], "min_exp": 0})
            self.assertLessEqual(set(profile), {"skills", "experience_years"})
            self.assertEqual(profile.get("experience_years", 3), 3)
        other, other_calls = self.run_pool(reverse=True)
        self.assertEqual(calls, other_calls)
        self.assertEqual(result["metrics"], other["metrics"])

    def test_filters_macro_averaging_and_eligibility_priority(self):
        result, _ = self.run_pool()
        methods = result["metrics"]
        for name in ("overlap", "bm25", "hybrid", "lsa", "bm25_allow_unknown"):
            self.assertAlmostEqual(methods[name]["precision"], .2)
            self.assertAlmostEqual(methods[name]["recall"], .5)
        self.assertAlmostEqual(methods["reborn"]["precision"], .1)
        self.assertAlmostEqual(methods["bm25_allow_unknown"]["fill"], .4)
        known = methods["bm25_require_known"]
        self.assertAlmostEqual(known["fill"], .2)
        self.assertAlmostEqual(known["precision"], .1)
        self.assertAlmostEqual(known["recall"], .25)

    def test_selection_sensitivity(self):
        result, _ = self.run_pool()
        checks = result["sensitivity"]
        self.assertEqual(result["audit"]["large_pools"], 3)
        self.assertEqual(result["audit"]["large_pool_pairs"], 30)
        self.assertEqual(checks["random_expected_precision"], .15)
        self.assertAlmostEqual(checks["precision_including_zero_positive_pools"]["bm25"], 2/15)
        self.assertEqual(sum(checks["strict_vs_allow_vacancies"].values()), 2)

    def test_paired_bootstrap(self):
        # Per-job differences are +.2 and -.4. Resampling two jobs gives
        # -.4, -.1, +.2 with probabilities 1/4, 1/2, 1/4.
        result, _ = self.run_pool()
        diffs = result["precision_difference_vs_bm25"]
        self.assertAlmostEqual(diffs["reborn"]["delta"], -.1)
        np.testing.assert_allclose(diffs["reborn"]["ci95"], [-.4, .2])
        np.testing.assert_allclose(diffs["bm25_allow_unknown"]["ci95"], [0, 0])
        np.testing.assert_allclose(diffs["bm25_require_known"]["ci95"], [-.2, 0])


if __name__ == "__main__":
    unittest.main()
