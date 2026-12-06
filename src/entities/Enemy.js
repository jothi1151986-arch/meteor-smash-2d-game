import Phaser from 'phaser';
import { COLORS, DEPTH } from '../config/constants.js';
import { Projectile } from './Projectile.js';

export const ENEMY_TYPES = Object.freeze({
  scout: { texture: 'enemy_scout', hp: 38, speed: 155, fireRate: 2.1, score: 110, coins: 8 },
  interceptor: { texture: 'enemy_interceptor', hp: 58, speed: 190, fireRate: 1.5, score: 165, coins: 12 },
  bomber: { texture: 'enemy_bomber', hp: 105, speed: 105, fireRate: 2.4, score: 220, coins: 16 },
  sniper: { texture: 'enemy_sniper', hp: 70, speed: 120, fireRate: 1.85, score: 210, coins: 15 },
  carrier: { texture: 'enemy_carrier', hp: 170, speed: 78, fireRate: 2.6, score: 340, coins: 24 },
  stealth: { texture: 'enemy_stealth', hp: 75, speed: 175, fireRate: 1.7, score: 240, coins: 18 }
});

/**
 * Hostile alien spacecraft with distinct flight patterns and firing AI.
 */
export class Enemy extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, type = 'scout', phaseScale = 1) {
    const key = ENEMY_TYPES[type] ? type : 'scout';
    const spec = ENEMY_TYPES[key];
    super(scene, x, y, spec.texture);

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.enemyType = key;
    this.spec = spec;
    this.maxHp = Math.round(spec.hp * phaseScale);
    this.hp = this.maxHp;
    this.damage = 22;
    this.age = Math.random() * 4;
    this.fireTimer = 0.8 + Math.random() * spec.fireRate;
    this.baseX = x;

    this.setDepth(DEPTH.ENEMY);
    this.setCircle(22, 8, 8);
    this.setVelocityY(spec.speed);
  }

  tick(dt, player, frozen = false) {
    if (!this.active) return;
    const mul = frozen ? 0.2 : 1;
    this.age += dt * mul;

    // Movement AI by archetype
    if (this.enemyType === 'scout') {
      this.setVelocity(Math.sin(this.age * 3.2) * 140 * mul, this.spec.speed * mul);
    } else if (this.enemyType === 'interceptor' && player?.active) {
      const dx = Phaser.Math.Clamp(player.x - this.x, -160, 160);
      this.setVelocity(dx * 1.1 * mul, this.spec.speed * mul);
    } else if (this.enemyType === 'sniper') {
      const targetY = Math.min(this.y, 175);
      const vy = this.y < 175 ? this.spec.speed * mul : 18 * mul;
      const vx = Math.cos(this.age * 2.0) * 110 * mul;
      this.setVelocity(vx, vy);
      if (targetY < 0) this.y = 0;
    } else if (this.enemyType === 'stealth') {
      this.setAlpha(0.35 + 0.65 * Math.abs(Math.sin(this.age * 2.5)));
      this.setVelocity(Math.sin(this.age * 4) * 165 * mul, this.spec.speed * mul);
    } else {
      this.setVelocity(Math.sin(this.age * 1.8) * 70 * mul, this.spec.speed * mul);
    }

    if (!frozen && this.y > 40 && this.y < this.scene.scale.height * 0.72) {
      this.fireTimer -= dt;
      if (this.fireTimer <= 0) {
        this.fireTimer = this.spec.fireRate;
        this.#fireAtPlayer(player);
      }
    }

    if (this.y > this.scene.scale.height + 80) {
      this.destroy();
    }
  }

  #fireAtPlayer(player) {
    const bulletGroup = this.scene.enemyBullets;
    if (!bulletGroup) return;

    if (this.enemyType === 'bomber') {
      for (const angleDeg of [75, 90, 105]) {
        const rad = Phaser.Math.DegToRad(angleDeg);
        bulletGroup.add(
          new Projectile(this.scene, this.x, this.y + 20, 'proj_enemy', {
            isEnemy: true,
            vx: Math.cos(rad) * 230,
            vy: Math.sin(rad) * 230,
            damage: 16
          })
        );
      }
    } else if ((this.enemyType === 'sniper' || this.enemyType === 'interceptor') && player?.active) {
      const ang = Math.atan2(player.y - this.y, player.x - this.x);
      bulletGroup.add(
        new Projectile(this.scene, this.x, this.y + 18, 'proj_enemy', {
          isEnemy: true,
          vx: Math.cos(ang) * 310,
          vy: Math.sin(ang) * 310,
          damage: 15
        })
      );
    } else {
      bulletGroup.add(
        new Projectile(this.scene, this.x, this.y + 20, 'proj_enemy', {
          isEnemy: true,
          vx: 0,
          vy: 265,
          damage: 14
        })
      );
    }
  }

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
