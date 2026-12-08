// Sound effects, synthesised live with WebAudio — no audio files at all.
// A whistle is two bursts of a bright square wave, a kick is a falling sine,
// a cheer is filtered noise that swells and fades like a crowd.
export class SoundBank {
  constructor() {
    this.context = null;
    this.muted = false;
    this.cheerGain = null;
  }

  // Browsers only let audio start after a user gesture; call from a key/click.
  unlock() {
    if (!this.context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      this.context = new AudioContext();
    }
    if (this.context.state === 'suspended') void this.context.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone({ frequency, endFrequency, duration, type = 'sine', volume = 0.2, when = 0 }) {
    if (!this.context || this.muted) return;
    const t0 = this.context.currentTime + when;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, t0);
    if (endFrequency !== undefined) osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), t0 + duration);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(volume, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain).connect(this.context.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.05);
  }

  // A short thump when a foot meets the ball.
  kick(power = 1) {
    this.tone({ frequency: 150, endFrequency: 55, duration: 0.12, type: 'sine', volume: 0.3 * power });
  }

  // The referee's whistle: peep-peep for kick-off, one long peep for full time.
  whistle(kind = 'kickoff') {
    if (kind === 'fulltime') {
      this.tone({ frequency: 2350, duration: 0.9, type: 'square', volume: 0.12 });
      this.tone({ frequency: 2350, duration: 0.9, type: 'square', volume: 0.12, when: 1.0 });
      this.tone({ frequency: 2350, duration: 1.6, type: 'square', volume: 0.12, when: 2.0 });
    } else {
      this.tone({ frequency: 2350, duration: 0.28, type: 'square', volume: 0.12 });
      this.tone({ frequency: 2350, duration: 0.28, type: 'square', volume: 0.12, when: 0.34 });
    }
  }

  // Crowd roar: white noise through a band-pass, swelling up then fading out.
  cheer(duration = 2.2) {
    if (!this.context || this.muted) return;
    const t0 = this.context.currentTime;
    const length = Math.floor(this.context.sampleRate * duration);
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    const filter = this.context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 900;
    filter.Q.value = 0.6;
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(0.5, t0 + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    source.connect(filter).connect(gain).connect(this.context.destination);
    source.start(t0);
    source.stop(t0 + duration);
    // A few high "voices" riding on top of the roar.
    this.tone({ frequency: 660, endFrequency: 880, duration: 0.5, type: 'sine', volume: 0.05, when: 0.1 });
    this.tone({ frequency: 520, endFrequency: 740, duration: 0.5, type: 'sine', volume: 0.05, when: 0.3 });
  }

  goal() {
    this.cheer(2.6);
    this.whistle('kickoff');
  }
}
