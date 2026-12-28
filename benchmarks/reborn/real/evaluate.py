"""Retrospective JTH reranking. Only aggregate results leave this process."""
import argparse
from collections import Counter, defaultdict
import csv
from datetime import date
import hashlib
import json
import os
from pathlib import Path
import platform
import random
import sys
from time import perf_counter

for variable in ("OPENBLAS_NUM_THREADS", "MKL_NUM_THREADS", "OMP_NUM_THREADS"):
    os.environ[variable] = "1"

import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
from benchmark import load_scorer

K = 5
SEED = 2027
DRAWS = 10_000
HASHES = {
    "candidates": "4328ceb1678757ce19b62105e97cca70759f38c332bef13cf9746badbbf3f692",
    "history": "0348bb0017156a91fe40fdd4346846982587940a0796dae3941da55312ade2a3",
    "jobs": "5bcd9e4379e558b98418e2242d321757612a96887b934e0d3ece6eb4a9952628",
}
EVENTS = ("1st_interview_date", "2nd_interview_date", "3rd_interview_date",
          "4th_interview_date", "job_offer_proposed_date", "job_offer_accepted_date")
FIELDS = ("skills", "llm_hard_skills", "llm_programming_languages", "llm_tools_technologies")
DISCOUNT = 1 / np.log2(np.arange(2, K + 2))


def read(folder, name):
    path = folder / (name + ".csv")
    with path.open("rb") as source:
        if hashlib.file_digest(source, "sha256").hexdigest() != HASHES[name]:
            raise ValueError(f"Unexpected JTH bytes in {path.name}")
    with path.open(encoding="utf-8-sig", newline="") as source:
        yield from csv.DictReader(source)


def index(rows, field):
    result = {}
    for row in rows:
        key = row[field]
        if not key or key in result:
            raise ValueError(f"Missing or duplicate {field}")
        result[key] = row
    return result


def pools(history):
    groups = defaultdict(dict)
    for row in history:
        group = groups[row["job_id"]]
        key = row["candidate_id"]
        dates = [date.fromisoformat(row[e].strip()) for e in EVENTS if row[e].strip()]
        group[key] = group.get(key, False) or bool(dates)
    return groups


def selected(group):
    return len(group) >= 10 and any(group.values())


def skills(row):
    return sorted({s.strip().lower() for field in FIELDS for s in row[field].split(";")}
                  - {"", "_rare_skill_"})


def years(row):
    return {"": None, "0-2 years": 0, "3-6 years": 3, "+6 years": 6}[row["years_experience"]]


def lexical(docs, query):
    n = len(docs)
    vocab = {s: i for i, s in enumerate(sorted(set(query).union(*docs)))}
    matrix = np.zeros((n + 1, len(vocab)))
    for i, doc in enumerate(docs + [query]):
        matrix[i, [vocab[s] for s in doc]] = 1
    candidates, job = matrix[:-1], matrix[-1]
    df = candidates.sum(axis=0)
    lengths = candidates.sum(axis=1)
    overlap = candidates @ job
    weighted = candidates @ (job * np.log((n + 1) / (df + .5)))
    norm = .25 + .75 * lengths / max(lengths.mean(), 1e-9)
    bm = weighted * 2.2 / (1 + 1.2 * norm)

    # The views candidates and job now hold unit-normalized TF-IDF vectors.
    matrix *= 1 + np.log((n + 1) / (df + 1))
    matrix /= np.maximum(np.linalg.norm(matrix, axis=1, keepdims=True), 1e-10)
    values, basis = np.linalg.eigh(candidates @ candidates.T)
    u = basis[:, values > 1e-9][:, -8:]
    lsa = np.round(u @ (u.T @ (candidates @ job)), 10)
    return dict(overlap=overlap, bm25=bm, lsa=lsa, hybrid=bm / max(bm.max(), 1e-9) + lsa)


def contract(candidate, job):
    if not job:
        raise ValueError("JTH expects a job contract")
    return job in candidate.split(";") if candidate else None


def top(rank, subset):
    return sorted(subset, key=rank.__getitem__, reverse=True)[:K]


def metrics(labels, positives):
    if not positives or len(labels) > K or sum(labels) > positives:
        raise ValueError("Invalid shortlist or positive count")
    hits = sum(labels)
    dcg = np.dot(labels, DISCOUNT[:len(labels)])
    return [hits / K, hits / positives, dcg / DISCOUNT[:positives].sum(), len(labels) / K]


def expected_hits(scores, labels):
    """Expected hits when the remaining places are uniform draws from a tie."""
    cutoff = sorted(scores, reverse=True)[K - 1]
    above = [hit for score, hit in zip(scores, labels) if score > cutoff]
    tied = [hit for score, hit in zip(scores, labels) if score == cutoff]
    return sum(above) + (K - len(above)) * sum(tied) / len(tied)


