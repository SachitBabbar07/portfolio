import { motion } from './motion'
import { initLake } from './lake'
import { initPointer } from './pointer'
import { initProjects } from './projects'
import { initWeather } from './weather'

const header = document.getElementById('masthead')!
const toggle = header.querySelector<HTMLButtonElement>('.menu-button')!
const nav = header.querySelector('nav')!
const anchors = Array.from(nav.querySelectorAll('a'))
const progressBar = header.querySelector<HTMLElement>('.reading')!
const stops = Array.from(document.querySelectorAll<HTMLAnchorElement>('.stops a'))
const label = document.querySelector<HTMLElement>('#chart-label')!
const home = document.querySelector<HTMLElement>('.hero-copy')!
const about = document.querySelector<HTMLElement>('#about')!
const root = document.documentElement
const guide = document.querySelector<HTMLElement>('.instrument')!
const sheet = guide.querySelector<HTMLElement>('.instrument-sheet')!
const captions = ['Observation', 'Architecture', 'Navigation']
document.querySelectorAll<HTMLDetailsElement>('.skills details').forEach((item, i) => {
  item.addEventListener('toggle', () => {
    if (!item.open) return
    guide.dataset.plate = String(i)
    guide.querySelector('span')!.textContent = 'Fig. 0' + (i + 1) + '  /  ' + captions[i]
    if (!motion.reduced)
      sheet.animate(
        [
          { opacity: 0.18, transform: 'translateY(12px) rotate(-4deg)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 600, easing: 'cubic-bezier(.18,.8,.2,1)' },
      )
  })
})
const atlas = document.querySelector<HTMLDialogElement>('#atlas')!
const mapLinks = Array.from(atlas.querySelectorAll<HTMLAnchorElement>('.map-pins a'))
const here = atlas.querySelector('strong')!
const mapToggle = header.querySelector<HTMLButtonElement>('.map-toggle')!
mapToggle.addEventListener('click', () => {
  mapToggle.focus({ preventScroll: true })
  menu(false)
  const location = current === 'journey' && stage >= 3 ? 'achievements' : current
  mapLinks.forEach((link) => {
    if (link.hash === '#' + location) {
      link.setAttribute('aria-current', 'location')
      here.textContent = link.lastElementChild!.textContent
    } else link.removeAttribute('aria-current')
  })
  atlas.showModal()
  atlas.scrollTop = 0
})
atlas.addEventListener('click', (e) => {
  const target = e.target as Element
  if (target.closest('a,.map-close') || target === atlas) atlas.close()
})
const sections = document.querySelectorAll<HTMLElement>('main > section')

function menu(open: boolean) {
  header.classList.toggle('open', open)
  toggle.setAttribute('aria-expanded', String(open))
  toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation')
}
toggle.addEventListener('click', () => {
  const expanded = !header.classList.contains('open')
  menu(expanded)
  if (expanded) anchors[0].focus({ preventScroll: true })
})
document.addEventListener('click', (event) => {
  if (!(event.target as Element).closest('.menu-button')) menu(false)
})
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && header.classList.contains('open')) {
    menu(false)
    toggle.focus({ preventScroll: true })
  }
})
document.addEventListener('focusin', (event) => {
  if (!header.contains(event.target as Element)) menu(false)
})
window.matchMedia('(max-width:760px)').addEventListener('change', () => menu(false))

const observer = new IntersectionObserver(
  (entries) => {
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting) target.classList.remove('waiting')
      // Replay the sparks only while the lakeside print is on screen.
      if (target.classList.contains('night-print')) target.classList.toggle('in-view', isIntersecting)
      else if (isIntersecting) observer.unobserve(target)
    }
  },
  { rootMargin: '0px 0px -3% 0px' },
)
document.querySelectorAll('.reveal').forEach((el) => {
  if (!motion.reduced && el.getBoundingClientRect().top > innerHeight) el.classList.add('waiting')
  observer.observe(el)
})

