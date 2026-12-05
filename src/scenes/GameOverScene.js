import Phaser from 'phaser';
import { COLORS, DEPTH } from '../config/constants.js';
import { storage } from '../systems/StorageSystem.js';
import { gameAudio } from './MenuScene.js';
import { createNeonButton, createPanelCard, createSpaceBackdrop } from '../ui/NeonUI.js';

/**
 * Game Over summary scene displaying run stats, score, and retry/menu actions.
 */
export class GameOverScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameOverScene' });
    this.summary = {};
    this.updateBackdrop = null;
  }

  init(data = {}) {
    this.summary = data;
  }

  create() {
    const { width, height } = this.scale;
    this.updateBackdrop = createSpaceBackdrop(this, { nebulaA: COLORS.crimsonHex, nebulaB: COLORS.purpleHex });
    gameAudio.startMusic('menu');

    createPanelCard(this, width / 2, height / 2, 580, 410, COLORS.crimsonHex);

    this.add
      .text(width / 2, height / 2 - 145, 'HULL DESTROYED', {
        fontFamily: 'Orbitron, Segoe UI, sans-serif',
        fontSize: '36px',
        fontStyle: 'bold',
        color: COLORS.crimsonCss
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.HUD);

    const s = this.summary;
    this.add
      .text(
        width / 2,
        height / 2 - 30,
        [
          `MODE          : ${String(s.mode || 'CAMPAIGN').toUpperCase()} (PHASE ${s.phaseId || 1})`,
          `FINAL SCORE   : ${(s.score || 0).toLocaleString()}`,
          `BEST SCORE    : ${(storage.getState().stats.bestScore || 0).toLocaleString()}`,
          `TARGETS HIT   : ${s.kills || 0}`,
          `COINS EARNED  : +${s.coins || 0}   |   GEMS: +${s.gems || 0}`
        ].join('\n'),
        {
          fontFamily: 'Consolas, monospace',
          fontSize: '16px',
          lineSpacing: 10,
          color: COLORS.textPrimary
        }
      )
      .setOrigin(0.5)
      .setDepth(DEPTH.HUD);

    createNeonButton(
      this,
      width / 2 - 135,
      height / 2 + 130,
      'RETRY MISSION',
      () => this.scene.start('GameScene', { mode: s.mode || 'campaign', phaseId: s.phaseId || 1 }),
      { width: 230, height: 50, accentHex: COLORS.cyanHex, audio: gameAudio }
    );

    createNeonButton(
      this,
      width / 2 + 135,
      height / 2 + 130,
      'MAIN MENU',
      () => this.scene.start('MenuScene'),
      { width: 230, height: 50, accentHex: COLORS.purpleHex, audio: gameAudio }
    );
  }

  update(_time, delta) {
    this.updateBackdrop?.(Math.min(delta / 1000, 0.05));
  }
}
