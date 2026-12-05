import Phaser from 'phaser';
import { COLORS, GAME_INFO } from '../config/constants.js';
import { generateAllTextures } from '../systems/TextureFactory.js';

/**
 * Animated loading screen that builds procedural game textures and transitions to MenuScene.
 */
export class PreloadScene extends Phaser.Scene {
  constructor() {
    super({ key: 'PreloadScene' });
  }

  create() {
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor(COLORS.voidHex);

    // Subtle orbital rings
    const ringOuter = this.add.circle(width / 2, height * 0.4, 108, COLORS.cyanHex, 0).setStrokeStyle(2, COLORS.cyanHex, 0.45);
    const ringInner = this.add.circle(width / 2, height * 0.4, 78, COLORS.purpleHex, 0).setStrokeStyle(2, COLORS.purpleHex, 0.55);

    this.tweens.add({
      targets: ringOuter,
      scale: 1.12,
      alpha: 0.75,
      duration: 900,
      yoyo: true,
      repeat: -1
    });
    this.tweens.add({
      targets: ringInner,
      scale: 0.9,
      duration: 700,
      yoyo: true,
      repeat: -1
    });

    this.add
      .text(width / 2, height * 0.36, GAME_INFO.title, {
        fontFamily: 'Orbitron, Segoe UI, sans-serif',
        fontSize: '52px',
        fontStyle: 'bold',
        color: COLORS.cyanCss
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2, height * 0.44, GAME_INFO.tagline, {
        fontFamily: 'Consolas, monospace',
        fontSize: '14px',
        color: COLORS.purpleCss
      })
      .setOrigin(0.5);

    const barWidth = 460;
    const barHeight = 16;
    const barX = width / 2 - barWidth / 2;
    const barY = height * 0.62;

    this.add.rectangle(width / 2, barY, barWidth + 6, barHeight + 6, 0x070e26, 0.95).setStrokeStyle(1.5, COLORS.cyanHex, 0.8);
    const fill = this.add.rectangle(barX, barY, 4, barHeight, COLORS.cyanHex, 0.95).setOrigin(0, 0.5);
    const statusText = this.add
      .text(width / 2, barY + 34, 'SYNTHESIZING SPACECRAFT & GALAXY ASSETS...', {
        fontFamily: 'Consolas, monospace',
        fontSize: '13px',
        color: COLORS.textSecondary
      })
      .setOrigin(0.5);

    generateAllTextures(this);

    const steps = [
      { pct: 0.3, label: 'CALIBRATING HYPER-DRIVE PHYSICS...' },
      { pct: 0.65, label: 'CHARGING 10 WEAPON CORES...' },
      { pct: 1.0, label: 'SYSTEMS ONLINE — LAUNCHING COMMAND DECK' }
    ];

    let idx = 0;
    this.time.addEvent({
      delay: 160,
      repeat: steps.length - 1,
      callback: () => {
        const step = steps[idx];
        idx += 1;
        statusText.setText(step.label);
        this.tweens.add({
          targets: fill,
          width: barWidth * step.pct,
          duration: 140,
          onComplete: () => {
            if (step.pct >= 1) {
              this.time.delayedCall(120, () => {
                if (this.scene.get('MenuScene')) {
                  this.scene.start('MenuScene');
                }
              });
            }
          }
        });
      }
    });
  }
}
