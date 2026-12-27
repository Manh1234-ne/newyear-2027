// Procedural Web Audio API synthesizer for realistic fireworks,
// festive ambient New Year music, and Midnight 2027 chime fanfare.
// Zero external audio dependencies required.

const MELODY_NOTES = [
  // Warm festive pentatonic bell motif (inspired by timeless New Year chimes)
  { freq: 392.0, dur: 0.9 }, // G4
  { freq: 523.25, dur: 1.2 }, // C5
  { freq: 523.25, dur: 0.5 }, // C5
  { freq: 523.25, dur: 0.7 }, // C5
  { freq: 659.25, dur: 1.1 }, // E5
  { freq: 587.33, dur: 0.9 }, // D5
  { freq: 523.25, dur: 0.5 }, // C5
  { freq: 587.33, dur: 0.7 }, // D5
  { freq: 659.25, dur: 0.9 }, // E5
  { freq: 523.25, dur: 0.8 }, // C5
  { freq: 523.25, dur: 0.6 }, // C5
  { freq: 659.25, dur: 0.6 }, // E5
  { freq: 783.99, dur: 1.1 }, // G5
  { freq: 880.0, dur: 1.7 }, // A5
  { freq: 880.0, dur: 0.8 }, // A5
  { freq: 783.99, dur: 1.2 }, // G5
  { freq: 659.25, dur: 0.7 }, // E5
  { freq: 659.25, dur: 0.7 }, // E5
  { freq: 523.25, dur: 1.0 }, // C5
  { freq: 587.33, dur: 1.0 }, // D5
  { freq: 523.25, dur: 0.5 }, // C5
  { freq: 587.33, dur: 0.7 }, // D5
  { freq: 659.25, dur: 0.9 }, // E5
  { freq: 523.25, dur: 0.8 }, // C5
  { freq: 440.0, dur: 0.7 }, // A4
  { freq: 440.0, dur: 0.6 }, // A4
  { freq: 392.0, dur: 0.8 }, // G4
  { freq: 523.25, dur: 2.0 }, // C5
];

const CHORD_PROGRESSION = [
  [130.81, 196.0, 261.63, 329.63], // Cmaj
  [146.83, 220.0, 261.63, 329.63], // Dm7
  [174.61, 220.0, 261.63, 329.63], // Fmaj7
  [196.0, 246.94, 293.66, 392.0], // G
];

