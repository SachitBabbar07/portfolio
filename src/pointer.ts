import { motion } from './motion'
import { drawPointer, fleck, stamp, type Action, type Wake, type Focus } from './compass'

const root = document.documentElement
const half = 144
const life = 450
type Point = { x: number; y: number }
type Mark = Point & { born: number; angle: number; index: number; kind: Wake }

function actionFor(target: Element): Action {
  const control = target.closest('a, button, summary, input')
  if (!control) {
    if (target.matches('dialog')) return 'close'
    return target.closest('.case-story p,.milestones p,.bio p,figcaption,.skills details p')
      ? 'read'
      : 'explore'
  }
  if (control.matches(':disabled')) return 'explore'
  if (control.matches('.compare input')) return 'slide'
  if (control.matches('.zoom')) return control.getAttribute('aria-pressed') === 'true' ? 'minus' : 'plus'
  if (control.matches('.close-case')) return 'aim'
  if (control.matches('#copy')) return 'copy'
  if (control.matches('.map-toggle')) return 'map'
  if (control.matches('summary')) return control.parentElement?.hasAttribute('open') ? 'minus' : 'plus'
  if (control.matches('.plate-step button:first-child,.prev')) return 'back'
  if (control.matches('.plate-step button:last-child,.next-case,.next')) return 'next'
  if (control.matches('.project,.print,[data-detail]')) return 'open'
  if (control instanceof HTMLAnchorElement) {
    if (control.protocol === 'mailto:') return 'mail'
    if (!control.hash) return 'open'
    if (control.closest('.map-pins,.stops')) return 'aim'
    const top = document.getElementById(control.hash.slice(1))?.getBoundingClientRect().top
    return top !== undefined && top < 100 ? 'up' : 'down'
  }
  return 'aim'
}

function focusFor(target: Element): Focus | undefined {
  const control = target.closest('a,button')
  if (!control) return
  const rect = control.getBoundingClientRect()
  if (rect.width > 57 || rect.height > 57 || !rect.width) return
  return {
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2,
    radius: Math.max(rect.width, rect.height) / 2 + 1,
  }
}

// Resting bearings lead to the hiker, the nearest map pin or a chapter's focal point.
function bearing(target: Element, x: number, y: number) {
  const markers = target
    .closest('#atlas,main > section')
    ?.querySelectorAll(
      '.map-pins a, .summit, .print, .bio a, details[open] summary, .stops [aria-current], .email-row',
    )
  let best = Infinity,
    result = Math.PI / 5
  markers?.forEach((marker) => {
    const box = marker.getBoundingClientRect()
    const dx = box.left + box.width / 2 - x,
      dy = box.top + box.height / 2 - y
    const distance = Math.hypot(dx, dy)
    if (distance < best) {
      best = distance
      result = Math.atan2(dx, -dy)
    }
  })
  return result
}

