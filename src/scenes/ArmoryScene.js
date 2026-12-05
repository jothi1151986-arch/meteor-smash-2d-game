import Phaser from 'phaser';
import { COLORS, DEPTH } from '../config/constants.js';
import { WEAPONS, getWeaponStats } from '../data/weapons.js';
import { storage } from '../systems/StorageSystem.js';
import { getWeaponUpgradeCost, MAX_WEAPON_LEVEL, unlockOrEquipWeapon, upgradeWeaponLevel } from '../systems/UpgradeSystem.js';
import { gameAudio } from './MenuScene.js';
import { createNeonButton, createPanelCard, createSceneHeader, createSpaceBackdrop } from '../ui/NeonUI.js';

/**
 * Weapon Armory Shop Scene for unlocking, equipping, and upgrading all 10 weapons.
 */
export class ArmoryScene extends Phaser.Scene {
  constructor() {
    super({ key: 'ArmoryScene' });
    this.updateBackdrop = null;
    this.selectedIndex = 0;
  }

  create() {
    const state = storage.getState();
    this.selectedIndex = Math.max(0, WEAPONS.findIndex((w) => w.id === state.selectedWeaponId));

    this.updateBackdrop = createSpaceBackdrop(this);
    const header = createSceneHeader(this, 'WEAPON ARMORY SHOP', storage, gameAudio, () => this.scene.start('MenuScene'));

    // Left: 10 Weapons selector list (2 columns of 5)
    createPanelCard(this, 310, 405, 510, 510, COLORS.amberHex);
    const wepButtons = WEAPONS.map((w, idx) => {
      const col = Math.floor(idx / 5);
      const row = idx % 5;
      const bx = 190 + col * 240;
      const by = 225 + row * 82;
      return createNeonButton(
        this,
        bx,
        by,
        w.name.toUpperCase(),
        () => {
          this.selectedIndex = idx;
          refreshView();
        },
        { width: 224, height: 64, fontSize: '12px', audio: gameAudio }
      );
    });

    // Right: Weapon details & upgrade controls
    createPanelCard(this, 910, 405, 620, 510, COLORS.cyanHex);
    const iconSprite = this.add.image(690, 240, WEAPONS[0].texture).setScale(2.3).setDepth(DEPTH.HUD);
    this.tweens.add({ targets: iconSprite, scale: 2.5, duration: 900, yoyo: true, repeat: -1 });

    const nameText = this.add.text(760, 185, '', {
      fontFamily: 'Orbitron, Segoe UI, sans-serif',
      fontSize: '24px',
      fontStyle: 'bold',
      color: COLORS.cyanCss
    }).setDepth(DEPTH.HUD);

    const descText = this.add.text(760, 226, '', {
      fontFamily: 'Consolas, monospace',
      fontSize: '13px',
      color: COLORS.textSecondary,
      wordWrap: { width: 420 }
    }).setDepth(DEPTH.HUD);

    const statsText = this.add.text(645, 295, '', {
      fontFamily: 'Consolas, monospace',
      fontSize: '15px',
      lineSpacing: 10,
      color: COLORS.textPrimary
    }).setDepth(DEPTH.HUD);

    const feedbackText = this.add.text(910, 620, '', {
      fontFamily: 'Consolas, monospace',
      fontSize: '14px',
      color: COLORS.emeraldCss
    }).setOrigin(0.5).setDepth(DEPTH.HUD);

    const equipBtn = createNeonButton(
      this,
      775,
      545,
      'EQUIP WEAPON',
      () => {
        const w = WEAPONS[this.selectedIndex];
        const res = unlockOrEquipWeapon(storage, w.id);
        if (!res.ok) {
          gameAudio.playDamage();
          feedbackText.setText(`NEED ${w.costCoins} COINS & ${w.costGems} GEMS`);
          return;
        }
        if (res.action === 'unlocked') {
          gameAudio.playPowerUp();
          header.refreshCurrency();
          feedbackText.setText(`UNLOCKED & EQUIPPED ${w.name.toUpperCase()}!`);
        } else {
          feedbackText.setText(`${w.name.toUpperCase()} EQUIPPED!`);
        }
        refreshView();
      },
      { width: 250, height: 50, accentHex: COLORS.cyanHex, fontSize: '14px', audio: gameAudio }
    );

    const upgradeBtn = createNeonButton(
      this,
      1045,
      545,
      'UPGRADE',
      () => {
        const w = WEAPONS[this.selectedIndex];
        const res = upgradeWeaponLevel(storage, w.id);
        if (!res.ok) {
          if (res.reason === 'locked') {
            feedbackText.setText('UNLOCK THIS WEAPON FIRST TO UPGRADE');
          } else if (res.reason === 'max_level') {
            feedbackText.setText(`${w.name.toUpperCase()} IS ALREADY AT MAX LEVEL`);
          } else {
            gameAudio.playDamage();
            feedbackText.setText(`NEED ${res.cost.coins} COINS & ${res.cost.gems} GEMS`);
          }
          return;
        }
        gameAudio.playPowerUp();
        header.refreshCurrency();
        feedbackText.setText(`${w.name.toUpperCase()} UPGRADED TO LV.${res.level}!`);
        refreshView();
      },
      { width: 250, height: 50, accentHex: COLORS.amberHex, fontSize: '14px', audio: gameAudio }
    );

    const refreshView = () => {
      const s = storage.getState();
      const w = WEAPONS[this.selectedIndex];
      const unlocked = s.unlockedWeapons.includes(w.id);
      const equipped = s.selectedWeaponId === w.id;
      const lv = s.weaponLevels?.[w.id] || 1;
      const stats = getWeaponStats(w.id, lv);
      const upgCost = getWeaponUpgradeCost(lv);

      iconSprite.setTexture(w.texture);
      nameText.setText(w.name.toUpperCase());
      descText.setText(w.desc);
      statsText.setText([
        `LEVEL          : ${unlocked ? `LV.${lv} / ${MAX_WEAPON_LEVEL}` : 'LOCKED'}`,
        `DAMAGE / SHOT  : ${stats.damage} (${stats.count}x projectile${stats.count > 1 ? 's' : ''})`,
        `FIRE COOLDOWN  : ${stats.cooldown}s`,
        `PROPERTIES     : ${[
          stats.homing ? 'HOMING' : '',
          stats.pierce > 0 ? `PIERCE ${stats.pierce}` : '',
          stats.splashRadius > 0 ? `AOE ${stats.splashRadius}px` : '',
          stats.meteorBonus > 1 ? `METEOR x${stats.meteorBonus}` : ''
        ].filter(Boolean).join(' • ') || 'STANDARD PULSE'}`
      ].join('\n'));

      equipBtn.setLabel(equipped ? 'EQUIPPED ✓' : unlocked ? 'EQUIP WEAPON' : `UNLOCK (${w.costCoins}C / ${w.costGems}G)`);
      equipBtn.setAccent(equipped ? COLORS.emeraldHex : unlocked ? COLORS.cyanHex : COLORS.amberHex);

      if (!unlocked) {
        upgradeBtn.setLabel('LOCKED');
        upgradeBtn.setAccent(0x64748b);
      } else if (lv >= MAX_WEAPON_LEVEL) {
        upgradeBtn.setLabel('MAX LEVEL ✓');
        upgradeBtn.setAccent(COLORS.emeraldHex);
      } else {
        upgradeBtn.setLabel(`UPGRADE (${upgCost.coins}C${upgCost.gems > 0 ? ` / ${upgCost.gems}G` : ''})`);
        upgradeBtn.setAccent(COLORS.amberHex);
      }

      wepButtons.forEach((btn, idx) => {
        const item = WEAPONS[idx];
        const isSel = idx === this.selectedIndex;
        const isEq = s.selectedWeaponId === item.id;
        const isUnl = s.unlockedWeapons.includes(item.id);
        btn.setLabel(`${isEq ? '★ ' : ''}${item.name.toUpperCase()}`);
        btn.setAccent(isSel ? COLORS.cyanHex : isUnl ? COLORS.amberHex : 0x475569);
      });
    };

    refreshView();
  }

  update(_time, delta) {
    this.updateBackdrop?.(Math.min(delta / 1000, 0.05));
  }
}
