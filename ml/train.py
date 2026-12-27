"""Train the cancellation models and export an inference-only tree ensemble."""

import argparse
import csv
from datetime import date
from hashlib import sha256
import json
from math import exp, log
from pathlib import Path

import numpy as np
from sklearn.dummy import DummyClassifier
from sklearn.ensemble import GradientBoostingClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import confusion_matrix, precision_recall_curve, roc_auc_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

OUT = Path(__file__).resolve().parent
CSV_HASH = "7c2ae42a7353905ea136e5c2287f17c92c5435826598bfbb8491c6f0c7b1fc06"
MONTHS = "January February March April May June July August September October November December".split()
SEED = 42


def load(path):
    if sha256(path.read_bytes()).hexdigest() != CSV_HASH:
        raise ValueError("Expected the TidyTuesday hotel CSV linked in ml/README.md.")
    groups = {"train": [], "validation": [], "test": []}
    excluded = 0
    with path.open(encoding="utf-8", newline="") as stream:
        for row in csv.DictReader(stream):
            weekend = int(row["stays_in_weekend_nights"])
            weekday = int(row["stays_in_week_nights"])
            nights = weekend + weekday
            adults = int(row["adults"])
            lead = int(row["lead_time"])
            if min(weekend, weekday, lead) < 0 or nights < 1 or not 1 <= adults <= 4:
                excluded += 1
                continue
            arrival = date(
                int(row["arrival_date_year"]),
                MONTHS.index(row["arrival_date_month"]) + 1,
                int(row["arrival_date_day_of_month"]),
            )
            if arrival < date(2017, 1, 1):
                split = "train"
            elif arrival < date(2017, 4, 1):
                split = "validation"
            else:
                split = "test"
            city = {"City Hotel": 1, "Resort Hotel": 0}[row["hotel"]]
            repeated = int(row["is_repeated_guest"])
            # This order is the contract with the browser scorer.
            groups[split].append([city, lead, nights, adults, weekend, repeated, int(row["is_canceled"])])
    arrays = {}
    print("Excluded rows:", excluded)
    for split, records in groups.items():
        data = np.asarray(records)
        arrays[split] = data[:, :-1], data[:, -1]
        print(split, "rows:", len(data), "cancellations:", data[:, -1].sum())
    return arrays


def choose_threshold(y, scores):
    precision, recall, thresholds = precision_recall_curve(y, scores)
    # Last pair is a plotting endpoint without an associated threshold.
    p, r = precision[:-1], recall[:-1]
    f1 = 2 * p * r / np.maximum(p + r, 1e-15)
    return float(thresholds[np.argmax(f1)])


def evaluate(name, y, scores, threshold):
    predicted = scores >= threshold
    tn, fp, fn, tp = confusion_matrix(y, predicted, labels=[0, 1]).ravel().tolist()
    return dict(
        name=name, threshold=threshold, auc=float(roc_auc_score(y, scores)),
        precision=tp / max(1, tp + fp), recall=tp / max(1, tp + fn),
        f1=2 * tp / max(1, 2 * tp + fp + fn), tn=tn, fp=fp, fn=fn, tp=tp,
    )


def review_budgets(y, scores):
    """Expected metrics when the last available review slots split a tied group."""
    ranked = np.sort(scores)[::-1]
    positives = int(y.sum())
    budgets = []
    for percent in (5, 10, 20, 50):
        reviewed = len(y) * percent // 100
        boundary = ranked[reviewed - 1]
        above = scores > boundary
        tied = scores == boundary
        # Each tied booking has the same inclusion probability, regardless of
        # its label or its position in the original CSV.
        slots = reviewed - int(above.sum())
        hits = float(y[above].sum()) + slots * float(y[tied].mean())
        budgets.append(dict(percent=percent, reviewed=reviewed,
                            precision=hits / reviewed, recall=hits / positives))
    return budgets


