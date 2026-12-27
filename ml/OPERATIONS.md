# From training to inference

The [browser demo](https://portfolio-apoorv-mishra.vercel.app/#cancellation-study) and [prediction endpoint](https://portfolio-apoorv-mishra.vercel.app/api/predict) use the same six inputs and [tree traversal](../src/lib/cancellation.js). The second experiment is offline. It requires an extra input and missed the short-lead cancellations at its global cutoff.

## Release check

Use the pinned packages and original checksum-verified CSV from the [training instructions](README.md). From the repository root, run the commands below with Python 3.11 and Node 22.12 or newer.

```sh
python ml/train.py ../hotels.csv --verify ../reference.json
node ml/check.mjs ../reference.json
python ml/drift.py ../hotels.csv
```

The verify option leaves the published export untouched. It writes fresh scikit-learn scores and inputs to a temporary file outside the repo. CI checks the threshold and score differences within 1e-10 and requires identical decisions. The local rerun matched all 27,741 decisions with maximum absolute error 2.22 × 10⁻¹⁶.

## Input drift

The batch monitor compares six binned input distributions with training. Total variation is half the sum of absolute differences between bin proportions. Zero means the histograms agree and one means they have no overlap. The bin boundaries are in [drift.py](drift.py).

| Input | Validation vs train | Test vs train |
| --- | ---: | ---: |
| City hotel | 0.007 | 0.027 |
| Days before arrival | 0.186 | 0.175 |
| Nights | 0.039 | 0.077 |
| Adults | 0.062 | 0.053 |
| Weekend nights | 0.041 | 0.062 |
| Returning guest | 0.022 | 0.003 |

Lead time shifted most in both later periods. Seasonality could contribute. The distances alone cannot explain prediction errors. These are historical comparisons. The demo does not collect visitor bookings for retraining.

For an approved batch, use a CSV with the six integer field names from the API and pass `--batch path.csv`. Add `--limit` with a value from zero to one to fail the job when a distance exceeds your chosen tolerance. No production alert threshold has been validated.

## Local HTTP timing

Run `node ml/benchmark.mjs` to repeat or append `--save` to update [raw samples](latency.json). On Windows with Node 24.15.0 and a Ryzen 7 250, the runner cycled through the three reference bookings. Each request checked the HTTP response, model revision, score and decision. Zero failures in 330 sequential requests.

| Condition | Requests | Median | p95 |
| --- | ---: | ---: | ---: |
| New process, first request | 30 | 155.070 ms | 205.281 ms |
| Same process, subsequent requests | 300 | 1.046 ms | 1.991 ms |

Elapsed time includes loopback HTTP and JSON parsing. The first group also includes starting a Node child, loading the model and binding a local port. The second group uses the final child. Percentiles use the nearest rank. This measures one local client at a time and says nothing about production concurrency or Vercel cold starts.

## Diagnose and roll back

The API reports a model family and a revision derived from the serialized trees and cutoff. Structured handler logs include those identifiers, status, handler duration and whether this was the first invocation in the process. Handler timing starts after module initialization. Application logs omit query values and scores. The hosting platform may maintain separate access logs.

If predictions diverge, compare the deployed revision to the last passing release and rerun the release check. Restore the previous verified Vercel deployment to roll back both the browser and function together. Revert the corresponding release in Git before the next deploy. Verify the API examples and the interactive score against the same revision. Do not swap trees independently of their cutoff or input schema.
