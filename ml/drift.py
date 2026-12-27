"""Report binned input drift versus the original training arrivals."""
import argparse
import csv
import json
from pathlib import Path

import numpy as np
from train import load

BINS = {
    "cityHotel": [1],
    "leadDays": [1, 8, 31, 91, 181, 366],
    "nights": [2, 4, 8, 15],
    "adults": [2, 3, 4],
    "weekendNights": [1, 2, 3, 5],
    "repeatedGuest": [1],
}


def distribution(values, edges):
    counts = np.bincount(np.digitize(values, edges), minlength=len(edges) + 1)
    return counts / len(values)


def compare(reference, batch):
    if not len(batch):
        raise ValueError("Empty comparison batch")
    distances = {}
    for i, (field, edges) in enumerate(BINS.items()):
        before = distribution(reference[:, i], edges)
        after = distribution(batch[:, i], edges)
        distances[field] = round(float(np.abs(before - after).sum() / 2), 6)
    return dict(rows=len(batch), totalVariation=distances)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("csv", type=Path)
    parser.add_argument("--batch", type=Path, help="CSV of six integer inputs with API field names")
    parser.add_argument("--limit", type=float, help="Fail when any distance exceeds this value")
    args = parser.parse_args()
    groups = load(args.csv)
    train = groups["train"][0]
    assert not any(compare(train, train)["totalVariation"].values())
    batches = {key: groups[key][0] for key in ("validation", "test")}
    if args.batch:
        with args.batch.open(encoding="utf-8-sig", newline="") as stream:
            batches = {"batch": np.array([[int(row[k]) for k in BINS] for row in csv.DictReader(stream)])}
    for key, batch in batches.items():
        report = compare(train, batch)
        print(json.dumps({key: report}))
        if args.limit is not None and max(report["totalVariation"].values()) > args.limit:
            raise SystemExit("Input drift exceeded the configured limit")
