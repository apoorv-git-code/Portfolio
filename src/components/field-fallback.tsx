import { useEffect, useRef } from "react"

function smooth(value: number) {
  const t = Math.max(0, Math.min(1, value))
  return t * t * (3 - 2 * t)
}

// Paint once per size. A fixed seed keeps the same samples across resizes.
function drawBoundary(image: HTMLCanvasElement, size: number) {
  image.width = image.height = size
  const ctx = image.getContext("2d")
  if (!ctx) return
  const radius = size / 2.5
  ctx.translate(size / 2, size / 2)
  ctx.scale(radius, radius)
  let seed = 97
  const random = () => {
    seed = (1664525 * seed + 1013904223) >>> 0
    return seed / 4294967296
  }
  const surface = (u: number, v: number) =>
    .27 * Math.sin(3.7 * u + .69 * v) - .13 * Math.sin(2.26 * v - 1.6 * u + .24) + .27 * v

  ctx.globalCompositeOperation = "lighter"
  for (const side of [-1, 1]) {
    const color = side < 0 ? "#ff9a40" : "#5dbdff"
    const cx = side * .28, cy = side * .39
    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, .8)
    glow.addColorStop(0, color + "30")
    glow.addColorStop(1, color + "00")
    ctx.fillStyle = glow
    ctx.fillRect(-1.25, -1.25, 2.5, 2.5)
    ctx.fillStyle = color
    for (let i = 0; i < 950; i++) {
      const u = cx + (random() + random() + random() - 1.5) * .57
      const v = random() * 2 - 1
      const x = u - v * .1
      const y = surface(u, v) + side * (.08 + (random() + random()) * .44)
      const intensity = random() ** 4
      ctx.globalAlpha = (.25 + intensity * .75) * smooth((1.18 - Math.hypot(x,y)) / .35)
      ctx.beginPath()
      ctx.arc(x, y, .003 + intensity * .009, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.globalAlpha = 1
  }
  const wire = ctx.createLinearGradient(-1.15, 0, 1.15, 0)
  wire.addColorStop(0, "#ffb26400")
  wire.addColorStop(.25, "#ffc999")
  wire.addColorStop(.5, "#dfeaff")
  wire.addColorStop(.75, "#83d0ff")
  wire.addColorStop(1, "#83d0ff00")
  ctx.strokeStyle = wire
  for (const cross of [false, true]) {
    for (let i = -16; i <= 16; i++) {
      ctx.beginPath()
      for (let j = -48; j <= 48; j++) {
        const u = cross ? i/16 : j/48, v = cross ? j/48 : i/16
        ctx.lineTo(u - v * .1, surface(u, v))
      }
      const ridge = !cross && i % 16 === 0
      ctx.globalAlpha = ridge ? .95 : cross ? .19 : .32
      ctx.lineWidth = ridge ? .006 : .0026
      ctx.stroke()
    }
  }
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
    const boundary = document.createElement("canvas")
    let size = 0
    let centerY = 0
    const actions = document.querySelector(".hero-actions")!
    const baseline = document.querySelector(".hero-baseline")!
    let stacked = false
    const sections = Array.from(document.querySelectorAll<HTMLElement>("main > section"))
    let w = 0, h = 0, frame = 0, last = 0
    let previousScroll = -1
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
      stacked = w <= 840 && !(w >= 641 && h <= 560)
      const start = actions.getBoundingClientRect().bottom + scrollY
      const end = baseline.getBoundingClientRect().top + scrollY
      centerY = stacked ? (start + end) / 2 : h*.5
      size = 2.5 * (stacked ? Math.min(w*.4, Math.max(1,end-start)*.4) : Math.min(w*.205, h*.31))
      const pixels = Math.max(1, Math.ceil(size * scale))
      if (boundary.width !== pixels || boundary.height !== pixels) drawBoundary(boundary, pixels)
      canvas.width = Math.round(w * scale)
      canvas.height = Math.round(h * scale)
      ctx.setTransform(scale, 0, 0, scale, 0, 0)
      render(0)
    }

    function render(now: number) {
      if (!ctx) return
      previousScroll = scrollY
      ctx.clearRect(0,0,w,h)
      if (scrollY > 0) renderField(media.matches ? 0 : now)
      if (scrollY < about) {
        const x = w * (stacked ? .5 : .73)
        const y = centerY - scrollY
        ctx.globalAlpha = 1 - smooth(scrollY / about)
        ctx.fillStyle = "#05050a"
        ctx.fillRect(0,0,w,h)
        ctx.drawImage(boundary, x - size/2, y - size/2, size, size)
        ctx.globalAlpha = 1
      }
    }

    function renderField(now: number) {
      if (!ctx) return
      const y = media.matches ? 0 : scrollY
      const t = now * .00034
      const enter = smooth(y / about)
      const work = smooth((y + .8*h - projects) / (.65*h))
      const quiet = smooth((y + h - experience) / h)
      const close = smooth((y + h - contact) / Math.min(h*.7, sections[4].offsetHeight))
      const focus = .78 - .55*work + .55*close
      const radius = Math.min(w*.19,h*.32)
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
      frame = 0
      if (now-last >= 15 || scrollY !== previousScroll) {
        render(now)
        last = now
      }
      if (!media.matches && scrollY > 0) frame = requestAnimationFrame(tick)
    }
    const onScroll = () => {
      if (frame || (media.matches && previousScroll >= about && scrollY >= about)) return
      frame = requestAnimationFrame(tick)
    }
    const sync = () => {
      cancelAnimationFrame(frame)
      frame = 0
      if (!document.hidden) frame = requestAnimationFrame(tick)
    }
    const observer = new ResizeObserver(measure)
    sections.forEach(section => observer.observe(section))
    observer.observe(document.querySelector(".hero-copy")!)
    observer.observe(baseline)
    measure()
    sync()
    media.addEventListener("change", sync)
    document.addEventListener("visibilitychange", sync)
    window.addEventListener("resize", measure)
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      media.removeEventListener("change", sync)
      document.removeEventListener("visibilitychange", sync)
      window.removeEventListener("resize", measure)
      window.removeEventListener("scroll", onScroll)
    }
  }, [])
  return <canvas ref={ref} aria-hidden="true" className="scene-surface field-fallback" />
}
