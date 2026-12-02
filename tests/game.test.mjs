import assert from 'node:assert/strict';
import { StorageManager } from '../src/storage.js';
import { SHIPS, getShipStats } from '../src/ships.js';
import { WEAPONS, getWeaponStats } from '../src/weapons.js';
import { METEOR_TYPES, Meteor, createSplitChildren } from '../src/meteor.js';
import { ENEMY_TYPES } from '../src/enemies.js';
import { BOSS_DEFS, Boss } from '../src/bosses.js';
import { LEVELS, FINAL_CHALLENGE_LEVEL } from '../src/levels.js';
import { ENVIRONMENTS } from '../src/environments.js';
import { POWERUP_TYPES } from '../src/powerups.js';
import { ABILITY_DEFS } from '../src/abilities.js';
import { ACHIEVEMENTS, DAILY_MISSIONS, evaluateAchievements, claimDailyMission } from '../src/achievements.js';
import { Player } from '../src/player.js';
import { circlesCollide, segmentCircleCollide } from '../src/collision.js';

// Mock in-memory localStorage
function createMockStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v))
  };
}

// 1. Content completeness checks
assert.equal(Object.keys(METEOR_TYPES).length, 8, 'Should have all 8 meteor varieties');
assert.equal(POWERUP_TYPES.length, 8, 'Should have all 8 power-ups');
assert.equal(WEAPONS.length, 8, 'Should have all 8 weapons');
assert.equal(SHIPS.length, 6, 'Should have 6 distinct spaceships');
assert.equal(ABILITY_DEFS.length, 6, 'Should have all 6 special abilities');
assert.equal(Object.keys(ENVIRONMENTS).length, 8, 'Should have all 8 galaxy environments');
assert.equal(Object.keys(BOSS_DEFS).length, 5, 'Should have all 5 bosses');
assert.equal(Object.keys(ENEMY_TYPES).length, 5, 'Should have 5 enemy ship types');
assert.equal(LEVELS.length, 20, 'Should have 20 campaign levels');
assert.ok(FINAL_CHALLENGE_LEVEL.id === 21, 'Final Challenge level should exist');
assert.equal(ACHIEVEMENTS.length, 12, 'Should have 8 core + 4 secret achievements');
assert.equal(DAILY_MISSIONS.length, 3, 'Should have 3 daily missions');

// 2. Boss milestone levels check
assert.equal(LEVELS[3].bossId, 'giant_alien_destroyer');
assert.equal(LEVELS[7].bossId, 'meteor_king');
assert.equal(LEVELS[11].bossId, 'dark_galaxy_dragon');
assert.equal(LEVELS[15].bossId, 'cosmic_titan');
assert.equal(LEVELS[19].bossId, 'final_universe_destroyer');

// 3. Storage & Economy tests
const storage = new StorageManager(createMockStorage());
assert.equal(storage.data.coins, 250);
storage.addCoins(500);
assert.equal(storage.data.coins, 750);
assert.equal(storage.spendCoins(300), true);
assert.equal(storage.data.coins, 450);
assert.equal(storage.spendCoins(9999), false);

// 4. Ship & Weapon upgrades scaling
const shipStatsLv1 = getShipStats('titan_vanguard', { hull: 1, thrusters: 1, reactor: 1 });
const shipStatsLv3 = getShipStats('titan_vanguard', { hull: 3, thrusters: 3, reactor: 3 });
assert.ok(shipStatsLv3.maxHp > shipStatsLv1.maxHp);
assert.ok(shipStatsLv3.speed > shipStatsLv1.speed);
assert.ok(shipStatsLv3.damageMult > shipStatsLv1.damageMult);

const w1 = getWeaponStats('quantum_laser', 1);
const w5 = getWeaponStats('quantum_laser', 5);
assert.ok(w5.damage > w1.damage);
assert.ok(w5.cooldown < w1.cooldown);

// 5. Meteor armor, splitting, and evolution
const armored = new Meteor({ type: 'armored', x: 200, y: 100 });
const rawHit = armored.takeDamage(100, false);
assert.ok(rawHit < 60, 'Armored meteor should reduce non-piercing damage');
const pierceHit = armored.takeDamage(100, true);
assert.equal(pierceHit, 100, 'Armor-piercing hit should deal full damage');

const splitter = new Meteor({ type: 'splitting', x: 300, y: 150 });
const children = createSplitChildren(splitter, 1);
assert.equal(children.length, 2);

const evolving = new Meteor({ type: 'normal', x: 400, y: 120, vy: 50, allowEvolution: true });
const hpBefore = evolving.maxHp;
for (let i = 0; i < 50; i++) evolving.update(0.05, 1, null);
assert.equal(evolving.evolved, true, 'Meteor should evolve after surviving long enough');
assert.ok(evolving.maxHp > hpBefore);

// 6. Player damage, shield absorption, lives, and invulnerability
const player = new Player(1200, 720, 'nova_striker', { hull: 1, thrusters: 1, reactor: 1 });
player.shield = 50;
const hit1 = player.takeDamage(30);
assert.equal(hit1.hit, true);
assert.equal(player.shield, 20);
assert.equal(player.hp, player.maxHp);
const ignoredDuringIframes = player.takeDamage(50);
assert.equal(ignoredDuringIframes.hit, false, 'Invulnerability frames should block damage');

// 7. Boss phase transitions
const boss = new Boss('final_universe_destroyer', 1200, 1);
boss.entering = false;
assert.equal(boss.phase, 1);
boss.takeDamage(boss.maxHp * 0.45);
assert.equal(boss.phase, 2);
boss.takeDamage(boss.maxHp * 0.45);
assert.equal(boss.phase, 3);

// 8. Collision math
assert.equal(circlesCollide({ x: 0, y: 0, radius: 10 }, { x: 15, y: 0, radius: 10 }), true);
assert.equal(circlesCollide({ x: 0, y: 0, radius: 10 }, { x: 25, y: 0, radius: 10 }), false);
assert.equal(segmentCircleCollide(0, 0, 100, 0, 50, 5, 10), true);

// 9. Achievements & Daily Missions
storage.data.stats.meteorsDestroyed = 1;
const unlocked = evaluateAchievements(storage);
assert.ok(unlocked.some((a) => a.id === 'first_meteor'));
storage.data.dailyMissions.progress.meteors = 60;
const claimed = claimDailyMission(storage, 'daily_meteors');
assert.ok(claimed && claimed.id === 'daily_meteors');

console.log('ALL METEOR SMASH UNIT TESTS PASSED SUCCESSFULLY!');
