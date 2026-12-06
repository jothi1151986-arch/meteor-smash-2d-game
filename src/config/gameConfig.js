import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from './constants.js';

export { GAME_WIDTH, GAME_HEIGHT };

/**
 * Builds the Phaser 3 GameConfig for METEOR SMASH.
 * @param {Array<typeof Phaser.Scene>} scenes
 * @returns {Phaser.Types.Core.GameConfig}
 */
export function createGameConfig(scenes = []) {
  return {
    type: Phaser.AUTO,
    parent: 'phaser-container',
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    backgroundColor: '#03050e',
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH
    },
    render: {
      antialias: true,
      pixelArt: false,
      roundPixels: false
    },
    input: {
      activePointers: 3,
      keyboard: {
        target: typeof window !== 'undefined' ? window : undefined
      }
    },
    physics: {
      default: 'arcade',
      arcade: {
        gravity: { x: 0, y: 0 },
        debug: false
      }
    },
    scene: scenes
  };
}
