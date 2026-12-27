import { ArrowUpRight, ChevronDown, SlidersHorizontal } from "lucide-react"
import { useState } from "react"
import { CancellationDemo } from "./cancellation-demo"
import { models, trainSize, validationSize, testSize, budgets } from "../../ml/results.json"

const report = "https://github.com/apoorv-git-code/Portfolio/tree/main/ml"
const integer = (x: number) => x.toLocaleString("en-US")
const percent = (x: number) => (100 * x).toFixed(1) + "%"
const boosted = models[2]
const logistic = models[1]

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
      <p className="mb-4">Reviewing {integer(budget.reviewed)} bookings</p>
      {[{ label: "Reviewed bookings that canceled", value: budget.precision, color: "#80ffdf" },
        { label: "All cancellations caught", value: budget.recall, color: "#ffbf81" }].map(item =>
        <div key={item.label} className="mb-4">
          <div className="flex justify-between gap-3 text-sm">{item.label}<strong>{percent(item.value)}</strong></div>
          <div aria-hidden="true" className="mt-2 h-2 overflow-hidden rounded-full bg-white/15">
            <div className="h-full" style={{ width: percent(item.value), backgroundColor: item.color }} />
          </div>
        </div>)}
    </div>
    <p className="text-sm">Retrospective estimates on the same test set. Bookings tied at the cutoff share the remaining places equally.</p>
  </section>
}

export function CancellationProject() {
  return <article>
    <div>
      <h3>Hotel cancellation prediction</h3>
      <p className="detail">Python · scikit-learn · TypeScript</p>
      <a href={report}>Training code &amp; report <ArrowUpRight size={16} aria-hidden /></a>
    </div>
    <div>
      <p>Can six booking details predict a cancellation? This experiment compares three models trained on {integer(trainSize)} bookings from two hotels and tested on {integer(testSize)} later arrivals.</p>
      <p className="result">Gradient boosting caught {percent(boosted.recall)} of cancellations, but only {percent(boosted.precision)} of its alerts were correct. For bookings made within a week of arrival, it caught just 2 of 296 cancellations.</p>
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
        <ReviewBudget />
        <p>Both hotels are from a historical dataset. Splitting by arrival date keeps later arrivals out of training, but it can’t guarantee every field was available when the guest booked.</p>
        <div className="evidence">
          <a href={report + "#where-the-model-struggled"}>Error analysis <ArrowUpRight size={15} aria-hidden /></a>
          <a href={report + "#prediction-api"}>API guide <ArrowUpRight size={15} aria-hidden /></a>
          <a href="https://doi.org/10.1016/j.dib.2018.11.126">Dataset paper <ArrowUpRight size={15} aria-hidden /></a>
        </div>
      </div>
    </details>
  </article>
}
