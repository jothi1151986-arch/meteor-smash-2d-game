import Phaser from 'phaser';
import { COLORS, DEPTH } from '../config/constants.js';

export const METEOR_TYPES = Object.freeze({
  stone: { texture: 'meteor_stone', hpMul: 1.0, speedMul: 1.0, score: 40, coins: 4, isRare: false, trait: 'Standard' },
  iron: { texture: 'meteor_iron', hpMul: 1.5, speedMul: 0.9, score: 65, coins: 7, isRare: false, trait: 'Splits into Stone Cores' },
  crystal: { texture: 'meteor_crystal', hpMul: 1.35, speedMul: 1.1, score: 85, coins: 10, isRare: false, trait: '3-Way Crystal Fracture' },
  burning: { texture: 'meteor_burning', hpMul: 1.25, speedMul: 1.25, score: 95, coins: 9, isRare: false, trait: 'Explosive Ember Blast' },
  frozen: { texture: 'meteor_frozen', hpMul: 1.3, speedMul: 0.95, score: 90, coins: 9, isRare: false, trait: 'Cryo Shatter Chill' },
  rare: { texture: 'meteor_rare', hpMul: 1.8, speedMul: 1.3, score: 220, coins: 25, isRare: true, trait: 'Guaranteed Gem & Power-Up' }
});

/**
 * Meteoroid obstacle entity supporting 6 elemental types and 3 split tiers.
 */
export class Meteor extends Phaser.Physics.Arcade.Sprite {
  /**
   * @param {Phaser.Scene} scene
   * @param {number} x
   * @param {number} y
   * @param {object} [options]
   */
  constructor(scene, x, y, options = {}) {
    const typeKey = METEOR_TYPES[options.type] ? options.type : 'stone';
    const spec = METEOR_TYPES[typeKey];
    const tier = Math.max(1, Math.min(3, Number(options.tier || 2)));
    const phaseScale = Number(options.phaseScale || 1);

    super(scene, x, y, spec.texture);
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.meteorType = typeKey;
    this.spec = spec;
    this.tier = tier;

    const scale = tier === 3 ? 1.22 : tier === 2 ? 0.88 : 0.56;
    this.setScale(scale);
    this.setDepth(DEPTH.HAZARD);
    this.setCircle(30, 10, 10);

    const baseHp = tier === 3 ? 55 : tier === 2 ? 28 : 14;
    this.maxHp = Math.round(baseHp * spec.hpMul * phaseScale);
    this.hp = this.maxHp;
    this.damage = tier === 3 ? 28 : tier === 2 ? 18 : 11;
    this.spinSpeed = (Math.random() - 0.5) * 140;

    const speed = (110 + Math.random() * 115) * spec.speedMul * (tier === 1 ? 1.2 : 1);
    const vx = options.vx !== undefined ? options.vx : (Math.random() - 0.5) * 90;
    const vy = options.vy !== undefined ? options.vy : speed;
    this.initVx = vx;
    this.initVy = vy;
    this.velocityApplied = false;
    this.setVelocity(vx, vy);
  }

  /**
   * Updates spin and time-freeze slowdown.
   * @param {number} dt
   * @param {boolean} frozen
   */
  tick(dt, frozen = false) {
    if (!this.active) return;
    if (!this.velocityApplied && this.body) {
      this.setVelocity(this.initVx, this.initVy);
      this.velocityApplied = true;
    }
    const mul = frozen ? 0.2 : 1;
    this.angle += this.spinSpeed * mul * dt;
    if (this.y > this.scene.scale.height + 90 || this.x < -120 || this.x > this.scene.scale.width + 120) {
      this.destroy();
    }
  }

  /**
   * Applies damage and flashes white briefly; returns true if destroyed.
   * @param {number} amount
   * @returns {boolean}
   */
  takeDamage(amount) {
    this.hp -= amount;
    this.setTint(COLORS.whiteHex);
    if (Phaser.TintModes?.FILL !== undefined && typeof this.setTintMode === 'function') {
      this.setTintMode(Phaser.TintModes.FILL);
    }
    this.scene.time.delayedCall(55, () => {
      if (this.active) this.clearTint();
    });
    return this.hp <= 0;
  }
}
