import Phaser from 'phaser';

/**
 * Initial BootScene responsible for stage initialization before PreloadScene.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  create() {
    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor('#03050e');
    this.add
      .text(width / 2, height / 2, 'METEOR SMASH // PHASER 3 ONLINE', {
        fontFamily: 'Orbitron, Segoe UI, sans-serif',
        fontSize: '24px',
        color: '#00f5ff'
      })
      .setOrigin(0.5);
  }
}