def rank_pool(rows, job, scorer, audit):
    docs, query = [skills(r) for r in rows], skills(job)
    ranks = lexical(docs, query)
    req = dict(required_skills=query, min_exp=years(job) or 0)
    scores, allowed, known = [], [], []
    audit["jobs_missing_experience"] += years(job) is None
    audit["empty_queries"] += not query
    for i, row in enumerate(rows):
        profile = dict(skills=docs[i])
        if years(row) is not None:
            profile["experience_years"] = years(row)
        detail = scorer.fit_score_detail(profile, req)
        if "error" in detail["reasons"]:
            raise RuntimeError("Upstream profile scoring failed")
        scores.append((detail["eligible"], detail["points"]))
        state = contract(row["contract_type"], job["contract_type"])
        if state is not False:
            allowed.append(i)
        if state:
            known.append(i)
        audit["unknown_contract"] += state is None
        audit["mismatch"] += state is False
        audit["empty_profiles"] += not docs[i]
        audit["missing_experience"] += years(row) is None
        audit["unverified_experience"] += "exp_unverified" in detail["reasons"]
        audit["both_missing_experience"] += years(row) is None and years(job) is None
        audit["eligible"] += detail["eligible"]
    ranks["reborn"] = scores
    order = {k: top(v, range(len(rows))) for k, v in ranks.items()}
    for key in ("bm25", "reborn"):
        values = sorted(ranks[key], reverse=True)
        audit[key + "_cutoff_ties"] += int(values[K-1] == values[K])
    audit["ineligible_backfills"] += sum(not scores[i][0] for i in order["reborn"])
    order["bm25_allow_unknown"] = top(ranks["bm25"], allowed)
    order["bm25_require_known"] = top(ranks["bm25"], known)
    return order, ranks


def interval(diff, indices):
    low, high = np.quantile(diff[indices].mean(axis=1), [.025, .975])
    return dict(delta=round(float(diff.mean()), 7), ci95=np.round([low, high], 7).tolist())


def evaluate(folder, scorer):
    jobs = index(read(folder, "jobs"), "job_id")
    people = index(read(folder, "candidates"), "candidate_id")
    history = index(read(folder, "history"), "application_id")
    groups = pools(history.values())
    audit = Counter(jobs=len(jobs), candidates=len(people), applications=len(history),
                    linked_jobs=len(groups), distinct_pairs=sum(map(len, groups.values())))
    stats = defaultdict(list)
    tie_means = defaultdict(list)
    prevalence = []
    unique = set()
    pairs = positives = 0
    for jid, group in sorted(groups.items()):
        if jid not in jobs or group.keys() - people.keys():
            raise ValueError("Broken JTH reference")
        audit["large_pools"] += len(group) >= 10
        if len(group) >= 10:
            audit["large_pool_pairs"] += len(group)
        if not selected(group):
            continue
        pairs += len(group)
        hits = sum(group.values())
        positives += hits
        prevalence.append(hits / len(group))
        unique.update(group)
        ids = sorted(group)
        random.Random(f"{SEED}-{jid}").shuffle(ids)
        order, ranks = rank_pool([people[i] for i in ids], jobs[jid], scorer, audit)
        outcomes = [group[i] for i in ids]
        for name, scores in ranks.items():
            tie_means[name].append(expected_hits(scores, outcomes) / K)
        for name, chosen in order.items():
            labels = [group[ids[i]] for i in chosen]
            stats[name].append(metrics(labels, hits))
            audit[name + "_hits"] += sum(labels)
            audit[name + "_empty"] += K - len(labels)
    n = len(stats["bm25"])
    if not n:
        raise ValueError("No qualifying vacancies")
    audit["distinct_selected_candidates"] = len(unique)
    columns = ("precision", "recall", "ndcg", "fill")
    averages = {k: dict(zip(columns, np.mean(v, axis=0).round(7).tolist())) for k, v in stats.items()}
    indices = np.random.default_rng(SEED).integers(n, size=(DRAWS, n))
    precision = {k: np.array(v)[:, 0] for k, v in stats.items()}
    comparisons = {k: interval(v - precision["bm25"], indices)
                   for k, v in precision.items() if k != "bm25"}
    contrast = precision["bm25_require_known"] - precision["bm25_allow_unknown"]
    # Zero-positive pools contribute no hits under any ordering. Only fixed-budget
    # precision is extended here, since recall would divide by zero.
    extended = {k: round(audit[k + "_hits"] / (K * audit["large_pools"]), 7) for k in stats}
    tie_diff = np.subtract(tie_means["reborn"], tie_means["bm25"])
    sensitivity = {
        "random_expected_precision": round(float(np.mean(prevalence)), 7),
        "precision_including_zero_positive_pools": extended,
        "tie_averaged_reborn_minus_bm25": interval(tie_diff, indices),
        "strict_vs_allow_vacancies": {
            "more_hits": int(sum(contrast > 0)),
            "same_hits": int(sum(contrast == 0)),
            "fewer_hits": int(sum(contrast < 0)),
        },
    }
    return dict(vacancies=n, pairs=pairs, positives=positives, metrics=averages,
                sensitivity=sensitivity,
                tie_averaged_precision={k: round(float(np.mean(v)), 7) for k, v in tie_means.items()},
                precision_difference_vs_bm25=comparisons,
                strict_minus_allow_unknown=interval(contrast, indices), audit=dict(audit))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("data", type=Path, nargs="?", default=Path("review/elip/jth"))
    parser.add_argument("repo", type=Path, nargs="?", default=Path("review/reborn"))
    args = parser.parse_args()
    start = perf_counter()
    scorer = load_scorer(args.repo)
    logic = args.repo.resolve() / "innov8-battle-arena" / "logic"
    for module in ("scoring", "normalize", "fraud"):
        if Path(sys.modules[module].__file__).resolve() != logic / (module + ".py"):
            raise RuntimeError("Unexpected scorer import")
    report = evaluate(args.data, scorer)
    print(json.dumps(report, indent=2))
    print(platform.platform(), platform.python_version(), "numpy", np.__version__,
          "pandas", scorer.pd.__version__, f"{perf_counter()-start:.2f}s", file=sys.stderr)
    if report != json.loads((HERE / "results.json").read_text()):
        raise SystemExit("Aggregate results differ from reference. Inspect stdout.")


if __name__ == "__main__":
    main()
