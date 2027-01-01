import { useEffect, useRef } from "react"

function smooth(value: number) {
  const t = Math.max(0, Math.min(1, value))
  return t * t * (3 - 2 * t)
}

// One field of samples. Section boundaries follow the live document, including
// any studies expanded after load. Reversing scroll retraces the same surface.
export function FieldFallback() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    const media = matchMedia("(prefers-reduced-motion: reduce)")
    const sections = Array.from(document.querySelectorAll<HTMLElement>("main > section"))
    let w = 0, h = 0, frame = 0, last = 0
    let previousScroll = 0
    let about = 0, projects = 0, experience = 0, contact = 0
    const measure = () => {
      const [, a, p, e, c] = sections.map(el => el.getBoundingClientRect().top + scrollY)
      about = a
      projects = p
      experience = e
      contact = c
      w = document.documentElement.clientWidth
      h = innerHeight
      const scale = Math.min(devicePixelRatio, 1.5)
      canvas.width = w * scale
      canvas.height = h * scale
      ctx.setTransform(scale, 0, 0, scale, 0, 0)
      render(0)
    }

    function render(now: number) {
      if (!ctx) return
      const y = media.matches ? 0 : scrollY
      const t = now * .00034
      const enter = smooth(y / about)
      const work = smooth((y + .8*h - projects) / (.65*h))
      const quiet = smooth((y + h - experience) / h)
      const close = smooth((y + h - contact) / Math.min(h*.7, sections[4].offsetHeight))
      const focus = .78 - .55*work + .55*close
      const radius = Math.min(w*.19,h*.32)
      ctx.clearRect(0,0,w,h)
      const light = ctx.createRadialGradient(w*focus,h*.68,0,w*focus,h*.68,Math.max(w*.48,h*.6))
      light.addColorStop(0, "rgb(" + (11+42*close) + ", " + (38-6*close) + ", " + (55-32*close) + ")")
      light.addColorStop(1,"#05050a")
      ctx.fillStyle = light
      ctx.globalAlpha = .85 - quiet*.56 + close*.45
      ctx.fillRect(0,0,w,h)
      const rows = w < 700 ? 20 : 34
      const cols = Math.min(210,Math.ceil(w/6))
      const strength = (.84 - work*.49 - quiet*.23 + close*.72) * (w < 850 ? .46 : 1)
      const phase = y*.0016 + t
      for (let j=0; j<rows; j++) {
        const depth = j/rows
        const accent = j === Math.floor(rows*.37)
        ctx.fillStyle = accent ? "#ffba77" : "#80d9ff"
        ctx.globalAlpha = strength * (accent ? 1 : .15 + depth*.52)
        for (let i=0; i<=cols; i++) {
          const u = i/cols
          const wave = Math.sin(u*9 + depth*3 + phase) * .105
            + Math.sin(u*16 - depth*4 - t*.7)*.052
            + Math.sin(u*31 + depth*5 + t)*.014
          const ridge = .64 + depth*.36 + wave - .16*enter
          const band = .55 + depth*.24 + Math.sin(u*6 + phase + depth*4)*.18
          const angle = u*2*Math.PI + .35*t + depth*.7
          const orbit = close * radius*(.7 + .3*depth + .13*Math.sin(angle*3 + depth*5 + t))
          const x = w*u*(1-close) + (w*.79 + orbit*Math.cos(angle))*close
          const py = h*(ridge + (band-ridge)*work)*(1-close)
            + (h*(w < 850 ? .79 : .54) + orbit*Math.sin(angle))*close
          const size = accent ? 2.1 : .7 + depth
          ctx.fillRect(x,py,size,size)
        }
      }
      ctx.globalAlpha = 1
    }

    const tick = (now: number) => {
      if (now-last >= 15 || scrollY !== previousScroll) {
        render(now)
        last = now
        previousScroll = scrollY
      }
      frame = requestAnimationFrame(tick)
    }
    const sync = () => {
      cancelAnimationFrame(frame)
      if (media.matches) render(0)
      else if (!document.hidden) frame = requestAnimationFrame(tick)
    }
    const observer = new ResizeObserver(measure)
    sections.forEach(section => observer.observe(section))
    measure()
    sync()
    media.addEventListener("change", sync)
    document.addEventListener("visibilitychange", sync)
    window.addEventListener("resize", measure)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      media.removeEventListener("change", sync)
      document.removeEventListener("visibilitychange", sync)
      window.removeEventListener("resize", measure)
    }
  }, [])
  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none fixed inset-0 w-full h-full -z-10" />
}
