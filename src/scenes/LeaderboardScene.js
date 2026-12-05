import Phaser from 'phaser';
import { COLORS, DEPTH } from '../config/constants.js';
import { storage } from '../systems/StorageSystem.js';
import { gameAudio } from './MenuScene.js';
import { createPanelCard, createSceneHeader, createSpaceBackdrop } from '../ui/NeonUI.js';

/**
 * Galactic Leaderboard & Career Statistics Scene.
 */
export class LeaderboardScene extends Phaser.Scene {
  constructor() {
    super({ key: 'LeaderboardScene' });
    this.updateBackdrop = null;
  }

  create() {
    const { width } = this.scale;
    const state = storage.getState();
    this.updateBackdrop = createSpaceBackdrop(this);
    createSceneHeader(this, 'GALACTIC LEADERBOARD', storage, gameAudio, () => this.scene.start('MenuScene'));

    createPanelCard(this, 430, 405, 620, 480, COLORS.cyanHex);
    createPanelCard(this, 995, 405, 430, 480, COLORS.purpleHex);

    this.add
      .text(430, 195, 'TOP 10 HIGH SCORES', {
        fontFamily: 'Orbitron, Segoe UI, sans-serif',
        fontSize: '20px',
        fontStyle: 'bold',
        color: COLORS.cyanCss
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.HUD);

    const rows = state.leaderboard.length
      ? state.leaderboard.map(
          (e, i) =>
            `${String(i + 1).padStart(2, '0')}. ${String(e.score).padStart(8, ' ')}  |  ${e.mode} P${e.phase}  |  ${e.date}`
        )
      : ['NO MISSIONS RECORDED YET.', 'LAUNCH CAMPAIGN OR ENDLESS TO SET A RECORD!'];

    this.add
      .text(155, 240, rows.join('\n'), {
        fontFamily: 'Consolas, monospace',
        fontSize: '15px',
        lineSpacing: 14,
        color: COLORS.textPrimary
      })
      .setDepth(DEPTH.HUD);

    this.add
      .text(995, 195, 'CAREER TELEMETRY', {
        fontFamily: 'Orbitron, Segoe UI, sans-serif',
        fontSize: '20px',
        fontStyle: 'bold',
        color: COLORS.purpleCss
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.HUD);

    const st = state.stats;
    this.add
      .text(
        815,
        245,
        [
          `BEST SCORE      : ${st.bestScore.toLocaleString()}`,
          `ENDLESS BEST    : ${st.endlessBestScore.toLocaleString()} (W${st.endlessBestWave})`,
          `HIGHEST COMBO   : x${st.highestCombo}`,
          `METEORS SMASHED : ${st.meteorsDestroyed}`,
          `ENEMIES DOWNED  : ${st.enemiesDestroyed}`,
          `BOSSES DEFEATED : ${st.bossesDefeated}`,
          `COINS COLLECTED : ${st.coinsCollected}`,
          `GEMS COLLECTED  : ${st.gemsCollected}`,
          `TOTAL SORTIES   : ${st.totalRuns}`
        ].join('\n'),
        {
          fontFamily: 'Consolas, monospace',
          fontSize: '15px',
          lineSpacing: 14,
          color: COLORS.textPrimary
        }
      )
      .setDepth(DEPTH.HUD);
  }

  update(_time, delta) {
    this.updateBackdrop?.(Math.min(delta / 1000, 0.05));
  }
}
