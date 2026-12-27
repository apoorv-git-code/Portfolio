import { ArrowRight, ArrowUpRight, Boxes, ChevronDown, GitBranch, Monitor, SlidersHorizontal } from "lucide-react"
import latency from "../../ml/latency.json"
import { useState } from "react"
import { CancellationDemo } from "./cancellation-demo"
import { models, trainSize, validationSize, testSize, budgets } from "../../ml/results.json"
import comparison from "../../ml/iteration/results.json"

const report = "https://github.com/apoorv-git-code/Portfolio/tree/main/ml"
const integer = (x: number) => x.toLocaleString("en-US")
const percent = (x: number) => (100 * x).toFixed(1) + "%"
const boosted = models[2]
const logistic = models[1]
const [, , base, expanded] = comparison

function ReviewBudget() {
  const [selected, setSelected] = useState(1)
  const budget = budgets[selected]
  return <section className="booking-demo" aria-label="Review capacity experiment">
    <h4>What if staff can only review a few bookings?</h4>
    <p>The original cutoff flagged {percent((boosted.tp + boosted.fp) / testSize)} of stays. Choose how much of the test set to review, starting with the highest scores.</p>
    <div className="demo-actions">
      {budgets.map((b, i) => <button type="button" key={b.percent} aria-pressed={selected === i}
        onClick={() => setSelected(i)}>{b.percent}%</button>)}
    </div>
    <div aria-live="polite" aria-atomic="true">
      <p className="mb-4">Of {integer(budget.reviewed)} reviewed bookings, what share actually canceled?</p>
      {comparison.map(model =>
        <div key={model.name} className="mb-4">
          <div className="flex justify-between gap-3 text-sm">{model.name}<strong>{percent(model.budgets[selected].precision)}</strong></div>
          <div aria-hidden="true" className="mt-2 h-2 overflow-hidden rounded-full bg-white/15">
            <div className="h-full" style={{ width: percent(model.budgets[selected].precision), backgroundColor: model === expanded ? "#ffbf81" : "#80ffdf" }} />
          </div>
        </div>)}
      <p>The deployed model caught {percent(budget.recall)} of all cancellations at this capacity. XGBoost with market segment caught {percent(expanded.budgets[selected].recall)}.</p>
    </div>
    <p className="text-sm">Retrospective estimates on the same test set. Bookings tied at the cutoff share the remaining places equally.</p>
  </section>
}

export function CancellationProject() {
  return <article>
    <div>
      <h3>Hotel cancellation prediction</h3>
      <p className="detail">Python · scikit-learn · XGBoost · TypeScript</p>
      <a href={report}>Training code &amp; report <ArrowUpRight size={16} aria-hidden /></a>
    </div>
    <div>
      <p>Which bookings should staff review first? I trained models on {integer(trainSize)} bookings from two hotels and tested them on {integer(testSize)} later arrivals.</p>
      <p className="result">Of the 10% of bookings ranked highest by XGBoost with market segment, {percent(expanded.budgets[1].precision)} were canceled. The deployed model reached {percent(budgets[1].precision)} at the same review volume. Both struggled with last-minute bookings.</p>
    </div>
    <details className="study" id="cancellation-study">
      <summary><SlidersHorizontal size={18} aria-hidden />Try the model &amp; explore errors<ChevronDown size={20} aria-hidden /></summary>
      <div className="study-body">
        <CancellationDemo />
        <h4>How the models compare</h4>
        <p>The training set covers {integer(trainSize)} arrivals through 2016. Each model’s cutoff maximized F1 on {integer(validationSize)} arrivals from January to March 2017. These results use a separate April–August 2017 test set.</p>
        <table className="model-metrics">
          <caption className="sr-only">Test scores for predicting cancellations</caption>
          <thead><tr><th scope="col">Model</th><th scope="col">ROC AUC</th><th scope="col">Precision</th><th scope="col">Recall</th><th scope="col">F1</th></tr></thead>
          <tbody>{models.map(m => <tr key={m.name}>
            <th scope="row">{m.name}</th>
            <td>{m.auc.toFixed(3)}</td>
            <td>{percent(m.precision)}</td>
            <td>{percent(m.recall)}</td>
            <td>{m.f1.toFixed(3)}</td>
          </tr>)}</tbody>
        </table>
        <p>The baseline flags everyone, so it catches every cancellation. Boosting caught {integer(boosted.tp - logistic.tp)} more cancellations than logistic regression at the cost of {integer(boosted.fp - logistic.fp)} more false alarms.</p>
        <h4 className="mt-7">Why the overall score hides a problem</h4>
        <p>Most cancellations came from guests who booked more than a week ahead. The model caught 92.6% of those cancellations, compared with just 0.68% for shorter lead times.</p>
        <h4 className="mt-7">A second experiment with market segment</h4>
        <p>I reran the comparison on the same historical arrivals. Adding market segment to XGBoost raised ROC AUC from {base.auc.toFixed(3)} to {expanded.auc.toFixed(3)}. At the overall cutoff it still missed all {expanded.short.fn} cancellations booked within a week of arrival.</p>
        <p>A separate cutoff chosen on short-lead validation bookings caught {expanded.shortLocal.tp} of those cancellations and produced {expanded.shortLocal.fp} false alarms. The demo still uses the original six inputs and gradient boosting.</p>
        <ReviewBudget />
        <p>Recalibrating the expanded model on validation data barely changed its Brier score, from {expanded.brier.toFixed(4)} to {expanded.calibratedBrier.toFixed(4)}. Lower scores mean less squared error.</p>
        <p>Both hotels are from a historical dataset. Splitting by arrival date keeps later arrivals out of training, but it can’t guarantee every field was available when the guest booked.</p>
        <figure>
          <figcaption>How the model reaches the browser</figcaption>
          <ol className="route">
            <li><Boxes aria-hidden /><strong>Train in Python</strong>Fit 60 trees and choose a cutoff on validation data.</li>
            <li><ArrowRight aria-hidden /><GitBranch aria-hidden /><strong>Verify the export</strong>Compare all {integer(testSize)} JavaScript scores with scikit-learn in CI.</li>
            <li><ArrowRight aria-hidden /><Monitor aria-hidden /><strong>Run the same scorer twice</strong>Score locally in the browser and check the result through the Vercel API.</li>
          </ol>
          <p>On my machine, 95% of requests finished within {latency.cold.p95Ms.toFixed(1)} ms across {latency.cold.count} fresh Node processes and {latency.warm.p95Ms.toFixed(1)} ms across {latency.warm.count} repeat requests. I recorded {latency.errors} errors. These local HTTP timings exclude Vercel and internet latency.</p>
        </figure>
        <div className="evidence">
          <a href="https://github.com/apoorv-git-code/Portfolio/blob/main/ml/OPERATIONS.md">Latency and input drift <ArrowUpRight size={15} aria-hidden /></a>
          <a href={report + "/iteration"}>Reproduce the comparison <ArrowUpRight size={15} aria-hidden /></a>
          <a href={report + "#where-the-model-struggled"}>Error analysis <ArrowUpRight size={15} aria-hidden /></a>
          <a href={report + "#prediction-api"}>API guide <ArrowUpRight size={15} aria-hidden /></a>
          <a href="https://doi.org/10.1016/j.dib.2018.11.126">Dataset paper <ArrowUpRight size={15} aria-hidden /></a>
        </div>
      </div>
    </details>
  </article>
}
