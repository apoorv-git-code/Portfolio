# How do the Reborn final-round scorers rank synthetic profiles?

The [public Reborn revision](https://github.com/apoorv-git-code/Reborn/tree/60b48517d47b843fc3c30a67703eeb1aa1fdbe7b) includes the final agent's listing and detailed profile scoring functions. It does not contain the earlier ensemble ranking runs or their labels. **This test cannot reproduce or validate the competition result of 100 hits at 150.** It tests the final scorers against a new simulated objective.

## Reproduce

From the Portfolio root, use a clean Python 3.11 environment and Git. The runner checks the source hashes of the three upstream Python files before import. No arena server, credentials, language model or candidate data are needed.

```sh
git clone https://github.com/apoorv-git-code/Reborn.git review/reborn
git -C review/reborn checkout --detach 60b48517d47b843fc3c30a67703eeb1aa1fdbe7b
python -m pip install pandas==2.2.3 numpy==2.2.6
python benchmarks/reborn/benchmark.py review/reborn
```

The command prints the measurements and fails if hit counts or error examples differ from [the recorded run](results.json). Use `--write` only to replace that report after reviewing a change. The website reads its numbers directly from the report.

## Test design

```mermaid
flowchart LR
  Pool[Seeded generator] --> Fields[Visible profile fields]
  Pool --> Label[Hidden work sample]
  Fields --> Simple[Two baselines]
  Fields --> Agent[Two Reborn scorers]
  Simple --> Lists[Ranked IDs]
  Agent --> Lists
  Lists --> Hits[Count hits at 10, 50 and 150]
  Label --> Hits
```

One random seed (2029) creates a pool of 500 fictional profiles. A hidden factor drawn uniformly from 0 to 1 sets the probability of each of five skills to 0.25 + 0.7 × factor. Each profile gets two independent noisy measurements around 35 + 60 × factor. The visible assessment has a standard deviation of 14 and is clipped to 15–100. The hidden work sample has a standard deviation of 10 and is an unbounded index. Both are rounded to integers. Experience and location are drawn independently.

A hit means the hidden work sample reached 75. Exactly 157 profiles passed. Hits@k counts those profiles in the first k positions. Equal scores retain the original input order.

| Ranking rule | Hits@10 | Hits@50 | Hits@150 | Median ms per 500 |
| --- | ---: | ---: | ---: | ---: |
| Number of role skills | 8 | 37 | 96 | 0.039 |
| Assessment only | 8 | 42 | 101 | 0.040 |
| Reborn listing | 5 | 29 | 72 | 110.757 |
| Reborn profile | 6 | 36 | 87 | 150.848 |

The listing method calls [rank_summaries](https://github.com/apoorv-git-code/Reborn/blob/60b48517d47b843fc3c30a67703eeb1aa1fdbe7b/innov8-battle-arena/logic/scoring.py). The profile method calls `fit_score_detail`, orders eligible profiles first, then sorts each group by points. This ordering is a benchmark choice. The test role asks for Python, SQL, Docker, Linux and Git, at least two years of experience, an assessment of 60 and the city Dehradun. No personal names are supplied, so all profiles receive the same missing-name penalty.

The recorded run used Windows and Python 3.11.6. Each method warmed up once before seven measured calls. Timings include scoring and sorting the whole pool, excluding imports, generation, network activity and any language model calls. The two baselines operate on clean fields while the Reborn functions also normalize inputs and assess fraud risk. The times are machine-specific and do not measure the competition pipeline.

## What went wrong?

The profile scorer found 14 fewer hits at 150 than the assessment baseline. The fixture rewards a noisy signal shared with the assessment. The agent also checks constraints that this target ignores.

- Profile 405 scored 115 on the hidden index and 82 on the assessment. One year of experience failed the two-year minimum, placing it at rank 270.
- Profile 166 passed every eligibility check and ranked fifth. Its assessment was 92 but its hidden index was 72, below the relevance cutoff.

## Does the target change the conclusion?

Run `python benchmarks/reborn/sensitivity.py review/reborn` for [20 additional pools](sensitivity.json) with seeds 2030–2049. For each ranking we count the same 150 positions twice. First we require only the hidden work sample. Then we also require two years of experience, at least three of the five skills and an assessment of 60 or higher. The filtered baseline sorts profiles meeting those three minimums first, then by assessment.

| Mean hits at 150 | Sample only | Sample and minimums |
| --- | ---: | ---: |
| Assessment | 105.95 | 83.75 |
| Reborn profile | 100.35 | 100.35 |
| Assessment with minimums | 104.00 | 104.00 |

The profile scorer overtook the unfiltered baseline when the target included constraints it checks. A simple baseline given the same constraints still did better on average. This simulation deliberately shares signals between the rankings and labels. It provides no evidence about actual hiring outcomes or the relative quality of the original ensembles.