// Parametric contour lines around three summits, following the five stops.
const contour = document.getElementById('contours')!
for (const [cx, cy, count] of [
  [80, 182, 12],
  [235, 98, 9],
  [390, 55, 8],
]) {
  for (let i = 1; i <= count; i++) {
    let path = ''
    for (let step = 0; step < 120; step++) {
      const angle = (step / 60) * Math.PI
      const r =
        7 *
        i *
        (1 +
          0.12 * Math.cos(3 * angle + i * 0.14) +
          0.07 * Math.sin(5 * angle + cx) +
          0.03 * Math.sin(9 * angle))
      const x = Math.cos(angle) * r * 1.23
      const y = Math.sin(angle) * r
      path +=
        (step === 0 ? 'M' : 'L') + (cx + x + 0.45 * y).toFixed(1) + ' ' + (cy + y - 0.36 * x).toFixed(1)
    }
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'path')
    line.setAttribute('d', path + 'Z')
    contour.appendChild(line)
  }
}
const trail = document.querySelector<SVGPathElement>('#trail')!
const length = trail.getTotalLength()
const markers = document.querySelectorAll('.markers circle')
const milestones = Array.from(document.querySelectorAll('.milestones li'))
trail.style.strokeDasharray = String(length)
let stage = -1
let queued = false
let current = ''
function scrollState() {
  queued = false
  const top = Math.max(0, window.scrollY)
  const vh = innerHeight
  let active = 'home'
  for (const section of sections)
    if (section.getBoundingClientRect().top <= vh * 0.4) active = section.id
  if (
    active === 'journey' &&
    document.querySelector('#achievements')!.getBoundingClientRect().top < vh * 0.4 &&
    innerWidth <= 760
  )
    active = 'achievements'
  if (current !== active) {
    anchors.forEach((a) => {
      if (a.hash === '#' + active) a.setAttribute('aria-current', 'location')
      else a.removeAttribute('aria-current')
    })
    current = active
  }
  header.classList.toggle('compact', top > vh * 0.22)
  const scrollRange = root.scrollHeight - vh
  progressBar.style.transform = 'scaleX(' + Math.min(1, top / Math.max(1, scrollRange)) + ')'
  const position = motion.reduced ? 0 : Math.min(1, top / vh)
  home.style.setProperty('--rise', -position * vh * 0.16 + 'px')
  home.style.opacity = String(Math.max(0, 1 - position * 1.65))
  const rel = (about.getBoundingClientRect().top + about.offsetHeight / 2 - vh / 2) / vh
  if (Math.abs(rel) < 1.75 || motion.reduced)
    about.style.setProperty('--drift', String(motion.reduced ? 0 : rel))
  const points = milestones.map((el) => el.getBoundingClientRect().top)
  let index = 0
  while (index < points.length - 1 && points[index + 1] < vh * 0.46) index++
  const fractions = [0, 0.26, 0.48, 0.765, 1]
  const t =
    index === 4
      ? 0
      : Math.max(0, Math.min(1, (vh * 0.46 - points[index]) / (points[index + 1] - points[index])))
  const progress = motion.reduced
    ? 1
    : fractions[index] + t * ((fractions[index + 1] ?? 1) - fractions[index])
  trail.style.strokeDashoffset = String(length * (1 - progress))
  const activeStage = t > 0.72 ? index + 1 : index
  if (stage !== activeStage) {
    stage = activeStage
    label.textContent = '0' + (stage + 1) + ' / ' + stops[stage].getAttribute('aria-label')
    markers.forEach((node, i) => node.classList.toggle('active', i <= stage))
    stops.forEach((a, i) =>
      i === stage ? a.setAttribute('aria-current', 'step') : a.removeAttribute('aria-current'),
    )
  }
}
function schedule() {
  if (!queued) requestAnimationFrame(scrollState)
  queued = true
}
addEventListener('scroll', schedule, { passive: true })
addEventListener('resize', schedule)
motion.onChange(schedule)
new ResizeObserver(schedule).observe(document.body)
scrollState()

const localTime = document.querySelector<HTMLTimeElement>('#local-time')!
const formatter = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Asia/Kolkata',
})
function clock() {
  const now = new Date()
  localTime.dateTime = now.toISOString()
  localTime.textContent = formatter.format(now) + ' IST'
}
clock()
window.setInterval(clock, 15000)
document.getElementById('year')!.textContent = String(new Date().getFullYear())

const copy = document.querySelector<HTMLButtonElement>('#copy')!
const email = document.querySelector<HTMLAnchorElement>('.email-row a')!.pathname
const copyStatus = document.querySelector<HTMLElement>('.email-feedback [role="status"]')!
const manualEmail = document.getElementById('manual-email')!
let reset = 0
copy.addEventListener('click', async () => {
  window.clearTimeout(reset)
  try {
    await navigator.clipboard.writeText(email)
    manualEmail.textContent = ''
    copyStatus.textContent = 'Copied'
    reset = window.setTimeout(() => (copyStatus.textContent = ''), 2200)
  } catch {
    // Show the address for manual copying only if the clipboard is unavailable.
    manualEmail.textContent = email
    const range = document.createRange()
    range.selectNodeContents(manualEmail)
    const selection = getSelection()
    selection?.removeAllRanges()
    selection?.addRange(range)
    copyStatus.textContent = 'Selected'
  }
})

initProjects()
initWeather()
initLake()
initPointer()
