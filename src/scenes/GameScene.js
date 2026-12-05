import Phaser from 'phaser';
import { COLORS, DEPTH } from '../config/constants.js';
import { getPhaseById } from '../data/phases.js';
import { Player } from '../entities/Player.js';
import { storage } from '../systems/StorageSystem.js';
import { InputSystem } from '../systems/InputSystem.js';
import { SpawnSystem } from '../systems/SpawnSystem.js';
import { WeaponSystem } from '../systems/WeaponSystem.js';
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
    this.meteorGroup = this.physics.add.group();
    this.playerBullets = this.physics.add.group();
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

      const dmg = bullet.damage * (bullet.meteorBonus || 1);
      if (meteor.takeDamage(dmg)) {
        this.destroyMeteor(meteor, true);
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

    const targets = this.meteorGroup.getChildren();
    this.playerBullets.getChildren().forEach((b) => b.tick?.(dt, targets));
    this.spawnSystem?.update(dt, false);
    targets.forEach((m) => m.tick?.(dt, false));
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

  destroyMeteor(meteor, splitAllowed = true) {
    if (!meteor || !meteor.active) return;
    const { x, y, tier, meteorType } = meteor;
    meteor.destroy();
    gameAudio.playExplosion(tier * 0.5);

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
}
