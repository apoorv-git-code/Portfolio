import { useState } from "react"
import { ArrowUpRight, ChevronDown, ShieldCheck } from "lucide-react"

const repo = "https://github.com/apoorv-git-code/Quanta-CareTrace"

const scenarios = [
  {
    label: "Lab conflict",
    input: "The draft proposes Lisinopril. The synthetic lab report shows potassium at 5.2 mEq/L.",
    rule: "The demo checks the lab value against its 5.0 mEq/L threshold and blocks the prescription candidate.",
    result: "The system rewrites the note for clinician review. Acknowledging the alert does not issue the prescription.",
  },
  {
    label: "False model alert",
    input: "For a different synthetic patient, the verifier model incorrectly flags the same conflict.",
    rule: "The backend checks that patient’s evidence. It finds no support for the model’s warning.",
    result: "The system skips the Lisinopril correction, keeping the first patient’s details out of the second patient’s note.",
  },
]

export function CareTraceStudy() {
  const [selected, setSelected] = useState(0)
  const scenario = scenarios[selected]

  return (
    <details className="study" id="caretrace-study">
      <summary>
        <ShieldCheck size={18} aria-hidden />
        Case study · How CareTrace checks AI drafts
        <ChevronDown size={20} aria-hidden />
      </summary>
      <div className="study-body">
        <h4>Where the model’s authority ends</h4>
        <p>
          I worked on the backend in a team of four. I imported 20,000 synthetic patient records
          into SQLite, added paginated search and linked 50 cases to 50 distinct patients.
          Only the clinician role can approve a final note.
        </p>
        <p>
          CareTrace uses separate model calls for drafting and verification through Gemini or
          Ollama. The verifier can flag a concern, but the backend checks it against the
          patient’s records. The rules still run when both providers are offline.
        </p>
        <figure>
          <a href="/caretrace.png" aria-label="Open the full CareTrace dashboard screenshot">
            <img src="/caretrace.png" width="1440" height="970" loading="lazy" className="rounded-xl"
              alt="CareTrace dashboard with 20,000 synthetic patient records, 50 active cases and 20 items awaiting review" />
          </a>
          <p className="text-sm">Local demo with synthetic records and external AI providers disabled.</p>
        </figure>

        <div className="my-6 rounded-2xl border border-white/15 bg-[#070a12] p-5 sm:p-7">
          <fieldset>
            <legend className="mb-3 text-sm text-slate-300">
              Illustrated acceptance tests · Synthetic data only
            </legend>
            {scenarios.map(({ label }, index) => (
              <label key={label}>
                <input type="radio" name="caretrace-scenario" checked={selected === index}
                  onChange={() => setSelected(index)} />
                {label}
              </label>
            ))}
          </fieldset>
          <ol className="mt-6 grid gap-5 md:grid-cols-3" aria-live="polite" aria-atomic="true">
            {[["Input", scenario.input], ["Rule check", scenario.rule], ["Outcome", scenario.result]]
              .map(([title, description]) => (
                <li key={title} className="border-l-2 border-cyan-300/50 pl-4">
                  <strong className="mb-1 block">{title}</strong>
                  {description}
                </li>
              ))}
          </ol>
        </div>

        <h4>How I made decisions traceable</h4>
        <p>
          I added 14 deterministic checks and an audit log for each step. CareTrace streams
          updates through Server-Sent Events and saves both drafts so reviewers can inspect
          what changed.
        </p>
        <div className="evidence">
          <a href={repo + "#what-is-implemented"}>Workflow details <ArrowUpRight aria-hidden size={15} /></a>
          <a href={repo + "#acceptance-test"}>Acceptance tests <ArrowUpRight aria-hidden size={15} /></a>
        </div>
      </div>
    </details>
  )
}
