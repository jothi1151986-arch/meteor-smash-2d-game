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
    this.scene.start('PreloadScene');
  }
}
