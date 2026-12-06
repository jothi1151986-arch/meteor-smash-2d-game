import { COLORS, DEPTH } from '../config/constants.js';

/**
 * In-game HUD overlay displaying Hull HP, Energy Shield, Score, Combo, Currencies, Wave, and Special CD.
 */
export class HudOverlay {
  constructor(scene, phaseLabel) {
    this.scene = scene;
    const { width } = scene.scale;

    // Left: Hull HP & Shield bars
    this.hpBg = scene.add.rectangle(134, 62, 200, 14, 0x0f172a, 0.9).setStrokeStyle(1.5, COLORS.emeraldHex, 0.7).setDepth(DEPTH.HUD);
    this.hpBar = scene.add.rectangle(36, 62, 196, 10, COLORS.emeraldHex, 0.95).setOrigin(0, 0.5).setDepth(DEPTH.HUD + 1);
    this.hpLabel = scene.add.text(24, 42, 'HULL', { fontFamily: 'Consolas, monospace', fontSize: '12px', color: COLORS.emeraldCss }).setDepth(DEPTH.HUD);

    this.shBg = scene.add.rectangle(134, 88, 200, 12, 0x0f172a, 0.9).setStrokeStyle(1.5, COLORS.cyanHex, 0.7).setDepth(DEPTH.HUD);
    this.shBar = scene.add.rectangle(36, 88, 196, 8, COLORS.cyanHex, 0.95).setOrigin(0, 0.5).setDepth(DEPTH.HUD + 1);
    this.shLabel = scene.add.text(24, 100, 'SHIELD', { fontFamily: 'Consolas, monospace', fontSize: '11px', color: COLORS.cyanCss }).setDepth(DEPTH.HUD);
    this.livesText = scene.add.text(24, 118, 'LIVES: ♥ ♥ ♥', { fontFamily: 'Consolas, monospace', fontSize: '13px', fontStyle: 'bold', color: COLORS.crimsonCss }).setDepth(DEPTH.HUD);

    // Center: Phase, Wave & Score + Combo
    this.phaseText = scene.add
      .text(width / 2, 22, phaseLabel, {
        fontFamily: 'Orbitron, Segoe UI, sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: COLORS.cyanCss
      })
      .setOrigin(0.5, 0)
      .setDepth(DEPTH.HUD);

    this.scoreText = scene.add
      .text(width / 2, 46, 'SCORE: 0', {
        fontFamily: 'Consolas, monospace',
        fontSize: '18px',
        fontStyle: 'bold',
        color: COLORS.textPrimary
      })
      .setOrigin(0.5, 0)
      .setDepth(DEPTH.HUD);

    this.comboText = scene.add
      .text(width / 2, 70, '', {
        fontFamily: 'Orbitron, Segoe UI, sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: COLORS.amberCss
      })
      .setOrigin(0.5, 0)
      .setDepth(DEPTH.HUD);

    // Right: Currencies, Special Ability & Buffs
    this.currencyText = scene.add
      .text(width - 24, 48, 'COINS: 0  |  GEMS: 0', {
        fontFamily: 'Consolas, monospace',
        fontSize: '14px',
        fontStyle: 'bold',
        color: COLORS.amberCss
      })
      .setOrigin(1, 0)
      .setDepth(DEPTH.HUD);

    this.specialText = scene.add
      .text(width - 24, 72, 'SPECIAL [SHIFT]: READY', {
        fontFamily: 'Consolas, monospace',
        fontSize: '12px',
        color: COLORS.purpleCss
      })
      .setOrigin(1, 0)
      .setDepth(DEPTH.HUD);

    this.buffText = scene.add
      .text(width - 24, 94, '', {
        fontFamily: 'Consolas, monospace',
        fontSize: '12px',
        color: COLORS.emeraldCss
      })
      .setOrigin(1, 0)
      .setDepth(DEPTH.HUD);
  }

  update(player, state) {
    if (!player) return;
    const hpRatio = Math.max(0, Math.min(1, player.hp / Math.max(1, player.maxHp)));
    const shRatio = Math.max(0, Math.min(1, player.shield / Math.max(1, player.maxShield)));

    this.hpBar.width = 196 * hpRatio;
    this.hpBar.setFillStyle(hpRatio < 0.3 ? COLORS.crimsonHex : COLORS.emeraldHex);
    this.hpLabel.setText(`HULL ${Math.ceil(player.hp)}/${player.maxHp}`);

    this.shBar.width = 196 * shRatio;
    this.shLabel.setText(`SHIELD ${Math.ceil(player.shield)}/${player.maxShield}`);

    const lives = Math.max(0, player.lives || 0);
    const maxLives = Math.max(lives, player.maxLives || 3);
    this.livesText.setText(`LIVES: ${'♥ '.repeat(lives)}${'♡ '.repeat(maxLives - lives)}`.trim());

    this.scoreText.setText(`SCORE: ${state.score.toLocaleString()}   |   WAVE ${state.wave}`);
    this.comboText.setText(state.combo > 1 ? `COMBO x${state.combo}` : '');
    this.currencyText.setText(`COINS: ${state.coins}  |  GEMS: ${state.gems}`);

    const cd = Math.ceil(player.specialCooldown);
    this.specialText.setText(cd > 0 ? `SPECIAL [SHIFT]: ${cd}s` : `SPECIAL [SHIFT]: ${player.shipDef.special.name.toUpperCase()} READY`);

    const buffs = [];
    if (state.freezeTimer > 0) buffs.push(`FREEZE ${Math.ceil(state.freezeTimer)}s`);
    if (player.rapidFireTimer > 0) buffs.push(`RAPID ${Math.ceil(player.rapidFireTimer)}s`);
    if (player.overdriveTimer > 0) buffs.push(`OVERDRIVE ${Math.ceil(player.overdriveTimer)}s`);
    if (player.magnetTimer > 0) buffs.push(`MAGNET ${Math.ceil(player.magnetTimer)}s`);
    if (player.aegisTimer > 0) buffs.push(`AEGIS ${Math.ceil(player.aegisTimer)}s`);
    this.buffText.setText(buffs.join(' • '));
  }
}
