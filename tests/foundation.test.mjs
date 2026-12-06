import test from 'node:test';
import assert from 'node:assert/strict';
import { GAME_WIDTH, GAME_HEIGHT, DEFAULT_SETTINGS, GAME_INFO } from '../src/config/constants.js';
import { StorageSystem, createDefaultSave, sanitizeSave } from '../src/systems/StorageSystem.js';
import { AudioSystem } from '../src/systems/AudioSystem.js';
import { SHIPS, getShipEffectiveStats } from '../src/data/ships.js';
import { CAMPAIGN_PHASES, getPhaseById } from '../src/data/phases.js';
import { WEAPONS, getWeaponStats } from '../src/data/weapons.js';
import { unlockOrEquipShip, upgradeShipStat, unlockOrEquipWeapon, upgradeWeaponLevel } from '../src/systems/UpgradeSystem.js';
import { ACHIEVEMENTS, evaluateAchievements } from '../src/data/achievements.js';
import { ensureDailyMission, recordDailyMissionProgress, claimDailyMissionReward } from '../src/systems/MissionSystem.js';

function makeMemoryBackend() {
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k)
  };
}

test('constants define logical dimensions and game identity', () => {
  assert.equal(GAME_WIDTH, 1280);
  assert.equal(GAME_HEIGHT, 720);
  assert.equal(GAME_INFO.title, 'METEOR SMASH');
});

test('StorageSystem persists and sanitizes settings and corrupted data', () => {
  const backend = makeMemoryBackend();
  const s = new StorageSystem(backend);
  assert.deepEqual(s.getState().settings, DEFAULT_SETTINGS);

  s.updateSettings({ musicVolume: 0.3, graphicsQuality: 'low' });
  const sReloaded = new StorageSystem(backend);
  assert.equal(sReloaded.getState().settings.musicVolume, 0.3);
  assert.equal(sReloaded.getState().settings.graphicsQuality, 'low');

  const sanitized = sanitizeSave({
    settings: { musicVolume: 99, graphicsQuality: 'invalid' },
    currencies: { coins: -50, gems: 12 },
    campaign: { highestUnlockedPhase: 999 }
  });
  assert.equal(sanitized.settings.musicVolume, 1);
  assert.equal(sanitized.settings.graphicsQuality, 'high');
  assert.equal(sanitized.currencies.coins, 0);
  assert.equal(sanitized.currencies.gems, 12);
  assert.equal(sanitized.campaign.highestUnlockedPhase, 20);
  assert.ok(createDefaultSave().unlockedShips.includes('nova_interceptor'));
});

test('AudioSystem initializes safely without browser AudioContext', () => {
  const audio = new AudioSystem();
  assert.equal(audio.init(), false);
  audio.applySettings({ musicVolume: 0.2, sfxVolume: 0.9, muted: true });
  assert.equal(audio.musicVolume, 0.2);
  assert.equal(audio.sfxVolume, 0.9);
  assert.equal(audio.muted, true);
});

test('ships and 20 campaign phases catalogs are complete', () => {
  assert.equal(SHIPS.length, 8);
  assert.equal(CAMPAIGN_PHASES.length, 20);
  for (let id = 1; id <= 20; id += 1) {
    const p = getPhaseById(id);
    assert.equal(p.id, id);
    assert.ok(p.name.length > 0);
    assert.ok(p.meteors.length > 0);
    assert.ok(p.enemies.length > 0);
    assert.ok(p.secretMission?.id);
  }
  assert.equal(getPhaseById(5).boss?.id, 'boss_asteroid_king');
  assert.equal(getPhaseById(10).boss?.id, 'boss_darkness_overlord');
  assert.equal(getPhaseById(15).boss?.id, 'boss_alien_emperor');
  assert.equal(getPhaseById(20).boss?.id, 'boss_cosmic_destiny');

  const save = createDefaultSave();
  save.shipUpgrades.nova_interceptor = { hull: 2, speed: 1, shield: 1, power: 2 };
  const stats = getShipEffectiveStats('nova_interceptor', save);
  assert.equal(stats.maxHp, 140);
  assert.equal(stats.maxShield, 75);
});

test('all 10 weapons and upgrade scaling are configured', () => {
  assert.equal(WEAPONS.length, 10);
  const lv1 = getWeaponStats('rocket_launcher', 1);
  const lv5 = getWeaponStats('rocket_launcher', 5);
  assert.ok(lv5.damage > lv1.damage);
  assert.ok(lv5.cooldown < lv1.cooldown);
  assert.ok(lv5.splashRadius > lv1.splashRadius);
});

test('UpgradeSystem unlocks and upgrades ships and weapons safely', () => {
  const s = new StorageSystem(makeMemoryBackend());
  s.getState().currencies.coins = 2000;
  s.getState().currencies.gems = 15;

  const shipRes = unlockOrEquipShip(s, 'cyber_viper');
  assert.equal(shipRes.ok, true);
  assert.equal(shipRes.action, 'unlocked');
  assert.equal(s.getState().selectedShipId, 'cyber_viper');

  const upgShip = upgradeShipStat(s, 'cyber_viper', 'hull');
  assert.equal(upgShip.ok, true);
  assert.equal(upgShip.level, 1);

  const wepRes = unlockOrEquipWeapon(s, 'plasma_cannon');
  assert.equal(wepRes.ok, true);
  assert.equal(s.getState().selectedWeaponId, 'plasma_cannon');

  const upgWep = upgradeWeaponLevel(s, 'plasma_cannon');
  assert.equal(upgWep.ok, true);
  assert.equal(upgWep.level, 2);
});

test('Achievements and Daily Missions save, progress, and reward properly', () => {
  assert.equal(ACHIEVEMENTS.length, 8);
  const s = new StorageSystem(makeMemoryBackend());
  s.getState().stats.meteorsDestroyed = 100;
  s.getState().stats.bossesDefeated = 1;
  const unlocked = evaluateAchievements(s);
  assert.ok(unlocked.some((a) => a.id === 'first_meteor_destroyed'));
  assert.ok(unlocked.some((a) => a.id === 'meteor_hunter'));
  assert.ok(unlocked.some((a) => a.id === 'boss_slayer'));

  const testDate = new Date('2026-12-05T12:00:00Z');
  const dm = ensureDailyMission(s, testDate);
  const updated = recordDailyMissionProgress(s, dm.eventType, dm.target, testDate);
  assert.equal(updated.completed, true);
  const claim = claimDailyMissionReward(s, testDate);
  assert.equal(claim.ok, true);
  assert.equal(claim.status.claimed, true);
});

test('StorageSystem records sorted leaderboard and recovers from corrupt JSON', () => {
  const backend = makeMemoryBackend();
  backend.setItem('meteor_smash_phaser_save_v1', '{corrupt-json');
  const s = new StorageSystem(backend);
  assert.equal(s.getState().currencies.coins, 150);

  s.recordLeaderboardScore({ score: 500, mode: 'CAMPAIGN', phase: 1 });
  s.recordLeaderboardScore({ score: 2500, mode: 'ENDLESS', phase: 4 });
  s.recordLeaderboardScore({ score: 1200, mode: 'CAMPAIGN', phase: 3 });

  const board = s.getState().leaderboard;
  assert.equal(board.length, 3);
  assert.equal(board[0].score, 2500);
  assert.equal(board[1].score, 1200);
  assert.equal(board[2].score, 500);
});
