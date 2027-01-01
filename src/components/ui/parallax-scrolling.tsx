import { gsap } from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { useEffect, useRef, useState } from "react"

import DepthText from "@/components/ui/DepthText"
import { heroTheme } from "@/lib/hero-theme"
import { cn } from "@/lib/utils"

gsap.registerPlugin(ScrollTrigger)

/* -------------------------------------------------------------------------
   Content (portfolio introduction)
   ------------------------------------------------------------------------- */
const CONTENT = {
  eyebrow: "Machine learning & AI systems",
  nameFirst: "Apoorv",
  nameLast: "Mishra",
  primaryCta: { label: "View projects", href: "#projects" },
} as const

const LAYER_IMAGES = { back: "/hero-0.webp", mid: "/hero-1.webp", front: "/hero-2.webp" }

/** Same speeds as the original component. */
const LAYERS = [
  { layer: "1", yPercent: 70 },
  { layer: "2", yPercent: 55 },
  { layer: "3", yPercent: 40 },
  { layer: "4", yPercent: 10 },
] as const

/** DepthText config. The extrusion is light blue; the face stays paper-white. */
const DEPTH_PROPS = {
  layers: 10,
  depth: 2.4,
  depthColor: "#8fd8ff",
  gradientDepth: false,
  hoverPush: 0.5,
  float: false,
  tilt: 4,
  pointerTracking: true,
  smoothing: 0.14,
  perspective: 900,
  autoOrbit: false,
  orbitSpeed: 0.35,
  fontWeight: 900,
  shadow: false,
  outline: false,
  intro: true,
} as const

/** Navbar / cursor lightness while the artwork is on screen (0 = dark page, 1 = light hero).
 *  A middle value keeps both legible whatever the artwork's tones. */
const HERO_LIGHT = 0.55

const MONO = { fontFamily: '"JetBrains Mono", ui-monospace, "SFMono-Regular", Menlo, monospace' }
const DISPLAY = { fontFamily: '"Space Grotesk", "Inter", sans-serif' }