export function initPointer() {
  const device = matchMedia('(any-hover: hover) and (any-pointer: fine) and (forced-colors: none)')
  const layer = document.createElement('canvas')
  const ctx = layer.getContext('2d')
  if (!ctx) return
  const c = ctx
  layer.id = 'compass'
  layer.setAttribute('aria-hidden', 'true')
  layer.width = layer.height = half * 4
  layer.style.width = layer.style.height = half * 2 + 'px'
  c.setTransform(2, 0, 0, 2, half * 2, half * 2)
  c.lineCap = c.lineJoin = 'round'
  const marks: Mark[] = []
  let frame = 0,
    active = false,
    dirty = false,
    resting = false
  let action: Action = 'explore',
    wake: Wake = 'none'
  let x = 0,
    y = 0,
    angle = 0,
    heading = 0,
    previous = 0,
    moved = 0,
    changed = 0,
    index = 0
  let last: Point | undefined
  let focus: Focus | undefined
  let dark = false
  let pulse: (Point & { born: number }) | undefined
  let target: Element | null = null

  function clear() {
    cancelAnimationFrame(frame)
    frame = 0
    if (!active) return
    active = false
    root.classList.remove('has-compass')
    layer.remove()
    last = undefined
    target = null
    marks.length = 0
    pulse = undefined
  }

  // Native dialogs sit above all page stacking contexts. A non-interactive manual
  // popover in the dialog keeps the same hotspot over the reader and its backdrop.
  function mount() {
    const dialog = document.querySelector('dialog[open]')
    const host = dialog ?? document.body
    if (layer.parentElement === host) return
    layer.remove()
    if (dialog && typeof layer.showPopover === 'function') {
      layer.popover = 'manual'
      host.append(layer)
      layer.showPopover()
    } else {
      layer.removeAttribute('popover')
      host.append(layer)
    }
    marks.length = 0
    last = undefined
    pulse = undefined
    target = null
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(paint)
  }
  function refresh() {
    if (!active) return
    dirty = true
    schedule()
  }

  function paint(now: number) {
    frame = 0
    if (!active) return
    if (dirty) {
      const hit = document.elementFromPoint(x, y)
      if (!hit || hit === root || hit.closest('[contenteditable=true],textarea,iframe')) return clear()
      const next = actionFor(hit)
      if (action !== next) changed = now
      action = next
      layer.dataset.action = action
      target = hit
      const hero = hit.closest<HTMLElement>('#home')
      dark = !!hit.closest('#work,#atlas') || hero?.dataset.weather === 'moon'
      focus = action === 'aim' ? focusFor(hit) : undefined
      wake =
        action !== 'explore'
          ? 'none'
          : hero
            ? (hero.dataset.weather as Wake)
            : hit.closest('#atlas,.chart')
              ? 'trail'
              : 'none'
      layer.dataset.wake = wake
      resting = false
      dirty = false
    }
    if (!target) return

    // Position is exact. Only the direction has inertia, using the shortest turn.
    if (action === 'explore' && !resting && now - moved > 170) {
      heading = bearing(target, x, y)
      resting = true
    }
    const turn = Math.atan2(Math.sin(heading - angle), Math.cos(heading - angle))
    const dt = Math.max(0, Math.min(50, now - previous))
    previous = now
    angle += turn * (1 - Math.exp(-dt / (resting ? 115 : 51)))
    c.clearRect(-half, -half, half * 2, half * 2)
    while (marks.length && now - marks[0].born > life) marks.shift()
    for (const [i, p] of marks.entries()) {
      c.save()
      c.translate(p.x - x, p.y - y)
      const fade = Math.max(0, (now - p.born) / life, (marks.length - i - 5) / 8)
      fleck(c, p.kind, fade, p.angle, p.index)
      c.restore()
    }
    if (pulse) {
      const t = Math.max(0, (now - pulse.born) / 430)
      if (t >= 1) pulse = undefined
      else {
        c.save()
        c.translate(pulse.x - x, pulse.y - y)
        stamp(c, t)
        c.restore()
      }
    }
    const t = Math.min(1, Math.max(0, (now - changed) / 190))
    drawPointer(c, action, angle, 1 - (1 - t) ** 3, x, y, dark, focus)
    const position = 'translate3d(' + (x - half) + 'px,' + (y - half) + 'px,0)'
    if (layer.style.transform !== position) layer.style.transform = position
    if (!root.classList.contains('has-compass')) root.classList.add('has-compass')
    if (t < 1 || marks.length || pulse || ((!resting || Math.abs(turn) > 0.004) && action === 'explore'))
      schedule()
  }

  function move(e: PointerEvent) {
    if (e.pointerType !== 'mouse' || !device.matches || motion.reduced || document.hidden) return clear()
    const now = performance.now()
    const dx = e.clientX - x,
      dy = e.clientY - y
    const distance = Math.hypot(dx, dy)
    if (!active) {
      mount()
      active = true
      angle = heading = Math.PI / 5
      previous = changed = now
    } else if (distance > 0) {
      heading = Math.atan2(dx, -dy)
      if (wake !== 'none' && distance < half && now - moved < 100) {
        // Evenly spaced marks at any mouse polling rate, confined to a small canvas.
        const from = (last ??= { x, y })
        const sx = e.clientX - from.x,
          sy = e.clientY - from.y
        const len = Math.hypot(sx, sy)
        for (let i = 9; i <= len; i += 9) {
          last = { x: from.x + (sx * i) / len, y: from.y + (sy * i) / len }
          marks.push({ ...last, angle: Math.atan2(sy, sx), kind: wake, index: index++, born: now })
        }
        if (marks.length > 11) marks.splice(0, marks.length - 11)
      } else last = undefined
    }
    x = e.clientX
    y = e.clientY
    moved = now
    if (e.type === 'pointerdown' && e.button === 0) pulse = { x, y, born: now }
    if (target !== e.target || !target || e.type === 'pointerdown') dirty = true
    resting = false
    schedule()
  }

  const dialogState = new MutationObserver(() => {
    if (!active) return
    mount()
    refresh()
  })
  document
    .querySelectorAll('dialog')
    .forEach((el) => dialogState.observe(el, { attributeFilter: ['open'] }))
  document.addEventListener('pointermove', move, { passive: true })
  document.addEventListener('pointerdown', move, { capture: true, passive: true })
  document.addEventListener('pointerout', (e) => {
    if (!e.relatedTarget) clear()
  })
  document.addEventListener('pointercancel', clear)
  document.addEventListener('dragstart', clear)
  document.addEventListener('contextmenu', clear)
  document.addEventListener('visibilitychange', clear)
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') clear()
  })
  document.addEventListener('click', refresh)
  document.addEventListener('pointerup', refresh)
  document.addEventListener('scroll', refresh, { capture: true, passive: true })
  window.addEventListener('resize', clear)
  window.addEventListener('blur', clear)
  device.addEventListener('change', clear)
  motion.onChange(clear)
}
