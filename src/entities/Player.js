import Phaser from 'phaser';
import { COLORS, DEPTH } from '../config/constants.js';
import { getShipById, getShipEffectiveStats } from '../data/ships.js';

/**
 * Player spacecraft entity backed by Phaser Arcade Physics.
 */
export class Player extends Phaser.Physics.Arcade.Sprite {
  /**
   * @param {Phaser.Scene} scene
   * @param {number} x
   * @param {number} y
   * @param {object} saveState
   */
  constructor(scene, x, y, saveState) {
    const shipDef = getShipById(saveState.selectedShipId);
    const effective = getShipEffectiveStats(shipDef.id, saveState);
    const textureKey = scene.textures.exists(shipDef.texture) ? shipDef.texture : 'ship_nova_interceptor';

    super(scene, x, y, textureKey);
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.shipDef = shipDef;
    this.stats = effective;
    this.hp = effective.maxHp;
    this.maxHp = effective.maxHp;
    this.shield = effective.maxShield;
    this.maxShield = effective.maxShield;
    this.speed = effective.speed;
    this.lives = 3;
    this.maxLives = 3;

    this.invulnTimer = 0;
    this.shieldRegenDelay = 0;
    this.overdriveTimer = 0;
    this.rapidFireTimer = 0;
    this.magnetTimer = 0;
    this.aegisTimer = 0;
    this.specialCooldown = 0;
    this.animTime = 0;
    this.thrusterTimer = 0;

    this.setDepth(DEPTH.PLAYER);
    this.setCircle(22, 14, 14);
    this.setCollideWorldBounds(true);

    // Subtle energy shield ring graphic around ship
    this.shieldRing = scene.add
      .circle(x, y, 40, COLORS.cyanHex, 0.08)
      .setStrokeStyle(2, COLORS.cyanHex, 0.7)
      .setDepth(DEPTH.PLAYER + 1);
  }

  /**
   * Applies directional input vector [-1..1] with smooth acceleration & banking tilt.
   * @param {number} dirX
   * @param {number} dirY
   * @param {number} dt
   */
  updateMovement(dirX, dirY, dt) {
    this.animTime += dt;
    const mag = Math.hypot(dirX, dirY);
    const nx = mag > 1 ? dirX / mag : dirX;
    const ny = mag > 1 ? dirY / mag : dirY;

    const targetVx = nx * this.speed;
    const targetVy = ny * this.speed;
    const smooth = 1 - Math.exp(-14 * dt);

    const nextVx = Phaser.Math.Linear(this.body.velocity.x, targetVx, smooth);
    const nextVy = Phaser.Math.Linear(this.body.velocity.y, targetVy, smooth);
    this.setVelocity(nextVx, nextVy);

    // Banking tilt & scale foreshortening
    const bankRatio = Phaser.Math.Clamp(nextVx / Math.max(1, this.speed), -1, 1);
    this.setRotation(bankRatio * 0.24);
    this.setScale(1 - Math.abs(bankRatio) * 0.16, 1);

    // Timers
    if (this.invulnTimer > 0) {
      this.invulnTimer -= dt;
      this.setAlpha(Math.sin(this.animTime * 35) > 0 ? 1 : 0.45);
    } else {
      this.setAlpha(1);
    }

    if (this.overdriveTimer > 0) this.overdriveTimer -= dt;
    if (this.rapidFireTimer > 0) this.rapidFireTimer -= dt;
    if (this.magnetTimer > 0) this.magnetTimer -= dt;
    if (this.aegisTimer > 0) this.aegisTimer -= dt;
    if (this.specialCooldown > 0) this.specialCooldown = Math.max(0, this.specialCooldown - dt);

    if (this.shieldRegenDelay > 0) {
      this.shieldRegenDelay -= dt;
    } else if (this.shield < this.maxShield) {
      this.shield = Math.min(this.maxShield, this.shield + 4.5 * dt);
    }

    // Keep shield aura centered
    if (this.shieldRing) {
      this.shieldRing.setPosition(this.x, this.y);
      const shieldRatio = this.maxShield > 0 ? this.shield / this.maxShield : 0;
      const isAegis = this.aegisTimer > 0;
      this.shieldRing.setVisible(shieldRatio > 0.02 || isAegis);
      this.shieldRing.setStrokeStyle(isAegis ? 3.5 : 2, isAegis ? COLORS.emeraldHex : COLORS.cyanHex, isAegis ? 0.95 : 0.25 + shieldRatio * 0.55);
      this.shieldRing.setScale(isAegis ? 1.15 : 1 + Math.sin(this.animTime * 4) * 0.03);
    }

    // Thruster exhaust particles
    this.thrusterTimer -= dt;
    if (this.thrusterTimer <= 0) {
      this.thrusterTimer = 0.03;
      const thrust = this.scene.add
        .image(this.x + (Math.random() - 0.5) * 14, this.y + 28, 'particle_glow')
        .setScale(0.35 + Math.random() * 0.25)
        .setTint(this.overdriveTimer > 0 ? COLORS.amberHex : COLORS.cyanHex)
        .setAlpha(0.75)
        .setDepth(DEPTH.TRAIL);
      this.scene.tweens.add({
        targets: thrust,
        y: thrust.y + 28,
        alpha: 0,
        scale: 0.05,
        duration: 210,
        onComplete: () => thrust.destroy()
      });
    }
  }

  /**
   * Restores hull, shield, and grants temporary respawn invulnerability after losing a life.
   * @param {number} x
   * @param {number} y
   */
  respawn(x, y) {
    this.setPosition(x, y);
    this.setVelocity(0, 0);
    this.hp = this.maxHp;
    this.shield = this.maxShield;
    this.invulnTimer = 2.4;
    this.shieldRegenDelay = 0;
  }

  destroy(fromScene) {
    this.shieldRing?.destroy();
    super.destroy(fromScene);
  }
}
