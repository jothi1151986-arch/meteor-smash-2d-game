import { DEFAULT_SETTINGS } from '../config/constants.js';

const STORAGE_KEY = 'meteor_smash_phaser_save_v1';

/**
 * Creates a fresh default player save profile.
 */
export function createDefaultSave() {
  return {
    version: 1,
    settings: { ...DEFAULT_SETTINGS },
    currencies: {
      coins: 150,
      gems: 5
    },
    selectedShipId: 'nova_interceptor',
    selectedWeaponId: 'laser_blaster',
    unlockedShips: ['nova_interceptor'],
    shipUpgrades: {
      nova_interceptor: { hull: 0, speed: 0, shield: 0, power: 0 }
    },
    unlockedWeapons: ['laser_blaster'],
    weaponLevels: {
      laser_blaster: 1
    },
    campaign: {
      highestUnlockedPhase: 1,
      completedPhases: {},
      secretMissionsCompleted: []
    },
    stats: {
      meteorsDestroyed: 0,
      enemiesDestroyed: 0,
      bossesDefeated: 0,
      coinsCollected: 0,
      gemsCollected: 0,
      highestCombo: 0,
      bestScore: 0,
      endlessBestWave: 0,
      endlessBestScore: 0,
      totalRuns: 0,
      noHitWaveClears: 0
    },
    leaderboard: [],
    unlockedAchievements: [],
    dailyMission: {
      dateKey: '',
      missionId: '',
      progress: 0,
      claimed: false
    }
  };
}

function clamp01(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : fallback;
}

/**
 * Validates and merges arbitrary parsed JSON against the current save schema.
 * @param {*} raw
 */
export function sanitizeSave(raw) {
  const base = createDefaultSave();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return base;
  }

  const s = raw.settings && typeof raw.settings === 'object' ? raw.settings : {};
  const validQualities = new Set(['low', 'medium', 'high']);

  base.settings = {
    musicVolume: clamp01(s.musicVolume, DEFAULT_SETTINGS.musicVolume),
    sfxVolume: clamp01(s.sfxVolume, DEFAULT_SETTINGS.sfxVolume),
    muted: typeof s.muted === 'boolean' ? s.muted : DEFAULT_SETTINGS.muted,
    autoFire: typeof s.autoFire === 'boolean' ? s.autoFire : DEFAULT_SETTINGS.autoFire,
    mouseFollow: typeof s.mouseFollow === 'boolean' ? s.mouseFollow : DEFAULT_SETTINGS.mouseFollow,
    graphicsQuality: validQualities.has(s.graphicsQuality) ? s.graphicsQuality : DEFAULT_SETTINGS.graphicsQuality,
    screenShake: typeof s.screenShake === 'boolean' ? s.screenShake : DEFAULT_SETTINGS.screenShake
  };

  if (raw.currencies && typeof raw.currencies === 'object') {
    base.currencies.coins = Math.max(0, Math.floor(Number(raw.currencies.coins) || 0));
    base.currencies.gems = Math.max(0, Math.floor(Number(raw.currencies.gems) || 0));
  }

  if (typeof raw.selectedShipId === 'string' && raw.selectedShipId) {
    base.selectedShipId = raw.selectedShipId;
  }
  if (typeof raw.selectedWeaponId === 'string' && raw.selectedWeaponId) {
    base.selectedWeaponId = raw.selectedWeaponId;
  }

  if (Array.isArray(raw.unlockedShips) && raw.unlockedShips.length > 0) {
    base.unlockedShips = [...new Set(raw.unlockedShips.filter((id) => typeof id === 'string'))];
  }
  if (!base.unlockedShips.includes('nova_interceptor')) {
    base.unlockedShips.unshift('nova_interceptor');
  }

  if (raw.shipUpgrades && typeof raw.shipUpgrades === 'object') {
    base.shipUpgrades = { ...base.shipUpgrades, ...raw.shipUpgrades };
  }

  if (Array.isArray(raw.unlockedWeapons) && raw.unlockedWeapons.length > 0) {
    base.unlockedWeapons = [...new Set(raw.unlockedWeapons.filter((id) => typeof id === 'string'))];
  }
  if (!base.unlockedWeapons.includes('laser_blaster')) {
    base.unlockedWeapons.unshift('laser_blaster');
  }

  if (raw.weaponLevels && typeof raw.weaponLevels === 'object') {
    base.weaponLevels = { ...base.weaponLevels, ...raw.weaponLevels };
  }

  if (raw.campaign && typeof raw.campaign === 'object') {
    base.campaign.highestUnlockedPhase = Math.max(
      1,
      Math.min(20, Math.floor(Number(raw.campaign.highestUnlockedPhase) || 1))
    );
    if (raw.campaign.completedPhases && typeof raw.campaign.completedPhases === 'object') {
      base.campaign.completedPhases = { ...raw.campaign.completedPhases };
    }
    if (Array.isArray(raw.campaign.secretMissionsCompleted)) {
      base.campaign.secretMissionsCompleted = [...new Set(raw.campaign.secretMissionsCompleted)];
    }
  }

  if (raw.stats && typeof raw.stats === 'object') {
    for (const key of Object.keys(base.stats)) {
      base.stats[key] = Math.max(0, Math.floor(Number(raw.stats[key]) || 0));
    }
  }

  if (Array.isArray(raw.leaderboard)) {
    base.leaderboard = raw.leaderboard
      .filter((entry) => entry && typeof entry === 'object' && Number.isFinite(Number(entry.score)))
      .slice(0, 15);
  }

  if (Array.isArray(raw.unlockedAchievements)) {
    base.unlockedAchievements = [...new Set(raw.unlockedAchievements.filter((id) => typeof id === 'string'))];
  }

  if (raw.dailyMission && typeof raw.dailyMission === 'object') {
    base.dailyMission = {
      dateKey: typeof raw.dailyMission.dateKey === 'string' ? raw.dailyMission.dateKey : '',
      missionId: typeof raw.dailyMission.missionId === 'string' ? raw.dailyMission.missionId : '',
      progress: Math.max(0, Math.floor(Number(raw.dailyMission.progress) || 0)),
      claimed: Boolean(raw.dailyMission.claimed)
    };
  }

  return base;
}

