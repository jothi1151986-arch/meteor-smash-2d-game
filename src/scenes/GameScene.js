import Phaser from 'phaser';
import { COLORS, DEPTH } from '../config/constants.js';
import { getPhaseById } from '../data/phases.js';
import { Player } from '../entities/Player.js';
import { storage } from '../systems/StorageSystem.js';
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

    // Basic Stage 3 Commit 11 keyboard bindings (expanded in InputSystem next commit)
    this.cursors = this.input.keyboard.createCursorKeys();
    this.wasd = this.input.keyboard.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.W,
      down: Phaser.Input.Keyboard.KeyCodes.S,
      left: Phaser.Input.Keyboard.KeyCodes.A,
      right: Phaser.Input.Keyboard.KeyCodes.D,
      esc: Phaser.Input.Keyboard.KeyCodes.ESC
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
    if (Phaser.Input.Keyboard.JustDown(this.wasd.esc)) {
      gameAudio.startMusic('menu');
      this.scene.start('MenuScene');
      return;
    }

    this.updateBackdrop?.(dt, 1.35);

    if (this.player) {
      let dx = 0;
      let dy = 0;
      if (this.cursors.left.isDown || this.wasd.left.isDown) dx -= 1;
      if (this.cursors.right.isDown || this.wasd.right.isDown) dx += 1;
      if (this.cursors.up.isDown || this.wasd.up.isDown) dy -= 1;
      if (this.cursors.down.isDown || this.wasd.down.isDown) dy += 1;
      this.player.updateMovement(dx, dy, dt);
    }
  }
}
