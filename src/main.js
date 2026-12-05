import Phaser from 'phaser';
import { createGameConfig } from './config/gameConfig.js';
import { BootScene } from './scenes/BootScene.js';
import { PreloadScene } from './scenes/PreloadScene.js';
import { MenuScene } from './scenes/MenuScene.js';

export function launchGame() {
  const scenes = [BootScene, PreloadScene, MenuScene];
  return new Phaser.Game(createGameConfig(scenes));
}

if (typeof window !== 'undefined') {
  window.addEventListener('DOMContentLoaded', () => {
    launchGame();
  });
}
