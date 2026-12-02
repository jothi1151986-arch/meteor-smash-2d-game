export const ACHIEVEMENTS = [
  {
    id: 'first_meteor',
    name: 'First Meteor Destroyed',
    description: 'Shatter your very first meteor in space.',
    reward: 50,
    secret: false,
    check: (save) => save.stats.meteorsDestroyed >= 1
  },
  {
    id: 'meteor_hunter',
    name: 'Meteor Hunter',
    description: 'Destroy 300 meteors across all missions.',
    reward: 200,
    secret: false,
    check: (save) => save.stats.meteorsDestroyed >= 300
  },
  {
    id: 'galaxy_defender',
    name: 'Galaxy Defender',
    description: 'Unlock Sector 10 in the Campaign.',
    reward: 300,
    secret: false,
    check: (save) => save.unlockedLevel >= 10
  },
  {
    id: 'boss_slayer',
    name: 'Boss Slayer',
    description: 'Defeat all 5 cosmic bosses.',
    reward: 600,
    secret: false,
    check: (save) => save.stats.bossesDefeated.length >= 5
  },
  {
    id: 'weapon_master',
    name: 'Weapon Master',
    description: 'Unlock 4 weapons in the Weapon Lab.',
    reward: 350,
    secret: false,
    check: (save) => save.unlockedWeapons.length >= 4
  },
  {
    id: 'survival_expert',
    name: 'Survival Expert',
    description: 'Reach Wave 5 in Endless Survival Mode.',
    reward: 300,
    secret: false,
    check: (save) => save.survivalBestWave >= 5
  },
  {
    id: 'coin_collector',
    name: 'Coin Collector',
    description: 'Collect 3,000 total coins.',
    reward: 250,
    secret: false,
    check: (save) => save.stats.totalCoinsEarned >= 3000
  },
  {
    id: 'ultimate_champion',
    name: 'Ultimate Champion',
    description: 'Complete all 20 Campaign Sectors.',
    reward: 1000,
    secret: false,
    check: (save) => save.unlockedLevel >= 21
  },
  // Secret Rewards
  {
    id: 'secret_untouchable',
    name: 'Ghost Pilot (Secret)',
    description: 'Clear a campaign sector without taking any hull damage.',
    reward: 250,
    secret: true,
    check: (save) => save.stats.noDamageWins >= 1
  },
  {
    id: 'secret_combo_god',
    name: 'Hyper Combo (Secret)',
    description: 'Reach the maximum x10 destruction combo multiplier.',
    reward: 220,
    secret: true,
    check: (save) => save.stats.maxCombo >= 10
  },
  {
    id: 'secret_evolution',
    name: 'Apex Hunter (Secret)',
    description: 'Destroy 15 Evolved Meteors.',
    reward: 260,
    secret: true,
    check: (save) => save.stats.evolvedMeteorsKilled >= 15
  },
  {
    id: 'secret_fleet',
    name: 'Fleet Admiral (Secret)',
    description: 'Unlock 4 different spaceships in the Hangar.',
    reward: 400,
    secret: true,
    check: (save) => save.unlockedShips.length >= 4
  }
];

export const DAILY_MISSIONS = [
  { id: 'daily_meteors', name: 'Asteroid Sweep', desc: 'Destroy 60 meteors today', key: 'meteors', target: 60, reward: 140 },
  { id: 'daily_coins', name: 'Resource Harvest', desc: 'Collect 250 coins today', key: 'coins', target: 250, reward: 120 },
  { id: 'daily_waves', name: 'Sector Patrol', desc: 'Clear 2 levels or survival waves today', key: 'waves', target: 2, reward: 180 }
];

export function evaluateAchievements(storage, onUnlock = null) {
  const save = storage.data;
  const newlyUnlocked = [];
  for (const ach of ACHIEVEMENTS) {
    if (save.achievements.includes(ach.id)) continue;
    if (ach.check(save)) {
      save.achievements.push(ach.id);
      storage.addCoins(ach.reward);
      newlyUnlocked.push(ach);
      if (onUnlock) onUnlock(ach);
    }
  }
  if (newlyUnlocked.length > 0) {
    storage.save();
  }
  return newlyUnlocked;
}

export function claimDailyMission(storage, missionId) {
  const mission = DAILY_MISSIONS.find((m) => m.id === missionId);
  if (!mission) return null;
  const dm = storage.data.dailyMissions;
  if (dm.claimed.includes(missionId)) return null;
  if ((dm.progress[mission.key] || 0) < mission.target) return null;
  dm.claimed.push(missionId);
  storage.addCoins(mission.reward);
  storage.save();
  return mission;
}
