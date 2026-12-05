import Phaser from 'phaser';
import { COLORS, DEPTH } from '../config/constants.js';
import { storage } from '../systems/StorageSystem.js';
import { gameAudio } from './MenuScene.js';
import { createNeonButton, createPanelCard, createSpaceBackdrop } from '../ui/NeonUI.js';

/**
 * Campaign Phase Victory Scene showing stars, rewards, secret mission status, and unlocks.
 */
export class VictoryScene extends Phaser.Scene {
  constructor() {
    super({ key: 'VictoryScene' });
    this.summary = {};
    this.updateBackdrop = null;
  }

  init(data = {}) {
    this.summary = data;
  }

  create() {
    const { width, height } = this.scale;
    this.updateBackdrop = createSpaceBackdrop(this, { nebulaA: COLORS.emeraldHex, nebulaB: COLORS.cyanHex });
    gameAudio.playVictory();
    gameAudio.startMusic('menu');

    const s = this.summary;
    createPanelCard(this, width / 2, height / 2, 660, 460, COLORS.emeraldHex);

    this.add
      .text(width / 2, height / 2 - 175, `PHASE ${s.phaseId || 1} CLEARED!`, {
        fontFamily: 'Orbitron, Segoe UI, sans-serif',
        fontSize: '36px',
        fontStyle: 'bold',
        color: COLORS.emeraldCss
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.HUD);

    const starsStr = '★'.repeat(s.stars || 1) + '☆'.repeat(3 - (s.stars || 1));
    this.add
      .text(width / 2, height / 2 - 125, starsStr, {
        fontFamily: 'Segoe UI, sans-serif',
        fontSize: '34px',
        color: COLORS.amberCss
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.HUD);

    const lines = [
      `SECTOR        : ${String(s.phaseName || '').toUpperCase()}`,
      `SCORE         : ${(s.score || 0).toLocaleString()}   (MAX COMBO x${s.maxCombo || 1})`,
      `REWARD        : +${s.rewardCoins || 0} COINS   |   +${s.rewardGems || 0} GEMS`,
      `SECRET BONUS  : ${s.secretCleared ? `COMPLETED! (+${s.secretBonusGems || 0} GEMS)` : 'NOT COMPLETED'}`,
      s.unlockedShipName ? `HIDDEN SHIP UNLOCKED: ${s.unlockedShipName.toUpperCase()}!` : `TOTAL COINS: ${storage.getState().currencies.coins}  |  GEMS: ${storage.getState().currencies.gems}`
    ];

    this.add
      .text(width / 2, height / 2 - 10, lines.join('\n'), {
        fontFamily: 'Consolas, monospace',
        fontSize: '16px',
        lineSpacing: 12,
        color: COLORS.textPrimary,
        align: 'center'
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.HUD);

    const nextId = Math.min(20, (s.phaseId || 1) + 1);
    if ((s.phaseId || 1) < 20) {
      createNeonButton(
        this,
        width / 2 - 175,
        height / 2 + 150,
        `NEXT: PHASE ${nextId}`,
        () => this.scene.start('GameScene', { mode: 'campaign', phaseId: nextId }),
        { width: 250, height: 50, accentHex: COLORS.emeraldHex, audio: gameAudio }
      );
    }

    createNeonButton(
      this,
      (s.phaseId || 1) < 20 ? width / 2 + 175 : width / 2,
      height / 2 + 150,
      'LEVEL SELECT',
      () => this.scene.start('LevelSelectScene'),
      { width: 250, height: 50, accentHex: COLORS.cyanHex, audio: gameAudio }
    );
  }

  update(_time, delta) {
    this.updateBackdrop?.(Math.min(delta / 1000, 0.05));
  }
}
