// All sound is synthesised with WebAudio: no audio files, no network requests.
// The context is created on the first user gesture, so browsers never block it.

export class Sound {
  constructor() {
    this.context = null;
    this.master = null;
    this.muted = false;
    this.crowdGain = null;
    this.crowdSource = null;
  }

  ensure() {
    if (this.context) {
      if (this.context.state === 'suspended') void this.context.resume();
      return;
    }
    const AudioContext = window.AudioContext ?? window.webkitAudioContext;
    if (!AudioContext) return;
    this.context = new AudioContext();
    this.master = this.context.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.context.destination);
    this.startCrowdBed();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  /** A quiet looped crowd murmur: filtered noise, always running under play. */
  startCrowdBed() {
    const length = this.context.sampleRate * 2;
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = this.context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 420;
    filter.Q.value = 0.6;
    this.crowdGain = this.context.createGain();
    this.crowdGain.gain.value = 0.035;
    source.connect(filter);
    filter.connect(this.crowdGain);
    this.crowdGain.connect(this.master);
    source.start();
    this.crowdSource = source;
  }

  setCrowdLevel(level) {
    if (this.crowdGain) {
      this.crowdGain.gain.setTargetAtTime(
        0.035 + level * 0.16,
        this.context.currentTime,
        0.4,
      );
    }
  }

  tone(frequency, duration, type = 'sine', volume = 0.25, when = 0) {
    if (!this.context || this.muted) return;
    const start = this.context.currentTime + when;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    oscillator.connect(gain);
    gain.connect(this.master);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.05);
  }

  noiseBurst(duration, volume, filterFrequency = 900) {
    if (!this.context || this.muted) return;
    const length = Math.ceil(this.context.sampleRate * duration);
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    }
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFrequency;
    const gain = this.context.createGain();
    gain.gain.value = volume;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start();
  }

  /** A short thump when a foot meets the ball. */
  kick(power = 1) {
    this.tone(150, 0.09, 'sine', 0.3 * power);
    this.noiseBurst(0.06, 0.12 * power, 500);
  }

  /** The referee's whistle: one blast, or two short blasts for full time. */
  whistle(blasts = 1) {
    for (let i = 0; i < blasts; i++) {
      this.tone(2350, 0.28, 'square', 0.07, i * 0.38);
      this.tone(2480, 0.28, 'square', 0.05, i * 0.38);
    }
  }

  /** The crowd erupts: a noise swell plus a rising cheer tone. */
  cheer() {
    this.noiseBurst(2.2, 0.5, 1400);
    this.tone(520, 0.9, 'sawtooth', 0.04);
    this.tone(660, 0.9, 'sawtooth', 0.04, 0.1);
    this.tone(780, 1.1, 'sawtooth', 0.05, 0.2);
  }

  /** A low horn for a goal, then the crowd. */
  goalHorn() {
    this.tone(196, 0.9, 'sawtooth', 0.16);
    this.tone(294, 0.9, 'sawtooth', 0.12, 0.05);
    this.cheer();
  }
}
