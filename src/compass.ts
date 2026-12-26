import type { Mode } from './weather'

const ink = '#0b2530'
const paper = '#fff6db'
const red = '#f54b18'
const full = 2 * Math.PI

// All bearings are measured clockwise from north. The pivot at (0, 0) never moves.
const needle = new Path2D('M0 -19 L4 0 L0 14 L-4 0 Z')
const north = new Path2D('M0 -19 L4 0 L-4 0 Z')
const facets = new Path2D('M0 -19 L4 0 H0 Z M0 14 L-4 0 H0 Z')
const star = new Path2D('M-4 0Q0 -.6 0 -5Q.6 0 4 0Q0 .6 0 5Q-.6 0 -4 0')
const flake = new Path2D('M0 -4V4 M-3.46 -2L3.46 2 M-3.46 2L3.46 -2')
const signs = {
  open: 'M-4 4L4 -4M-3 -4H4V3',
  down: 'M0 -5V5M-4 1L0 5L4 1',
  up: 'M0 5V-5M-4 -1L0 -5L4 -1',
  back: 'M5 0H-5M-1 -4L-5 0L-1 4',
  next: 'M-5 0H5M1 -4L5 0L1 4',
  mail: 'M-6 -4H6V4H-6ZM-6 -4L0 1L6 -4',
  copy: 'M-2 -2H5V5H-2ZM-5 2V-5H2',
  map: 'M-6 -4L-2 -6L2 -4L6 -6V4L2 6L-2 4L-6 6ZM-2 -6V4M2 -4V6',
  plus: 'M0 -5V5M-5 0H5',
  minus: 'M-5 0H5',
  close: 'M-4 -4L4 4M4 -4L-4 4',
}
const glyphs = new Map(Object.entries(signs).map(([key, path]) => [key, new Path2D(path)]))
export type Action = keyof typeof signs | 'aim' | 'slide' | 'read' | 'explore'
export type Wake = Mode | 'trail' | 'none'

function disc(c: CanvasRenderingContext2D, radius: number, color: string) {
  c.beginPath()
  c.arc(0, 0, radius, 0, full)
  c.fillStyle = color
  c.fill()
}
function line(c: CanvasRenderingContext2D, path: Path2D, width: number, color: string) {
  c.lineWidth = width
  c.strokeStyle = color
  c.stroke(path)
}
function circle(r: number) {
  const p = new Path2D()
  p.arc(0, 0, r, 0, full)
  return p
}
const dial = circle(14.5)
const ticks = new Path2D()
const compassPoints = new Path2D()
const corners = new Path2D()
for (let i = 0; i < 16; i++) {
  const angle = (i * full) / 16
  const r = i % 4 === 0 ? 10 : i % 2 === 0 ? 11 : 12
  ticks.moveTo(r * Math.cos(angle), r * Math.sin(angle))
  ticks.lineTo(13 * Math.cos(angle), 13 * Math.sin(angle))
  if (i % 4 === 0) {
    compassPoints.moveTo(15 * Math.cos(angle), 15 * Math.sin(angle))
    compassPoints.lineTo(18 * Math.cos(angle), 18 * Math.sin(angle))
    corners.moveTo(21 * Math.cos(angle - 0.26), 21 * Math.sin(angle - 0.26))
    corners.arc(0, 0, 21, angle - 0.26, angle + 0.26)
  }
}
const focusRing = circle(9)
const slider = new Path2D('M-9 -4L-13 0L-9 4 M9 -4L13 0L9 4M-12 0H12')
const caret = new Path2D('M-3 -8H3M0 -8V8M-3 8H3')
const connector = new Path2D('M2 -2L19 -19')

