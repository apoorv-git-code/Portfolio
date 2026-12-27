# What changed when I added market segment?

The best ranking in this comparison came from including the booking's market segment. At a review capacity of 10%, **66.4%** of the selected bookings canceled, compared with **51.3%** for XGBoost without that feature. Despite the improvement, the expanded model missed all 296 cancellations booked within seven days of arrival at its overall cutoff. The [live demo](https://portfolio-apoorv-mishra.vercel.app/#cancellation-study) still runs the original gradient boosting model with six inputs.

This is a retrospective follow-up. I reused the [original dataset and split](../README.md#data-and-scope), including the already examined April–August 2017 test window. The 27,741 arrivals in that window are separate from training and calibration. A new source or a later period would be needed to check generalization independently. The CSV cannot establish whether market segment was final when the booking was made.

## Compare the same review workload

Each cell in the last four columns gives precision among the highest scoring bookings at that capacity. Ties at the boundary share remaining places uniformly. The four capacities represent 1,387, 2,774, 5,548 and 13,870 reviews respectively.

| Model | ROC AUC | Top 5% | Top 10% | Top 20% | Top 50% |
| --- | ---: | ---: | ---: | ---: | ---: |
| Logistic regression | 0.629 | 50.2% | 53.7% | 52.8% | 50.6% |
| Gradient boosting | 0.635 | 48.3% | 52.2% | 56.2% | 50.3% |
| XGBoost | 0.629 | 47.7% | 51.3% | 54.1% | 50.1% |
| XGBoost + market segment | 0.687 | 58.0% | 66.4% | 64.1% | 53.6% |

Switching algorithms alone did little for ranking. The XGBoost pair isolates the additional field by using identical settings, with a one-hot encoder fitted on the training period only. Both use 100 trees, maximum depth 4, learning rate 0.08, histogram splits, one worker and seed 42. The top 5% was less precise than the top 10% for all four models. The very highest scores did not consistently identify the highest-risk bookings in this period.

## Bookings made at short notice

The short-lead group covers **all stay lengths** booked within seven days of arrival. Of 2,741 bookings, 296 canceled. I selected one cutoff to maximize F1 on all January–March validation arrivals and another using only short-lead validation arrivals. I applied both to the same short-lead test group.

| Model | Detected with overall cutoff | False alarms | Detected with short-lead cutoff | False alarms |
| --- | ---: | ---: | ---: | ---: |
| Logistic regression | 7 | 50 | 126 | 805 |
| Gradient boosting | 2 | 10 | 49 | 293 |
| XGBoost | 0 | 4 | 91 | 531 |
| XGBoost + market segment | 0 | 6 | 161 | 990 |

Lowering the expanded model's threshold from 0.3102 to 0.0969 caught 161 cancellations, but only 14.0% of those alerts were correct. Even within this group the expanded model had ROC AUC of only 0.595. Changing the cutoff alone leaves substantial overlap between canceled and completed stays.

## Calibration and time slices

I fitted logistic recalibration on the validation log odds, then compared mean squared probability error (Brier score, lower is better) on the same later arrivals. The cutoffs and review comparisons above use raw model scores. Both time slices below are subsets of the existing evaluation window.

| Model | Raw Brier | Recalibrated Brier | Apr–Jun AUC | Jul–Aug AUC |
| --- | ---: | ---: | ---: | ---: |
| Logistic regression | 0.2380 | 0.2416 | 0.666 | 0.578 |
| Gradient boosting | 0.2370 | 0.2384 | 0.670 | 0.576 |
| XGBoost | 0.2393 | 0.2392 | 0.663 | 0.574 |
| XGBoost + market segment | 0.2214 | 0.2207 | 0.712 | 0.643 |

Calibration slightly reduced squared error for the expanded model. All models ranked worse in July and August. This comparison cannot separate seasonal effects from differences in which guests booked.

## Reproduce locally

Use Python 3.11 in an isolated environment, working from the repository root. Download the [same checksum-verified CSV](../README.md#reproduce-the-experiment). The script writes [results.json](results.json) here and leaves the served model untouched.

```sh
python -m pip install -r ml/iteration/requirements.txt
python -B ml/iteration/compare.py ../hotels.csv
```

For optional local tracking, the following commands create four MLflow runs under the ignored directory `review/mlruns`. Each includes the evaluation code, results, cutoff, seed and metrics.

```sh
python -m pip install mlflow-skinny==2.22.2
python -B ml/iteration/compare.py ../hotels.csv --track
```
