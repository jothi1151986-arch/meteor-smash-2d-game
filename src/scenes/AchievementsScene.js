import Phaser from 'phaser';
import { COLORS, DEPTH } from '../config/constants.js';
import { ACHIEVEMENTS, evaluateAchievements } from '../data/achievements.js';
import { storage } from '../systems/StorageSystem.js';
import { claimDailyMissionReward, getDailyMissionStatus } from '../systems/MissionSystem.js';
import { gameAudio } from './MenuScene.js';
import { createNeonButton, createPanelCard, createSceneHeader, createSpaceBackdrop } from '../ui/NeonUI.js';

/**
 * Achievements & Daily Missions Scene.
 */
export class AchievementsScene extends Phaser.Scene {
  constructor() {
    super({ key: 'AchievementsScene' });
    this.updateBackdrop = null;
  }

  create() {
    const { width } = this.scale;
    this.updateBackdrop = createSpaceBackdrop(this);
    evaluateAchievements(storage);

    const header = createSceneHeader(this, 'ACHIEVEMENTS & DAILY MISSIONS', storage, gameAudio, () =>
      this.scene.start('MenuScene')
    );

    // Daily Mission Banner Card
    createPanelCard(this, width / 2, 148, 1080, 108, COLORS.emeraldHex);
    const dmTitle = this.add.text(130, 114, '', {
      fontFamily: 'Orbitron, Segoe UI, sans-serif',
      fontSize: '18px',
      fontStyle: 'bold',
      color: COLORS.emeraldCss
    }).setDepth(DEPTH.HUD);

    const dmDesc = this.add.text(130, 146, '', {
      fontFamily: 'Consolas, monospace',
      fontSize: '15px',
      color: COLORS.textPrimary
    }).setDepth(DEPTH.HUD);

    const claimBtn = createNeonButton(
      this,
      1020,
      148,
      'CLAIM REWARD',
      () => {
        const res = claimDailyMissionReward(storage);
        if (res.ok) {
          gameAudio.playAchievement();
          header.refreshCurrency();
          refreshDaily();
        }
      },
      { width: 220, height: 48, accentHex: COLORS.amberHex, fontSize: '13px', audio: gameAudio }
    );

    const refreshDaily = () => {
      const dm = getDailyMissionStatus(storage);
      dmTitle.setText(`DAILY MISSION: ${dm.title.toUpperCase()} (${dm.progress}/${dm.target})`);
      dmDesc.setText(`${dm.desc}  |  REWARD: +${dm.rewardCoins} COINS, +${dm.rewardGems} GEMS`);
      if (dm.claimed) {
        claimBtn.setLabel('CLAIMED ✓');
        claimBtn.setAccent(COLORS.emeraldHex);
      } else if (dm.completed) {
        claimBtn.setLabel('CLAIM NOW!');
        claimBtn.setAccent(COLORS.amberHex);
      } else {
        claimBtn.setLabel('IN PROGRESS');
        claimBtn.setAccent(0x64748b);
      }
    };
    refreshDaily();

    // 8 Achievements 2x4 Grid
    const state = storage.getState();
    ACHIEVEMENTS.forEach((ach, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const cx = 365 + col * 550;
      const cy = 278 + row * 112;
      const unlocked = state.unlockedAchievements.includes(ach.id);

      createPanelCard(this, cx, cy, 520, 96, unlocked ? COLORS.emeraldHex : 0x475569);
      this.add
        .text(cx - 240, cy - 26, `${unlocked ? '[UNLOCKED] ' : '[LOCKED] '}${ach.title.toUpperCase()}`, {
          fontFamily: 'Orbitron, Segoe UI, sans-serif',
          fontSize: '15px',
          fontStyle: 'bold',
          color: unlocked ? COLORS.emeraldCss : COLORS.textSecondary
        })
        .setDepth(DEPTH.HUD);

      this.add
        .text(cx - 240, cy + 4, `${ach.desc}\nREWARD: +${ach.rewardCoins} COINS, +${ach.rewardGems} GEMS`, {
          fontFamily: 'Consolas, monospace',
          fontSize: '12.5px',
          lineSpacing: 4,
          color: COLORS.textPrimary
        })
        .setDepth(DEPTH.HUD);
    });
  }

  update(_time, delta) {
    this.updateBackdrop?.(Math.min(delta / 1000, 0.05));
  }
}
