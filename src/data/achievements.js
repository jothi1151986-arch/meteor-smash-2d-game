/**
 * @fileoverview Achievement definitions and automatic unlock evaluator for METEOR SMASH.
 */

export const ACHIEVEMENTS = Object.freeze([
  {
    id: 'first_meteor_destroyed',
    title: 'First Meteor Destroyed',
    desc: 'Shatter your very first meteor in space.',
    rewardCoins: 50,
    rewardGems: 1,
    check: (s) => (s.stats.meteorsDestroyed || 0) >= 1
  },
  {
    id: 'meteor_hunter',
    title: 'Meteor Hunter',
    desc: 'Destroy 100 meteors across all missions.',
    rewardCoins: 200,
    rewardGems: 3,
    check: (s) => (s.stats.meteorsDestroyed || 0) >= 100
  },
  {
    id: 'galaxy_defender',
    title: 'Galaxy Defender',
    desc: 'Unlock Campaign Phase 10 or clear 9 phases.',
    rewardCoins: 300,
    rewardGems: 5,
    check: (s) => (s.campaign.highestUnlockedPhase || 1) >= 10
  },
  {
    id: 'boss_slayer',
    title: 'Boss Slayer',
    desc: 'Defeat at least 1 campaign or endless boss.',
    rewardCoins: 250,
    rewardGems: 4,
    check: (s) => (s.stats.bossesDefeated || 0) >= 1
  },
  {
    id: 'weapon_master',
    title: 'Weapon Master',
    desc: 'Unlock 4 or more weapons in the Armory.',
    rewardCoins: 300,
    rewardGems: 4,
    check: (s) => (s.unlockedWeapons?.length || 0) >= 4
  },
  {
    id: 'survival_expert',
    title: 'Survival Expert',
    desc: 'Reach Wave 5 in Endless Survival Mode.',
    rewardCoins: 280,
    rewardGems: 4,
    check: (s) => (s.stats.endlessBestWave || 0) >= 5
  },
  {
    id: 'coin_collector',
    title: 'Coin Collector',
    desc: 'Accumulate 500 total career Coins.',
    rewardCoins: 150,
    rewardGems: 2,
    check: (s) => (s.stats.coinsCollected || 0) >= 500
  },
  {
    id: 'ultimate_champion',
    title: 'Ultimate Champion',
    desc: 'Conquer Phase 20 (Cosmic Destiny).',
    rewardCoins: 800,
    rewardGems: 15,
    check: (s) => Boolean(s.campaign.completedPhases?.[20])
  }
]);

/**
 * Evaluates all achievements against StorageSystem state and awards newly unlocked milestones.
 * @returns {Array<object>} Newly unlocked achievements.
 */
export function evaluateAchievements(storage) {
  const s = storage.getState();
  const newlyUnlocked = [];

  for (const ach of ACHIEVEMENTS) {
    if (s.unlockedAchievements.includes(ach.id)) continue;
    if (ach.check(s)) {
      s.unlockedAchievements.push(ach.id);
      s.currencies.coins += ach.rewardCoins;
      s.currencies.gems += ach.rewardGems;
      newlyUnlocked.push(ach);
    }
  }

  if (newlyUnlocked.length > 0) {
    storage.save();
  }
  return newlyUnlocked;
}
