import Phaser from 'phaser';
import { COLORS } from '../config/constants.js';

/**
 * BootScene initializes renderer defaults and hands off to PreloadScene.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  create() {
    this.cameras.main.setBackgroundColor(COLORS.voidHex);
    const canvas = this.game?.canvas;
    if (canvas) {
      canvas.setAttribute('tabindex', '0');
      canvas.style.outline = 'none';
      canvas.addEventListener('pointerdown', () => {
        try {
          canvas.focus({ preventScroll: true });
        } catch {
          canvas.focus();
        }
      });
    }
    this.scene.start('PreloadScene');
  }
}
