import { useCallback, useEffect, useRef, useState } from "react"
import Lenis from "lenis"
import { createScene } from "@/lib/scene"
import { FieldFallback } from "./field-fallback"

function CinematicScene({ fallback, paused }: {fallback: () => void, paused: boolean}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const frozen = useRef(paused)
  useEffect(() => { frozen.current = paused }, [paused])
  useEffect(() => {
    const canvas = ref.current!
    const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, powerPreference: "high-performance" })
    if (!gl) return fallback()
    let scene: ReturnType<typeof createScene>
    try {
      scene = createScene(gl)
    } catch (error) {
      console.warn("Using lightweight scene",error)
      return fallback()
    }

    const sections = ["about","projects","experience","contact"].map(id => document.getElementById(id)!)
    const actions = document.querySelector(".hero-actions")!
    const baseline = document.querySelector(".hero-baseline")!
    let stops: number[] = []
    let drawn = -1
    let w = 0, h = 0, scale = 1, needsResize = true
    let x = 0, y = 0, targetX = 0, targetY = 0
    let elapsed = 0, distance = scrollY, samples = 0, ms = 0
    const resize = () => {
      const density = Math.min(devicePixelRatio, 1.5, Math.sqrt(1500000/(w*h))) * scale
      canvas.width = Math.round(w*density)
      canvas.height = Math.round(h*density)
    }
    const measure = () => {
      drawn = -1
      stops = sections.map(s => s.getBoundingClientRect().top + scrollY)
      stops.push(actions.getBoundingClientRect().bottom + scrollY, baseline.getBoundingClientRect().top + scrollY)
      const width = document.documentElement.clientWidth
      if (width === w && h === innerHeight) return
      w = width
      h = innerHeight
      needsResize = true
    }
    measure()
    const observer = new ResizeObserver(measure)
    sections.forEach(s => observer.observe(s))
    observer.observe(document.querySelector("#top")!)
    observer.observe(document.querySelector(".hero-copy")!)
    observer.observe(baseline)
    const move = (event: PointerEvent) => {
      if (frozen.current || !event.isPrimary) return
      targetX = event.clientX/w-.5
      targetY = .5-event.clientY/h
    }
    const lenis = new Lenis({ lerp: .115, allowNestedScroll: true, autoRaf: false })
    const idleInterval = 1000 / 60
    let frame = 0, last = performance.now(), nextDraw = 0
    const tick = (time: number) => {
      frame = requestAnimationFrame(tick)
      if (document.hidden) return
      const delta = time - last
      last = time
      lenis.raf(time)
      const dt = Math.max(0, Math.min(64, delta))
      if (!frozen.current) elapsed += dt*.001
      const k = 1-Math.exp(-dt/120)
      if (!frozen.current) {
        x += (targetX-x)*k
        y += (targetY-y)*k
      }
      // Lenis already interpolates wheel input. Track it directly, and
      // damp native jumps without snapping across a chapter boundary.
      const position = scrollY
      distance += (position-distance)*(lenis.isScrolling === 'smooth' ? 1 : 1-Math.exp(-dt/38))
      if (frozen.current && drawn === position) return
      if (frozen.current || Math.abs(distance-position) < .01) distance = position
      // Measure native frame times before throttling idle draws.
      if (!frozen.current && elapsed >= .5 && delta <= 150 && scale > .55) {
        ms += dt
        samples++
        if (ms >= 600 && samples >= 10) {
          if (ms/samples > 20) {
            scale = Math.max(.55, scale * .82)
            needsResize = true
          }
          ms = samples = 0
        }
      }
      // Preserve native refresh during scroll. Carry the idle deadline forward
      // so e.g. a 144 Hz display averages 60 draws per second instead of 48.
      const idle = drawn === position && !needsResize
      if (idle && time + .5 < nextDraw) return
      nextDraw = (idle && time - nextDraw < idleInterval ? nextDraw : time) + idleInterval
      // Changing the backing dimensions clears the canvas. Always repaint it
      // in the same frame, including after a quality change or layout resize.
      if (needsResize) {
        resize()
        needsResize = false
      }
      scene.draw(w,h,distance,stops,elapsed,x,y)
      drawn = distance
    }
    frame = requestAnimationFrame(tick)
    canvas.addEventListener("webglcontextlost", fallback)
    window.addEventListener("resize",measure)
    window.addEventListener("pointermove",move)
    return () => {
      cancelAnimationFrame(frame)
      lenis.destroy()
      observer.disconnect()
      canvas.removeEventListener("webglcontextlost",fallback)
      window.removeEventListener("resize",measure)
      window.removeEventListener("pointermove",move)
      scene.dispose()
    }
  }, [fallback])
  return <canvas ref={ref} aria-hidden="true" className="scene-surface" />
}

export function CosmicBackdrop({ paused }: { paused: boolean }) {
  const [failed,setFailed] = useState(false)
  const [reduced,setReduced] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches)
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)")
    const change = () => setReduced(media.matches)
    media.addEventListener("change",change)
    return () => media.removeEventListener("change",change)
  },[])
  const fallback = useCallback(() => setFailed(true), [])
  return failed || reduced ? <FieldFallback /> : <CinematicScene fallback={fallback} paused={paused} />
}
