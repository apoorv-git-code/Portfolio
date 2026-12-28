# Reborn on historical hiring data

Apoorv Mishra · UPES · Independent follow-up to IIT Delhi INNOV8 4.0

Which ranking would have surfaced more people who reached an interview or offer? Across 686 vacancies, **Reborn found 429 such candidates in 3,430 slots. BM25 found 400.** Each person counts once per vacancy. The difference was +0.85 percentage points, with a paired 95% interval of −0.09 to +1.81. This comparison leaves open both a small loss and a gain. It evaluates retrospective reranking within recruiter-linked pools. It cannot tell us whether showing these shortlists would change hiring decisions.

**The strongest engineering finding was about missing data.** When both policies already removed listed conflicts, excluding missing contract details added ten hits but left 46 more slots empty. Only 16 vacancies gained hits, seven lost hits and 663 saw no change. For a job search product, I would test asking about missing preferences before using them to exclude a role.

[Run the benchmark](#reproduce) · [Read the ranking code](evaluate.py) · [Inspect results](results.json) · [Check the cohort](cohort.json)

## Results at five

| Method | Hits | P@5 | Recall@5 | NDCG@5 | Fill | Empty |
|---|---:|---:|---:|---:|---:|---:|
| Skill overlap | 391 | 11.40% | 27.54% | 0.2060 | 100.00% | 0 |
| BM25 | 400 | 11.66% | 28.56% | 0.2158 | 100.00% | 0 |
| LSA | 412 | 12.01% | 29.27% | 0.2219 | 100.00% | 0 |
| Hybrid | 408 | 11.90% | 28.94% | 0.2173 | 100.00% | 0 |
| Reborn | 429 | 12.51% | 29.82% | 0.2210 | 100.00% | 0 |
| Allow unknown | 409 | 11.92% | 28.94% | 0.2176 | 99.94% | 2 |
| Listed match only | 419 | 12.22% | 29.66% | 0.2225 | 98.60% | 48 |

![Paired uncertainty intervals for precision differences in percentage points](intervals.svg)

The [original results](original.json) and [rerun](results.json) agree on all 28 aggregate metrics and the three originally reported intervals to seven decimal places. The rerun adds diagnostics, more contrasts and a separate tie analysis. **Listed** means the vacancy type appears in the candidate record. Current willingness was never verified.

| Question | Difference in precision, percentage points | Paired 95% interval | Additional empty slots |
|---|---:|---:|---:|
| Remove listed mismatches vs plain BM25 | +0.26 | −0.15 to +0.67 | 2 |
| Remove mismatches and unknowns vs plain BM25 | +0.55 | +0.06 to +1.05 | 48 |
| Exclude unknowns after removing mismatches | +0.29 | 0.00 to +0.58 | 46 |

**Correction to the original field study.** The +0.55 figure combines two exclusions. Only the last row isolates the treatment of unknowns. It adds ten hits across all vacancies and its lower endpoint rounds to zero. A missing preference deserves separate evaluation. The results do not establish that a job agent should reject unknowns.

## How much do the assumptions matter?

These are secondary analyses. The original seven rankings and seeded results above are unchanged.

| Check | Result | Why it matters |
|---|---|---|
| Draw five candidates uniformly per vacancy | Expected precision **10.72%** | Average each vacancy’s positive fraction. Dividing all positives by all pairs gives 7.97% and overweights larger pools. |
| Average over candidate ties at rank five | Reborn **12.14%**, BM25 **11.68%** | The paired gap falls to +0.47 points, with a separately bootstrapped 95% interval of −0.39 to +1.36. |
| Include 550 additional pools with zero recorded positives | Reborn **6.94%**, BM25 **6.47%** | All 1,236 pools with at least ten profiles contribute 6,180 slots. Hit totals stay fixed. This arithmetic check covers precision only. Recall is undefined for a vacancy with no positives. |

One practical failure is easy to miss. Reborn uses eligibility as a sorting key. **2,981 of the 3,430 slots went to candidates marked ineligible.** A product promising only eligible results would need a separate evaluation with a hard filter.

## Reproduce

Start in a clean Portfolio checkout. Create an environment with `python -m venv review/.venv` using CPython 3.14. Activate it with `review/.venv/Scripts/Activate.ps1` in PowerShell or `source review/.venv/bin/activate` in Bash. The reference run took about 20 seconds on Windows 11 with Python 3.14.6, NumPy 2.4.4 and pandas 3.0.1. The original notes specified Python 3.12 and NumPy 2.3.5. The rerun pins the versions actually tested.

```sh
git clone https://github.com/apoorv-git-code/Reborn.git review/reborn
git -C review/reborn checkout --detach 60b48517d47b843fc3c30a67703eeb1aa1fdbe7b
python -m pip install -r benchmarks/reborn/real/requirements.txt
```

Download the three original CSV files from [Zenodo record 21390581](https://zenodo.org/records/21390581) into ignored `review/elip/jth/`. Keep `candidates.csv`, `jobs.csv` and `history.csv` byte-for-byte intact. Check the publisher's checksums with `python benchmarks/reborn/real/zenodo.py review/elip/jth`. Publisher metadata could not be reached from the audit environment. The [SHA-256 fingerprints](audit.py) identify the exact local snapshot and guard against truncated downloads. They cannot independently authenticate its origin.

Run the complete historical benchmark with one command.

```sh
python benchmarks/reborn/real/evaluate.py
```

It checks file hashes, keys, references, upstream source hashes and import locations. It prints aggregate JSON to stdout and environment and timing to stderr. A mismatch with `results.json` exits nonzero and leaves the reference intact. Optional positional arguments are the data and Reborn directories, in that order.

```sh
python -m unittest discover -s benchmarks/reborn/real -v
python benchmarks/reborn/real/report.py --check
python benchmarks/reborn/real/audit.py review/elip/jth
python benchmarks/reborn/real/crosscheck.py review/elip/jth review/reborn
python benchmarks/reborn/benchmark.py review/reborn
python benchmarks/reborn/sensitivity.py review/reborn
```

The first two commands run in [CI](../../../.github/workflows/reborn-real.yml) with invented fixtures and published aggregates. The next two reconstruct the cohort and cross-check stage labels, scalar BM25, direct SVD, metric arithmetic and bootstrap intervals. The last two cover the [synthetic benchmark](../README.md). Run `report.py` without `--check` to rebuild the chart and print the Markdown table.

## How the sample was built

JTH covers recruitment in France from March 2018 through April 2025. The [cohort audit](cohort.json) starts with 37,554 candidates, 6,011 jobs and 42,288 application traces. Only 4,116 jobs appear in history. Collapse repeated candidate IDs within each job by taking the logical OR of the four dated interview fields and the proposed and accepted offer dates. This gives 41,308 distinct pairs. Identity here means the dataset ID.

Exclude 2,880 pools below ten distinct candidates and 550 remaining pools without positives. The 686 retained vacancies contain 18,364 pairs, 13,883 distinct candidates and 1,464 positive pairs. Of 395 repeated pairs in this subset, 16 have mixed labels. A first-interview-only check misses 93 positives. Only 304 pairs record an accepted offer. A missing event gets zero gain even though it may reflect incomplete observation. The sole pool reaching 150 candidates had no positives.

## Ranking rules

Split listed skills, extracted hard skills, programming languages and tools on semicolons. Trim, lowercase, remove blanks and `_rare_skill_`, then deduplicate. Each multiword skill is one binary term. Two jobs and 978 candidate occurrences have no remaining terms. Each job is a query. Statistics are local to its complete candidate pool, including candidates later filtered out.

1. **Overlap** counts shared terms.
2. **BM25** sums $\ln((N+1)/(df_t+0.5))$ over shared terms and multiplies by $2.2/[1+1.2(0.25+0.75L/\bar L)]$. Here $N$ counts candidates, $df_t$ counts profiles containing term $t$, and $L$ is skill count. An empty corpus scores zero.
3. **LSA** weights binary entries by $1+\ln((N+1)/(df_t+1))$ and normalizes rows and query to unit length, leaving zeros unchanged. For candidate matrix $X$ and query $q$, score $U_k U_k^T Xq$ with up to eight leading eigenvectors of $XX^T$ above eigenvalue $10^{-9}$. Round to ten decimals. Equal singular values near the cutoff can yield different bases across machines. The direct check skips the projection comparison for 18 pools with near-equal eighth and ninth values, including possible zero directions.
4. **Hybrid** adds LSA to BM25 divided by the pool maximum, floored at $10^{-9}$. These scales have no learned calibration.
5. **Reborn** calls [fit_score_detail](https://github.com/apoorv-git-code/Reborn/blob/60b48517d47b843fc3c30a67703eeb1aa1fdbe7b/innov8-battle-arena/logic/scoring.py) for each pair. It sorts by eligibility then points, descending. The adapter supplies required skills and experience bands mapped to 0, 3 and 6 years. It omits absent candidate experience and sends zero for an absent job minimum. Even zero triggers the upstream check for unknown experience. This affected 15,670 pairs including 10,376 with both fields missing. The scorer normalizes aliases, checks 60% coverage when required skills exist and applies risk heuristics. Skill, experience, assessment, city, notice and budget weights are 35, 20, 25, 10, 5 and 5. Missing fields invoke upstream defaults. Risk discounts points by a factor of $1-0.8r$ and zeros them at $r\ge0.6$. Sparse or nameless inputs can trigger penalties unrelated to actual fraud. Only 568 pairs passed eligibility. The ordering still filled **2,981 slots with ineligible profiles**. This is one component of the competition agent.
6. **Allow unknown** keeps BM25 order on exact semicolon-delimited contract matches plus blank candidate contracts.
7. **Listed match only** keeps just exact matches. Every selected job has one contract. There were 15,210 matches, 1,424 listed mismatches and 1,730 unknowns, with 1,325, 79 and 60 positives respectively. The strict policy underfilled 15 vacancies.

## Evaluation and sensitivity

Sort IDs then shuffle once per vacancy with Python seed `"2027-" + job_id`. Stable descending sorts share this tie order. Scores tied across ranks five and six for 500 Reborn and 118 BM25 pools. As a separate sensitivity check, count hits above the cutoff plus remaining places times the tied group's positive fraction. Uniform tie averaging gives 12.14% for Reborn and 11.68% for BM25, a +0.47 point gap before rounding. The original bootstrap conditions on the seeded order. For the separate tie-averaged interval, resample the per-vacancy differences in expected precision using the same index draws.

For each vacancy, divide hits by five for precision and by all its positives for recall. Divide returned count by five for fill. Sum binary gains discounted by $1/\log_2(i+1)$ from rank one to five, then divide by the ideal sum for up to five positives in the unfiltered pool. Empty slots earn zero. Average each metric equally over vacancies.

For each comparison subtract per-vacancy precision scores, resample 686 vacancy indices with replacement 10,000 times using NumPy default_rng(2027), and take the 2.5th and 97.5th percentiles of mean differences. The intervals are exploratory, unadjusted for multiple comparisons and potentially too narrow because 2,981 candidates recur across jobs. A zero-crossing interval does not establish equivalence.

## Why the simulation differs

In 20 pools of 500, eligibility-first assessment sorting averaged 104 hits at 150 versus 100.35 for Reborn under both [synthetic labels](../sensitivity.json). Assessment alone went from 105.95 with a hidden work sample alone to 83.75 when minimums were required too. The latter label rewards the filtering rule by construction. Historical pools have different fields, outcomes, competitors and cutoff. The ranking results answer different questions.

## Limits and next experiment

No event fields enter scores. Outcomes determine inclusion, however. Recruiter selection, exclusion of unsuccessful vacancies and incomplete follow-up can all bias apparent quality. Profiles are static, extracted fields may have changed, and full-pool statistics use candidates who may have arrived later. Profile creation dates follow job creation in 7,720 pairs and are missing in 2,087. Dates have noise and these counts alone cannot prove leakage. There is no as-of reconstruction, time split, causal estimate or fairness validation.

For a candidate-facing job agent, reverse the query direction and collect timestamped impressions and explicit preferences. Predefine a time-based evaluation, compare policies using the same fields, retain unsuccessful searches, and report user interest alongside fill, conflicts and missingness. Test flagging unknowns before adopting an exclusion rule.

## Development disclosure

AI assistance supported implementation, code review, test design, reruns and writing. The scoring loop makes no generative model calls. It does consume machine-extracted skill fields supplied by JTH. The original scorer runs locally and the independent checks use alternate calculations for labels, BM25, SVD, metrics and intervals.

## Attribution

Julien Romero, Yann Millet and Eric Behar. [JTH: A Dataset for Evaluating Cold-Start and Temporal Dynamics in Job Recommendation](https://doi.org/10.1145/3773078.3831846), RecSys 2026. The [authors](https://github.com/Aunsiels/JTH) describe the release under [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). Use for noncommercial research or teaching only. Do not re-identify people or companies or use these data commercially. This independent analysis groups, filters and scores the records and shares only aggregates. No endorsement is implied.
