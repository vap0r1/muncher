// An eighth-note score in MIDI pitches. Each bar has a bass note, a pair of
// offbeat chord tones and a lead line. Zeros leave space for the game sounds.
const bars = [
  [48, 64, 67, [76, 0, 79, 81, 0, 79, 76, 0]],
  [43, 62, 71, [74, 0, 0, 71, 74, 0, 0, 0]],
  [45, 60, 64, [72, 76, 0, 79, 0, 76, 72, 0]],
  [41, 60, 69, [69, 0, 0, 0, 0, 0, 72, 74]],
  [48, 64, 67, [76, 0, 79, 81, 0, 79, 76, 0]],
  [47, 62, 67, [79, 0, 0, 74, 71, 0, 0, 0]],
  [41, 60, 69, [69, 72, 0, 76, 0, 74, 72, 0]],
  [43, 62, 71, [74, 0, 0, 0, 0, 0, 0, 0]],
  [45, 60, 64, [0, 76, 79, 0, 81, 0, 84, 0]],
  [40, 59, 67, [83, 0, 79, 0, 76, 0, 0, 0]],
  [41, 60, 69, [0, 69, 72, 0, 77, 0, 81, 0]],
  [48, 64, 67, [79, 0, 76, 0, 72, 0, 0, 0]],
  [38, 62, 65, [74, 0, 77, 76, 0, 74, 69, 0]],
  [43, 62, 71, [71, 0, 74, 76, 0, 79, 74, 0]],
  [48, 64, 67, [72, 0, 0, 0, 0, 0, 0, 0]],
  [43, 62, 67, [0, 0, 0, 0, 0, 0, 67, 71]],
]
const eighth = 60 / 110 / 2
const scale = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84, 86]
const hz = pitch => 440 * 2 ** ((pitch - 69) / 12)

// A soft attack prevents clicks. Brief glides give the pickups their bounce.
function note(bus, start, pitch, duration, volume, wave = 'triangle', endPitch = pitch) {
  const ctx = bus.context
  const osc = ctx.createOscillator()
  const envelope = ctx.createGain()
  osc.type = wave
  osc.frequency.setValueAtTime(hz(pitch), start)
  osc.frequency.exponentialRampToValueAtTime(hz(endPitch), start + duration * 0.6)
  envelope.gain.setValueAtTime(0, start)
  envelope.gain.linearRampToValueAtTime(volume, start + 0.006)
  envelope.gain.exponentialRampToValueAtTime(volume * 0.4, start + duration * 0.55)
  envelope.gain.linearRampToValueAtTime(0, start + duration)
  osc.connect(envelope).connect(bus)
  osc.start(start)
  osc.stop(start + duration)
}

export class AudioPlayer {
  constructor() {
    this.sound = true
    this.music = false
    this.paused = false
    this.step = 0
    this.timer = null
  }

  unlock() {
    // Some browsers disallow creation or resume outside a trusted gesture.
    // If audio is unavailable the game can still run silently.
    if (!this.ctx) {
      const Context = globalThis.AudioContext || globalThis.webkitAudioContext
      if (!Context) return
      try {
        this.ctx = new Context()
        this.master = this.ctx.createGain()
        this.master.gain.value = this.sound ? 1 : 0
        this.master.connect(this.ctx.destination)
        this.track = this.ctx.createGain()
        this.track.gain.value = 0
        this.track.connect(this.master)
      } catch {
        this.ctx = null
        return
      }
    }
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {})
    this.syncMusic()
  }

  setSound(enabled) {
    this.sound = enabled
    if (this.ctx) this.master.gain.setTargetAtTime(enabled ? 1 : 0, this.ctx.currentTime, 0.008)
    this.syncMusic()
  }

  setMusic(enabled) {
    this.music = enabled
    this.syncMusic()
  }

  pause(paused) {
    this.paused = paused
    this.syncMusic()
  }

  syncMusic() {
    if (!this.ctx) return
    const active = this.sound && this.music && !this.paused
    if (active === (this.timer !== null)) return
    const now = this.ctx.currentTime
    this.track.gain.setTargetAtTime(active ? 1 : 0, now, 0.02)
    if (!active) {
      clearInterval(this.timer)
      this.timer = null
      return
    }

    // Schedule with the audio clock. After a background-tab stall, continue
    // from the next note without trying to play a backlog of missed beats.
    let next = now + 0.04
    const schedule = () => {
      const time = this.ctx.currentTime
      if (next < time) next = time + 0.01
      if (next > time + 0.12) return
      const beat = this.step % 8
      const [bass, low, high, melody] = bars[Math.floor(this.step / 8)]
      if (beat % 4 === 0) note(this.track, next, bass, 0.43, 0.057)
      if (beat % 4 === 2) {
        note(this.track, next, low, 0.16, 0.023)
        note(this.track, next, high, 0.16, 0.021)
      }
      const lead = melody[beat]
      if (lead) {
        const length = melody[beat + 1] === 0 ? 0.39 : 0.21
        note(this.track, next, lead, length, 0.015, 'square')
        note(this.track, next, lead, length, 0.026)
      }
      this.step = (this.step + 1) % (bars.length * 8)
      next += eighth
    }
    schedule()
    this.timer = setInterval(schedule, 60)
  }

  play(name, combo = 1) {
    if (!this.sound || !this.ctx) return
    const now = this.ctx.currentTime + 0.005
    const tone = (delay, ...args) => note(this.master, now + delay, ...args)
    const flourish = (pitches, gap) => pitches.forEach((p, i) => {
      const length = i === pitches.length - 1 ? 0.42 : gap * 1.3
      tone(i * gap, p, length, 0.07, 'square')
      tone(i * gap, p - 12, length, 0.095)
    })
    switch (name) {
      case 'move':
        tone(0, 55, 0.054, 0.069, 'triangle', 62)
        break
      case 'munch': {
        const pitch = scale[Math.max(0, Math.min(scale.length - 1, Math.floor(combo) - 1))]
        tone(0, pitch - 12, 0.09, 0.16, 'triangle', pitch)
        tone(0.046, pitch, 0.103, 0.056, 'square')
        tone(0.106, pitch + 7, 0.136, 0.093)
        break
      }
      case 'hit':
        tone(0, 57, 0.14, 0.075, 'square', 48)
        tone(0.1, 49, 0.24, 0.08, 'square', 35)
        break
      case 'win':
        flourish([60, 64, 67, 72, 76, 79, 84], 0.088)
        tone(0.53, 60, 0.48, 0.115)
        break
      case 'lose':
        flourish([67, 63, 60, 55, 48], 0.15)
        break
      case 'click':
        tone(0, 77, 0.066, 0.08, 'triangle', 72)
        break
      case 'pause':
        tone(0, 74, 0.093, 0.1)
        tone(0.079, 67, 0.14, 0.095)
        break
      case 'hint':
        tone(0, 79, 0.23, 0.11)
        tone(0.096, 86, 0.29, 0.079)
        break
      case 'start':
        flourish([60, 67, 72], 0.08)
        break
      case 'star':
        tone(0, 84, 0.21, 0.1)
        tone(0.066, 88, 0.21, 0.085)
        tone(0.132, 91, 0.23, 0.071)
        break
    }
  }
}
