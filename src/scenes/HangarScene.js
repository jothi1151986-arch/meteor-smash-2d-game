import Phaser from 'phaser';
import { COLORS, DEPTH } from '../config/constants.js';
import { SHIPS, getShipEffectiveStats } from '../data/ships.js';
import { storage } from '../systems/StorageSystem.js';
import { gameAudio } from './MenuScene.js';
import { createNeonButton, createPanelCard, createSceneHeader, createSpaceBackdrop } from '../ui/NeonUI.js';

/**
 * HangarScene for browsing, unlocking, equipping, and upgrading all 8 spaceships.
 */
export class HangarScene extends Phaser.Scene {
  constructor() {
    super({ key: 'HangarScene' });
    this.updateBackdrop = null;
    this.selectedIndex = 0;
  }

  create() {
    const { width } = this.scale;
    const state = storage.getState();
    this.selectedIndex = Math.max(0, SHIPS.findIndex((s) => s.id === state.selectedShipId));

    this.updateBackdrop = createSpaceBackdrop(this);
    const header = createSceneHeader(this, 'SPACESHIP HANGAR', storage, gameAudio, () => this.scene.start('MenuScene'));

    // Left: Ship List
    createPanelCard(this, 240, 396, 360, 520, COLORS.blueHex);
    const shipButtons = [];
    SHIPS.forEach((ship, idx) => {
      const btn = createNeonButton(
        this,
        240,
        175 + idx * 58,
        ship.name.toUpperCase(),
        () => {
          this.selectedIndex = idx;
          refreshView();
        },
        { width: 310, height: 46, fontSize: '13px', audio: gameAudio }
      );
      shipButtons.push(btn);
    });

    // Right: Ship Details & Upgrades
    createPanelCard(this, 825, 396, 740, 520, COLORS.cyanHex);
    const previewSprite = this.add.image(615, 250, SHIPS[0].texture).setScale(2.1).setDepth(DEPTH.HUD);
    this.tweens.add({ targets: previewSprite, y: 242, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    const nameText = this.add.text(720, 175, '', {
      fontFamily: 'Orbitron, Segoe UI, sans-serif',
      fontSize: '26px',
      fontStyle: 'bold',
      color: COLORS.cyanCss
    }).setDepth(DEPTH.HUD);

    const roleText = this.add.text(720, 212, '', {
      fontFamily: 'Consolas, monospace',
      fontSize: '14px',
      color: COLORS.purpleCss
    }).setDepth(DEPTH.HUD);

    const statsText = this.add.text(720, 248, '', {
      fontFamily: 'Consolas, monospace',
      fontSize: '15px',
      lineSpacing: 8,
      color: COLORS.textPrimary
    }).setDepth(DEPTH.HUD);

    const specialText = this.add.text(500, 395, '', {
      fontFamily: 'Consolas, monospace',
      fontSize: '14px',
      color: COLORS.emeraldCss,
      wordWrap: { width: 650 }
    }).setDepth(DEPTH.HUD);

    const hintText = this.add.text(500, 445, '', {
      fontFamily: 'Consolas, monospace',
      fontSize: '13px',
      color: COLORS.amberCss,
      wordWrap: { width: 650 }
    }).setDepth(DEPTH.HUD);

    const feedbackText = this.add.text(825, 632, '', {
      fontFamily: 'Consolas, monospace',
      fontSize: '14px',
      color: COLORS.emeraldCss
    }).setOrigin(0.5).setDepth(DEPTH.HUD);

    // Action button (Equip or Unlock)
    const primaryBtn = createNeonButton(this, 630, 505, 'EQUIP SHIP', () => handlePrimaryAction(), {
      width: 260,
      height: 46,
      accentHex: COLORS.cyanHex,
      fontSize: '14px',
      audio: gameAudio
    });

    // 4 Ship Upgrade buttons
    const upgradeSpecs = [
      ['HULL +20', 'hull', 550, 575],
      ['SPEED +22', 'speed', 735, 575],
      ['SHIELD +15', 'shield', 920, 575],
      ['POWER +10%', 'power', 1100, 575]
    ];
    const upgButtons = upgradeSpecs.map(([label, statKey, bx, by]) =>
      createNeonButton(this, bx, by, label, () => handleUpgrade(statKey), {
        width: 170,
        height: 44,
        accentHex: COLORS.amberHex,
        fontSize: '12px',
        audio: gameAudio
      })
    );

    const handlePrimaryAction = () => {
      const s = storage.getState();
      const ship = SHIPS[this.selectedIndex];
      const isUnlocked = s.unlockedShips.includes(ship.id);

      if (isUnlocked) {
        s.selectedShipId = ship.id;
        storage.save();
        feedbackText.setText(`${ship.name.toUpperCase()} EQUIPPED!`);
        refreshView();
        return;
      }

      if (s.currencies.coins >= ship.costCoins && s.currencies.gems >= ship.costGems) {
        s.currencies.coins -= ship.costCoins;
        s.currencies.gems -= ship.costGems;
        s.unlockedShips.push(ship.id);
        s.shipUpgrades[ship.id] = s.shipUpgrades[ship.id] || { hull: 0, speed: 0, shield: 0, power: 0 };
        s.selectedShipId = ship.id;
        storage.save();
        gameAudio.playPowerUp();
        header.refreshCurrency();
        feedbackText.setText(`UNLOCKED & EQUIPPED ${ship.name.toUpperCase()}!`);
        refreshView();
      } else {
        gameAudio.playDamage();
        feedbackText.setText(`NEED ${ship.costCoins} COINS & ${ship.costGems} GEMS`);
      }
    };

    const handleUpgrade = (statKey) => {
      const s = storage.getState();
      const ship = SHIPS[this.selectedIndex];
      if (!s.unlockedShips.includes(ship.id)) {
        feedbackText.setText('UNLOCK THIS SHIP FIRST TO UPGRADE');
        return;
      }
      const upg = s.shipUpgrades[ship.id] || { hull: 0, speed: 0, shield: 0, power: 0 };
      const curLv = upg[statKey] || 0;
      if (curLv >= 5) {
        feedbackText.setText(`${statKey.toUpperCase()} ALREADY AT MAX LEVEL (LV 5)`);
        return;
      }
      const cost = 100 + curLv * 80;
      if (s.currencies.coins < cost) {
        gameAudio.playDamage();
        feedbackText.setText(`NEED ${cost} COINS TO UPGRADE ${statKey.toUpperCase()}`);
        return;
      }
      s.currencies.coins -= cost;
      upg[statKey] = curLv + 1;
      s.shipUpgrades[ship.id] = upg;
      storage.save();
      gameAudio.playPowerUp();
      header.refreshCurrency();
      feedbackText.setText(`${statKey.toUpperCase()} UPGRADED TO LV ${upg[statKey]}!`);
      refreshView();
    };

    const refreshView = () => {
      const s = storage.getState();
      const ship = SHIPS[this.selectedIndex];
      const unlocked = s.unlockedShips.includes(ship.id);
      const equipped = s.selectedShipId === ship.id;
      const eff = getShipEffectiveStats(ship.id, s);
      const upg = s.shipUpgrades[ship.id] || { hull: 0, speed: 0, shield: 0, power: 0 };

      previewSprite.setTexture(ship.texture);
      nameText.setText(ship.name.toUpperCase());
      roleText.setText(`${ship.role.toUpperCase()} ${ship.hidden ? '[HIDDEN CLASS]' : ''}`);
      statsText.setText([
        `HULL HP   : ${eff.maxHp}  (Lv.${upg.hull || 0}/5)`,
        `SHIELD    : ${eff.maxShield}  (Lv.${upg.shield || 0}/5)`,
        `SPEED     : ${eff.speed}  (Lv.${upg.speed || 0}/5)`,
        `FIREPOWER : ${Math.round(eff.damageMul * 100)}%  (Lv.${upg.power || 0}/5)`
      ].join('\n'));

      specialText.setText(`SPECIAL ABILITY: ${ship.special.name.toUpperCase()} — ${ship.special.desc} (${ship.special.cooldown}s CD)`);
      hintText.setText(
        unlocked
          ? equipped
            ? 'STATUS: ACTIVE FLAGSHIP'
            : 'STATUS: READY TO DEPLOY'
          : `${ship.secretHint} | COST: ${ship.costCoins} COINS, ${ship.costGems} GEMS`
      );

      primaryBtn.setLabel(equipped ? 'EQUIPPED ✓' : unlocked ? 'EQUIP SHIP' : `UNLOCK (${ship.costCoins}C / ${ship.costGems}G)`);
      primaryBtn.setAccent(equipped ? COLORS.emeraldHex : unlocked ? COLORS.cyanHex : COLORS.amberHex);

      shipButtons.forEach((btn, i) => {
        const sh = SHIPS[i];
        const isSel = i === this.selectedIndex;
        const isEq = s.selectedShipId === sh.id;
        btn.setLabel(`${isEq ? '★ ' : ''}${sh.name.toUpperCase()}`);
        btn.setAccent(isSel ? COLORS.cyanHex : s.unlockedShips.includes(sh.id) ? COLORS.blueHex : 0x475569);
      });

      upgradeSpecs.forEach(([label, key], i) => {
        const lv = upg[key] || 0;
        const cost = 100 + lv * 80;
        upgButtons[i].setLabel(lv >= 5 ? `${key.toUpperCase()} MAX` : `${label} (${cost}C)`);
      });
    };

    refreshView();
  }

  update(_time, delta) {
    this.updateBackdrop?.(Math.min(delta / 1000, 0.05));
  }
}
