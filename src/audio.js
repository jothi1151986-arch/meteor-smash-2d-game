// Procedural Web Audio API sound & adaptive space music engine (zero external audio dependencies)

export class SoundEngine {
  constructor(settings) {
    this.settings = settings;
    this.ctx = null;
    this.masterGain = null;
    this.sfxGain = null;
    this.musicGain = null;
    this.musicTimer = null;
    this.musicStep = 0;
    this.bossIntensity = false;
    this.isPlayingMusic = false;
  }

  ensureContext() {
    if (typeof window === 'undefined') return false;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain.connect(this.masterGain);
      this.musicGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.applyVolumes();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return true;
  }

  applyVolumes() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.settings.masterVol ?? 0.8, now, 0.02);
    this.sfxGain.gain.setTargetAtTime(this.settings.sfxVol ?? 0.85, now, 0.02);
    this.musicGain.gain.setTargetAtTime(this.settings.musicVol ?? 0.55, now, 0.04);
  }

  updateSettings(settings) {
    this.settings = settings;
    this.applyVolumes();
  }

  playTone(freq, endFreq, duration, type = 'sine', gainVal = 0.2, target = 'sfx') {
    if (!this.ensureContext()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(target === 'music' ? this.musicGain : this.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playNoise(duration, filterFreq = 600, gainVal = 0.25) {
    if (!this.ensureContext()) return;
    const sampleRate = this.ctx.sampleRate;
    const len = Math.floor(sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, len, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;

    const gain = this.ctx.createGain();
    const now = this.ctx.currentTime;
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);
  }

  playLaser(weaponId = 'standard_laser') {
    switch (weaponId) {
      case 'plasma_cannon':
        this.playTone(460, 140, 0.14, 'sawtooth', 0.16);
        break;
      case 'rocket_launcher':
        this.playTone(190, 70, 0.2, 'triangle', 0.2);
        this.playNoise(0.14, 480, 0.12);
        break;
      case 'lightning_beam':
        this.playTone(1250, 380, 0.11, 'square', 0.12);
        break;
      case 'quantum_laser':
        this.playTone(980, 290, 0.12, 'sine', 0.16);
        this.playTone(1470, 440, 0.1, 'triangle', 0.1);
        break;
      case 'ultimate_destroyer':
        this.playTone(720, 110, 0.18, 'sawtooth', 0.18);
        this.playTone(1100, 240, 0.16, 'square', 0.1);
        break;
      default:
        this.playTone(840, 220, 0.09, 'triangle', 0.14);
        break;
    }
  }

  playMeteorHit(armored = false) {
    this.playTone(armored ? 420 : 210, 90, 0.06, armored ? 'square' : 'triangle', 0.1);
  }

  playMeteorDestroy(large = false) {
    this.playNoise(large ? 0.38 : 0.2, large ? 520 : 900, large ? 0.28 : 0.18);
    this.playTone(large ? 150 : 240, 42, large ? 0.34 : 0.18, 'sawtooth', 0.16);
  }

  playExplosion(big = false) {
    this.playNoise(big ? 0.65 : 0.34, big ? 420 : 680, big ? 0.38 : 0.24);
    this.playTone(big ? 110 : 165, 28, big ? 0.55 : 0.28, 'sawtooth', big ? 0.28 : 0.18);
  }

  playCoin() {
    this.playTone(988, 1318, 0.09, 'sine', 0.14);
  }

  playPowerUp() {
    this.playTone(523, 784, 0.11, 'triangle', 0.16);
    setTimeout(() => this.playTone(784, 1175, 0.15, 'sine', 0.16), 75);
  }

  playAbility() {
    this.playTone(320, 960, 0.24, 'sawtooth', 0.16);
    this.playTone(640, 1280, 0.22, 'sine', 0.12);
  }

  playPlayerHit() {
    this.playNoise(0.24, 380, 0.28);
    this.playTone(180, 55, 0.22, 'square', 0.22);
  }

  playBossWarning() {
    for (let i = 0; i < 3; i++) {
      setTimeout(() => {
        this.playTone(440, 220, 0.28, 'sawtooth', 0.22);
      }, i * 360);
    }
  }

  playMenuClick() {
    this.playTone(660, 880, 0.06, 'sine', 0.1);
  }

  playUnlock() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, n * 1.02, 0.14, 'triangle', 0.15), idx * 70);
    });
  }

  startMusic(bossMode = false) {
    this.bossIntensity = bossMode;
    if (this.isPlayingMusic) return;
    this.isPlayingMusic = true;
    const arpNormal = [130.81, 164.81, 196.0, 246.94, 261.63, 196.0, 164.81, 146.83];
    const arpBoss = [110.0, 130.81, 155.56, 164.81, 220.0, 164.81, 155.56, 130.81];

    this.musicTimer = setInterval(() => {
      if (!this.isPlayingMusic) return;
      if (!this.ensureContext() || this.ctx.state !== 'running') return;
      const seq = this.bossIntensity ? arpBoss : arpNormal;
      const note = seq[this.musicStep % seq.length];
      this.playTone(note, note * 0.995, 0.26, this.bossIntensity ? 'sawtooth' : 'triangle', 0.065, 'music');
      if (this.musicStep % 4 === 0) {
        this.playTone(note * 0.5, note * 0.5, 0.45, 'sine', 0.09, 'music');
      }
      if (this.bossIntensity && this.musicStep % 2 === 1) {
        this.playTone(note * 2, note * 1.98, 0.14, 'square', 0.035, 'music');
      }
      this.musicStep++;
    }, 240);
  }

  setBossIntensity(enabled) {
    this.bossIntensity = enabled;
  }

  stopMusic() {
    this.isPlayingMusic = false;
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
