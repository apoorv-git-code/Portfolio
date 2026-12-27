import { CosmicBackdrop } from "@/components/cosmic-backdrop"
import {
  AboutSection,
  ContactSection,
  ExperienceSection,
  ProjectsSection,
  SiteFooter,
} from "@/components/portfolio-sections"
import { LiquidGlassNavbar } from "@/components/ui/liquid-glass-navbar"
import { ParallaxHero } from "@/components/ui/parallax-scrolling"
import { lazy, Suspense, useEffect, useState } from "react"

const SplashCursor = lazy(() => import("@/components/SplashCursor"))

function CursorEffect() {
  const [enabled, setEnabled] = useState(false)
  useEffect(() => {
    const query = window.matchMedia("(pointer: fine) and (prefers-reduced-motion: no-preference)")
    const update = () => setEnabled(query.matches)
    update()
    query.addEventListener("change", update)
    return () => query.removeEventListener("change", update)
  }, [])
  return enabled ? <Suspense fallback={null}>
    <SplashCursor rainbow size={1} force={1} swirl={3} trail={1} clickSplash zIndex={40} />
  </Suspense> : null
}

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

      <CosmicBackdrop className="opacity-30" />
      <LiquidGlassNavbar />

      <main id="main" onClick={event => {
        if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
        const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#"]')
        if (link && link.hash === window.location.hash) openStudy(link.hash)
      }}>
        <ParallaxHero />
        <AboutSection />
        <ProjectsSection />
        <ExperienceSection />
        <ContactSection />
      </main>

      <SiteFooter />
      <CursorEffect />
    </div>
  )
}
