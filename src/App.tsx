import { CosmicBackdrop } from "@/components/cosmic-backdrop"
import {
  AboutSection,
  ContactSection,
  ExperienceSection,
  ProjectsSection,
  SiteFooter,
} from "@/components/portfolio-sections"
import { LiquidGlassNavbar } from "@/components/ui/liquid-glass-navbar"
import { DecisionHero } from "@/components/decision-hero"
import { useEffect, useState } from "react"

// Open the study before the browser positions a deep link. Handle repeated
// clicks too, since closing a disclosure doesn't clear the URL fragment.
function openStudy(hash: string) {
  const study = document.getElementById(hash.slice(1))
  if (!(study instanceof HTMLDetailsElement)) return
  study.open = true
  study.querySelector("summary")?.focus({ preventScroll: true })
  study.scrollIntoView({ block: "start" })
}

export default function App() {
  const [paused, setPaused] = useState(false)
  useEffect(() => {
    const follow = () => openStudy(window.location.hash)
    follow()
    window.addEventListener("hashchange", follow)
    return () => window.removeEventListener("hashchange", follow)
  }, [])

  return (
    <div className="relative isolate min-h-svh bg-[#05050a] font-[Inter,system-ui,sans-serif] text-[#eef1fa] antialiased">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[999] focus:rounded-[9px] focus:bg-[#00f3ff] focus:px-4 focus:py-2.5 focus:text-[0.85rem] focus:text-[#04141a]"
        style={{ fontFamily: '"JetBrains Mono", ui-monospace, monospace' }}
      >
        Skip to content
      </a>

      <CosmicBackdrop paused={paused} />
      <LiquidGlassNavbar />

      <main id="main" onClick={event => {
        if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
        const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#"]')
        if (link && link.hash === window.location.hash) openStudy(link.hash)
      }}>
        <DecisionHero paused={paused} onToggle={() => setPaused(value => !value)} />
        <AboutSection />
        <ProjectsSection />
        <ExperienceSection />
        <ContactSection />
      </main>

      <SiteFooter />
    </div>
  )
}
