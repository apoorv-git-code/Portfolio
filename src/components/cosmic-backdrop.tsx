import { useCallback, useEffect, useRef, useState } from "react"
import Lenis from "lenis"
import { gsap } from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { createScene } from "@/lib/scene"
import { FieldFallback } from "./field-fallback"

function CinematicScene({ fallback }: {fallback: () => void}) {
  const ref = useRef<HTMLCanvasElement>(null)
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
    let stops: number[] = []
    let w = 0, h = 0, scale = 1
    let x = 0, y = 0, targetX = 0, targetY = 0
    let elapsed = 0, distance = scrollY, samples = 0, ms = 0
    const resize = () => {
      const density = Math.min(devicePixelRatio, 1.5, Math.sqrt(1500000/(w*h))) * scale
      canvas.width = Math.round(w*density)
      canvas.height = Math.round(h*density)
    }
    const measure = () => {
      stops = sections.map(s => s.getBoundingClientRect().top + scrollY)
      const width = document.documentElement.clientWidth
      if (width === w && h === innerHeight) return
      w = width
      h = innerHeight
      resize()
    }
    measure()
    const observer = new ResizeObserver(measure)
    sections.forEach(s => observer.observe(s))
    observer.observe(document.querySelector("#top")!)
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return
      targetX = event.clientX/w-.5
      targetY = .5-event.clientY/h
    }
    const lenis = new Lenis({ lerp: .115, allowNestedScroll: true, autoRaf: false })
    lenis.on("scroll", ScrollTrigger.update)
    const tick = (time: number, delta: number) => {
      if (document.hidden) return
      lenis.raf(time*1000)
      const dt = Math.min(64,delta)
      elapsed += dt*.001
      const k = 1-Math.exp(-dt/120)
      x += (targetX-x)*k
      y += (targetY-y)*k
      // Lenis already interpolates wheel input. Track it directly, and
      // damp native jumps without snapping across a chapter boundary.
      const position = scrollY
      distance += (position-distance)*(lenis.isScrolling === 'smooth' ? 1 : 1-Math.exp(-dt/38))
      scene.draw(w,h,distance,stops,elapsed,x,y)
      // Reduce fragment work when sustained frame time exceeds the target.
      if (elapsed < .5 || delta > 150 || scale <= .55) return
      ms += dt
      samples++
      if (ms >= 600 && samples >= 10) {
        if (ms/samples > 20) {
          scale = Math.max(.55, scale * .82)
          resize()
        }
        ms = samples = 0
      }
    }
    gsap.ticker.add(tick)
    canvas.addEventListener("webglcontextlost", fallback)
    window.addEventListener("resize",measure)
    window.addEventListener("pointermove",move)
    return () => {
      gsap.ticker.remove(tick)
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

export function CosmicBackdrop() {
  const [failed,setFailed] = useState(false)
  const [reduced,setReduced] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches)
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)")
    const change = () => setReduced(media.matches)
    media.addEventListener("change",change)
    return () => media.removeEventListener("change",change)
  },[])
  const fallback = useCallback(() => setFailed(true), [])
  return failed || reduced ? <FieldFallback /> : <CinematicScene fallback={fallback} />
}
