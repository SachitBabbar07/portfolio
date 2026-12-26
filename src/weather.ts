import { motion } from './motion'
import { cloudField, mistTile } from './noise'
import { lighting } from './light'
import { initSound } from './sound'

export type Mode = 'sun' | 'rain' | 'snow' | 'moon'

const random = (min: number, max: number) => min + Math.random() * (max - min)
const TAU = Math.PI * 2

export function initWeather() {
  const hero = document.querySelector<HTMLElement>('.hero')!
  const scene = document.querySelector<HTMLElement>('.scene')!
  const controls = document.querySelectorAll<HTMLButtonElement>('[data-mode]')
  const setSound = initSound(hero.querySelector('.sound')!)
  const noise = cloudField()
  const photo = hero.querySelector<HTMLImageElement>('#panorama')!
  const paint = lighting(hero.querySelector('#light')!, photo, noise)
  const cloud = mistTile(noise, [255, 248, 229])
  const vapor = mistTile(noise, [227, 243, 255])
  const summit = hero.querySelector<HTMLElement>('.summit')!
  const weights: Record<Mode, number> = { sun: 1, snow: 0, moon: 0, rain: 0 }
  const modes = Object.keys(weights) as Mode[]
  let startWeights = { ...weights },
    change = 0
  let sunX = 0,
    sunY = 0,
    scale = 1,
    portrait = false
  const flakes = Array.from({ length: 3 }, (_, index) => {
    const sprite = document.createElement('canvas')
    sprite.width = sprite.height = 32
    const c = sprite.getContext('2d')!
    const fill = c.createRadialGradient(16, 16, 0, 16, 16, 16)
    const rgb = index === 2 ? '255,218,142' : '255,255,255'
    fill.addColorStop(0, 'rgba(' + rgb + ',1)')
    fill.addColorStop(index === 0 ? 0.6 : 0.22, 'rgba(' + rgb + ',.86)')
    fill.addColorStop(1, 'rgba(' + rgb + ',0)')
    c.fillStyle = fill
    c.fillRect(0, 0, 32, 32)
    return sprite
  })
  const canvas = document.querySelector<HTMLCanvasElement>('#atmosphere')!
  const ctx = canvas.getContext('2d')!
  let width = 0,
    height = 0
  let mode: Mode = 'sun'
  let visible = true,
    loop = 0,
    prev = 0,
    time = 0
  let px = 0,
    py = 0,
    cameraX = 0,
    cameraY = 0,
    gust = 0
  const motes = Array.from({ length: 650 }, () => ({
    x: Math.random(),
    y: Math.random(),
    depth: random(0.15, 1),
    seed: random(0, TAU),
  }))
  const snowflakes = motes.map((m) => ({ ...m }))
  const stars = motes.map((m) => ({ ...m }))
  const drops = motes.map((m) => ({ ...m }))
  const flock = [
    [0, 0, 1],
    [0.022, -0.014, 0.82],
    [0.041, -0.027, 0.6],
    [0.052, -0.012, 0.74],
    [0.081, -0.022, 0.62],
    [0.065, 0.006, 0.52],
  ]
  const swallows: { x: number; y: number; size: number; age: number; speed: number }[] = []

  function bird(x: number, y: number, size: number, phase: number) {
    const wing = -0.3 - 0.26 * Math.sin(phase)
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(size, size)
    ctx.beginPath()
    ctx.moveTo(-1, wing)
    ctx.quadraticCurveTo(-0.48, wing - 0.12, 0, 0)
    ctx.quadraticCurveTo(0.36, wing - 0.28, 0.96, wing - 0.1)
    ctx.quadraticCurveTo(0.36, wing - 0.14, 0.04, 0.15)
    ctx.lineTo(-0.06, 0.15)
    ctx.quadraticCurveTo(-0.46, wing + 0.02, -1, wing)
    ctx.fill()
    ctx.restore()
  }

  function clearSky(dt: number) {
    // A loose V formation drifts over the pass. Each bird has its own wingbeat.
    const mobile = portrait
    const bx = mobile ? width * 0.18 : width * 0.456
    const by = mobile ? height * 0.56 : height * 0.295
    ctx.fillStyle = '#122c39'
    ctx.globalAlpha = 0.86 * weights.sun
    flock.forEach(([u, v, z], i) => {
      const x = bx + width * (u + 0.046 * Math.sin(time * 0.073)) + Math.sin(0.5 * time + i) * 4
      const y = by + height * (v + 0.021 * Math.cos(time * 0.19)) + Math.sin(time * 0.66 + i) * 4
      bird(x, y, Math.min(11, width * (mobile ? 0.015 : 0.0078)) * z, time * 3.2 + i)
    })
    // A few copper leaves turn edge-on as the wind carries them across the print.
    for (let i = 0; i < (mobile ? 8 : 18); i++) {
      const m = motes[i]
      const z = m.depth
      m.x -= dt * (0.012 + 0.022 * z + gust * 0.03)
      m.y += dt * (0.016 + 0.032 * z + 0.016 * Math.cos(time * 0.9 + m.seed))
      if (m.y > 1.02 || m.x < -0.02) {
        m.y = random(-0.14, 0.18)
        m.x = random(0.12, 1.3)
      }
      const x = m.x * width + Math.sin(time * 0.9 + m.seed) * 16
      const y = m.y * height
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(m.seed + Math.sin(time * 1.4 + m.seed) * 1.5)
      const length = (1 + z * z * 4.8) * (mobile ? 0.7 : 1)
      ctx.scale(length, length * Math.cos(time * 2.1 + m.seed))
      ctx.globalAlpha = weights.sun * (0.26 + z * 0.6) * (x < width * 0.4 && y < height * 0.7 ? 0.52 : 1)
      ctx.fillStyle = i % 3 === 0 ? '#c54216' : '#ec6424'
      ctx.beginPath()
      ctx.moveTo(-1, 0)
      ctx.quadraticCurveTo(-0.1, -0.94, 1, 0)
      ctx.quadraticCurveTo(-0.3, 0.53, -1, 0)
      ctx.fill()
      ctx.restore()
    }
  }

  // Several bands travel at different speeds and sit behind the foreground ridge.
  function atmosphere() {
    const cool = weights.rain + weights.snow
    const sky = weights.sun + weights.moon
    if (sky > 0.01) {
      ctx.globalAlpha = sky * (0.115 + 0.03 * Math.sin(time * 0.4))
      const beam = ctx.createRadialGradient(sunX, sunY, scale * 0.07, sunX, sunY, scale * 0.41)
      beam.addColorStop(0, weights.moon > 0.5 ? '#ffecc9' : '#ffcb79')
      beam.addColorStop(1, 'rgba(255,219,137,0)')
      ctx.fillStyle = beam
      ctx.fillRect(sunX - scale * 0.41, sunY - scale * 0.41, scale * 0.82, scale * 0.82)
      // Slivers of sunlight break through the pass and travel across the lower ridges.
      if (weights.sun > 0.01) {
        ctx.save()
        ctx.translate(sunX, sunY)
        ctx.rotate(0.79 + 0.027 * Math.sin(0.24 * time) - cameraX * 0.05)
        const light = ctx.createLinearGradient(0, 0, 0, scale * 0.75)
        light.addColorStop(0, '#ffda8700')
        light.addColorStop(0.44, '#ffe496')
        light.addColorStop(1, '#fff9e400')
        ctx.fillStyle = light
        for (let i = 0; i < 12; i++) {
          const x = scale * (0.3 * Math.sin(i * 9) - 0.06)
          ctx.globalAlpha = weights.sun * (0.012 + 0.024 * (1 + Math.sin(i * 7 + 0.6 * time)))
          ctx.beginPath()
          ctx.moveTo(0, 0)
          ctx.lineTo(x, scale * 0.75)
          ctx.lineTo(x + scale * (i % 3 ? 0.035 : 0.095), scale * 0.75)
          ctx.fill()
        }
        ctx.restore()
      }
    }
    const mist = weights.sun * 0.38 + weights.snow * 0.54 + weights.rain * 0.5 + weights.moon * 0.14
    for (let i = 0; i < 8; i++) {
      const u = ((i * 0.38 + time * (0.004 + i * 0.00072) + 0.1 + cameraX * 0.017) % 1) * 1.7 - 0.35
      const v = (portrait ? 0.794 : 0.74) - 0.12 * (u - 0.45) + 0.076 * Math.sin(i * 13.7 + time * 0.14)
      const w = width * (0.52 + 0.07 * (i % 3)),
        h = scale * (0.18 + 0.022 * (i % 4))
      const near = u > 0.56 && u < 0.88
      ctx.globalAlpha = mist * (near ? 0.43 : 1)
      ctx.drawImage(
        cool > 0.48 || weights.moon > 0.5 ? vapor : cloud,
        width * u - w / 2,
        height * v - h / 2,
        w,
        h,
      )
    }
    if (cool > 0.01) {
      for (let i = 0; i < 5; i++) {
        const x = width * ((((i * 0.26 - time * 0.016 + 10) % 1) + 1) % 1)
        ctx.globalAlpha = cool * (0.34 + 0.13 * Math.sin(i))
        ctx.drawImage(
          vapor,
          x - width * 0.53,
          sunY - scale * 0.32 + Math.sin(i * 2) * scale * 0.17,
          width * 1.06,
          scale * 0.55,
        )
      }
    }
  }
  function precipitation(dt: number, snow: boolean) {
    const count = Math.min(650, Math.max(165, (width * height) / (snow ? 2050 : 1750)))
    const weight = snow ? weights.snow : weights.rain
    const sway = Math.sin(time * 0.54) * 0.4 + cameraX + gust
    for (let i = 0; i < count; i++) {
      const m = snow ? snowflakes[i] : drops[i],
        z = m.depth
      const speed = snow ? 18 + 67 * z + 8 * Math.cos(m.seed + time) : 380 + 665 * z
      const wind = snow
        ? -12 + 20 * Math.sin(time * 1.1 + m.seed) + sway * 42 * z
        : speed * (-0.24 + 0.08 * sway)
      m.y += (speed * dt) / height
      m.x += (wind * dt) / width
      if (m.y > 1.03) {
        m.y = -0.03
        m.x = Math.random()
      }
      if (m.x < -0.025) m.x = 1.025
      else if (m.x > 1.025) m.x = -0.025
      const x = m.x * width,
        y = m.y * height
      const copy = m.y < (portrait ? 0.47 : 0.7) && m.x < (portrait ? 0.9 : 0.42)
      if (snow) {
        const r = 0.8 + z * z * (i % 14 ? 3.4 : 8)
        ctx.globalAlpha = weight * (0.46 + 0.54 * z) * (copy ? 0.59 : 1)
        ctx.drawImage(flakes[i % 14 ? 0 : 1], x - r, y - r, 2 * r, 2 * r)
      } else {
        ctx.globalAlpha = weight * (0.16 + 0.42 * z) * (copy ? 0.47 : 1)
        ctx.strokeStyle = m.y < (portrait ? 0.62 : 0.43) ? '#486a7c' : '#e3f8ff'
        ctx.lineWidth = 0.36 + z * 0.84
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(x + wind * 0.032 * z, y + speed * 0.032 * z)
        ctx.stroke()
      }
    }
    if (snow) return
    // Short-lived crowns where rain meets the ledge.
    ctx.lineWidth = 0.85
    ctx.strokeStyle = '#d6f1fb'
    for (let i = 0; i < 19; i++) {
      const t = (time * 2.35 + stars[i].seed) % 1
      const offset = stars[i].x
      const x = width * ((portrait ? 0.61 : 0.67) + offset * 0.27)
      const y = height * ((portrait ? 0.823 : 0.8) + offset * 0.05)
      ctx.globalAlpha = weight * (1 - t) * 0.62
      ctx.beginPath()
      ctx.ellipse(x, y, 9 * t, 2 * t, 0, 0, TAU)
      ctx.moveTo(x - 4 * t, y - 6 * t * (1 - t))
      ctx.lineTo(x - 6 * t, y - 21 * t * (1 - t))
      ctx.moveTo(x + 3 * t, y - 6 * t * (1 - t))
      ctx.lineTo(x + 5 * t, y - 18 * t * (1 - t))
      ctx.stroke()
    }
  }

  function night() {
    const mobile = height >= width
    for (let i = 0; i < Math.min(300, width * 0.22); i++) {
      const m = stars[i]
      const x = m.x * width,
        y = m.y * height * (mobile ? 0.57 : 0.48)
      if (m.x > 0.55 && y > height * (mobile ? 0.495 : 0.14)) continue
      const gleam = Math.sin(time * (0.4 + m.depth) + m.seed)
      ctx.globalAlpha = weights.moon * (0.54 + 0.42 * gleam)
      ctx.fillStyle = '#fff8da'
      ctx.beginPath()
      ctx.arc(x, y, 0.26 + m.depth * 0.88, 0, TAU)
      ctx.fill()
    }
    const t = (time + 3) % 12
    if (t < 1.22 && !motion.reduced) {
      const x = width * (0.74 - 0.28 * t),
        y = height * (0.04 + 0.14 * t)
      const streak = ctx.createLinearGradient(x, y, x + width * 0.12, y - height * 0.06)
      streak.addColorStop(0, '#ffffed')
      streak.addColorStop(1, 'rgba(226,246,255,0)')
      ctx.globalAlpha = weights.moon * Math.sin((t / 1.22) * Math.PI)
      ctx.strokeStyle = streak
      ctx.lineWidth = 1.3
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x + width * 0.12, y - height * 0.06)
      ctx.stroke()
    }
    for (let i = 0; i < 24; i++) {
      const m = stars[i]
      const x = m.x * width + Math.cos(time * 0.4 + m.seed) * 28
      const y = height * (0.63 + m.y * 0.35) + Math.sin(time * 0.55 + m.seed) * 16
      ctx.globalAlpha = weights.moon * (0.5 + 0.48 * Math.sin(time * 1.5 + m.seed))
      ctx.drawImage(flakes[2], x - 7, y - 7, 14, 14)
      ctx.fillStyle = '#ffdc84'
      ctx.beginPath()
      ctx.arc(x, y, 0.83 + m.depth * 1.55, 0, TAU)
      ctx.fill()
    }
  }

  function draw(dt: number) {
    time += dt
    gust *= Math.exp(-2 * dt)
    ctx.clearRect(0, 0, width, height)
    ctx.globalAlpha = 1
    const f = motion.reduced ? 1 : Math.min(1, (time - change) / 1.1)
    for (const key of modes)
      weights[key] = startWeights[key] + (Number(mode === key) - startWeights[key]) * f * f * (3 - 2 * f)
    atmosphere()
    if (weights.sun > 0.01) clearSky(dt)
    if (weights.moon > 0.01) night()
    if (weights.rain > 0.01) precipitation(dt, false)
    if (weights.snow > 0.01) precipitation(dt, true)

    ctx.fillStyle = mode === 'moon' ? '#eff1e7' : '#0d2731'
    for (let i = swallows.length - 1; i >= 0; i--) {
      const b = swallows[i]
      b.age += dt
      b.x += b.speed * dt
      b.y -= (31 + Math.sin(b.age * 3 + i) * 15) * dt
      ctx.globalAlpha = Math.max(0, 1 - b.age / 3.5)
      bird(b.x, b.y, b.size, b.age * 6 + i)
      if (b.age > 3.5) swallows.splice(i, 1)
    }
  }

  function frame(now: number) {
    if (now - prev >= 1000 / 42) {
      const dt = Math.min(0.055, (now - prev) / 1000)
      prev = now
      cameraX += (px - cameraX) * 0.07
      cameraY += (py - cameraY) * 0.07
      const descent = Math.max(0, Math.min(1, window.scrollY / height))
      paint.move((portrait ? 0.004 : 0.005) * -cameraX, -cameraY * 0.004 - descent * 0.029)
      scene.style.transform =
        'translate3d(' +
        -cameraX * width * 0.007 +
        'px,' +
        (descent * height * 0.18 - cameraY * height * 0.007) +
        'px,0) scale(' +
        (1 + descent * 0.055) +
        ')'
      draw(dt)
    }
    loop = requestAnimationFrame(frame)
  }
  function run() {
    cancelAnimationFrame(loop)
    if (motion.reduced) {
      paint.move(0, 0)
      paint.grade(mode)
      scene.style.removeProperty('transform')
      draw(0)
    } else if (visible && !document.hidden) {
      prev = performance.now()
      loop = requestAnimationFrame(frame)
    }
  }
  function resize() {
    const ratio = Math.min(window.devicePixelRatio, 1.5)
    width = hero.clientWidth
    height = hero.clientHeight
    canvas.width = Math.round(width * ratio)
    canvas.height = Math.round(height * ratio)
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    project()
    draw(0)
  }
  function project() {
    if (!photo.naturalWidth) return
    portrait = photo.naturalWidth < photo.naturalHeight
    const style = getComputedStyle(photo)
    const [ax, ay] = style.objectPosition.split(' ').map((v) => parseFloat(v) / 100)
    const z = Math.max(photo.width / photo.naturalWidth, photo.height / photo.naturalHeight)
    const w = style.objectFit === 'cover' ? photo.naturalWidth * z : photo.width
    const h = style.objectFit === 'cover' ? photo.naturalHeight * z : photo.height
    const left = scene.offsetLeft + (photo.width - w) * ax
    const top = scene.offsetTop + (photo.height - h) * ay
    sunX = left + (portrait ? 0.663 : 0.666) * w
    sunY = top + (portrait ? 0.585 : 0.353) * h
    scale = portrait ? h * 0.56 : h
    summit.style.left = left + w * 0.704 + 'px'
    summit.style.top =
      top + h * (portrait ? 0.79 : scene.classList.contains('ready') ? 0.741 : 0.71) + 'px'
  }
  photo.addEventListener('load', project)
  hero.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return
    px = (e.clientX / width) * 2 - 1
    py = (e.clientY / height) * 2 - 1
  })
  hero.addEventListener('pointerleave', () => {
    px = py = 0
  })
  hero.addEventListener('click', (e) => {
    if (motion.reduced || (e.target as HTMLElement).closest('a,button')) return
    gust = 1.8
    if (swallows.length > 22 || (mode !== 'sun' && mode !== 'moon')) return
    const y = e.clientY - hero.getBoundingClientRect().top
    for (let i = 0; i < 5; i++)
      swallows.push({
        x: e.clientX + random(-12, 12),
        y: y + random(-10, 10),
        age: 0,
        size: random(5, 11),
        speed: random(24, 84) * (e.clientX > width * 0.62 ? -1 : 1),
      })
  })
  controls.forEach((button) =>
    button.addEventListener('click', () => {
      const next = button.dataset.mode as Mode
      if (mode === next) return
      mode = next
      hero.dataset.weather = mode
      document.body.classList.toggle('night', mode === 'moon')
      controls.forEach((el) => el.setAttribute('aria-pressed', String(button === el)))
      startWeights = { ...weights }
      change = time
      hero.style.setProperty('--mode', String(Array.from(controls).indexOf(button)))
      paint.grade(mode)
      setSound(mode)
      if (motion.reduced) draw(0)
    }),
  )
  controls.forEach((button, i) =>
    button.addEventListener('keydown', (event) => {
      if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return
      event.preventDefault()
      const index =
        event.key === 'Home'
          ? 0
          : event.key === 'End'
            ? 3
            : (i + (event.key === 'ArrowRight' ? 1 : 3)) % 4
      controls[index].focus({ preventScroll: true })
      controls[index].click()
    }),
  )
  new ResizeObserver(resize).observe(hero)
  new ResizeObserver(project).observe(scene)
  new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting
      run()
    },
    { rootMargin: '-70px 0px 0px 0px' },
  ).observe(hero)
  document.addEventListener('visibilitychange', run)
  motion.onChange(run)
  resize()
  run()
}