export type Focus = { x: number; y: number; radius: number }
export function drawPointer(
  c: CanvasRenderingContext2D,
  action: Action,
  angle: number,
  amount: number,
  x: number,
  y: number,
  dark: boolean,
  focus?: Focus,
) {
  c.save()
  if (action === 'explore') {
    c.scale(0.75 + 0.25 * amount, 0.75 + 0.25 * amount)
    const edge = dark ? paper : ink,
      face = dark ? ink : paper
    disc(c, 14.5, dark ? '#0b2530d9' : '#fff6dbca')
    line(c, compassPoints, 2.7, face)
    line(c, compassPoints, 1.2, edge)
    line(c, dial, 3, face)
    line(c, dial, 1.1, edge)
    line(c, ticks, 1, edge)
    c.rotate(angle)
    line(c, needle, 3, paper)
    c.fillStyle = paper
    c.fill(needle)
    c.fillStyle = red
    c.fill(north)
    c.fillStyle = '#0a223843'
    c.fill(facets)
    line(c, needle, 1.05, ink)
  } else if (action === 'aim') {
    // The four arcs frame a small control. The pointer itself never snaps to it.
    const scale = (focus ? focus.radius / 21 : 1) * (1.3 - 0.3 * amount)
    if (focus) c.translate(focus.x - x, focus.y - y)
    c.scale(scale, scale)
    const path = focus ? corners : focusRing
    line(c, path, 3 / scale, paper)
    line(c, path, 1.5 / scale, focus ? '#c43f16' : ink)
  } else if (action === 'read' || action === 'slide') {
    const path = action === 'read' ? caret : slider
    line(c, path, 3.5, paper)
    line(c, path, 1.5, ink)
  } else {
    // A small enamel flag leaves the actual link and the centre point unobstructed.
    const dx = x > innerWidth - 35 ? -1 : 1,
      dy = y < 35 ? -1 : 1
    c.save()
    c.scale(dx, dy)
    line(c, connector, 2.8, paper)
    line(c, connector, 1.2, ink)
    c.restore()
    c.translate(19 * dx, -19 * dy)
    const size = 0.48 + 0.52 * amount
    c.scale(size, size)
    disc(c, 12, ink)
    disc(c, 11.2, paper)
    disc(c, 9.6, '#c63c15')
    line(c, glyphs.get(action)!, 1.7, paper)
  }
  c.restore()
  const r = action === 'read' ? 0.8 : action === 'explore' ? 2.35 : 1.7
  disc(c, r + 1.65, ink)
  disc(c, r + 0.9, paper)
  disc(c, r, red)
}

export function stamp(c: CanvasRenderingContext2D, t: number) {
  c.save()
  c.globalAlpha = 0.87 * (1 - t)
  const ring = circle(6 + 26 * (1 - (1 - t) ** 3))
  line(c, ring, 3, paper)
  line(c, ring, 1.6, red)
  c.restore()
}

const dash = new Path2D('M-1.8 0H1.8')
const drop = new Path2D('M1 -3L-1 3')

export function fleck(
  c: CanvasRenderingContext2D,
  kind: Wake,
  age: number,
  angle: number,
  index: number,
) {
  c.globalAlpha = (1 - age) ** 1.35
  if (kind === 'moon') {
    const s = index % 3 === 0 ? 1.1 : 0.51
    c.translate(0, -age * 16 + 1.8 * Math.sin(index * 2))
    c.scale(s, s)
    c.fillStyle = index % 3 === 0 ? '#ffc67e' : paper
    c.fill(star)
  } else if (kind === 'rain' || kind === 'snow') {
    const rain = kind === 'rain'
    c.translate(-age * 8, age * (rain ? 26 : 14) + 2.7 * Math.sin(index * 2))
    c.rotate(rain ? 0 : index + age)
    const size = index % 2 === 0 ? 1 : rain ? 0.58 : 0.45
    c.scale(size, size)
    const shape = rain ? drop : flake
    line(c, shape, 2.3, '#16334999')
    line(c, shape, 1.25, rain ? '#c0edff' : paper)
  } else {
    c.rotate(angle)
    line(c, dash, 3, '#fff6d7bc')
    line(c, dash, 1.65, '#dc4213')
  }
}
