// Local HTTP only. Includes process launch for cold samples and body parsing for all.
import { fork } from "node:child_process"
import { once } from "node:events"
import { createServer } from "node:http"
import { writeFile } from "node:fs/promises"
import { cpus } from "node:os"

if (process.argv[2] === "--serve") {
  const { default: api } = await import("../api/predict.js")
  const server = createServer(async (req, res) => {
    const response = await api.fetch(new Request("http://localhost" + req.url))
    res.writeHead(response.status, Object.fromEntries(response.headers))
    res.end(await response.text())
  })
  server.listen(0, "127.0.0.1", () => process.send(server.address().port))
} else {
  const { default: results } = await import("./results.json", { with: { type: "json" } })
  const fields = ["cityHotel", "leadDays", "nights", "adults", "weekendNights", "repeatedGuest"]
  const samples = { cold: [], warm: [] }
  let errors = 0, revision
  async function run(port, i, start, group) {
    const { input, score } = results.examples[i % results.examples.length]
    const query = new URLSearchParams(fields.map((k, j) => [k, input[j]]))
    try {
      const response = await fetch("http://127.0.0.1:" + port + "/api/predict?" + query,
        { signal: AbortSignal.timeout(5000) })
      const body = await response.json()
      revision ??= body.revision
      if (!response.ok || !revision || revision !== body.revision ||
          !(Math.abs(body.score - score) < 1e-12) || body.flagged !== (score >= results.threshold)) errors++
    } catch { errors++ }
    group.push(+(performance.now() - start).toFixed(3))
  }
  for (let i = 0; i < 30; i++) {
    const start = performance.now()
    const child = fork(new URL(import.meta.url), ["--serve"])
    try {
      const [port] = await once(child, "message", { signal: AbortSignal.timeout(10000) })
      await run(port, i, start, samples.cold)
      if (i === 29) {
        for (let j = 0; j < 300; j++) await run(port, j, performance.now(), samples.warm)
      }
    } finally { child.kill() }
  }
  const report = { revision, node: process.version, platform: process.platform, cpu: cpus()[0].model, errors }
  for (const [group, times] of Object.entries(samples)) {
    const sorted = [...times].sort((a,b) => a-b)
    const percentile = p => sorted[Math.ceil(times.length * p) - 1]
    report[group] = { count: times.length, medianMs: percentile(.5), p95Ms: percentile(.95) }
  }
  console.log(report)
  if (errors) process.exitCode = 1
  else if (process.argv[2] === "--save") {
    await writeFile(new URL("./latency.json", import.meta.url), JSON.stringify({ ...report, samples }, null, 2) + "\n")
  }
}
