// A visitor can stop the scene at any point. An OS preference always takes precedence.
const media = matchMedia('(prefers-reduced-motion: reduce)')
const pause = document.querySelector<HTMLButtonElement>('#motion')!
let paused = false
const listeners = new Set<() => void>()
export const motion = {
  get reduced() {
    return media.matches || paused
  },
  onChange(callback: () => void) {
    listeners.add(callback)
  },
}
function update() {
  document.documentElement.classList.toggle('still', motion.reduced)
  pause.hidden = media.matches
  pause.querySelector('use')!.setAttribute('href', paused ? '#play' : '#pause')
  pause.setAttribute('aria-label', paused ? 'Resume motion' : 'Pause motion')
  listeners.forEach((fn) => fn())
}
pause.addEventListener('click', () => {
  paused = !paused
  update()
})
media.addEventListener('change', update)
update()
