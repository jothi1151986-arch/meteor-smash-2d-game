/**
 * @fileoverview Procedural Web Audio synthesizer and dynamic soundtrack manager for METEOR SMASH.
 */

function clamp01(val) {
  const n = Number(val);
  return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 0.5;
}

export class AudioSystem {
  constructor(storageInstance = null) {
    this.storage = storageInstance;
    const settings = this.storage ? this.storage.getState().settings : {};
    this.musicVolume = clamp01(settings.musicVolume ?? 0.55);
    this.sfxVolume = clamp01(settings.sfxVolume ?? 0.8);
    this.muted = Boolean(settings.muted ?? false);

    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.musicTimer = null;
    this.musicMode = null;
    this.musicStep = 0;
  }

  init() {
    if (typeof window === 'undefined') {
      return false;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
      return false;
    }
    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.#syncGains();
    }
    return true;
  }

  async unlock() {
    if (!this.init() || !this.ctx) {
      return false;
    }
    if (this.ctx.state === 'suspended') {
      try {
        await this.ctx.resume();
      } catch {
        return false;
      }
    }
    return this.ctx.state === 'running';
  }

  applySettings(settings) {
    if (!settings) return;
    if (settings.musicVolume !== undefined) this.musicVolume = clamp01(settings.musicVolume);
    if (settings.sfxVolume !== undefined) this.sfxVolume = clamp01(settings.sfxVolume);
    if (settings.muted !== undefined) this.muted = Boolean(settings.muted);
    this.#syncGains();
  }

  #syncGains() {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 1, now, 0.02);
    this.musicGain.gain.setTargetAtTime(this.musicVolume, now, 0.02);
    this.sfxGain.gain.setTargetAtTime(this.sfxVolume, now, 0.02);
  }

  playTone({
    freq = 440,
    endFreq = freq,
    duration = 0.14,
    type = 'sine',
    volume = 0.18,
    channel = 'sfx',
    delay = 0
  }) {
    if (!this.ctx || this.ctx.state !== 'running' || this.muted) {
      return false;
    }
    const target = channel === 'music' ? this.musicGain : this.sfxGain;
    if (!target) return false;

    const start = this.ctx.currentTime + Math.max(0, delay);
    const dur = Math.max(0.02, duration);
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(25, freq), start);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(25, endFreq), start + dur);
    }

    env.gain.setValueAtTime(0.0001, start);
    env.gain.exponentialRampToValueAtTime(Math.max(0.001, volume), start + Math.min(0.02, dur * 0.25));
    env.gain.exponentialRampToValueAtTime(0.0001, start + dur);

    osc.connect(env);
    env.connect(target);
    osc.start(start);
    osc.stop(start + dur + 0.02);
    return true;
  }

  playUiHover() {
    this.playTone({ freq: 640, endFreq: 780, duration: 0.04, type: 'sine', volume: 0.06 });
  }

  playUiClick() {
    this.playTone({ freq: 520, endFreq: 920, duration: 0.08, type: 'triangle', volume: 0.13 });
  }

  playLaser(pitch = 1) {
    this.playTone({
      freq: 880 * pitch,
      endFreq: 220 * pitch,
      duration: 0.09,
      type: 'sawtooth',
      volume: 0.09
    });
  }

  playExplosion(scale = 1) {
    this.playTone({
      freq: 140 / Math.max(0.6, scale),
      endFreq: 36,
      duration: 0.24 * Math.min(1.6, scale),
      type: 'sawtooth',
      volume: 0.18
    });
    this.playTone({
      freq: 220,
      endFreq: 55,
      duration: 0.16,
      type: 'triangle',
      volume: 0.12
    });
  }

  playPowerUp() {
    this.playTone({ freq: 440, endFreq: 660, duration: 0.1, type: 'triangle', volume: 0.14 });
    this.playTone({ freq: 660, endFreq: 990, duration: 0.14, type: 'sine', volume: 0.14, delay: 0.07 });
  }

  playCoin() {
    this.playTone({ freq: 987.77, endFreq: 1318.5, duration: 0.09, type: 'sine', volume: 0.11 });
  }

  playDamage() {
    this.playTone({ freq: 190, endFreq: 75, duration: 0.18, type: 'square', volume: 0.16 });
  }

  playBossWarning() {
    for (let i = 0; i < 3; i += 1) {
      this.playTone({ freq: 310, endFreq: 165, duration: 0.28, type: 'sawtooth', volume: 0.18, delay: i * 0.34 });
    }
  }

  playVictory() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      this.playTone({ freq: f, duration: 0.22, type: 'triangle', volume: 0.15, delay: idx * 0.1 });
    });
  }

  playSpecial() {
    this.playTone({ freq: 220, endFreq: 880, duration: 0.28, type: 'sawtooth', volume: 0.14 });
    this.playTone({ freq: 440, endFreq: 1320, duration: 0.3, type: 'triangle', volume: 0.12, delay: 0.05 });
  }

  playWaveClear() {
    [440, 554.37, 659.25].forEach((f, idx) => {
      this.playTone({ freq: f, duration: 0.16, type: 'triangle', volume: 0.12, delay: idx * 0.08 });
    });
  }

  playAchievement() {
    [587.33, 880, 1174.66].forEach((f, idx) => {
      this.playTone({ freq: f, duration: 0.2, type: 'sine', volume: 0.15, delay: idx * 0.09 });
    });
  }

  startMusic(mode = 'menu') {
    if (!this.ctx || this.ctx.state !== 'running') return;
    if (this.musicMode === mode && this.musicTimer !== null) return;

    this.stopMusic();
    this.musicMode = mode;
    this.musicStep = 0;

    const menuChords = [
      [130.81, 196.0, 293.66],
      [110.0, 164.81, 246.94],
      [98.0, 146.83, 220.0],
      [116.54, 174.61, 261.63]
    ];
    const combatBass = [110, 110, 130.81, 146.83, 110, 164.81, 146.83, 130.81];
    const bossBass = [98, 98, 103.83, 98, 116.54, 110, 98, 87.31];

    const intervalMs = mode === 'menu' ? 2200 : mode === 'boss' ? 240 : 320;
    const tick = () => {
      if (!this.ctx || this.ctx.state !== 'running') return;
      if (mode === 'menu') {
        const chord = menuChords[this.musicStep % menuChords.length];
        chord.forEach((f, i) => {
          this.playTone({
            freq: f,
            endFreq: f * 1.003,
            duration: 2.1,
            type: i === 0 ? 'sine' : 'triangle',
            volume: i === 0 ? 0.08 : 0.04,
            channel: 'music',
            delay: i * 0.1
          });
        });
      } else {
        const seq = mode === 'boss' ? bossBass : combatBass;
        const bass = seq[this.musicStep % seq.length];
        this.playTone({
          freq: bass,
          duration: 0.22,
          type: mode === 'boss' ? 'sawtooth' : 'triangle',
          volume: 0.075,
          channel: 'music'
        });
        if (this.musicStep % 2 === 0) {
          this.playTone({
            freq: bass * 2,
            duration: 0.14,
            type: 'sine',
            volume: 0.04,
            channel: 'music'
          });
        }
      }
      this.musicStep += 1;
    };

    tick();
    this.musicTimer = window.setInterval(tick, intervalMs);
  }

  stopMusic() {
    this.musicMode = null;
    if (this.musicTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}

export const audio = new AudioSystem(null);
