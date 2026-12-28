import unittest

import evaluate as ev

class SensitivityTests(unittest.TestCase):
    def test_uniform_cutoff(self):
        # Four guaranteed hits and one place shared among three candidates.
        self.assertAlmostEqual(ev.expected_hits([3]*4 + [2]*3 + [1],
                                                [1]*5 + [0, 0, 1]), 4 + 1/3)

    def test_all_tied(self):
        self.assertAlmostEqual(ev.expected_hits([0]*10, [1]*3 + [0]*7), 1.5)

    def test_budget_and_report_order(self):
        import json
        import report
        data = json.loads((ev.HERE / "results.json").read_text())
        slots = data["vacancies"] * ev.K
        for name, row in data["metrics"].items():
            self.assertAlmostEqual(row["precision"], data["audit"][name + "_hits"] / slots)
            self.assertAlmostEqual(row["fill"], 1 - data["audit"][name + "_empty"] / slots)
        expected = report.render(data)
        data["metrics"] = dict(reversed(data["metrics"].items()))
        self.assertEqual(report.render(data), expected)

    def test_reported_results_preserved(self):
        import json
        old = json.loads((ev.HERE / "original.json").read_text())
        new = json.loads((ev.HERE / "results.json").read_text())
        for key, item in old.items():
            if key == "precision_difference_vs_bm25":
                for method, comparison in item.items():
                    self.assertEqual(new[key][method], comparison)
            else:
                self.assertEqual(new[key], item)
