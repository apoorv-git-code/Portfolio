"""Run Reborn's pinned final-round scoring functions on synthetic profiles."""
import argparse
import hashlib
import json
from pathlib import Path
import platform
from random import Random
from statistics import median
import sys
from time import perf_counter

SEED = 2029
SIZE = 500
REPEATS = 7
REPORT = Path(__file__).with_name("results.json")
SKILLS = ["Python", "SQL", "Docker", "Linux", "Git"]
ROLE = dict(required_skills=SKILLS, min_exp=2, city="Dehradun", bar=60)


def load_scorer(repo):
    logic = repo.resolve() / "innov8-battle-arena" / "logic"
    for module, expected in {
        "scoring": "f632db303c51b432bc40491e6b8db57a427e0800ccd0ce6ce49c12115183eabc",
        "fraud": "b6380ec2dedb5fc5b1caf128cc397e280c53f44f5091a3ac715cc94b42853ed7",
        "normalize": "f20fcbbfffa38042ae2a2f090650fdece4432a8d9ed4d7b79bd4045b13a7be87",
    }.items():
        data = (logic / f"{module}.py").read_text(encoding="utf8").replace("\n", "\r\n")
        if hashlib.sha256(data.encode()).hexdigest() != expected:
            raise ValueError(f"{module}.py differs from the pinned revision")
    sys.path.insert(0, str(logic))
    import scoring
    return scoring


def fixture(seed=SEED):
    rng = Random(seed)
    profiles, samples = [], []
    for _ in range(SIZE):
        ability = rng.random()
        profiles.append(dict(
            skills=[s for s in SKILLS if rng.random() < .25 + .7 * ability],
            experience_years=rng.randint(1, 6),
            city=rng.choice(["Dehradun", "Delhi"]),
            assessment_score=max(15, min(100, round(rng.gauss(35 + 60 * ability, 14)))),
        ))
        # The separate, noisy work sample is never supplied to a ranking method.
        samples.append(round(rng.gauss(35 + 60 * ability, 10)))
    return profiles, samples


def run(repo):
    scoring = load_scorer(repo)
    profiles, samples = fixture()
    ids = range(SIZE)

    def summary():
        pairs = scoring.rank_summaries(profiles, ROLE)
        if not any(score for _, score in pairs):
            raise ValueError("Summary scorer returned only zeros")
        return [i for i, _ in pairs]

    def full():
        scores = [scoring.fit_score_detail(p, ROLE) for p in profiles]
        if any("error" in s["reasons"] for s in scores):
            raise ValueError("Profile scorer failed")
        return sorted(ids, key=lambda i: (scores[i]["eligible"], scores[i]["points"]), reverse=True)

    methods = {
        "Skill count": lambda: sorted(ids, key=lambda i: len(profiles[i]["skills"]), reverse=True),
        "Assessment": lambda: sorted(ids, key=lambda i: profiles[i]["assessment_score"], reverse=True),
        "Reborn listing": summary,
        "Reborn profile": full,
    }
    rows = []
    for name, rank in methods.items():
        order = rank()
        if sorted(order) != list(ids):
            raise ValueError("Expected a complete permutation")
        durations = []
        for _ in range(REPEATS):
            start = perf_counter()
            repeat = rank()
            durations.append((perf_counter() - start) * 1000)
            if repeat != order:
                raise ValueError("Ranking changed across runs")
        hits = [sum(samples[i] >= 75 for i in order[:k]) for k in (10, 50, 150)]
        rows.append(dict(name=name, hits=hits, medianMs=round(median(durations), 3)))

    def example(i):
        return dict(index=i, rank=order.index(i) + 1, sample=samples[i], **profiles[i],
                    detail=scoring.fit_score_detail(profiles[i], ROLE))

    return dict(seed=SEED, size=SIZE, relevant=sum(s >= 75 for s in samples),
                rows=rows, repeats=REPEATS, python=platform.python_version(), os=platform.system(),
                falsePositive=example(next(i for i in order[:150] if samples[i] < 75)),
                missed=example(max(order[150:], key=samples.__getitem__)))


def deterministic(report):
    return {k: v for k, v in report.items() if k not in ("python", "os", "rows")} | {
        "hits": {row["name"]: row["hits"] for row in report["rows"]}}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("repo", type=Path, help="Path to the pinned Reborn checkout")
    parser.add_argument("--write", action="store_true", help="Update the published report")
    args = parser.parse_args()
    result = run(args.repo)
    output = json.dumps(result, indent=2) + "\n"
    print(output)
    if args.write:
        REPORT.write_text(output, encoding="utf8")
    elif deterministic(result) != deterministic(json.loads(REPORT.read_text(encoding="utf8"))):
        raise SystemExit("Results differ from the recorded run")
