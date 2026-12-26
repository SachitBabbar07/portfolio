import { motion } from './motion'

// Shallow wakes on the water and broken highlights along the sun's reflection.
export function initLake() {
  const canvas = document.querySelector<HTMLCanvasElement>('#water')!
  const c = canvas.getContext('2d')!
  const lake = canvas.parentElement!
  let w = 0,
    h = 0,
    visible = false,
    frame = 0,
    last = 0,
    prevWave = 0,
    sun = 0
  const rings: { x: number; y: number; born: number }[] = []
  const glints = Array.from({ length: 95 }, () => ({
    offset: Math.random() - 0.5,
    depth: Math.random(),
    phase: Math.random() * 6.28,
  }))
  const resize = () => {
    w = lake.clientWidth
    h = lake.clientHeight
    const ratio = Math.min(1.5, devicePixelRatio)
    canvas.width = w * ratio
    canvas.height = h * ratio
    c.setTransform(ratio, 0, 0, ratio, 0, 0)
    const width = Math.max(w, (h * 1672) / 941)
    sun = 0.765 * width + (w - width) * (innerWidth <= 760 ? 0.76 : w <= h ? 0.74 : 0.62)
  }
  function paint(now: number) {
    frame = requestAnimationFrame(paint)
    if (now - last < 38) return
    last = now
    c.clearRect(0, 0, w, h)
    for (const { offset, depth, phase } of glints) {
      const v = Math.sin(phase + now * 0.0025)
      const y = h * (0.72 + depth * 0.195)
      const x = sun + (offset + v * 0.06) * w * (0.08 + depth * 0.13)
      c.globalAlpha = 0.72 * Math.max(0, v) ** 4
      c.fillStyle = '#fff3c7'
      c.fillRect(x, y, (5 + depth * 18) * (0.8 + v * 0.2), 1.15)
    }
    c.lineWidth = 1
    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i],
        t = (now - r.born) / 1750
      if (t > 1) {
        rings.splice(i, 1)
        continue
      }
      c.strokeStyle = '#fff0cc'
      for (let j = 0; j < 3; j++) {
        const q = t - j * 0.08
        if (q <= 0) continue
        c.globalAlpha = 0.62 * (1 - t) * (1 - j * 0.22)
        c.beginPath()
        c.ellipse(r.x, r.y, 112 * q ** 0.68, 14 * q ** 0.68, 0, 0, 2 * Math.PI)
        c.stroke()
      }
    }
  }
  function ripple(e: PointerEvent) {
    if (motion.reduced || performance.now() - prevWave < 210) return
    const y = e.clientY - lake.getBoundingClientRect().top
    if (y < h * 0.72 || y > h * 0.91 || e.clientX < w * 0.13 || e.clientX > w * 0.89) return
    prevWave = performance.now()
    rings.push({ x: e.clientX, y, born: prevWave })
  }
  function sync() {
    cancelAnimationFrame(frame)
    if (visible && !document.hidden && !motion.reduced) frame = requestAnimationFrame(paint)
    else {
      rings.length = 0
      c.clearRect(0, 0, w, h)
    }
  }
  lake.addEventListener('pointermove', ripple)
  lake.addEventListener('pointerdown', ripple)
  new ResizeObserver(resize).observe(lake)
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    sync()
  }).observe(lake)
  document.addEventListener('visibilitychange', sync)
  motion.onChange(sync)
}
