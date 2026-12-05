import Phaser from 'phaser';
import { createGameConfig } from './config/gameConfig.js';
import { BootScene } from './scenes/BootScene.js';

/**
 * Launches the METEOR SMASH Phaser 3 runtime.
 */
export function launchGame() {
  const config = createGameConfig([BootScene]);
  return new Phaser.Game(config);
}

if (typeof window !== 'undefined') {
  window.addEventListener('DOMContentLoaded', () => {
    launchGame();
  });
}