export class NewYearAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private enabled = false;
  private musicTimer: number | null = null;
  private chordTimer: number | null = null;
  private noteIndex = 0;
  private chordIndex = 0;
  private lastExplosionTime = 0;
  private lastLaunchTime = 0;
  private useSynthMusic = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.72;
      this.masterGain.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.6;
      this.sfxGain.connect(this.masterGain);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.24;
      this.musicGain.connect(this.masterGain);

      // Pre-generate 2 seconds of soft white/pink noise for crisp booms & whooshes
      const sampleRate = this.ctx.sampleRate;
      const length = sampleRate * 2;
      const buffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2 + white * 0.45) * 0.9;
      }
      this.noiseBuffer = buffer;
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setUseSynthMusic(enabled: boolean): void {
    this.useSynthMusic = enabled;
    if (!enabled) {
      this.stopMusic();
    } else if (this.enabled) {
      this.startMusic();
    }
  }

  public setEnabled(next: boolean): void {
    this.enabled = next;
    if (next) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      if (this.useSynthMusic) {
        this.startMusic();
      }
    } else {
      this.stopMusic();
    }
  }

  public toggle(): boolean {
    this.setEnabled(!this.enabled);
    return this.enabled;
  }

  private startMusic(): void {
    this.stopMusic();
    this.playNextChord();
    this.chordTimer = window.setInterval(() => {
      if (this.enabled) this.playNextChord();
    }, 4600);
    this.scheduleNextNote();
  }

  private stopMusic(): void {
    if (this.musicTimer !== null) {
      window.clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.chordTimer !== null) {
      window.clearInterval(this.chordTimer);
      this.chordTimer = null;
    }
  }

  private playNextChord(): void {
    if (!this.ctx || !this.musicGain || !this.enabled) return;
    const now = this.ctx.currentTime;
    const chord = CHORD_PROGRESSION[this.chordIndex % CHORD_PROGRESSION.length];
    this.chordIndex++;

    const padFilter = this.ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.setValueAtTime(620, now);
    padFilter.connect(this.musicGain);

    for (const freq of chord) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.detune.setValueAtTime((Math.random() - 0.5) * 9, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.09, now + 1.1);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 4.8);

      osc.connect(gain);
      gain.connect(padFilter);
      osc.start(now);
      osc.stop(now + 4.9);
    }
  }

  private scheduleNextNote(): void {
    if (!this.enabled) return;
    const note = MELODY_NOTES[this.noteIndex % MELODY_NOTES.length];
    this.noteIndex++;
    this.playCelestaBell(note.freq, note.dur * 1.45, 0.2);

    this.musicTimer = window.setTimeout(() => {
      this.scheduleNextNote();
    }, note.dur * 660);
  }

  private playCelestaBell(freq: number, dur: number, vol: number): void {
    if (!this.ctx || !this.musicGain || !this.enabled) return;
    const now = this.ctx.currentTime;

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc1.type = 'sine';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 2, now);

    const overtoneGain = this.ctx.createGain();
    overtoneGain.gain.value = 0.24;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc1.connect(gain);
    osc2.connect(overtoneGain);
    overtoneGain.connect(gain);
    gain.connect(this.musicGain);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + dur + 0.05);
    osc2.stop(now + dur + 0.05);
  }

  public playLaunch(intensity = 0.6): void {
    if (!this.enabled || !this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    if (now - this.lastLaunchTime < 0.14) return;
    this.lastLaunchTime = now;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900 + Math.random() * 500, now);
    filter.frequency.exponentialRampToValueAtTime(2400 + Math.random() * 800, now + 0.35);
    filter.Q.value = 2.6;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.045 * intensity, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now, Math.random() * 0.5, 0.42);
  }

  public playExplosion(intensity = 0.85, isFinale = false): void {
    if (!this.enabled || !this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const minGap = isFinale ? 0.09 : 0.13;
    if (now - this.lastExplosionTime < minGap) return;
    this.lastExplosionTime = now;

    const vol = Math.min(1, 0.28 * intensity + (isFinale ? 0.12 : 0));

    // Deep sub-bass thump
    const bass = this.ctx.createOscillator();
    const bassGain = this.ctx.createGain();
    bass.type = 'sine';
    bass.frequency.setValueAtTime(115 + Math.random() * 35, now);
    bass.frequency.exponentialRampToValueAtTime(32, now + 0.42);

    bassGain.gain.setValueAtTime(vol * 0.9, now);
    bassGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.46);

    bass.connect(bassGain);
    bassGain.connect(this.sfxGain);
    bass.start(now);
    bass.stop(now + 0.48);

    // Filtered explosion crackle burst
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1800 + Math.random() * 900, now);
    lp.frequency.exponentialRampToValueAtTime(240, now + 0.95);

    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.001, now);
    nGain.gain.linearRampToValueAtTime(vol * 0.65, now + 0.02);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.98);

    noise.connect(lp);
    lp.connect(nGain);
    nGain.connect(this.sfxGain);
    noise.start(now, Math.random() * 0.4, 1.05);

    // Subtle sparkle crackle pops for large shells
    if (intensity > 0.78) {
      for (let i = 0; i < 3; i++) {
        const delay = 0.14 + Math.random() * 0.35;
        const pop = this.ctx.createBufferSource();
        pop.buffer = this.noiseBuffer;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'highpass';
        bp.frequency.value = 2600 + Math.random() * 1400;
        const pg = this.ctx.createGain();
        pg.gain.setValueAtTime(0.0001, now + delay);
        pg.gain.linearRampToValueAtTime(vol * 0.18, now + delay + 0.01);
        pg.gain.exponentialRampToValueAtTime(0.0001, now + delay + 0.09);
        pop.connect(bp);
        bp.connect(pg);
        pg.connect(this.sfxGain);
        pop.start(now + delay, Math.random(), 0.1);
      }
    }
  }

  public playMidnightFanfare(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    if (!this.enabled) {
      // Allow fanfare chime gently if triggered directly
      this.enabled = true;
      if (this.useSynthMusic) {
        this.startMusic();
      }
    }
    const now = ctx.currentTime;
    const bellNotes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    bellNotes.forEach((freq, idx) => {
      const start = now + idx * 0.14;
      const osc = ctx.createOscillator();
      const harm = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      harm.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      harm.frequency.setValueAtTime(freq * 2, start);

      const hGain = ctx.createGain();
      hGain.gain.value = 0.18;

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.28, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 3.2);

      osc.connect(gain);
      harm.connect(hGain);
      hGain.connect(gain);
      gain.connect(this.masterGain!);

      osc.start(start);
      harm.start(start);
      osc.stop(start + 3.3);
      harm.stop(start + 3.3);
    });
  }

  public destroy(): void {
    this.stopMusic();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
