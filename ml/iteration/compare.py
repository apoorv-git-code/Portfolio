"""Retrospective model comparison. Never replaces the served artifact."""

import argparse
import csv
import json
from pathlib import Path
import sys

import numpy as np
from sklearn.ensemble import GradientBoostingClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import brier_score_loss
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from xgboost import XGBClassifier

OUT = Path(__file__).resolve().parent
sys.path.insert(0, str(OUT.parent))
from train import MONTHS, SEED, choose_threshold, evaluate, load, review_budgets


def extra_fields(path, splits):
    # Use the same row filter as train.load and verify alignment against every
    # feature and label before pairing any extra columns with the base arrays.
    groups = {name: [] for name in splits}
    with path.open(encoding="utf-8", newline="") as stream:
        for row in csv.DictReader(stream):
            year = int(row["arrival_date_year"])
            month = MONTHS.index(row["arrival_date_month"]) + 1
            weekend = int(row["stays_in_weekend_nights"])
            weekday = int(row["stays_in_week_nights"])
            lead = int(row["lead_time"])
            adults = int(row["adults"])
            if min(weekend, weekday, lead) < 0 or weekend + weekday < 1 or not 1 <= adults <= 4:
                continue
            split = "train" if year < 2017 else "validation" if month <= 3 else "test"
            key = [int(row["hotel"] == "City Hotel"), lead, weekend + weekday, adults,
                   weekend, int(row["is_repeated_guest"]), int(row["is_canceled"])]
            groups[split].append((key, row["market_segment"], month))
    for split, records in groups.items():
        x, y = splits[split]
        np.testing.assert_array_equal([r[0] for r in records], np.column_stack([x, y]))
    encoder = OneHotEncoder(handle_unknown="ignore", sparse_output=False)
    encoder.fit([[r[1]] for r in groups["train"]])
    expanded = {s: np.column_stack([splits[s][0], encoder.transform([[r[1]] for r in rows])])
                for s, rows in groups.items()}
    return expanded, np.array([r[2] for r in groups["test"]])


def xgb():
    return XGBClassifier(n_estimators=100, max_depth=4, learning_rate=0.08,
                         tree_method="hist", random_state=SEED, n_jobs=1)


def logits(p):
    p = np.clip(p.astype(float), 1e-8, 1 - 1e-8)
    return np.log(p / (1 - p)).reshape(-1, 1)


def run(path):
    data = load(path)
    basic = {name: pair[0] for name, pair in data.items()}
    expanded, months = extra_fields(path, data)
    y_train, y_valid, y = (data[s][1] for s in ("train", "validation", "test"))
    short = basic["test"][:, 1] <= 7
    output = []
    for name, model, features in [
        ("Logistic regression", make_pipeline(StandardScaler(), LogisticRegression(random_state=SEED)), basic),
        ("Gradient boosting", GradientBoostingClassifier(n_estimators=60, max_depth=3,
                                                        learning_rate=0.1, random_state=SEED), basic),
        ("XGBoost", xgb(), basic),
        ("XGBoost + segment", xgb(), expanded),
    ]:
        model.fit(features["train"], y_train)
        valid = model.predict_proba(features["validation"])[:, 1]
        cutoff = choose_threshold(y_valid, valid)
        short_valid = basic["validation"][:, 1] <= 7
        short_cutoff = choose_threshold(y_valid[short_valid], valid[short_valid])
        # Fit log-odds recalibration on validation only. Do not change the
        # selected operating point or rank by rounded probabilities.
        calibration = LogisticRegression(random_state=SEED).fit(logits(valid), y_valid)
        scores = model.predict_proba(features["test"])[:, 1]
        adjusted = calibration.predict_proba(logits(scores))[:, 1]
        record = evaluate(name, y, scores, cutoff)
        record.update(
            brier=float(brier_score_loss(y, scores)),
            calibratedBrier=float(brier_score_loss(y, adjusted)),
            short=evaluate("Lead <= 7 days", y[short], scores[short], cutoff),
            shortLocal=evaluate("Separate short cutoff", y[short], scores[short], short_cutoff),
            budgets=review_budgets(y, scores),
            periods=[evaluate(label, y[mask], scores[mask], cutoff)
                     for label, mask in [("Apr-Jun", months <= 6), ("Jul-Aug", months > 6)]],
        )
        output.append(record)
        print(name, record["auc"], record["short"]["tp"], record["brier"], record["calibratedBrier"])
    return output


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("csv", type=Path)
    parser.add_argument("--track", action="store_true", help="Record results in a local MLflow file store")
    args = parser.parse_args()
    records = run(args.csv)
    report = OUT / "results.json"
    report.write_text(json.dumps(records, indent=2, allow_nan=False) + "\n", encoding="utf-8", newline="\n")
    if args.track:
        import mlflow
        mlflow.set_tracking_uri((Path.cwd() / "review" / "mlruns").as_uri())
        mlflow.set_experiment("hotel-cancellation-comparison")
        for record in records:
            with mlflow.start_run(run_name=record["name"]):
                mlflow.log_params({"seed": SEED, "model": record["name"], "cutoff": record["threshold"]})
                metrics = {k: record[k] for k in ("auc", "precision", "recall", "brier", "calibratedBrier")}
                metrics.update({f"precision_at_{b['percent']}": b["precision"] for b in record["budgets"]})
                metrics["short_recall"] = record["short"]["recall"]
                mlflow.log_metrics(metrics)
                mlflow.log_artifact(str(report))
                mlflow.log_artifact(__file__)


if __name__ == "__main__":
    main()
