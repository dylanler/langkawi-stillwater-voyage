// Small modal bells, filtered noise and a resonant, pitching timber creak.
export class CoastAudio {
  private context?: AudioContext
  private master?: GainNode
  private air?: GainNode
  private surf?: GainNode
  private rain?: GainNode
  private next = 0
  private bell = 0
  private note = 0
  enabled = false
  async toggle() {
    if (!this.context) this.setup()
    const c = this.context!
    this.enabled = !this.enabled
    if (c.state === 'suspended') await c.resume()
    this.master!.gain.setTargetAtTime(this.enabled ? 0.54 : 0, c.currentTime, 0.14)
  }
  private setup() {
    const c = (this.context = new AudioContext())
    const master = (this.master = c.createGain())
    master.gain.value = 0
    master.connect(c.destination)
    const buffer = c.createBuffer(2, c.sampleRate * 7, c.sampleRate)
    for (let j = 0; j < 2; j++) {
      const samples = buffer.getChannelData(j)
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    }
    function noise(f: number, q: number) {
      const b = c.createBufferSource(),
        filter = c.createBiquadFilter(),
        vol = c.createGain()
      b.buffer = buffer
      b.loop = true
      filter.type = 'bandpass'
      filter.frequency.value = f
      filter.Q.value = q
      vol.gain.value = 0
      b.connect(filter).connect(vol).connect(master)
      b.start(0, Math.random() * 6)
      return vol
    }
    this.surf = noise(275, 0.66)
    this.air = noise(1030, 0.91)
    this.rain = noise(6700, 0.44)
  }
  private strike(freq: number, delay: number, amp: number, decay: number, end = freq) {
    const c = this.context!,
      t = c.currentTime + delay,
      osc = c.createOscillator(),
      gain = c.createGain()
    osc.frequency.setValueAtTime(freq, t)
    osc.frequency.exponentialRampToValueAtTime(end, t + decay * 0.69)
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(amp, t + 0.019)
    gain.gain.exponentialRampToValueAtTime(0.00001, t + decay)
    osc.connect(gain).connect(this.master!)
    osc.start(t)
    osc.stop(t + decay)
  }
  update(wind: number, storm: number, speed: number) {
    if (!this.enabled || !this.context) return
    const t = this.context.currentTime
    const swell = 0.68 + Math.sin(t * 1.41) * 0.22 + Math.sin(t * 0.59) * 0.1
    this.surf!.gain.setTargetAtTime(swell * (0.31 + speed * 0.032), t, 0.18)
    this.air!.gain.setTargetAtTime(swell * 0.083 * wind, t, 0.22)
    this.rain!.gain.setTargetAtTime(storm * 0.145, t, 0.35)
    if (t > this.next) {
      for (let i = 0; i < 9; i++)
        this.strike(142 + Math.sin(0.45 * i) * 34, 0.046 * i, 0.018, 0.097, 115 + Math.random() * 35)
      this.next = t + 6 + Math.random() * 10
    }
    if (t > this.bell) {
      const f = [392, 523.25, 587.33, 784, 659.25, 523.25, 293.66, 392][this.note++ % 8]
      this.strike(f, 0, 0.042, 3.1)
      this.strike(f * 2.017, 0, 0.013, 1.98)
      this.strike(f * 2.78, 0.01, 0.006, 0.92)
      this.strike(105, 0.58, 0.029, 0.42, 49)
      this.bell = t + 1.12 * (Math.random() > 0.55 ? 2 : 1) + (this.note % 4 === 0 ? 9 : 0)
    }
  }
}
