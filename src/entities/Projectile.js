import Phaser from 'phaser';
import { DEPTH } from '../config/constants.js';

/**
 * Player & enemy projectile entity with optional homing, piercing, and splash AOE.
 */
export class Projectile extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, texture, options = {}) {
    super(scene, x, y, texture);
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.damage = Number(options.damage || 15);
    this.pierceLeft = Number(options.pierce || 0);
    this.splashRadius = Number(options.splashRadius || 0);
    this.meteorBonus = Number(options.meteorBonus || 1);
    this.homing = Boolean(options.homing);
    this.speed = Number(options.speed || 680);
    this.isEnemy = Boolean(options.isEnemy);
    this.hitIds = new Set();

    this.setDepth(DEPTH.PROJECTILE);
    if (options.tint) this.setTint(options.tint);
    if (options.scale) this.setScale(options.scale);

    const vx = options.vx ?? 0;
    const vy = options.vy ?? (this.isEnemy ? 280 : -this.speed);
    this.initVx = vx;
    this.initVy = vy;
    this.velocityApplied = false;
    this.setVelocity(vx, vy);
    this.setRotation(Math.atan2(vy, vx) + Math.PI / 2);
  }

  tick(dt, targets = []) {
    if (!this.active) return;

    if (!this.velocityApplied && this.body) {
      this.setVelocity(this.initVx, this.initVy);
      this.velocityApplied = true;
    }

    if (this.homing && !this.isEnemy && targets.length > 0) {
      let nearest = null;
      let bestDist = 420 * 420;
      for (const t of targets) {
        if (!t.active) continue;
        const d2 = (t.x - this.x) ** 2 + (t.y - this.y) ** 2;
        if (d2 < bestDist) {
          bestDist = d2;
          nearest = t;
        }
      }
      if (nearest) {
        const desiredAngle = Math.atan2(nearest.y - this.y, nearest.x - this.x);
        const curAngle = Math.atan2(this.body.velocity.y, this.body.velocity.x);
        const nextAngle = Phaser.Math.Angle.RotateTo(curAngle, desiredAngle, 6.5 * dt);
        this.setVelocity(Math.cos(nextAngle) * this.speed, Math.sin(nextAngle) * this.speed);
        this.setRotation(nextAngle + Math.PI / 2);
      }
    }

    const { width, height } = this.scene.scale;
    if (this.y < -60 || this.y > height + 60 || this.x < -60 || this.x > width + 60) {
      this.destroy();
    }
  }
}
