"""Independent checks using stage labels, scalar BM25, SVD and integer hit counts."""
from collections import Counter
import math
import random
import sys
from pathlib import Path
import audit
import evaluate as e
import numpy as np
import pandas as pd


def expected(rank, y):
    # Expected number of hits with uniformly random ordering inside cutoff ties.
    cutoff = sorted(rank, reverse=True)[4]
    higher = [i for i, x in enumerate(rank) if x > cutoff]
    tied = [i for i, x in enumerate(rank) if x == cutoff]
    return sum(y[i] for i in higher) + (5-len(higher))*np.mean([y[i] for i in tied])


def verify(folder, repo):
    audit.verify(folder)
    scorer = e.load_scorer(repo)
    h = pd.read_csv(folder / "history.csv", dtype=str, keep_default_na=False)
    h["y"] = h.last_stage_reached.str.contains("Interview|Offer")
    pairs = h.groupby(["job_id", "candidate_id"]).y.max()
    dated = e.pools(e.read(folder, "history"))
    if pairs.to_dict() != {(j, c): y for j, pool in dated.items() for c, y in pool.items()}:
        raise ValueError("Stage and date labels disagree")
    people = e.index(e.read(folder, "candidates"), "candidate_id")
    jobs = e.index(e.read(folder, "jobs"), "job_id")
    totals = Counter()
    hit_counts = []
    alternative = Counter()
    tie_gaps = []
    for jid, sub in pairs.groupby(level=0):
        if len(sub) < 10 or not sub.any():
            continue
        labels = sub.droplevel(0).to_dict()
        ids = sorted(labels)
        random.Random("2027-" + jid).shuffle(ids)
        y = [int(labels[i]) for i in ids]
        rows = [people[i] for i in ids]
        job = jobs[jid]
        order, _ = e.rank_pool(rows, job, scorer, Counter())
        docs = [set(e.skills(r)) for r in rows]
        q = set(e.skills(job))
        n = len(rows)
        freq = Counter(s for d in docs for s in d)
        avg = sum(map(len, docs))/n or 1
        bm = [sum(math.log1p((n-freq[s]+.5)/(freq[s]+.5)) for s in sorted(d & q))
              * 2.2 / (1+1.2*(.25+.75*len(d)/avg)) for d in docs]
        ref = e.lexical([sorted(d) for d in docs], sorted(q))
        np.testing.assert_allclose(bm, ref["bm25"], atol=1e-12)
        np.testing.assert_array_equal([len(d & q) for d in docs], ref["overlap"])
        matrix = np.array([[int(s in d)*(1+math.log((1+n)/(1+freq[s])))
                            for s in sorted(set(freq)|q)] for d in docs+[q]])
        matrix /= np.maximum(np.linalg.norm(matrix, axis=1, keepdims=True), 1e-10)
        u, singular, _ = np.linalg.svd(matrix[:-1], full_matrices=False)
        u = u[:, singular**2 > 1e-9][:, :8]
        if len(singular) > 8 and abs(singular[7]-singular[8]) < 1e-10:
            totals["degenerate"] += 1
        else:
            proj = u @ u.T @ matrix[:-1] @ matrix[-1]
            np.testing.assert_allclose(proj, ref["lsa"], atol=1e-8)
        profile_scores = []
        for d, r in zip(docs, rows):
            p = {"skills": sorted(d)}
            if e.years(r) is not None:
                p["experience_years"] = e.years(r)
            detail = scorer.fit_score_detail(p, dict(required_skills=sorted(q), min_exp=e.years(job) or 0))
            profile_scores.append((detail["eligible"], detail["points"]))
        for k, rank in [("reborn", profile_scores), ("bm25", ref["bm25"])]:
            alternative[k] += expected(rank, y)
        tie_gaps.append((expected(profile_scores, y) - expected(ref["bm25"], y)) / 5)
        counts = {}
        for key, indices in order.items():
            outcomes = [y[i] for i in indices]
            count = counts[key] = sum(outcomes)
            dcg = lambda a: sum(x/math.log2(i+2) for i, x in enumerate(a))
            totals[key, "precision"] += count / 5
            totals[key, "recall"] += count / sum(y)
            totals[key, "ndcg"] += dcg(outcomes)/dcg(sorted(y, reverse=True)[:5])
            totals[key, "fill"] += len(indices)/5
        hit_counts.append(counts)
    report = e.json.loads((e.HERE / "results.json").read_text())
    n = len(hit_counts)
    for (k, col), value in [(k,v) for k,v in totals.items() if isinstance(k,tuple)]:
        np.testing.assert_allclose(value/n, report["metrics"][k][col], atol=5.01e-8, rtol=0)
    sizes = pairs.groupby(level=0).size()
    rates = pairs.groupby(level=0).mean()[sizes >= 10]
    checks = report["sensitivity"]
    np.testing.assert_allclose(rates[rates > 0].mean(), checks["random_expected_precision"], atol=5.01e-8)
    counts = pd.DataFrame(hit_counts)
    for method, value in checks["precision_including_zero_positive_pools"].items():
        np.testing.assert_allclose(counts[method].sum() / (5 * len(rates)), value, atol=5.01e-8)
    draws = np.random.default_rng(2027).choice(n, (10000,n), replace=True)
    gap_ci = np.percentile(np.array(tie_gaps)[draws].mean(axis=1), [2.5, 97.5])
    np.testing.assert_allclose(gap_ci, checks["tie_averaged_reborn_minus_bm25"]["ci95"], atol=5.01e-8)
    for key, value in report["precision_difference_vs_bm25"].items():
        diff = (counts[key] - counts.bm25).to_numpy()
        ci = np.percentile(diff[draws].sum(axis=1)/(5*n), [2.5,97.5])
        np.testing.assert_allclose(ci, value["ci95"], atol=5.01e-8, rtol=0)
    change = (counts.bm25_require_known - counts.bm25_allow_unknown).to_numpy()
    ci = np.percentile(change[draws].sum(axis=1)/(5*n), [2.5,97.5])
    np.testing.assert_allclose(ci, report["strict_minus_allow_unknown"]["ci95"], atol=5.01e-8)
    for key in alternative:
        np.testing.assert_allclose(alternative[key]/(5*n), report["tie_averaged_precision"][key],
                                   atol=5.01e-8, rtol=0)
    print("Pools", n, "ambiguous SVD cutoffs", totals["degenerate"])
    print("Expected precision under uniform ties", {k:float(v/(5*n)) for k,v in alternative.items()})


if __name__ == "__main__":
    verify(Path(sys.argv[1]), Path(sys.argv[2]))
