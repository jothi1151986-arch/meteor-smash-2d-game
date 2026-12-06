import Phaser from 'phaser';
import { DEPTH } from '../config/constants.js';

/**
 * Collectible Coin and Cosmic Gem drops with magnetic homing support.
 */
export class Collectible extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, kind = 'coin', value = 5) {
    const isGem = kind === 'gem';
    super(scene, x, y, isGem ? 'item_gem' : 'item_coin');

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.kind = isGem ? 'gem' : 'coin';
    this.value = value;
    this.initVx = (Math.random() - 0.5) * 70;
    this.initVy = 95 + Math.random() * 45;
    this.velocityApplied = false;
    this.setDepth(DEPTH.PICKUP);
    this.setCircle(14, 3, 3);
    this.setVelocity(this.initVx, this.initVy);
  }

  tick(dt, player) {
    if (!this.active) return;
    if (!this.velocityApplied && this.body) {
      this.setVelocity(this.initVx, this.initVy);
      this.velocityApplied = true;
    }

    if (player?.active) {
      const pullRadius = player.magnetTimer > 0 ? 420 : 120;
      const dist = Phaser.Math.Distance.Between(this.x, this.y, player.x, player.y);
      if (dist <= pullRadius) {
        const angle = Math.atan2(player.y - this.y, player.x - this.x);
        const speed = player.magnetTimer > 0 ? 520 : 320;
        this.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
      }
    }

    if (this.y > this.scene.scale.height + 40) {
      this.destroy();
    }
    void dt;
  }
}
