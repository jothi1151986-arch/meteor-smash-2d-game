import Phaser from 'phaser';
import { COLORS, DEPTH } from '../config/constants.js';
import { CAMPAIGN_PHASES } from '../data/phases.js';
import { storage } from '../systems/StorageSystem.js';
import { gameAudio } from './MenuScene.js';
import { createNeonButton, createPanelCard, createSceneHeader, createSpaceBackdrop } from '../ui/NeonUI.js';

/**
 * Galactic 20-Phase Level Selection Interface.
 */
export class LevelSelectScene extends Phaser.Scene {
  constructor() {
    super({ key: 'LevelSelectScene' });
    this.updateBackdrop = null;
    this.sectorIndex = 0;
    this.selectedPhaseId = 1;
  }

  create() {
    const state = storage.getState();
    this.selectedPhaseId = Math.min(20, state.campaign.highestUnlockedPhase || 1);
    this.sectorIndex = Math.floor((this.selectedPhaseId - 1) / 5);

    this.updateBackdrop = createSpaceBackdrop(this);
    createSceneHeader(this, 'CAMPAIGN — 20 GALACTIC PHASES', storage, gameAudio, () => this.scene.start('MenuScene'));

    const sectorLabels = [
      'SECTOR I (1–5)',
      'SECTOR II (6–10)',
      'SECTOR III (11–15)',
      'SECTOR IV (16–20)'
    ];

    const sectorButtons = sectorLabels.map((lbl, idx) =>
      createNeonButton(
        this,
        245 + idx * 260,
        118,
        lbl,
        () => {
          this.sectorIndex = idx;
          this.selectedPhaseId = idx * 5 + 1;
          refreshAll();
        },
        { width: 240, height: 42, fontSize: '13px', audio: gameAudio }
      )
    );

    // Phase cards (5 per sector)
    const phaseButtons = [];
    for (let i = 0; i < 5; i += 1) {
      const btn = createNeonButton(
        this,
        280,
        215 + i * 86,
        '',
        () => {
          const targetId = this.sectorIndex * 5 + i + 1;
          this.selectedPhaseId = targetId;
          refreshAll();
        },
        { width: 400, height: 70, fontSize: '14px', audio: gameAudio }
      );
      phaseButtons.push(btn);
    }

    // Briefing Panel
    createPanelCard(this, 860, 405, 650, 440, COLORS.cyanHex);
    const phaseTitle = this.add.text(570, 212, '', {
      fontFamily: 'Orbitron, Segoe UI, sans-serif',
      fontSize: '26px',
      fontStyle: 'bold',
      color: COLORS.cyanCss
    }).setDepth(DEPTH.HUD);

    const galaxyText = this.add.text(570, 250, '', {
      fontFamily: 'Consolas, monospace',
      fontSize: '14px',
      color: COLORS.purpleCss
    }).setDepth(DEPTH.HUD);

    const detailsText = this.add.text(570, 294, '', {
      fontFamily: 'Consolas, monospace',
      fontSize: '15px',
      lineSpacing: 10,
      color: COLORS.textPrimary,
      wordWrap: { width: 580 }
    }).setDepth(DEPTH.HUD);

    const secretText = this.add.text(570, 480, '', {
      fontFamily: 'Consolas, monospace',
      fontSize: '13px',
      color: COLORS.amberCss,
      wordWrap: { width: 580 }
    }).setDepth(DEPTH.HUD);

    const lockWarnText = this.add.text(860, 646, '', {
      fontFamily: 'Consolas, monospace',
      fontSize: '14px',
      color: COLORS.crimsonCss
    }).setOrigin(0.5).setDepth(DEPTH.HUD);

    const launchBtn = createNeonButton(
      this,
      860,
      575,
      'LAUNCH PHASE',
      () => {
        const s = storage.getState();
        if (this.selectedPhaseId > s.campaign.highestUnlockedPhase) {
          gameAudio.playDamage();
          lockWarnText.setText(`COMPLETE PHASE ${this.selectedPhaseId - 1} FIRST TO UNLOCK!`);
          return;
        }
        if (this.scene.get('GameScene')) {
          this.scene.start('GameScene', { mode: 'campaign', phaseId: this.selectedPhaseId });
        } else {
          lockWarnText.setText('GAMEPLAY SCENE INITIALIZING IN STAGE 3!');
        }
      },
      { width: 320, height: 54, accentHex: COLORS.emeraldHex, fontSize: '17px', audio: gameAudio }
    );

    const refreshAll = () => {
      const s = storage.getState();
      const highest = s.campaign.highestUnlockedPhase || 1;
      lockWarnText.setText('');

      sectorButtons.forEach((b, i) => b.setAccent(i === this.sectorIndex ? COLORS.cyanHex : COLORS.blueHex));

      for (let i = 0; i < 5; i += 1) {
        const phase = CAMPAIGN_PHASES[this.sectorIndex * 5 + i];
        const unlocked = phase.id <= highest;
        const stars = s.campaign.completedPhases[phase.id]?.stars || 0;
        const starStr = stars > 0 ? ` [${'★'.repeat(stars)}]` : '';
        const bossTag = phase.boss ? ' [BOSS]' : '';
        const prefix = unlocked ? `PHASE ${phase.id}: ` : `LOCKED ${phase.id}: `;
        phaseButtons[i].setLabel(`${prefix}${phase.name.toUpperCase()}${bossTag}${starStr}`);
        phaseButtons[i].setAccent(
          phase.id === this.selectedPhaseId ? COLORS.cyanHex : unlocked ? COLORS.blueHex : 0x475569
        );
      }

      const activePhase = CAMPAIGN_PHASES[this.selectedPhaseId - 1];
      const isUnlocked = activePhase.id <= highest;

      phaseTitle.setText(`PHASE ${activePhase.id}: ${activePhase.name.toUpperCase()}`);
      galaxyText.setText(activePhase.galaxy.toUpperCase());
      detailsText.setText([
        `WAVES         : ${activePhase.waves}${activePhase.boss ? ` + BOSS (${activePhase.boss.name})` : ''}`,
        `METEOR TYPES  : ${activePhase.meteors.join(', ').toUpperCase()}`,
        `ENEMY ROSTER  : ${activePhase.enemies.join(', ').toUpperCase()}`,
        `HAZARD        : ${activePhase.hazard ? activePhase.hazard.replace(/_/g, ' ').toUpperCase() : 'NONE'}`,
        `REWARD        : ${activePhase.rewardCoins} COINS + ${activePhase.rewardGems} GEMS`
      ].join('\n'));

      const secretDone = s.campaign.secretMissionsCompleted.includes(activePhase.secretMission.id);
      secretText.setText(
        `SECRET MISSION (${secretDone ? 'COMPLETED ✓' : `+${activePhase.secretMission.bonusGems} GEMS`}): ${activePhase.secretMission.desc}`
      );

      launchBtn.setLabel(isUnlocked ? `LAUNCH PHASE ${activePhase.id}` : `LOCKED (CLEAR PHASE ${activePhase.id - 1})`);
      launchBtn.setAccent(isUnlocked ? COLORS.emeraldHex : 0x64748b);
    };

    refreshAll();
  }

  update(_time, delta) {
    this.updateBackdrop?.(Math.min(delta / 1000, 0.05));
  }
}
