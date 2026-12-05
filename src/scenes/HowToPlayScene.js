import Phaser from 'phaser';
import { COLORS, DEPTH } from '../config/constants.js';
import { storage } from '../systems/StorageSystem.js';
import { gameAudio } from './MenuScene.js';
import { createPanelCard, createSceneHeader, createSpaceBackdrop } from '../ui/NeonUI.js';

/**
 * Instructional HowToPlayScene covering controls, mechanics, and survival strategy.
 */
export class HowToPlayScene extends Phaser.Scene {
  constructor() {
    super({ key: 'HowToPlayScene' });
    this.updateBackdrop = null;
  }

  create() {
    const { width } = this.scale;
    this.updateBackdrop = createSpaceBackdrop(this);
    createSceneHeader(this, 'TACTICAL FIELD MANUAL', storage, gameAudio, () => this.scene.start('MenuScene'));

    const cards = [
      {
        title: 'KEYBOARD & WEAPONS',
        x: 340,
        y: 260,
        w: 540,
        h: 220,
        color: COLORS.cyanHex,
        lines: [
          'WASD / ARROW KEYS : Pilot Spacecraft (8 directions)',
          'SPACE : Manual Fire (or toggle Auto-Fire in Settings)',
          '1 - 9 / 0 or Q / E : Switch Unlocked Weapons',
          'SHIFT / F : Trigger Ship Special Ability',
          'ESC / P : Pause Mission'
        ]
      },
      {
        title: 'MOUSE & TOUCH CONTROLS',
        x: 940,
        y: 260,
        w: 540,
        h: 220,
        color: COLORS.purpleHex,
        lines: [
          'MOUSE FOLLOW : Optional pointer steering in Settings',
          'LEFT CLICK : Fire Weapons / Activate Touch Zones',
          'VIRTUAL JOYSTICK : Bottom-left neon pad on Mobile/Touch',
          'TOUCH ABILITY PAD : Bottom-right button triggers Special',
          'MOBILE READY : Responsive scaling across portrait & desktop'
        ]
      },
      {
        title: 'COMBAT & SPECIAL MECHANICS',
        x: 340,
        y: 525,
        w: 540,
        h: 240,
        color: COLORS.amberHex,
        lines: [
          'METEOR SPLITTING : Large meteors fracture into smaller shards',
          'BLACK HOLES : Pull ships & shots — use thrusters to escape!',
          'TIME FREEZE : Slows all meteors & enemy projectiles',
          'COMBO MULTIPLIER : Rapid kills boost score up to 10x',
          'BOSS BATTLES : Phases 5, 10, 15 & 20 feature multi-phase bosses'
        ]
      },
      {
        title: 'PROGRESSION & SECRETS',
        x: 940,
        y: 525,
        w: 540,
        h: 240,
        color: COLORS.emeraldHex,
        lines: [
          'COINS & GEMS : Drop from meteors, enemies, and daily missions',
          'HANGAR : Unlock 8 ships & upgrade Hull, Speed, Shield, Power',
          'ARMORY : Unlock & upgrade 10 unique weapons up to Lv.5',
          'SECRET MISSIONS : Complete hidden objectives for bonus gems',
          'HIDDEN SHIPS : Defeat bosses & clear milestones to unlock'
        ]
      }
    ];

    cards.forEach((c) => {
      createPanelCard(this, c.x, c.y, c.w, c.h, c.color);
      this.add
        .text(c.x - c.w / 2 + 22, c.y - c.h / 2 + 20, c.title, {
          fontFamily: 'Orbitron, Segoe UI, sans-serif',
          fontSize: '16px',
          fontStyle: 'bold',
          color: COLORS.cyanCss
        })
        .setDepth(DEPTH.HUD);

      this.add
        .text(c.x - c.w / 2 + 22, c.y - c.h / 2 + 54, c.lines.join('\n'), {
          fontFamily: 'Consolas, monospace',
          fontSize: '13px',
          lineSpacing: 11,
          color: COLORS.textPrimary
        })
        .setDepth(DEPTH.HUD);
    });
  }

  update(_time, delta) {
    this.updateBackdrop?.(Math.min(delta / 1000, 0.05));
  }
}