export class StorageSystem {
  /**
   * @param {Storage|null} [backend]
   */
  constructor(backend = undefined) {
    this.memory = new Map();
    this.backend = this.#detectBackend(backend);
    this.state = this.load();
  }

  #detectBackend(customBackend) {
    if (customBackend !== undefined) {
      return customBackend;
    }
    try {
      if (typeof window === 'undefined' || !window.localStorage) {
        return null;
      }
      const probe = '__ms_probe__';
      window.localStorage.setItem(probe, '1');
      window.localStorage.removeItem(probe);
      return window.localStorage;
    } catch {
      return null;
    }
  }

  load() {
    let rawStr = null;
    if (this.backend) {
      try {
        rawStr = this.backend.getItem(STORAGE_KEY);
      } catch {
        rawStr = null;
      }
    } else if (this.memory.has(STORAGE_KEY)) {
      rawStr = this.memory.get(STORAGE_KEY);
    }

    if (!rawStr) {
      return createDefaultSave();
    }

    try {
      return sanitizeSave(JSON.parse(rawStr));
    } catch {
      return createDefaultSave();
    }
  }

  save() {
    const serialized = JSON.stringify(this.state);
    if (this.backend) {
      try {
        this.backend.setItem(STORAGE_KEY, serialized);
        return true;
      } catch {
        // Fallback to memory store
      }
    }
    this.memory.set(STORAGE_KEY, serialized);
    return true;
  }

  getState() {
    return this.state;
  }

  updateSettings(patch) {
    this.state = sanitizeSave({
      ...this.state,
      settings: { ...this.state.settings, ...patch }
    });
    this.save();
    return this.state.settings;
  }

  resetSettings() {
    this.state.settings = { ...DEFAULT_SETTINGS };
    this.save();
    return this.state.settings;
  }

  resetAllProgress() {
    const preservedSettings = { ...this.state.settings };
    this.state = createDefaultSave();
    this.state.settings = preservedSettings;
    this.save();
    return this.state;
  }

  recordLeaderboardScore(entry) {
    const clean = {
      score: Math.max(0, Math.floor(Number(entry.score) || 0)),
      mode: String(entry.mode || 'CAMPAIGN'),
      phase: Number(entry.phase || 1),
      shipId: String(entry.shipId || this.state.selectedShipId),
      date: new Date().toISOString().slice(0, 10)
    };
    this.state.leaderboard = [...this.state.leaderboard, clean]
      .sort((a, b) => b.score - a.score)
      .slice(0, 10);
    this.save();
    return this.state.leaderboard;
  }
}

export const storage = new StorageSystem();
