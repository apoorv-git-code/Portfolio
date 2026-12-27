"""Compare the same rankings under two synthetic definitions of relevance."""
import argparse
import json
from pathlib import Path
from statistics import mean
from benchmark import fixture, load_scorer, ROLE, SIZE

REPORT = Path(__file__).with_name("sensitivity.json")


def measure(scorer, seed):
    profiles, scores = fixture(seed)
    ids = range(SIZE)
    details = [scorer.fit_score_detail(p, ROLE) for p in profiles]
    if any("error" in d["reasons"] for d in details):
        raise ValueError("Profile scoring failed")

    def assessment(i):
        return profiles[i]["assessment_score"]

    def minimums(i):
        p = profiles[i]
        return p["experience_years"] >= 2 and len(p["skills"]) >= 3 and assessment(i) >= 60

    rankings = {
        "assessment": assessment,
        "profile": lambda i: (details[i]["eligible"], details[i]["points"]),
        "filteredAssessment": lambda i: (minimums(i), assessment(i)),
    }
    result = {"seed": seed}
    for name, key in rankings.items():
        selected = sorted(ids, key=key, reverse=True)[:150]
        result[name] = {
            "sample": sum(scores[i] >= 75 for i in selected),
            "sampleAndMinimums": sum(scores[i] >= 75 and minimums(i) for i in selected),
        }
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("repo", type=Path)
    parser.add_argument("--write", action="store_true")
    args = parser.parse_args()
    scorer = load_scorer(args.repo)
    runs = [measure(scorer, seed) for seed in range(2030, 2050)]
    averages = {key: {metric: mean(row[key][metric] for row in runs)
                      for metric in runs[0][key]} for key in runs[0] if key != "seed"}
    report = dict(averages=averages, runs=runs)
    print(averages)
    if args.write:
        REPORT.write_text(json.dumps(report, indent=2) + "\n", encoding="utf8")
    elif report != json.loads(REPORT.read_text(encoding="utf8")):
        raise SystemExit("Sensitivity results changed")
