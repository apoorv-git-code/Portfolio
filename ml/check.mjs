import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { predict } from "../src/lib/cancellation.js"
import api from "../api/predict.js"
import results from "./results.json" with { type: "json" }
import latency from "./latency.json" with { type: "json" }

const fields = ["cityHotel", "leadDays", "nights", "adults", "weekendNights", "repeatedGuest"]
const request = (params, method = "GET") =>
  api.fetch(new Request("https://example.org/api/predict?" + new URLSearchParams(params), { method }))

for (const { input, score } of results.examples) {
  const booking = Object.fromEntries(fields.map((key, i) => [key, input[i]]))
  assert.ok(Math.abs(predict(booking) - score) < 1e-12)
  const response = await request(booking)
  assert.equal(response.status, 200)
  const body = await response.json()
  assert.equal(body.revision, latency.revision, "Benchmark the released model before publishing")
  assert.equal(body.score, predict(booking))
  assert.equal(body.flagged, score >= results.threshold)
}

const valid = { cityHotel: 0, leadDays: 365, nights: 14, adults: 4, weekendNights: 4, repeatedGuest: 1 }
assert.equal((await request(valid)).status, 200)
for (const change of [
  { cityHotel: 2 }, { repeatedGuest: -1 }, { leadDays: -1 }, { leadDays: 366 }, { leadDays: "" },
  { nights: 0 }, { nights: 15 }, { weekendNights: 1 }, { adults: 5 }, { adults: 1.5 }, { extra: 1 },
]) {
  assert.equal((await request({ ...valid, ...change })).status, 400)
}
assert.equal((await request(valid, "POST")).status, 405)
assert.equal((await request({ adults: 2 })).status, 400)
for (const { tn, tp, fn, fp } of results.models) assert.equal(tn + tp + fn + fp, results.testSize)
console.log("Python reference scores, browser/API parity, input constraints and test totals passed.")

if (process.argv[2]) {
  const fresh = JSON.parse(readFileSync(process.argv[2], "utf8"))
  assert.equal(fresh.rows.length, results.testSize)
  assert.ok(Math.abs(fresh.threshold - results.threshold) < 1e-10)
  let worst = 0
  for (const [i, row] of fresh.rows.entries()) {
    const actual = predict(Object.fromEntries(fields.map((key, j) => [key, row[j]])))
    worst = Math.max(worst, Math.abs(actual - fresh.scores[i]))
    assert.equal(actual >= results.threshold, fresh.scores[i] >= fresh.threshold)
  }
  assert.ok(worst < 1e-10)
  console.log(`Compared ${fresh.rows.length} rows against fresh Python training. Max absolute error ${worst}.`)
}
