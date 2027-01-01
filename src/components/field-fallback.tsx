import { useEffect, useRef } from "react"

function smooth(value: number) {
  const t = Math.max(0, Math.min(1, value))
  return t * t * (3 - 2 * t)
}

// Paint once per size. A fixed seed keeps the same sparks across resizes.
function drawOrbits(image: HTMLCanvasElement, size: number) {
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
  const tau = Math.PI * 2
  function glow(x: number, y: number, r: number, color: string) {
    if (!ctx) return
    const light = ctx.createRadialGradient(x, y, 0, x, y, r)
    light.addColorStop(0, color)
    light.addColorStop(.35, color.slice(0,7) + "32")
    light.addColorStop(1, color.slice(0,7) + "00")
    ctx.fillStyle = light
    ctx.fillRect(x-r, y-r, r*2, r*2)
  }

  glow(-.27, -.33, .9, "#ff761e52")
  glow(.27, .33, .9, "#169cff52")
  const bands = [
    { radius: 1, tilt: -.64, aspect: .67, width: .068 },
    { radius: .9, tilt: .82, aspect: .46, width: .082 },
    { radius: .7, tilt: -1.32, aspect: .49, width: .057 },
  ]
  // Split each orbit at its nodes so the near arcs cross the far ones.
  for (const near of [false, true]) {
    if (near) {
      glow(0, 0, .54, "#ff6414ef")
      const corona = ctx.createRadialGradient(0, 0, 0, 0, 0, .24)
      corona.addColorStop(0, "#04060d")
      corona.addColorStop(.52, "#110b08")
      corona.addColorStop(.61, "#893518")
      corona.addColorStop(.63, "#ffffec")
      corona.addColorStop(.69, "#ffac45")
      corona.addColorStop(1, "#ff590000")
      ctx.fillStyle = corona
      ctx.fillRect(-.24, -.24, .48, .48)
      glow(-.09, -.13, .125, "#fff9da")
    }
    for (const { radius: r, tilt, aspect, width } of bands) {
      ctx.save()
      ctx.rotate(tilt)
      const start = near ? 0 : Math.PI
      const edge = ctx.createLinearGradient(-r, 0, r, 0)
      const body = ctx.createLinearGradient(-r, 0, r, 0)
      const highlights = ["#fff7de","#ff9b2d","#fff1c3","#b24a1a","#ffbe83","#80ceff","#2e8bd2","#e7ffff","#54c5ff"]
      const metal = ["#885529","#221218","#e2a066","#190e0c","#483e36","#152334","#447095","#10121b","#9ad5ff"]
      highlights.forEach((c,i) => {
        edge.addColorStop(i/8,c)
        body.addColorStop(i/8,metal[i])
      })
      ctx.beginPath()
      ctx.ellipse(0,0,r,r*aspect,0,start,start+Math.PI)
      for (const [scale, alpha] of [[3,.045],[1.7,.12],[1,1],[.84,1],[.48,.79],[.09,.87]]) {
        ctx.globalAlpha = alpha * (near ? 1 : .74)
        ctx.strokeStyle = scale === .84 ? body : scale === .48 ? "#090b12" : edge
        ctx.lineWidth = width * scale
        ctx.stroke()
      }
      for (let i=0; i<130; i++) {
        const a = start + random()*Math.PI
        const offset = (random()-.5)*(.13+.46*random())
        const x = (r+offset)*Math.cos(a)
        const y = (r*aspect+offset)*Math.sin(a)
        const spark = random()**5
        ctx.globalAlpha = .2+.76*spark
        ctx.fillStyle = x<0 ? "#ffbd6d" : "#99deff"
        ctx.beginPath()
        ctx.arc(x,y,.0016+spark*.005,0,tau)
        ctx.fill()
        if (spark>.91) glow(x,y,.032,x<0 ? "#ff8c28" : "#50c9ff")
      }
      ctx.restore()
    }
  }
}

export function FieldFallback() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    const media = matchMedia("(prefers-reduced-motion: reduce)")
    const orbits = document.createElement("canvas")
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
      if (orbits.width !== pixels || orbits.height !== pixels) drawOrbits(orbits, pixels)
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
        ctx.drawImage(orbits, x - size/2, y - size/2, size, size)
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