export function ParallaxHero({ className }: { className?: string }) {
  const sectionRef = useRef<HTMLElement>(null)
  const layersRef = useRef<HTMLDivElement>(null)
  const cueRef = useRef<HTMLDivElement>(null)

  // DepthText is a single nowrap line, so on small screens the name is stacked as two lines
  const [wide, setWide] = useState(() => window.matchMedia("(min-width: 1024px)").matches)
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)")
    const update = () => setWide(mq.matches)
    mq.addEventListener("change", update)
    return () => mq.removeEventListener("change", update)
  }, [])

  useEffect(() => {
    const section = sectionRef.current
    const layers = layersRef.current
    if (!section || !layers) return

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    heroTheme.light = HERO_LIGHT

    if (reduceMotion) {
      // Still artwork, no scrub; the shared theme just flips once the hero is gone
      const st = ScrollTrigger.create({
        trigger: section,
        start: "top top",
        end: "bottom 40%",
        onToggle: (self) => {
          heroTheme.light = self.isActive ? HERO_LIGHT : 0
        },
      })
      return () => {
        st.kill()
        heroTheme.light = 0
      }
    }

    // Everything below is scoped to this section and reverted on unmount
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: "0% 0%",
          end: "100% 0%",
          scrub: true,
          invalidateOnRefresh: true,
        },
      })

      LAYERS.forEach(({ layer, yPercent }, idx) => {
        tl.to(
          layers.querySelectorAll(`[data-parallax-layer="${layer}"]`),
          // Narrow layouts put the action links directly beneath the name.
          { yPercent: () => layer === "3" && section.clientWidth < 1024 ? 0 : yPercent, ease: "none" },
          idx === 0 ? undefined : "<",
        )
      })

      // Timeline length is 0.5 (the layer tweens)
      tl.to(heroTheme, { light: 0, ease: "none", duration: 0.5 }, 0)
        .to('[data-parallax-layer="3"]', { opacity: 0, duration: 0.18, ease: "none" }, 0.02)
        .to(cueRef.current, { opacity: 0, ease: "none", duration: 0.08 }, 0)

      // One quiet entrance for the copy (children only, so it never fights the scrub)
      gsap.from("[data-intro]", {
        opacity: 0,
        y: 28,
        duration: 0.9,
        stagger: 0.12,
        ease: "power3.out",
        delay: 0.15,
      })
    }, section)

    return () => {
      ctx.revert()
      heroTheme.light = 0
    }
  }, [])

  const fade = "linear-gradient(to bottom, #000 66%, transparent 100%)"

  return (
    <section
      id="top"
      ref={sectionRef}
      aria-label="Introduction"
      className={cn("relative h-svh min-h-[620px]", className)}
    >
      {/* Artwork. Mask each stationary frame so moving ridges fade into the scene. */}
      <div className="absolute inset-0 overflow-hidden">
        <div ref={layersRef} data-parallax-layers className="absolute inset-0">
          <div className="absolute inset-0 z-0" style={{ maskImage: fade, WebkitMaskImage: fade }}>
            <img
              src={LAYER_IMAGES.back}
              loading="eager"
              width={800}
              data-parallax-layer="1"
              alt=""
              draggable={false}
              className="pointer-events-none absolute left-0 top-0 h-[117.5%] w-full select-none object-cover"
            />
          </div>
          <div className="absolute inset-0 z-[2]" style={{ maskImage: fade, WebkitMaskImage: fade }}>
            <img
              src={LAYER_IMAGES.mid}
              loading="eager"
              width={800}
              data-parallax-layer="2"
              alt=""
              draggable={false}
              className="pointer-events-none absolute left-0 top-0 h-[117.5%] w-full select-none object-cover"
            />
          </div>

          {/* Title layer: eyebrow + name */}
          <div
            data-parallax-layer="3" style={{zIndex:3}}
            className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-4 pb-[14svh] text-center"
          >
            <p
              data-intro
              className="hero-label mb-4 text-[0.8rem] tracking-[0.04em] text-[#00f3ff] [text-shadow:0_2px_18px_rgba(5,5,10,0.6)] sm:text-[0.9rem]"
              style={MONO}
            >
              {CONTENT.eyebrow}
            </p>
            {/* The name, in React Bits DepthText: extruded layers that tilt against the pointer.
                pointer-events-auto lets its hover push work through the (otherwise inert) title layer. */}
            <h1
              data-intro
              className="pointer-events-auto flex flex-col items-center text-[#eef1fa]"
              style={DISPLAY}
            >
              {wide ? (
                <DepthText
                  text={`${CONTENT.nameFirst} ${CONTENT.nameLast}`}
                  fontSize="clamp(3.4rem, 10vw, 9.5rem)"
                  {...DEPTH_PROPS}
                />
              ) : (
                <>
                  <DepthText text={CONTENT.nameFirst} fontSize="clamp(3.2rem, 19vw, 6.5rem)" {...DEPTH_PROPS} />
                  <DepthText text={CONTENT.nameLast} fontSize="clamp(3.2rem, 19vw, 6.5rem)" {...DEPTH_PROPS} />
                </>
              )}
            </h1>
          </div>

          <div className="absolute inset-0 z-[2]" style={{ maskImage: fade, WebkitMaskImage: fade }}>
            <img
              src={LAYER_IMAGES.front}
              loading="eager"
              width={800}
              data-parallax-layer="4"
              alt=""
              draggable={false}
              className="pointer-events-none absolute left-0 top-0 h-[117.5%] w-full select-none object-cover"
            />
          </div>
        </div>
      </div>

      {/* Keep controls visible for keyboard navigation */}
      <div className="absolute inset-x-0 bottom-0 z-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-72"
          style={{ backgroundImage: "linear-gradient(to top, transparent, rgba(5,5,10,0.88) 17%, rgba(5,5,10,0.62) 52%, transparent)" }}
        />
        <div className="hero-end" data-intro>
          <p>I build machine learning systems<br />and test where they break.</p>
          <div>
            <a href={CONTENT.primaryCta.href} className="primary">{CONTENT.primaryCta.label} ↓</a>
            <a href="#cancellation-study">Try the model ↗</a>
          </div>
        </div>
      </div>

      {/* Scroll cue */}
      <div
        ref={cueRef}
        aria-hidden="true"
        className="pointer-events-none absolute right-7 top-1/2 z-10 hidden -translate-y-1/2 flex-col items-center gap-3 text-[0.72rem] tracking-[0.08em] text-[#eef1fa] opacity-70 md:flex motion-reduce:hidden"
        style={MONO}
      >
        <span className="[writing-mode:vertical-rl]">Scroll</span>
        <span className="h-10 w-px bg-current" />
      </div>
    </section>
  )
}

export { ParallaxHero as ParallaxComponent }
export default ParallaxHero
