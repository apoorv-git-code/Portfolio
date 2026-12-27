import { ArrowUpRight, ChartNoAxesColumn, ChevronDown } from "lucide-react"
import { RESUME } from "@/lib/site-links"

export function RebornStudy() {
  return (
    <details id="reborn-study" className="study">
      <summary className="flex min-h-12 cursor-pointer items-center gap-2 py-3 font-semibold leading-snug text-[#ffbe75] hover:text-white [&::-webkit-details-marker]:hidden">
        <ChartNoAxesColumn aria-hidden size={18} className="shrink-0" />
        Case study · What Hits@150 measures
        <ChevronDown aria-hidden size={18} className="ml-auto shrink-0 group-open:rotate-180" />
      </summary>
      <div className="border-t border-white/15 pt-4 pb-2">
        <p>
          Hits@150 counts how many relevant candidates appear in the first 150 positions.
          My best result was <strong className="text-white">100 hits</strong>.
        </p>
        <p>
          A hit at rank 150 counts as much as one at rank 1. The score alone
          can’t show how well the first few results performed.
        </p>
        <p className="result">To compare the methods for a shorter shortlist, I’d also measure hits at 10 and 50. Only the best result at 150 is documented here.</p>
        <h4 className="mt-5 mb-1 font-semibold text-white">My work in the final</h4>
        <p>
          I wrote decision logic for an autonomous agent in the live simulation.
          My modules normalized data, removed duplicates, checked for fraud, scored
          candidates and generated notes with a language model.
        </p>
        <div className="mt-2 flex flex-wrap gap-x-5 text-sm">
          <a className="min-h-11" href={RESUME.href}>Results in my resume</a>
          <a className="min-h-11" href="https://github.com/apoorv-git-code/Reborn">
            Agent on GitHub <ArrowUpRight aria-hidden size={15} />
          </a>
        </div>
      </div>
    </details>
  )
}
