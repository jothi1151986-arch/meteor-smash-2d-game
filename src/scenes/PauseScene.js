import Phaser from 'phaser';
import { COLORS, DEPTH } from '../config/constants.js';
import { gameAudio } from './MenuScene.js';
import { createNeonButton, createPanelCard } from '../ui/NeonUI.js';

/**
 * Pause overlay scene launched in parallel over GameScene.
 */
export class PauseScene extends Phaser.Scene {
  constructor() {
    super({ key: 'PauseScene' });
  }

  create() {
    const { width, height } = this.scale;
    this.add.rectangle(width / 2, height / 2, width, height, 0x02040c, 0.72).setDepth(DEPTH.OVERLAY - 2);
    createPanelCard(this, width / 2, height / 2, 460, 320, COLORS.cyanHex).setDepth(DEPTH.OVERLAY - 1);

    this.add
      .text(width / 2, height / 2 - 102, 'MISSION PAUSED', {
        fontFamily: 'Orbitron, Segoe UI, sans-serif',
        fontSize: '30px',
        fontStyle: 'bold',
        color: COLORS.cyanCss
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.OVERLAY);

    let resuming = false;
    const resume = () => {
      if (resuming) return;
      resuming = true;
      this.scene.stop();
      this.scene.resume('GameScene');
      const canvas = this.game?.canvas;
      if (canvas && typeof canvas.focus === 'function') {
        try {
          canvas.focus({ preventScroll: true });
        } catch {
          canvas.focus();
        }
      }
    };

    createNeonButton(this, width / 2, height / 2 - 20, 'RESUME MISSION', resume, {
      width: 280,
      height: 50,
      accentHex: COLORS.emeraldHex,
      audio: gameAudio
    }).setDepth(DEPTH.OVERLAY);

    createNeonButton(
      this,
      width / 2,
      height / 2 + 46,
      'RESTART PHASE',
      () => {
        const gs = this.scene.get('GameScene');
        this.scene.stop();
        this.scene.stop('GameScene');
        this.scene.start('GameScene', { mode: gs.mode, phaseId: gs.phaseId });
      },
      { width: 280, height: 48, accentHex: COLORS.amberHex, audio: gameAudio }
    ).setDepth(DEPTH.OVERLAY);

    createNeonButton(
      this,
      width / 2,
      height / 2 + 112,
      'EXIT TO MENU',
      () => {
        this.scene.stop();
        this.scene.stop('GameScene');
        gameAudio.startMusic('menu');
        this.scene.start('MenuScene');
      },
      { width: 280, height: 48, accentHex: COLORS.purpleHex, audio: gameAudio }
    ).setDepth(DEPTH.OVERLAY);

    this.time.delayedCall(120, () => {
      if (!this.scene.isActive()) return;
      this.input.keyboard.on('keydown-ESC', (event) => {
        if (!event.repeat) resume();
      });
      this.input.keyboard.on('keydown-P', (event) => {
        if (!event.repeat) resume();
      });
    });
  }
}
