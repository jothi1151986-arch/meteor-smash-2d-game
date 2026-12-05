import Phaser from 'phaser';
import { COLORS, DEPTH } from '../config/constants.js';
import { storage } from '../systems/StorageSystem.js';
import { gameAudio } from './MenuScene.js';
import { createNeonButton, createPanelCard, createSceneHeader, createSpaceBackdrop } from '../ui/NeonUI.js';

/**
 * Interactive SettingsScene backed by StorageSystem and AudioSystem.
 */
export class SettingsScene extends Phaser.Scene {
  constructor() {
    super({ key: 'SettingsScene' });
    this.updateBackdrop = null;
    this.confirmResetProgress = false;
  }

  create() {
    const { width, height } = this.scale;
    this.updateBackdrop = createSpaceBackdrop(this);
    createSceneHeader(this, 'SYSTEM SETTINGS', storage, gameAudio, () => this.scene.start('MenuScene'));

    createPanelCard(this, width / 2, 390, 920, 490, COLORS.cyanHex);

    const feedback = this.add
      .text(width / 2, 658, 'ALL SETTINGS AUTO-SAVE TO LOCALSTORAGE', {
        fontFamily: 'Consolas, monospace',
        fontSize: '14px',
        color: COLORS.emeraldCss
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.HUD);

    const notify = (msg) => {
      feedback.setText(msg);
    };

    const rowY = (idx) => 195 + idx * 60;
    const labelStyle = { fontFamily: 'Orbitron, Segoe UI, sans-serif', fontSize: '15px', color: COLORS.textPrimary };
    const valStyle = { fontFamily: 'Consolas, monospace', fontSize: '16px', fontStyle: 'bold', color: COLORS.cyanCss };

    // 1. Music Volume
    this.add.text(230, rowY(0), 'MUSIC VOLUME', labelStyle).setOrigin(0, 0.5).setDepth(DEPTH.HUD);
    const musicVal = this.add.text(740, rowY(0), '', valStyle).setOrigin(0.5).setDepth(DEPTH.HUD);

    // 2. SFX Volume
    this.add.text(230, rowY(1), 'SFX VOLUME', labelStyle).setOrigin(0, 0.5).setDepth(DEPTH.HUD);
    const sfxVal = this.add.text(740, rowY(1), '', valStyle).setOrigin(0.5).setDepth(DEPTH.HUD);

    const syncVolumeText = () => {
      const s = storage.getState().settings;
      musicVal.setText(`${Math.round(s.musicVolume * 100)}%`);
      sfxVal.setText(`${Math.round(s.sfxVolume * 100)}%`);
    };

    const adjustVolume = (key, delta) => {
      const cur = storage.getState().settings[key];
      const next = Math.max(0, Math.min(1, Math.round((cur + delta) * 10) / 10));
      const updated = storage.updateSettings({ [key]: next });
      gameAudio.applySettings(updated);
      syncVolumeText();
      notify(`${key === 'musicVolume' ? 'MUSIC' : 'SFX'} VOLUME SET TO ${Math.round(next * 100)}%`);
    };

    createNeonButton(this, 630, rowY(0), '-', () => adjustVolume('musicVolume', -0.1), { width: 54, height: 36, audio: gameAudio });
    createNeonButton(this, 850, rowY(0), '+', () => adjustVolume('musicVolume', 0.1), { width: 54, height: 36, audio: gameAudio });
    createNeonButton(this, 630, rowY(1), '-', () => adjustVolume('sfxVolume', -0.1), { width: 54, height: 36, audio: gameAudio });
    createNeonButton(this, 850, rowY(1), '+', () => adjustVolume('sfxVolume', 0.1), { width: 54, height: 36, audio: gameAudio });

    // 3. Mute & Screen Shake
    this.add.text(230, rowY(2), 'AUDIO MUTE', labelStyle).setOrigin(0, 0.5).setDepth(DEPTH.HUD);
    const muteBtn = createNeonButton(
      this,
      740,
      rowY(2),
      '',
      () => {
        const cur = storage.getState().settings.muted;
        const updated = storage.updateSettings({ muted: !cur });
        gameAudio.applySettings(updated);
        if (!updated.muted) gameAudio.startMusic('menu');
        refreshButtons();
        notify(updated.muted ? 'AUDIO MUTED' : 'AUDIO ACTIVE');
      },
      { width: 220, height: 38, fontSize: '13px', audio: gameAudio }
    );

    // 4. Controls: Auto-Fire & Mouse Follow
    this.add.text(230, rowY(3), 'WEAPONS AUTO-FIRE', labelStyle).setOrigin(0, 0.5).setDepth(DEPTH.HUD);
    const autoFireBtn = createNeonButton(
      this,
      740,
      rowY(3),
      '',
      () => {
        const cur = storage.getState().settings.autoFire;
        const updated = storage.updateSettings({ autoFire: !cur });
        refreshButtons();
        notify(`AUTO-FIRE ${updated.autoFire ? 'ENABLED' : 'DISABLED'}`);
      },
      { width: 220, height: 38, fontSize: '13px', audio: gameAudio }
    );

    this.add.text(230, rowY(4), 'MOUSE FOLLOW STEERING', labelStyle).setOrigin(0, 0.5).setDepth(DEPTH.HUD);
    const mouseBtn = createNeonButton(
      this,
      740,
      rowY(4),
      '',
      () => {
        const cur = storage.getState().settings.mouseFollow;
        const updated = storage.updateSettings({ mouseFollow: !cur });
        refreshButtons();
        notify(`MOUSE FOLLOW ${updated.mouseFollow ? 'ENABLED' : 'DISABLED'}`);
      },
      { width: 220, height: 38, fontSize: '13px', audio: gameAudio }
    );

    // 5. Graphics Quality & Screen Shake
    this.add.text(230, rowY(5), 'GRAPHICS QUALITY', labelStyle).setOrigin(0, 0.5).setDepth(DEPTH.HUD);
    const qualityOrder = ['low', 'medium', 'high'];
    const qualityBtn = createNeonButton(
      this,
      740,
      rowY(5),
      '',
      () => {
        const cur = storage.getState().settings.graphicsQuality;
        const next = qualityOrder[(qualityOrder.indexOf(cur) + 1) % qualityOrder.length];
        storage.updateSettings({ graphicsQuality: next });
        refreshButtons();
        notify(`GRAPHICS QUALITY: ${next.toUpperCase()}`);
      },
      { width: 220, height: 38, fontSize: '13px', audio: gameAudio }
    );

    this.add.text(230, rowY(6), 'SCREEN SHAKE & FULLSCREEN', labelStyle).setOrigin(0, 0.5).setDepth(DEPTH.HUD);
    const shakeBtn = createNeonButton(
      this,
      620,
      rowY(6),
      '',
      () => {
        const cur = storage.getState().settings.screenShake;
        const updated = storage.updateSettings({ screenShake: !cur });
        refreshButtons();
        notify(`SCREEN SHAKE ${updated.screenShake ? 'ON' : 'OFF'}`);
      },
      { width: 170, height: 38, fontSize: '12px', audio: gameAudio }
    );

    createNeonButton(
      this,
      820,
      rowY(6),
      'FULLSCREEN',
      () => {
        if (this.scale.isFullscreen) this.scale.stopFullscreen();
        else this.scale.startFullscreen();
      },
      { width: 170, height: 38, accentHex: COLORS.purpleHex, fontSize: '12px', audio: gameAudio }
    );

    // Reset Actions
    createNeonButton(
      this,
      width / 2 - 170,
      606,
      'RESET SETTINGS',
      () => {
        const restored = storage.resetSettings();
        gameAudio.applySettings(restored);
        refreshButtons();
        notify('SETTINGS RESTORED TO DEFAULTS');
      },
      { width: 240, height: 42, accentHex: COLORS.amberHex, fontSize: '13px', audio: gameAudio }
    );

    const wipeBtn = createNeonButton(
      this,
      width / 2 + 170,
      606,
      'RESET CAMPAIGN SAVE',
      () => {
        if (!this.confirmResetProgress) {
          this.confirmResetProgress = true;
          wipeBtn.setLabel('CONFIRM WIPE SAVE?');
          notify('CLICK AGAIN TO RESET ALL CAMPAIGN & SHOP PROGRESS');
          return;
        }
        this.confirmResetProgress = false;
        storage.resetAllProgress();
        wipeBtn.setLabel('RESET CAMPAIGN SAVE');
        notify('CAMPAIGN PROGRESS RESET');
      },
      { width: 250, height: 42, accentHex: COLORS.crimsonHex, fontSize: '13px', audio: gameAudio }
    );

    const refreshButtons = () => {
      syncVolumeText();
      const s = storage.getState().settings;
      muteBtn.setLabel(s.muted ? 'MUTED (CLICK TO UNMUTE)' : 'SOUND ACTIVE');
      autoFireBtn.setLabel(s.autoFire ? 'AUTO-FIRE: ON' : 'AUTO-FIRE: OFF');
      mouseBtn.setLabel(s.mouseFollow ? 'MOUSE FOLLOW: ON' : 'MOUSE FOLLOW: OFF');
      qualityBtn.setLabel(`QUALITY: ${s.graphicsQuality.toUpperCase()}`);
      shakeBtn.setLabel(s.screenShake ? 'SHAKE: ON' : 'SHAKE: OFF');
    };

    refreshButtons();
  }

  update(_time, delta) {
    this.updateBackdrop?.(Math.min(delta / 1000, 0.05));
  }
}
