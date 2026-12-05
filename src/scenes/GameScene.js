import Phaser from 'phaser';
import { COLORS, DEPTH } from '../config/constants.js';
import { getPhaseById } from '../data/phases.js';
import { Player } from '../entities/Player.js';
import { storage } from '../systems/StorageSystem.js';
import { InputSystem } from '../systems/InputSystem.js';
import { SpawnSystem } from '../systems/SpawnSystem.js';
import { WeaponSystem } from '../systems/WeaponSystem.js';
import { VFXSystem } from '../systems/VFXSystem.js';
import { gameAudio } from './MenuScene.js';
import { createSpaceBackdrop } from '../ui/NeonUI.js';

/**
 * Core playable GameScene hosting player flight, combat waves, bosses, and HUD.
 */
export class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameScene' });
    this.mode = 'campaign';
    this.phaseId = 1;
    this.phaseData = null;
    this.player = null;
    this.cursors = null;
    this.wasd = null;
    this.updateBackdrop = null;
    this.isPaused = false;
  }

  init(data = {}) {
    this.mode = data.mode || 'campaign';
    this.phaseId = Number(data.phaseId || 1);
    this.phaseData = getPhaseById(this.phaseId);
    this.isPaused = false;
  }

  create() {
    const { width, height } = this.scale;
    const state = storage.getState();

    this.physics.world.setBounds(24, 58, width - 48, height - 86);
    this.updateBackdrop = createSpaceBackdrop(this, {
      bgHex: this.phaseData.bgHex,
      nebulaA: this.phaseData.nebulaA,
      nebulaB: this.phaseData.nebulaB,
      speedMul: 1.6
    });

    this.player = new Player(this, width / 2, height * 0.82, state);
    this.inputSystem = new InputSystem(this, state.settings);
    this.vfx = new VFXSystem(this, state.settings.graphicsQuality);
    this.meteorGroup = this.physics.add.group();
    this.enemyGroup = this.physics.add.group();
    this.playerBullets = this.physics.add.group();
    this.enemyBullets = this.physics.add.group();
    this.weaponSystem = new WeaponSystem(this, state);
    this.spawnSystem = new SpawnSystem(this, this.phaseData, this.mode);

    this.weaponText = this.add
      .text(24, height - 28, '', {
        fontFamily: 'Consolas, monospace',
        fontSize: '14px',
        fontStyle: 'bold',
        color: COLORS.emeraldCss
      })
      .setInteractive({ useHandCursor: true })
      .setDepth(DEPTH.HUD);
    this.weaponText.on('pointerdown', () => {
      this.weaponSystem.cycle(1);
      this.refreshWeaponHud();
    });
    this.refreshWeaponHud();

    this.physics.add.overlap(this.playerBullets, this.meteorGroup, (bullet, meteor) => {
      if (!bullet.active || !meteor.active) return;
      if (bullet.hitIds?.has(meteor)) return;
      bullet.hitIds?.add(meteor);

      const dmg = Math.round(bullet.damage * (bullet.meteorBonus || 1));
      this.vfx?.spawnHitSpark(bullet.x, bullet.y, COLORS.cyanHex);
      this.spawnFloatingText(meteor.x, meteor.y - 16, `-${dmg}`, COLORS.cyanCss);
      if (meteor.takeDamage(dmg)) {
        this.destroyMeteor(meteor, true);
      }

      if (bullet.splashRadius > 0) {
        this.applySplashDamage(bullet.x, bullet.y, bullet.splashRadius, Math.round(dmg * 0.65), meteor);
      }

      if (bullet.pierceLeft > 0) {
        bullet.pierceLeft -= 1;
      } else {
        bullet.destroy();
      }
    });

    this.physics.add.overlap(this.player, this.meteorGroup, (_player, meteor) => {
      if (!meteor.active || this.player.invulnTimer > 0 || this.player.aegisTimer > 0) {
        return;
      }
      this.applyPlayerDamage(meteor.damage || 18);
      this.destroyMeteor(meteor, false);
    });

    this.physics.add.overlap(this.player, this.enemyGroup, (_player, enemy) => {
      if (!enemy.active || this.player.invulnTimer > 0 || this.player.aegisTimer > 0) return;
      this.applyPlayerDamage(enemy.damage || 22);
      this.destroyEnemy(enemy);
    });

    this.physics.add.overlap(this.player, this.enemyBullets, (_player, bullet) => {
      if (!bullet.active) return;
      this.applyPlayerDamage(bullet.damage || 14);
      bullet.destroy();
    });

    this.physics.add.overlap(this.playerBullets, this.enemyGroup, (bullet, enemy) => {
      if (!bullet.active || !enemy.active) return;
      if (bullet.hitIds?.has(enemy)) return;
      bullet.hitIds?.add(enemy);
      const dmg = Math.round(bullet.damage);
      this.vfx?.spawnHitSpark(bullet.x, bullet.y, COLORS.purpleHex);
      this.spawnFloatingText(enemy.x, enemy.y - 18, `-${dmg}`, COLORS.amberCss);
      if (enemy.takeDamage(dmg)) {
        this.destroyEnemy(enemy);
      }
      if (bullet.pierceLeft > 0) bullet.pierceLeft -= 1;
      else bullet.destroy();
    });

    const modeTitle =
      this.mode === 'endless'
        ? 'ENDLESS SURVIVAL'
        : `PHASE ${this.phaseData.id}: ${this.phaseData.name.toUpperCase()}`;

    this.add
      .text(24, 20, modeTitle, {
        fontFamily: 'Orbitron, Segoe UI, sans-serif',
        fontSize: '16px',
        fontStyle: 'bold',
        color: COLORS.cyanCss
      })
      .setDepth(DEPTH.HUD);

    const exitHint = this.add
      .text(width - 24, 20, '[ESC] MENU', {
        fontFamily: 'Consolas, monospace',
        fontSize: '14px',
        color: COLORS.amberCss
      })
      .setOrigin(1, 0)
      .setInteractive({ useHandCursor: true })
      .setDepth(DEPTH.HUD);

    exitHint.on('pointerdown', () => {
      gameAudio.startMusic('menu');
      this.scene.start('MenuScene');
    });

    if (!gameAudio.muted) {
      gameAudio.startMusic('combat');
    }
  }

  update(_time, delta) {
    const dt = Math.min(delta / 1000, 0.05);
    const input = this.inputSystem.readFrameInput(this.player);

    if (input.pauseTriggered) {
      gameAudio.startMusic('menu');
      this.scene.start('MenuScene');
      return;
    }

    this.updateBackdrop?.(dt, 1.35);

    if (this.player) {
      this.player.updateMovement(input.moveX, input.moveY, dt);
      if (input.weaponCycle !== 0) {
        this.weaponSystem.cycle(input.weaponCycle);
        this.refreshWeaponHud();
      } else if (input.weaponSlot >= 0) {
        if (this.weaponSystem.selectSlot(input.weaponSlot)) {
          this.refreshWeaponHud();
        }
      }
      this.weaponSystem.update(dt, this.player, input.firing);
    }

    const targets = [...this.meteorGroup.getChildren(), ...this.enemyGroup.getChildren()];
    this.playerBullets.getChildren().forEach((b) => b.tick?.(dt, targets));
    this.enemyBullets.getChildren().forEach((b) => b.tick?.(dt, []));
    this.spawnSystem?.update(dt, false);
    this.meteorGroup.getChildren().forEach((m) => m.tick?.(dt, false));
    this.enemyGroup.getChildren().forEach((e) => e.tick?.(dt, this.player, false));
  }

  refreshWeaponHud() {
    if (!this.weaponText || !this.weaponSystem) return;
    const w = this.weaponSystem.getActiveWeaponStats();
    this.weaponText.setText(`WEAPON [Q/E]: ${w.name.toUpperCase()} LV.${w.level}`);
  }

  applyPlayerDamage(amount) {
    if (!this.player || this.player.invulnTimer > 0 || this.player.aegisTimer > 0) return;
    let remaining = amount;
    if (this.player.shield > 0) {
      const absorbed = Math.min(this.player.shield, remaining);
      this.player.shield -= absorbed;
      remaining -= absorbed;
    }
    this.player.hp = Math.max(0, this.player.hp - remaining);
    this.player.invulnTimer = 0.85;
    this.player.shieldRegenDelay = 3.5;
    gameAudio.playDamage();
    if (storage.getState().settings.screenShake) {
      this.cameras.main.shake(150, 0.008);
    }
  }

  spawnFloatingText(x, y, label, color = COLORS.textPrimary) {
    const txt = this.add
      .text(x, y, label, {
        fontFamily: 'Consolas, monospace',
        fontSize: '14px',
        fontStyle: 'bold',
        color
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.VFX + 2);
    this.tweens.add({
      targets: txt,
      y: y - 34,
      alpha: 0,
      duration: 520,
      onComplete: () => txt.destroy()
    });
  }

  applySplashDamage(cx, cy, radius, damage, ignoreTarget = null) {
    const ring = this.add
      .circle(cx, cy, 10, COLORS.amberHex, 0.25)
      .setStrokeStyle(2.5, COLORS.amberHex, 0.9)
      .setDepth(DEPTH.VFX);
    this.tweens.add({
      targets: ring,
      radius,
      alpha: 0,
      duration: 240,
      onComplete: () => ring.destroy()
    });

    this.meteorGroup.getChildren().forEach((m) => {
      if (!m.active || m === ignoreTarget) return;
      if (Phaser.Math.Distance.Between(cx, cy, m.x, m.y) <= radius) {
        if (m.takeDamage(damage)) {
          this.destroyMeteor(m, true);
        }
      }
    });
  }

  destroyMeteor(meteor, splitAllowed = true) {
    if (!meteor || !meteor.active) return;
    const { x, y, tier, meteorType, spec } = meteor;
    meteor.destroy();
    const colorMap = {
      burning: COLORS.amberHex,
      frozen: 0x7dd3fc,
      crystal: COLORS.purpleHex,
      rare: 0xffd700
    };
    this.vfx?.spawnExplosion(x, y, {
      color: colorMap[meteorType] ?? COLORS.cyanHex,
      secondary: COLORS.purpleHex,
      scale: tier * 0.45 + 0.35,
      count: 10 + tier * 4
    });
    gameAudio.playExplosion(tier * 0.5);
    if (storage.getState().settings.screenShake && tier >= 2) {
      this.cameras.main.shake(90, tier === 3 ? 0.006 : 0.003);
    }
    this.spawnFloatingText(x, y, `+${spec.score}`, spec.isRare ? COLORS.amberCss : COLORS.emeraldCss);

      if (splitAllowed && tier > 1) {
      for (const side of [-1, 1]) {
        this.spawnSystem.spawnMeteor({
          x: x + side * 14,
          y,
          type: meteorType,
          tier: tier - 1,
          vx: side * (85 + Math.random() * 55),
          vy: 145 + Math.random() * 65
        });
      }
    }
  }

  destroyEnemy(enemy) {
    if (!enemy || !enemy.active) return;
    const { x, y, spec } = enemy;
    enemy.destroy();
    this.vfx?.spawnExplosion(x, y, { color: COLORS.crimsonHex, secondary: COLORS.amberHex, scale: 1.05, count: 16 });
    gameAudio.playExplosion(0.95);
    this.spawnFloatingText(x, y, `+${spec.score}`, COLORS.amberCss);
  }
}
