# Which hotel bookings were canceled?

This retrospective experiment uses six booking fields to rank cancellation risk. On 27,741 later arrivals, gradient boosting reached **0.635 ROC AUC**. It caught 90.2% of cancellations overall, yet caught only **2 of 296** when guests booked at most a week ahead. That gap limits what the overall score can tell us.

## Reproduce the experiment

From the repository root, use Python 3.11 in an activated virtual environment. The recorded run used Python 3.11.6. Save the CSV outside the repository.

```sh
python -m pip install -r ml/requirements.txt
curl -fL https://raw.githubusercontent.com/rfordatascience/tidytuesday/master/data/2020/2020-02-11/hotels.csv -o ../hotels.csv
python ml/train.py ../hotels.csv
```

The script verifies the CSV checksum, prints the split counts and subgroup results, and regenerates [model.json](model.json) and [results.json](results.json). It compares the serialized model against scikit-learn on every test row before writing either file. The largest absolute score difference in this run was 2.22 × 10⁻¹⁶, with identical classifications on all 27,741 rows. Small numerical differences across platforms are possible.

## Data and scope

Nuno Antonio, Ana de Almeida and Luis Nunes published [Hotel booking demand datasets](https://doi.org/10.1016/j.dib.2018.11.126) in *Data in Brief*. The experiment uses the [TidyTuesday distribution from February 11, 2020](https://github.com/rfordatascience/tidytuesday/tree/main/data/2020/2020-02-11) combining one city hotel and one resort hotel.

The raw CSV contains 119,390 rows. The demo covers overnight stays with one to four adults. Filtering first by party size excludes 403 rows with no adults and 16 with more than four adults. Of the remaining rows, 645 had no overnight stay. The script also requires nonnegative lead time and night counts. In total, 118,326 records remain. Identical feature vectors can represent different bookings, so the script retains them.

The label is `is_canceled` (1 means canceled). Scheduled arrival determines the split and never enters the model.

| Split | Scheduled arrivals | Rows | Cancellations | Rate |
| --- | --- | ---: | ---: | ---: |
| Train | July 2015 – December 2016 | 77,879 | 28,377 | 36.44% |
| Validation | January – March 2017 | 12,706 | 4,264 | 33.56% |
| Test | April – August 2017 | 27,741 | 11,435 | 41.22% |

The model consumes exactly these integer inputs in order.

| Index | Browser input | CSV mapping |
| ---: | --- | --- |
| 0 | `cityHotel` | `hotel`, 1 for city and 0 for resort |
| 1 | `leadDays` | `lead_time` |
| 2 | `nights` | `stays_in_weekend_nights` + `stays_in_week_nights` |
| 3 | `adults` | `adults` |
| 4 | `weekendNights` | `stays_in_weekend_nights` |
| 5 | `repeatedGuest` | `is_repeated_guest`, 1 for a returning guest and 0 otherwise |

## Model comparison

The prior baseline assigns every booking the training cancellation rate. Logistic regression standardizes inputs using training data only. Gradient boosting fits 60 trees with maximum depth 3 and learning rate 0.1. The random seed is 42.

For each model, the script picks the validation score cutoff that maximizes F1, choosing the lowest cutoff in a tie. A score equal to the cutoff counts as positive. The constant baseline therefore flags every booking. Models and cutoffs stay fixed during test evaluation. ROC AUC measures ranking across thresholds. Precision, recall and F1 use each model’s own cutoff.

| Model | Cutoff | Test ROC AUC | Precision | Recall | F1 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Prior baseline | 0.3644 | 0.500 | 0.412 | 1.000 | 0.584 |
| Logistic regression | 0.2767 | 0.629 | 0.466 | 0.864 | 0.606 |
| Gradient boosting | 0.2801 | 0.635 | 0.466 | 0.902 | 0.614 |

Boosting caught 434 more cancellations than logistic regression at the cost of 527 additional false alarms. Its small ranking advantage on one time window needs validation on fresh data. The model flagged 22,156 bookings (79.9% of the test set), including 11,839 false positives. At a fixed review capacity of 10%, logistic regression had higher precision (53.7%) than gradient boosting (52.2%). The [follow-up comparison](iteration/) evaluates XGBoost with and without market segment, probability recalibration and a separate threshold for short lead times.

## Where the model struggled

These diagnostic slices use the same boosted model and cutoff throughout. No group-specific tuning was applied.

| Test slice | Rows | Actual cancellations | Detected | Missed | False alarms | Recall |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Lead time ≤ 7 days | 2,741 | 296 | 2 | 294 | 10 | 0.68% |
| Lead time > 7 days | 25,000 | 11,139 | 10,315 | 824 | 11,829 | 92.60% |
| City | 19,043 | 8,369 | 7,953 | 416 | 8,646 | 95.03% |
| Resort | 8,698 | 3,066 | 2,364 | 702 | 3,193 | 77.10% |

Most cancellations occurred in the longer lead-time group, which dominates overall recall. Among guests booking within seven days, the model flagged only 12 of 2,741 bookings. These groups describe historical performance and cannot establish why an individual canceled.

## Leakage and limitations

The feature list excludes outcome fields such as reservation status and status date, as well as changes and assigned rooms. However, an arrival split cannot reconstruct what was available when each reservation was created. A later arrival can be booked before an earlier arrival’s label becomes known. The CSV also cannot verify that every retained field remained unchanged after booking. A prospective backtest would require booking-time snapshots, a cutoff for when labels became available, and a fresh evaluation window.

The data cover only two hotels and end in 2017. Hotel type also identifies the property, so the hotel comparison cannot isolate an effect of property type. Seasonality, changes in cancellation rates and repeated guests across periods limit generalization. Treat the browser output as an uncalibrated model score for exploration. The experiment does not establish an individual guest’s true probability or justify automated booking decisions.

## Browser inference

The export stores the initial log odds in `bias`. Each tree starts at index 0. A node contains `[featureIndex, threshold, leftIndex, rightIndex, leafValue]`. Take the left branch for values less than or equal to the threshold. A feature index of −1 indicates a leaf whose value already includes the learning rate. Add each leaf to the running total starting with the bias, then apply the sigmoid once. Use the full cutoff in `results.json` for classification. Its three examples are illustrative inputs for checking the browser implementation.

## Prediction API

The [interactive model](https://portfolio-apoorv-mishra.vercel.app/#cancellation-study) and [Vercel endpoint](../api/predict.js) use the same [tree traversal code](../src/lib/cancellation.js). Run `node ml/check.mjs` with Node 22.12+ to compare both implementations against the Python example scores and check the validation boundaries.

```sh
curl 'https://portfolio-apoorv-mishra.vercel.app/api/predict?cityHotel=1&leadDays=90&nights=3&adults=2&weekendNights=1&repeatedGuest=0'
```

Send all six integer fields. The demo accepts 0 or 1 for each binary flag, 0–365 days of lead time, 1–14 nights, 1–4 adults and a feasible count of weekend nights for that length of stay. The endpoint returns the model version, raw score, threshold and whether the score meets the threshold. Missing or invalid combinations return HTTP 400. GET without parameters returns the input ranges. No booking is created.