def export(model):
    negative, positive = model.init_.class_prior_
    trees = []
    for estimator in model.estimators_[:, 0]:
        tree = estimator.tree_
        nodes = []
        for i in range(tree.node_count):
            left, right = int(tree.children_left[i]), int(tree.children_right[i])
            if left == -1:
                value = model.learning_rate * float(tree.value[i, 0, 0])
                nodes.append([-1, 0, -1, -1, value])
            else:
                nodes.append([int(tree.feature[i]), float(tree.threshold[i]), left, right, 0])
        trees.append(nodes)
    return dict(bias=log(positive / negative), trees=trees)


def predict(exported, features):
    total = exported["bias"]
    for tree in exported["trees"]:
        node = tree[0]
        while node[0] != -1:
            feature, threshold, left, right, _ = node
            node = tree[left if features[feature] <= threshold else right]
        total += node[4]
    return 1 / (1 + exp(-total))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("csv", type=Path, help="Path to the original hotels.csv")
    parser.add_argument("--verify", type=Path, help="Write test inputs and sklearn scores for JS parity instead of updating artifacts")
    args = parser.parse_args()
    data = load(args.csv)
    x_train, y_train = data["train"]
    x_valid, y_valid = data["validation"]
    x_test, y_test = data["test"]
    boosted = GradientBoostingClassifier(n_estimators=60, max_depth=3, learning_rate=0.1, random_state=SEED)
    candidates = [
        ("Prior baseline", DummyClassifier(strategy="prior")),
        ("Logistic regression", make_pipeline(StandardScaler(), LogisticRegression(random_state=SEED))),
        ("Gradient boosting", boosted),
    ]
    # Freeze all models and cutoffs before evaluating any on the test period.
    fitted = []
    for name, model in candidates:
        model.fit(x_train, y_train)
        cutoff = choose_threshold(y_valid, model.predict_proba(x_valid)[:, 1])
        fitted.append((name, model, cutoff))
    metrics = [
        evaluate(name, y_test, model.predict_proba(x_test)[:, 1], cutoff)
        for name, model, cutoff in fitted
    ]
    for record in metrics:
        print(record)

    serialized = json.dumps(export(boosted), separators=(",", ":"), allow_nan=False)
    exported = json.loads(serialized)
    scores = np.array([predict(exported, row) for row in x_test.tolist()])
    expected = boosted.predict_proba(x_test)[:, 1]
    cutoff = metrics[-1]["threshold"]
    np.testing.assert_allclose(scores, expected, rtol=0, atol=1e-12)
    np.testing.assert_array_equal(scores >= cutoff, expected >= cutoff)
    print("Largest absolute score difference:", np.max(np.abs(scores - expected)))
    budgets = review_budgets(y_test, scores)
    for budget in budgets:
        print(budget)
    for label, mask in [
        ("City", x_test[:, 0] == 1), ("Resort", x_test[:, 0] == 0),
        ("Lead <= 7 days", x_test[:, 1] <= 7), ("Lead > 7 days", x_test[:, 1] > 7),
    ]:
        print(evaluate(label, y_test[mask], scores[mask], cutoff))
    examples = [[1, 90, 3, 2, 1, 0], [0, 3, 2, 2, 0, 1], [1, 0, 1, 1, 0, 0]]
    results = dict(
        trainSize=len(y_train), validationSize=len(y_valid), testSize=len(y_test),
        threshold=cutoff, models=metrics,
        examples=[dict(input=row, score=predict(exported, row)) for row in examples],
        budgets=budgets,
    )
    if args.verify:
        args.verify.write_text(json.dumps(dict(threshold=cutoff, rows=x_test.tolist(), scores=expected.tolist())), encoding="utf-8")
        return
    (OUT / "model.json").write_text(serialized + "\n", encoding="utf-8", newline="\n")
    (OUT / "results.json").write_text(json.dumps(results, indent=2, allow_nan=False) + "\n", encoding="utf-8", newline="\n")


if __name__ == "__main__":
    main()
