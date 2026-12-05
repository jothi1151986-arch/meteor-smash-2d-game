import Phaser from 'phaser';
import { COLORS, DEPTH, GAME_INFO } from '../config/constants.js';
import { storage } from '../systems/StorageSystem.js';
import { AudioSystem } from '../systems/AudioSystem.js';
import { ensureDailyMission } from '../systems/MissionSystem.js';
import { createNeonButton, createPanelCard, createSpaceBackdrop } from '../ui/NeonUI.js';

export const gameAudio = new AudioSystem(storage);

/**
 * Futuristic Command Main Menu for METEOR SMASH.
 */
export class MenuScene extends Phaser.Scene {
  constructor() {
    super({ key: 'MenuScene' });
    this.updateBackdrop = null;
    this.toastText = null;
  }

  create() {
    const { width, height } = this.scale;
    const state = storage.getState();
    gameAudio.applySettings(state.settings);

    this.updateBackdrop = createSpaceBackdrop(this);

    // Decorative orbiting meteoroids & flagship showcase
    const decoMeteorA = this.add.image(width * 0.14, height * 0.28, 'meteor_crystal').setScale(0.75).setAlpha(0.55).setDepth(DEPTH.BG_STARS + 1);
    const decoMeteorB = this.add.image(width * 0.87, height * 0.24, 'meteor_burning').setScale(0.65).setAlpha(0.5).setDepth(DEPTH.BG_STARS + 1);
    this.tweens.add({ targets: decoMeteorA, angle: 360, duration: 18000, repeat: -1 });
    this.tweens.add({ targets: decoMeteorB, angle: -360, duration: 15000, repeat: -1 });

    // Top telemetry & currencies bar
    this.add
      .text(28, 26, `METEOR SMASH v${GAME_INFO.version}`, {
        fontFamily: 'Consolas, monospace',
        fontSize: '13px',
        color: COLORS.textSecondary
      })
      .setDepth(DEPTH.HUD);

    this.add
      .text(width - 28, 26, `COINS: ${state.currencies.coins}   |   GEMS: ${state.currencies.gems}   |   BEST: ${state.stats.bestScore}`, {
        fontFamily: 'Consolas, monospace',
        fontSize: '15px',
        fontStyle: 'bold',
        color: COLORS.amberCss
      })
      .setOrigin(1, 0)
      .setDepth(DEPTH.HUD);

    // Logo & Tagline
    const title = this.add
      .text(width / 2, 118, GAME_INFO.title, {
        fontFamily: 'Orbitron, Segoe UI, sans-serif',
        fontSize: '64px',
        fontStyle: 'bold',
        color: COLORS.cyanCss,
        stroke: '#1e1b4b',
        strokeThickness: 6
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.HUD);

    this.tweens.add({
      targets: title,
      y: 112,
      duration: 2200,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1
    });

    this.add
      .text(width / 2, 174, GAME_INFO.tagline, {
        fontFamily: 'Consolas, monospace',
        fontSize: '15px',
        color: COLORS.purpleCss
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.HUD);

    // Active Ship Showcase Pill
    const shipKey = `ship_${state.selectedShipId}`;
    const previewKey = this.textures.exists(shipKey) ? shipKey : 'ship_nova_interceptor';
    createPanelCard(this, width / 2, 238, 460, 56, COLORS.blueHex);
    const shipIcon = this.add.image(width / 2 - 185, 238, previewKey).setScale(0.62).setDepth(DEPTH.HUD);
    this.tweens.add({ targets: shipIcon, y: 234, duration: 1200, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.add
      .text(width / 2 + 16, 238, `ACTIVE SHIP: ${state.selectedShipId.replace(/_/g, ' ').toUpperCase()}`, {
        fontFamily: 'Consolas, monospace',
        fontSize: '14px',
        fontStyle: 'bold',
        color: COLORS.textPrimary
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.HUD);

    // Primary Mode Buttons
    const safeStart = (key, data = {}) => {
      if (this.scene.get(key)) {
        this.scene.start(key, data);
      } else {
        this.showToast(`${key} unlocks in the upcoming build milestone!`);
      }
    };

    createNeonButton(this, width / 2 - 165, 322, 'CAMPAIGN (20 PHASES)', () => safeStart('LevelSelectScene'), {
      width: 310,
      height: 58,
      accentHex: COLORS.cyanHex,
      fontSize: '17px',
      audio: gameAudio
    });

    createNeonButton(
      this,
      width / 2 + 165,
      322,
      'ENDLESS SURVIVAL',
      () => safeStart('GameScene', { mode: 'endless', phaseId: 1 }),
      {
        width: 310,
        height: 58,
        accentHex: COLORS.purpleHex,
        fontSize: '17px',
        audio: gameAudio
      }
    );

    // Secondary Management & Meta Grid
    const buttons = [
      ['HANGAR (8 SHIPS)', width / 2 - 220, 404, COLORS.blueHex, () => safeStart('HangarScene')],
      ['ARMORY (10 WEAPONS)', width / 2, 404, COLORS.amberHex, () => safeStart('ArmoryScene')],
      ['DAILY & MISSIONS', width / 2 + 220, 404, COLORS.emeraldHex, () => safeStart('AchievementsScene', { tab: 'daily' })],
      ['ACHIEVEMENTS', width / 2 - 220, 474, COLORS.purpleHex, () => safeStart('AchievementsScene')],
      ['LEADERBOARD', width / 2, 474, COLORS.cyanHex, () => safeStart('LeaderboardScene')],
      ['SETTINGS', width / 2 + 220, 474, COLORS.blueHex, () => safeStart('SettingsScene')]
    ];

    buttons.forEach(([label, bx, by, color, handler]) => {
      createNeonButton(this, bx, by, label, handler, {
        width: 204,
        height: 50,
        accentHex: color,
        fontSize: '13px',
        audio: gameAudio
      });
    });

    createNeonButton(this, width / 2, 544, 'HOW TO PLAY & CONTROLS', () => safeStart('HowToPlayScene'), {
      width: 320,
      height: 44,
      accentHex: COLORS.emeraldHex,
      fontSize: '13px',
      audio: gameAudio
    });

    const dm = ensureDailyMission(storage);
    this.add
      .text(width / 2, height - 74, `DAILY: ${dm.title.toUpperCase()} (${dm.progress}/${dm.target})  •  ENDLESS BEST: WAVE ${state.stats.endlessBestWave || 0}`, {
        fontFamily: 'Consolas, monospace',
        fontSize: '13px',
        color: COLORS.emeraldCss
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.HUD);

    // Status Toast
    this.toastText = this.add
      .text(width / 2, height - 42, '', {
        fontFamily: 'Consolas, monospace',
        fontSize: '14px',
        color: COLORS.amberCss
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.HUD);

    // Start menu music safely on first pointer interaction
    this.input.once('pointerdown', async () => {
      const ok = await gameAudio.unlock();
      if (ok && !gameAudio.muted) {
        gameAudio.startMusic('menu');
      }
    });
  }

  showToast(message) {
    if (!this.toastText) return;
    this.toastText.setText(message).setAlpha(1);
    this.tweens.killTweensOf(this.toastText);
    this.tweens.add({ targets: this.toastText, alpha: 0, delay: 1800, duration: 400 });
  }

  update(_time, delta) {
    this.updateBackdrop?.(Math.min(delta / 1000, 0.05));
  }
}
