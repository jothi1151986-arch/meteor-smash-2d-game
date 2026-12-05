import Phaser from 'phaser';
import { WEAPONS, getWeaponStats } from '../data/weapons.js';
import { Projectile } from '../entities/Projectile.js';
import { gameAudio } from '../scenes/MenuScene.js';

/**
 * Manages weapon switching, upgrade level firing patterns, and overdrive rate buffs.
 */
export class WeaponSystem {
  /**
   * @param {Phaser.Scene} scene
   * @param {object} saveState
   */
  constructor(scene, saveState) {
    this.scene = scene;
    this.saveState = saveState;
    this.cooldown = 0;

    const unlocked = saveState.unlockedWeapons?.length ? saveState.unlockedWeapons : ['laser_blaster'];
    this.unlockedIds = unlocked;
    this.currentId = unlocked.includes(saveState.selectedWeaponId) ? saveState.selectedWeaponId : unlocked[0];
  }

  getActiveWeaponStats() {
    const level = this.saveState.weaponLevels?.[this.currentId] || 1;
    return getWeaponStats(this.currentId, level);
  }

  cycle(delta) {
    if (this.unlockedIds.length <= 1) return this.currentId;
    const idx = this.unlockedIds.indexOf(this.currentId);
    const nextIdx = (idx + delta + this.unlockedIds.length) % this.unlockedIds.length;
    this.currentId = this.unlockedIds[nextIdx];
    this.saveState.selectedWeaponId = this.currentId;
    gameAudio.playUiClick();
    return this.currentId;
  }

  selectSlot(slotIndex) {
    const candidate = WEAPONS[slotIndex];
    if (!candidate) return false;
    if (!this.unlockedIds.includes(candidate.id)) return false;
    this.currentId = candidate.id;
    this.saveState.selectedWeaponId = this.currentId;
    gameAudio.playUiClick();
    return true;
  }

  update(dt, player, firing) {
    this.cooldown = Math.max(0, this.cooldown - dt);
    if (!firing || !player || !player.active || this.cooldown > 0) {
      return;
    }

    const stats = this.getActiveWeaponStats();
    let rateMul = player.stats.fireRateMul || 1;
    if (player.rapidFireTimer > 0) rateMul *= 1.5;
    if (player.overdriveTimer > 0) rateMul *= 1.85;

    this.cooldown = Math.max(0.055, stats.cooldown / rateMul);

    const count = stats.count;
    const spreadRad = Phaser.Math.DegToRad(stats.spreadDeg);

    for (let i = 0; i < count; i += 1) {
      const ratio = count === 1 ? 0 : i / (count - 1) - 0.5;
      const angle = -Math.PI / 2 + ratio * spreadRad;
      const vx = Math.cos(angle) * stats.speed;
      const vy = Math.sin(angle) * stats.speed;

      const proj = new Projectile(this.scene, player.x + ratio * 16, player.y - 26, stats.texture, {
        vx,
        vy,
        speed: stats.speed,
        damage: stats.damage * (player.stats.damageMul || 1),
        pierce: stats.pierce,
        splashRadius: stats.splashRadius,
        meteorBonus: stats.meteorBonus,
        homing: stats.homing
      });

      this.scene.playerBullets?.add(proj);
    }

    gameAudio.playLaser(stats.pitch);
  }
}
