import Phaser from 'phaser';
import { COLORS, DEPTH } from '../config/constants.js';
import { Projectile } from './Projectile.js';

/**
 * Multi-phase Boss encounter entity with sweeping attack patterns and HUD bar.
 */
export class Boss extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, bossSpec) {
    const { width } = scene.scale;
    const textureKey = scene.textures.exists(bossSpec.texture) ? bossSpec.texture : 'boss_asteroid_king';
    super(scene, width / 2, -100, textureKey);

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.bossSpec = bossSpec;
    this.maxHp = bossSpec.hp || 1400;
    this.hp = this.maxHp;
    this.pattern = bossSpec.pattern || 'meteor_barrage';
    this.age = 0;
    this.entered = false;
    this.attackTimer = 1.6;
    this.spiralAngle = 0;

    this.setDepth(DEPTH.BOSS);
    this.setCircle(60, 20, 12);

    // Boss HP Bar
    this.hpBg = scene.add.rectangle(width / 2, 114, 420, 14, 0x0f172a, 0.92).setStrokeStyle(2, COLORS.crimsonHex, 0.85).setDepth(DEPTH.HUD);
    this.hpFill = scene.add.rectangle(width / 2 - 208, 114, 416, 10, COLORS.crimsonHex, 0.95).setOrigin(0, 0.5).setDepth(DEPTH.HUD + 1);
    this.hpLabel = scene.add
      .text(width / 2, 98, `BOSS: ${bossSpec.name}`, {
        fontFamily: 'Orbitron, Segoe UI, sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: COLORS.crimsonCss
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.HUD);
  }

  tick(dt, player, frozen = false) {
    if (!this.active) return;
    const mul = frozen ? 0.25 : 1;
    this.age += dt * mul;

    const { width } = this.scene.scale;
    if (!this.entered) {
      this.y += 120 * dt;
      if (this.y >= 132) {
        this.y = 132;
        this.entered = true;
      }
      return;
    }

    const enraged = this.hp <= this.maxHp * 0.5;
    const moveSpeed = enraged ? 1.55 : 1.0;
    this.x = width / 2 + Math.sin(this.age * 1.15 * moveSpeed) * (width * 0.3);
    this.y = 132 + Math.cos(this.age * 1.9) * 24;

    if (!frozen) {
      this.attackTimer -= dt;
      if (this.attackTimer <= 0) {
        this.attackTimer = enraged ? 1.05 : 1.55;
        this.#performAttack(player, enraged);
      }
    }

    const ratio = Math.max(0, this.hp / Math.max(1, this.maxHp));
    this.hpFill.width = 416 * ratio;
    if (enraged) {
      this.hpFill.setFillStyle(COLORS.amberHex);
      this.hpLabel.setText(`BOSS: ${this.bossSpec.name} [ENRAGED]`);
    }
  }

  #performAttack(player, enraged) {
    const bulletGroup = this.scene.enemyBullets;
    if (!bulletGroup) return;

    const count = enraged ? 9 : 6;
    if (this.pattern === 'void_spiral' || this.pattern === 'omega_cataclysm') {
      this.spiralAngle += 0.45;
      for (let i = 0; i < count; i += 1) {
        const ang = this.spiralAngle + (i / count) * Math.PI * 2;
        bulletGroup.add(
          new Projectile(this.scene, this.x, this.y + 20, 'proj_enemy', {
            isEnemy: true,
            vx: Math.cos(ang) * 240,
            vy: Math.sin(ang) * 240,
            damage: 18
          })
        );
      }
    } else if (this.pattern === 'imperial_fleet') {
      if (Math.random() < 0.45) {
        this.scene.spawnSystem?.spawnEnemy('interceptor');
      }
      for (let i = 0; i < 5; i += 1) {
        const spread = (i - 2) * 0.24;
        const base = player?.active ? Math.atan2(player.y - this.y, player.x - this.x) : Math.PI / 2;
        bulletGroup.add(
          new Projectile(this.scene, this.x, this.y + 32, 'proj_enemy', {
            isEnemy: true,
            vx: Math.cos(base + spread) * 290,
            vy: Math.sin(base + spread) * 290,
            damage: 17
          })
        );
      }
    } else {
      // Meteor barrage
      for (let i = 0; i < 5; i += 1) {
        const ang = Math.PI * 0.28 + (i / 4) * Math.PI * 0.44;
        bulletGroup.add(
          new Projectile(this.scene, this.x, this.y + 34, 'proj_enemy', {
            isEnemy: true,
            vx: Math.cos(ang) * 265,
            vy: Math.sin(ang) * 265,
            damage: 16
          })
        );
      }
      if (enraged) {
        this.scene.spawnSystem?.spawnMeteor({ x: this.x, y: this.y + 40, tier: 2, vy: 220 });
      }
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

  destroy(fromScene) {
    this.hpBg?.destroy();
    this.hpFill?.destroy();
    this.hpLabel?.destroy();
    super.destroy(fromScene);
  }
}
