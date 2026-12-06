/**
 * @fileoverview Daily Missions manager rotating daily objectives and granting claimable rewards.
 */

export const DAILY_MISSIONS = Object.freeze([
  {
    id: 'daily_meteors',
    title: 'Meteor Sweeper',
    desc: 'Destroy 30 meteors today',
    eventType: 'meteor',
    target: 30,
    rewardCoins: 180,
    rewardGems: 3
  },
  {
    id: 'daily_enemies',
    title: 'Vanguard Hunter',
    desc: 'Eliminate 15 alien enemies today',
    eventType: 'enemy',
    target: 15,
    rewardCoins: 220,
    rewardGems: 4
  },
  {
    id: 'daily_coins',
    title: 'Cosmic Prospector',
    desc: 'Collect 120 coins in sorties today',
    eventType: 'coin',
    target: 120,
    rewardCoins: 200,
    rewardGems: 3
  },
  {
    id: 'daily_waves',
    title: 'Sector Defender',
    desc: 'Clear 5 combat waves today',
    eventType: 'wave',
    target: 5,
    rewardCoins: 240,
    rewardGems: 5
  }
]);

export function getTodayKey(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

/**
 * Ensures the player's save holds an active Daily Mission for today.
 */
export function ensureDailyMission(storage, date = new Date()) {
  const today = getTodayKey(date);
  const s = storage.getState();
  if (s.dailyMission?.dateKey === today && DAILY_MISSIONS.some((m) => m.id === s.dailyMission.missionId)) {
    return getDailyMissionStatus(storage, date);
  }

  const daySeed = Number(today.replace(/-/g, '')) || 1;
  const picked = DAILY_MISSIONS[daySeed % DAILY_MISSIONS.length];
  s.dailyMission = {
    dateKey: today,
    missionId: picked.id,
    progress: 0,
    claimed: false
  };
  storage.save();
  return getDailyMissionStatus(storage, date);
}

export function getDailyMissionStatus(storage, date = new Date()) {
  const today = getTodayKey(date);
  const s = storage.getState();
  const dm = s.dailyMission;
  if (!dm || dm.dateKey !== today) {
    return ensureDailyMission(storage, date);
  }
  const def = DAILY_MISSIONS.find((m) => m.id === dm.missionId) || DAILY_MISSIONS[0];
  return {
    ...def,
    progress: Math.min(def.target, dm.progress || 0),
    completed: (dm.progress || 0) >= def.target,
    claimed: Boolean(dm.claimed)
  };
}

export function recordDailyMissionProgress(storage, eventType, amount = 1, date = new Date()) {
  const status = ensureDailyMission(storage, date);
  if (status.eventType !== eventType || status.claimed) {
    return status;
  }
  const s = storage.getState();
  s.dailyMission.progress = Math.min(status.target, (s.dailyMission.progress || 0) + amount);
  storage.save();
  return getDailyMissionStatus(storage, date);
}

export function claimDailyMissionReward(storage, date = new Date()) {
  const status = ensureDailyMission(storage, date);
  if (!status.completed || status.claimed) {
    return { ok: false, status };
  }
  const s = storage.getState();
  s.dailyMission.claimed = true;
  s.currencies.coins += status.rewardCoins;
  s.currencies.gems += status.rewardGems;
  storage.save();
  return { ok: true, rewardCoins: status.rewardCoins, rewardGems: status.rewardGems, status: getDailyMissionStatus(storage, date) };
}
