import { ArrowUpRight, ChartNoAxesColumn, ChevronDown } from "lucide-react"
import { RESUME } from "@/lib/site-links"
import benchmark from "../../benchmarks/reborn/results.json"
import sensitivity from "../../benchmarks/reborn/sensitivity.json"

const [skills, assessment, listing, profile] = benchmark.rows

export function RebornStudy() {
  return (
    <details id="reborn-study" className="study">
      <summary className="flex min-h-12 cursor-pointer items-center gap-2 py-3 font-semibold leading-snug text-[#ffbe75] hover:text-white [&::-webkit-details-marker]:hidden">
        <ChartNoAxesColumn aria-hidden size={18} className="shrink-0" />
        Case study · Ranking benchmarks
        <ChevronDown aria-hidden size={18} className="ml-auto shrink-0 group-open:rotate-180" />
      </summary>
      <div className="border-t border-white/15 pt-4 pb-2">
        <p>
          Hits@150 counts how many relevant candidates appear in the first 150 positions.
          My best competition result was <strong className="text-white">100 hits</strong>.
          The original labels and three ensemble runs aren’t in the public repository.
        </p>
        <h4 className="mt-5 mb-1 font-semibold text-white">My work in the final</h4>
        <p>
          I wrote decision logic for an autonomous agent in the live simulation.
          My modules normalized data, removed duplicates, checked for fraud, scored
          candidates and generated notes with a language model.
        </p>
        <h4 className="mt-5 mb-1 font-semibold text-white">Separate test · Synthetic profiles</h4>
        <p>
          I ran the final agent’s two scorers and two simple baselines on {benchmark.size} simulated
          profiles. A hidden work sample defined relevance. {benchmark.relevant} profiles scored at
          least 75. These scores can’t be compared with the competition result.
        </p>
        <table className="my-4 w-full text-right text-xs sm:text-base">
          <caption className="sr-only">Hits by shortlist length and median time per pool in milliseconds</caption>
          <thead className="text-[#ffbe75]">
            <tr>
              <th scope="col" className="text-left">Hits</th>
              {["@10", "@50", "@150", "ms"].map(label => <th key={label} scope="col">{label}</th>)}
            </tr>
          </thead>
          <tbody>
            {[skills, assessment, listing, profile].map(row => (
              <tr className="border-t border-white/15" key={row.name}>
                <th scope="row" className="py-2 text-left font-medium">{row.name}</th>
                {row.hits.map((count, i) => <td key={i}>{count}</td>)}
                <td>{row.medianMs}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-sm">Median local time for one pool over {benchmark.repeats} warm runs. Excludes network and model calls.</p>
        <p className="result">
          Assessment alone beat the profile scorer by {assessment.hits[2] - profile.hits[2]} hits at 150.
          The simulation links assessments to work samples but assigns experience independently.
          The agent requires two years of experience, so a high-scoring profile with one year
          landed at rank {benchmark.missed.rank}. At rank {benchmark.falsePositive.rank}, another
          profile passed the checks but scored only {benchmark.falsePositive.sample} on the sample.
        </p>
        <h4 className="mt-5">What counts as relevant?</h4>
        <p>
          I repeated the test on {sensitivity.runs.length} more synthetic pools. When a hit also required
          minimum skills, experience and assessment scores, the profile scorer averaged {sensitivity.averages.profile.sampleAndMinimums} hits
          against {sensitivity.averages.assessment.sampleAndMinimums} for assessment alone. Filtering by those minimums
          before sorting by assessment did best, averaging {sensitivity.averages.filteredAssessment.sampleAndMinimums} hits.
        </p>
        <div className="mt-2 flex flex-wrap gap-x-5 text-sm">
          <a className="min-h-11" href="https://github.com/apoorv-git-code/Portfolio/tree/main/benchmarks/reborn">
            Reproduce the test <ArrowUpRight aria-hidden size={15} />
          </a>
          <a className="min-h-11" href={RESUME.href}>Results in my resume</a>
          <a className="min-h-11" href="https://github.com/apoorv-git-code/Reborn">
            Agent on GitHub <ArrowUpRight aria-hidden size={15} />
          </a>
        </div>
      </div>
    </details>
  )
}
