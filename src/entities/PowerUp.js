import Phaser from 'phaser';
import { DEPTH } from '../config/constants.js';

export const POWERUP_TYPES = Object.freeze({
  shield: { texture: 'pu_shield', label: 'ENERGY SHIELD +50' },
  rapid: { texture: 'pu_rapid', label: 'RAPID FIRE 7s' },
  overdrive: { texture: 'pu_overdrive', label: 'OVERDRIVE 6s' },
  freeze: { texture: 'pu_freeze', label: 'TIME FREEZE 5s' },
  magnet: { texture: 'pu_magnet', label: 'MAGNET FIELD 9s' },
  repair: { texture: 'pu_repair', label: 'HULL REPAIR +35' }
});

const POWERUP_KEYS = Object.keys(POWERUP_TYPES);

/**
 * Collectible power-up capsule entity.
 */
export class PowerUp extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, type = null) {
    const key = type && POWERUP_TYPES[type] ? type : POWERUP_KEYS[Math.floor(Math.random() * POWERUP_KEYS.length)];
    const spec = POWERUP_TYPES[key];
    super(scene, x, y, spec.texture);

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.powerType = key;
    this.spec = spec;
    this.velocityApplied = false;
    this.setDepth(DEPTH.PICKUP);
    this.setVelocityY(105);
    this.setCircle(15, 2, 2);
  }

  tick(dt) {
    if (!this.active) return;
    if (!this.velocityApplied && this.body) {
      this.setVelocityY(105);
      this.velocityApplied = true;
    }
    this.angle = Math.sin(this.scene.time.now * 0.005) * 10;
    if (this.y > this.scene.scale.height + 40) {
      this.destroy();
    }
    void dt;
  }
}
