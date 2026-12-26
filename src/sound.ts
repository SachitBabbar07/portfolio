import type { Mode } from './weather'

// Procedural wind and rain, generated locally on the first user gesture.
export function initSound(button: HTMLButtonElement) {
  let context: AudioContext | undefined
  let track: HTMLAudioElement | undefined
  let trackMode: Mode | undefined
  function unavailable() {
    active = false
    button.disabled = true
    button.setAttribute('aria-pressed', 'false')
    mute.hidden = true
    button.querySelector('.sound-label')!.textContent = 'Audio unavailable'
  }
  function playTrack() {
    if (!track || !active || document.hidden) return
    if (mode !== trackMode) {
      // Some WebKit builds lack Web Audio and cannot play blob URLs.
      track.src = '/audio/' + mode + '.mp3'
      trackMode = mode
    }
    track.play().catch((error) => {
      if (error.name !== 'AbortError' && active && !document.hidden) unavailable()
    })
  }
  let master: GainNode
  let rain: GainNode
  let wind: BiquadFilterNode
  let active = false
  let mode: Mode = 'sun'
  let sleepTimer = 0
  let inView = true
  const mute = document.createElement('button')
  mute.className = 'mute sound'
  mute.hidden = true
  mute.setAttribute('aria-label', 'Mute ambient sound')
  mute.append(button.querySelector('.wave')!.cloneNode(true))
  document.body.append(mute)
  new IntersectionObserver(
    ([entry]) => {
      inView = entry.isIntersecting && entry.intersectionRatio >= 0.5
      mute.hidden = inView || !active
    },
    { rootMargin: '-74px 0px 0px 0px', threshold: 0.5 },
  ).observe(button)
  mute.addEventListener('click', () => {
    active = false
    sync()
  })

  function setup(ctx: AudioContext) {
    master = ctx.createGain()
    master.gain.value = 0
    master.connect(ctx.destination)
    const buffer = ctx.createBuffer(2, ctx.sampleRate * 5, ctx.sampleRate)
    for (let c = 0; c < buffer.numberOfChannels; c++) {
      const samples = buffer.getChannelData(c)
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    }
    const noise = ctx.createBufferSource()
    noise.buffer = buffer
    noise.loop = true
    wind = ctx.createBiquadFilter()
    wind.type = 'lowpass'
    wind.Q.value = 0.35
    noise.connect(wind).connect(master)

    const breeze = ctx.createOscillator()
    const gust = ctx.createGain()
    gust.gain.value = 115
    breeze.frequency.value = 0.085
    breeze.connect(gust).connect(wind.frequency)
    breeze.start()

    const showers = ctx.createBiquadFilter()
    showers.type = 'bandpass'
    showers.frequency.value = 2900
    showers.Q.value = 0.7
    rain = ctx.createGain()
    rain.gain.value = 0
    noise.connect(showers).connect(rain).connect(master)
    noise.start()
  }

  function weather(next: Mode) {
    mode = next
    if (track) playTrack()
    if (!context) return
    const t = context.currentTime
    const frequency = { sun: 440, snow: 240, moon: 310, rain: 620 }
    wind.frequency.setTargetAtTime(frequency[mode], t, 0.55)
    rain.gain.setTargetAtTime(mode === 'rain' ? 0.21 : 0, t, 0.45)
  }

  function sync() {
    const label = button.querySelector('.sound-label')!
    window.clearTimeout(sleepTimer)
    button.setAttribute('aria-pressed', String(active))
    mute.hidden = inView || !active
    label.textContent = active ? 'Sound on' : 'Sound off'
    if (track) {
      if (active && !document.hidden) playTrack()
      else track.pause()
      return
    }
    if (!context) return
    if (active && !document.hidden) {
      context.resume().catch(unavailable)
      weather(mode)
      master.gain.setTargetAtTime(0.38, context.currentTime, 0.45)
    } else {
      master.gain.setTargetAtTime(0, context.currentTime, 0.09)
      sleepTimer = window.setTimeout(() => context?.suspend(), 470)
    }
  }

  button.addEventListener('click', () => {
    try {
      if (!track && typeof AudioContext === 'undefined') {
        track = new Audio()
        track.loop = true
      }
      if (!context && !track) {
        context = new AudioContext()
        setup(context)
      }
      active = !active
      sync()
    } catch {
      unavailable()
    }
  })
  document.addEventListener('visibilitychange', sync)
  return weather
}
