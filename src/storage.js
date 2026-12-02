const STORAGE_KEY = 'meteor_smash_save_v1';

export function getTodayKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export function createDefaultSave() {
  return {
    coins: 250,
    highScore: 0,
    survivalBestScore: 0,
    survivalBestWave: 0,
    unlockedLevel: 1,
    levelStars: {}, // { [levelId]: 1..3 }
    equippedShip: 'nova_striker',
    unlockedShips: ['nova_striker'],
    shipUpgrades: {
      nova_striker: { hull: 1, thrusters: 1, reactor: 1 }
    },
    equippedWeapon: 'standard_laser',
    unlockedWeapons: ['standard_laser'],
    weaponLevels: {
      standard_laser: 1
    },
    stats: {
      meteorsDestroyed: 0,
      enemiesDestroyed: 0,
      bossesDefeated: [],
      totalCoinsEarned: 250,
      maxCombo: 1,
      levelsCompleted: 0,
      gamesPlayed: 0,
      noDamageWins: 0,
      evolvedMeteorsKilled: 0
    },
    achievements: [], // unlocked achievement ids
    dailyMissions: {
      date: getTodayKey(),
      progress: {
        meteors: 0,
        coins: 0,
        waves: 0
      },
      claimed: []
    },
    settings: {
      masterVol: 0.8,
      sfxVol: 0.85,
      musicVol: 0.55,
      graphics: 'high',
      controls: 'hybrid',
      autoFire: false,
      screenShake: true
    }
  };
}

export class StorageManager {
  constructor(storageImpl = null) {
    this.storage = storageImpl ?? (typeof window !== 'undefined' && window.localStorage ? window.localStorage : null);
    this.data = this.load();
  }

  load() {
    const defaults = createDefaultSave();
    if (!this.storage) return defaults;
    try {
      const raw = this.storage.getItem(STORAGE_KEY);
      if (!raw) return defaults;
      const parsed = JSON.parse(raw);
      const merged = {
        ...defaults,
        ...parsed,
        stats: { ...defaults.stats, ...(parsed.stats || {}) },
        settings: { ...defaults.settings, ...(parsed.settings || {}) },
        levelStars: { ...(parsed.levelStars || {}) },
        shipUpgrades: { ...defaults.shipUpgrades, ...(parsed.shipUpgrades || {}) },
        weaponLevels: { ...defaults.weaponLevels, ...(parsed.weaponLevels || {}) },
        dailyMissions: parsed.dailyMissions || defaults.dailyMissions
      };
      const today = getTodayKey();
      if (merged.dailyMissions.date !== today) {
        merged.dailyMissions = {
          date: today,
          progress: { meteors: 0, coins: 0, waves: 0 },
          claimed: []
        };
      }
      return merged;
    } catch {
      return defaults;
    }
  }

  save() {
    if (!this.storage) return;
    try {
      this.storage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // Ignore quota errors in restricted environments
    }
  }

  reset() {
    this.data = createDefaultSave();
    this.save();
    return this.data;
  }

  addCoins(amount) {
    if (amount <= 0) return;
    this.data.coins += amount;
    this.data.stats.totalCoinsEarned += amount;
    this.data.dailyMissions.progress.coins += amount;
    this.save();
  }

  spendCoins(amount) {
    if (amount <= 0 || this.data.coins < amount) return false;
    this.data.coins -= amount;
    this.save();
    return true;
  }
}
