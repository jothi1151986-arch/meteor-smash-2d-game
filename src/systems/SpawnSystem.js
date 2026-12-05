import { Meteor } from '../entities/Meteor.js';
import { Enemy } from '../entities/Enemy.js';

/**
 * Manages wave pacing, meteor field spawning, meteor storms, and enemy/boss wave scheduling.
 */
export class SpawnSystem {
  /**
   * @param {Phaser.Scene} scene
   * @param {object} phaseData
   * @param {string} mode
   */
  constructor(scene, phaseData, mode = 'campaign') {
    this.scene = scene;
    this.phaseData = phaseData;
    this.mode = mode;

    this.wave = 1;
    this.waveKills = 0;
    this.waveTargetKills = mode === 'endless' ? 14 : 10 + phaseData.id * 2;
    this.meteorTimer = 0.4;
    this.enemyTimer = 2.2;
    this.stormTimer = phaseData.hazard === 'meteor_storm' ? 9 : 999;
    this.bossSpawned = false;
  }

  getPhaseScale() {
    if (this.mode === 'endless') {
      return 1 + (this.wave - 1) * 0.16;
    }
    return 1 + (this.phaseData.id - 1) * 0.14;
  }

  /**
   * Updates spawn timers and emits meteors into scene.meteorGroup.
   * @param {number} dt
   * @param {boolean} frozen
   */
  update(dt, frozen = false) {
    if (frozen) return;

    this.meteorTimer -= dt;
    const baseInterval = Math.max(0.28, (this.phaseData.spawnIntervalMs || 800) / 1000 - (this.wave - 1) * 0.04);

    if (this.meteorTimer <= 0) {
      this.meteorTimer = baseInterval;
      this.spawnMeteor();
    }

    this.enemyTimer -= dt;
    const enemyInterval = Math.max(1.1, 3.1 - this.phaseData.id * 0.08 - (this.wave - 1) * 0.14);
    if (this.enemyTimer <= 0 && !this.bossSpawned) {
      this.enemyTimer = enemyInterval;
      this.spawnEnemy();
    }

    if (this.phaseData.hazard === 'meteor_storm') {
      this.stormTimer -= dt;
      if (this.stormTimer <= 0) {
        this.stormTimer = 11;
        this.triggerMeteorStorm();
      }
    }
  }

  spawnMeteor(overrides = {}) {
    if (this.scene.meteorGroup && this.scene.meteorGroup.getLength() >= 26) {
      return null;
    }
    const { width } = this.scene.scale;
    const endlessPool = ['stone', 'iron', 'crystal', 'burning', 'frozen', 'rare'];
    const pool = this.mode === 'endless'
      ? endlessPool.slice(0, Math.min(endlessPool.length, 2 + Math.floor(this.wave / 2)))
      : this.phaseData.meteors || ['stone', 'iron'];
    const type = overrides.type || pool[Math.floor(Math.random() * pool.length)];
    const tier = overrides.tier || (Math.random() < 0.28 ? 3 : Math.random() < 0.65 ? 2 : 1);
    const x = overrides.x !== undefined ? overrides.x : 60 + Math.random() * (width - 120);
    const y = overrides.y !== undefined ? overrides.y : -50;

    const meteor = new Meteor(this.scene, x, y, {
      type,
      tier,
      phaseScale: this.getPhaseScale(),
      vx: overrides.vx,
      vy: overrides.vy
    });

    this.scene.meteorGroup?.add(meteor);
    return meteor;
  }

  spawnEnemy(typeOverride = null) {
    if (this.scene.enemyGroup && this.scene.enemyGroup.getLength() >= 12) {
      return null;
    }
    const { width } = this.scene.scale;
    const endlessEnemies = ['scout', 'interceptor', 'bomber', 'sniper', 'carrier', 'stealth'];
    const pool = this.mode === 'endless'
      ? endlessEnemies.slice(0, Math.min(endlessEnemies.length, 1 + Math.floor(this.wave / 2)))
      : this.phaseData.enemies || ['scout'];
    const type = typeOverride || pool[Math.floor(Math.random() * pool.length)];
    const x = 80 + Math.random() * (width - 160);
    const enemy = new Enemy(this.scene, x, -45, type, this.getPhaseScale());
    this.scene.enemyGroup?.add(enemy);
    return enemy;
  }

  triggerMeteorStorm() {
    const { width } = this.scene.scale;
    this.scene.showBanner?.('WARNING: METEOR STORM INCOMING!');
    for (let i = 0; i < 6; i += 1) {
      this.scene.time.delayedCall(i * 150, () => {
        if (!this.scene.sys.isActive()) return;
        this.spawnMeteor({
          x: 70 + Math.random() * (width - 140),
          tier: 2,
          vx: (Math.random() - 0.5) * 140,
          vy: 230 + Math.random() * 110
        });
      });
    }
  }
}
