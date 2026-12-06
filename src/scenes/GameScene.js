import Phaser from 'phaser';
import { COLORS, DEPTH } from '../config/constants.js';
import { getPhaseById } from '../data/phases.js';
import { Player } from '../entities/Player.js';
import { PowerUp } from '../entities/PowerUp.js';
import { Collectible } from '../entities/Collectible.js';
import { Boss } from '../entities/Boss.js';
import { storage } from '../systems/StorageSystem.js';
import { InputSystem } from '../systems/InputSystem.js';
import { SpawnSystem } from '../systems/SpawnSystem.js';
import { WeaponSystem } from '../systems/WeaponSystem.js';
import { VFXSystem } from '../systems/VFXSystem.js';
import { HazardSystem } from '../systems/HazardSystem.js';
import { HudOverlay } from '../ui/HudOverlay.js';
import { Projectile } from '../entities/Projectile.js';
import { evaluateAchievements } from '../data/achievements.js';
import { recordDailyMissionProgress } from '../systems/MissionSystem.js';
import { gameAudio } from './MenuScene.js';
import { createSpaceBackdrop } from '../ui/NeonUI.js';

/**
 * Core playable GameScene hosting player flight, combat waves, bosses, and HUD.
 */
export class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameScene' });
    this.mode = 'campaign';
    this.phaseId = 1;
    this.phaseData = null;
    this.player = null;
    this.cursors = null;
    this.wasd = null;
    this.updateBackdrop = null;
    this.isPaused = false;
  }

  init(data = {}) {
    this.mode = data.mode || 'campaign';
    this.phaseId = Number(data.phaseId || 1);
    this.phaseData = getPhaseById(this.phaseId);
    this.isPaused = false;
    this.phaseCompleted = false;
    this.activeBoss = null;
    this.runState = {
      score: 0,
      combo: 1,
      comboTimer: 0,
      maxCombo: 1,
      coins: 0,
      gems: 0,
      kills: 0,
      burningKills: 0,
      stealthKills: 0,
      enemyKills: 0,
      wave: 1,
      freezeTimer: 0,
      tookHullDamage: false,
      usedTimeFreeze: false
    };
  }

  create() {
    const { width, height } = this.scale;
    const state = storage.getState();

    this.physics.world.setBounds(24, 58, width - 48, height - 86);
    this.updateBackdrop = createSpaceBackdrop(this, {
      bgHex: this.phaseData.bgHex,
      nebulaA: this.phaseData.nebulaA,
      nebulaB: this.phaseData.nebulaB,
      speedMul: 1.6,
      phaseId: this.phaseData.id
    });

    this.player = new Player(this, width / 2, height * 0.82, state);
    this.inputSystem = new InputSystem(this, state.settings);
    this.vfx = new VFXSystem(this, state.settings.graphicsQuality);
    this.hazardSystem = new HazardSystem(this, this.phaseData);
    this.meteorGroup = this.physics.add.group();
    this.enemyGroup = this.physics.add.group();
    this.playerBullets = this.physics.add.group();
    this.enemyBullets = this.physics.add.group();
    this.powerUpGroup = this.physics.add.group();
    this.collectibleGroup = this.physics.add.group();
    this.bossGroup = this.physics.add.group();
    this.weaponSystem = new WeaponSystem(this, state);
    this.spawnSystem = new SpawnSystem(this, this.phaseData, this.mode);

    this.weaponText = this.add
      .text(24, height - 28, '', {
        fontFamily: 'Consolas, monospace',
        fontSize: '14px',
        fontStyle: 'bold',
        color: COLORS.emeraldCss
      })
      .setInteractive({ useHandCursor: true })
      .setDepth(DEPTH.HUD);
    this.weaponText.on('pointerdown', () => {
      this.weaponSystem.cycle(1);
      this.refreshWeaponHud();
    });
    this.refreshWeaponHud();

    this.physics.add.overlap(this.playerBullets, this.meteorGroup, (bullet, meteor) => {
      if (!bullet.active || !meteor.active) return;
      if (bullet.hitIds?.has(meteor)) return;
      bullet.hitIds?.add(meteor);

      const dmg = Math.round(bullet.damage * (bullet.meteorBonus || 1));
      this.vfx?.spawnHitSpark(bullet.x, bullet.y, COLORS.cyanHex);
      this.spawnFloatingText(meteor.x, meteor.y - 16, `-${dmg}`, COLORS.cyanCss);
      if (meteor.takeDamage(dmg)) {
        this.destroyMeteor(meteor, true);
      }

      if (bullet.splashRadius > 0) {
        this.applySplashDamage(bullet.x, bullet.y, bullet.splashRadius, Math.round(dmg * 0.65), meteor);
      }

      if (bullet.pierceLeft > 0) {
        bullet.pierceLeft -= 1;
      } else {
        bullet.destroy();
      }
    });

    this.physics.add.overlap(this.player, this.meteorGroup, (_player, meteor) => {
      if (!meteor.active || this.player.invulnTimer > 0 || this.player.aegisTimer > 0) {
        return;
      }
      this.applyPlayerDamage(meteor.damage || 18);
      this.destroyMeteor(meteor, false);
    });

    this.physics.add.overlap(this.player, this.enemyGroup, (_player, enemy) => {
      if (!enemy.active || this.player.invulnTimer > 0 || this.player.aegisTimer > 0) return;
      this.applyPlayerDamage(enemy.damage || 22);
      this.destroyEnemy(enemy);
    });

    this.physics.add.overlap(this.player, this.enemyBullets, (_player, bullet) => {
      if (!bullet.active) return;
      this.applyPlayerDamage(bullet.damage || 14);
      bullet.destroy();
    });

    this.physics.add.overlap(this.playerBullets, this.enemyGroup, (bullet, enemy) => {
      if (!bullet.active || !enemy.active) return;
      if (bullet.hitIds?.has(enemy)) return;
      bullet.hitIds?.add(enemy);
      const dmg = Math.round(bullet.damage);
      this.vfx?.spawnHitSpark(bullet.x, bullet.y, COLORS.purpleHex);
      this.spawnFloatingText(enemy.x, enemy.y - 18, `-${dmg}`, COLORS.amberCss);
      if (enemy.takeDamage(dmg)) {
        this.destroyEnemy(enemy);
      }
      if (bullet.pierceLeft > 0) bullet.pierceLeft -= 1;
      else bullet.destroy();
    });

    this.physics.add.overlap(this.player, this.powerUpGroup, (_player, pu) => {
      if (!pu.active) return;
      this.applyPowerUp(pu);
    });

    this.physics.add.overlap(this.player, this.collectibleGroup, (_player, item) => {
      if (!item.active) return;
      if (item.kind === 'gem') {
        this.runState.gems += item.value;
        this.spawnFloatingText(item.x, item.y, `+${item.value} GEM`, COLORS.purpleCss);
      } else {
        this.runState.coins += item.value;
        this.spawnFloatingText(item.x, item.y, `+${item.value}C`, COLORS.amberCss);
      }
      gameAudio.playCoin();
      item.destroy();
    });

    this.physics.add.overlap(this.playerBullets, this.bossGroup, (bullet, boss) => {
      if (!bullet.active || !boss.active) return;
      if (bullet.hitIds?.has(boss)) return;
      bullet.hitIds?.add(boss);
      const dmg = Math.round(bullet.damage);
      this.vfx?.spawnHitSpark(bullet.x, bullet.y, COLORS.crimsonHex);
      if (boss.takeDamage(dmg)) {
        this.defeatBoss(boss);
      }
      if (bullet.pierceLeft > 0) bullet.pierceLeft -= 1;
      else bullet.destroy();
    });

    this.physics.add.overlap(this.player, this.bossGroup, () => {
      this.applyPlayerDamage(24);
    });

    const modeTitle =
      this.mode === 'endless'
        ? 'ENDLESS SURVIVAL'
        : `PHASE ${this.phaseData.id}: ${this.phaseData.name.toUpperCase()}`;

    this.hud = new HudOverlay(this, modeTitle);

    const exitHint = this.add
      .text(width - 24, 20, '[ESC] PAUSE', {
        fontFamily: 'Consolas, monospace',
        fontSize: '14px',
        color: COLORS.amberCss
      })
      .setOrigin(1, 0)
      .setInteractive({ useHandCursor: true })
      .setDepth(DEPTH.HUD);

    exitHint.on('pointerdown', () => this.openPause());

    this.bannerText = this.add
      .text(width / 2, height * 0.25, '', {
        fontFamily: 'Orbitron, Segoe UI, sans-serif',
        fontSize: '24px',
        fontStyle: 'bold',
        color: COLORS.amberCss,
        stroke: '#03050e',
        strokeThickness: 5
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.HUD + 5);

    this.showBanner(
      this.mode === 'endless'
        ? 'ENDLESS SURVIVAL — SURVIVE THE SWARM'
        : `PHASE ${this.phaseData.id}: ${this.phaseData.name.toUpperCase()}`
    );

    if (!gameAudio.muted) {
      gameAudio.startMusic('combat');
    }
    this.input.once('pointerdown', async () => {
      const ok = await gameAudio.unlock();
      if (ok && !gameAudio.muted) {
        gameAudio.startMusic(this.activeBoss ? 'boss' : 'combat');
      }
    });

    this.events.once('shutdown', () => {
      this.hazardSystem?.destroy();
      this.inputSystem?.destroy?.();
    });
  }

  showBanner(msg) {
    if (!this.bannerText) return;
    this.bannerText.setText(msg).setAlpha(1);
    this.tweens.killTweensOf(this.bannerText);
    this.tweens.add({ targets: this.bannerText, alpha: 0, delay: 1700, duration: 500 });
  }

  openPause() {
    if (this.scene.isActive('PauseScene')) return;
    this.scene.pause();
    this.scene.launch('PauseScene');
  }

  update(_time, delta) {
    const dt = Math.min(delta / 1000, 0.05);
    const input = this.inputSystem.readFrameInput(this.player);

    if (input.pauseTriggered) {
      this.openPause();
      return;
    }

    this.updateBackdrop?.(dt, 1.35);
    if (this.runState.freezeTimer > 0) {
      this.runState.freezeTimer = Math.max(0, this.runState.freezeTimer - dt);
    }
    if (this.runState.comboTimer > 0) {
      this.runState.comboTimer -= dt;
      if (this.runState.comboTimer <= 0) {
        this.runState.combo = 1;
      }
    }

    if (this.player) {
      this.player.updateMovement(input.moveX, input.moveY, dt);
      if (input.specialTriggered && this.player.specialCooldown <= 0) {
        this.triggerShipSpecial();
      }
      if (input.weaponCycle !== 0) {
        this.weaponSystem.cycle(input.weaponCycle);
        this.refreshWeaponHud();
      } else if (input.weaponSlot >= 0 && this.weaponSystem.selectSlot(input.weaponSlot)) {
        this.refreshWeaponHud();
      }
      this.weaponSystem.update(dt, this.player, input.firing);
      this.hud?.update(this.player, this.runState);
    }

    const frozen = this.runState.freezeTimer > 0;
    const targets = [
      ...this.meteorGroup.getChildren(),
      ...this.enemyGroup.getChildren(),
      ...this.bossGroup.getChildren()
    ];
    this.playerBullets.getChildren().forEach((b) => b.tick?.(dt, targets));
    this.enemyBullets.getChildren().forEach((b) => b.tick?.(dt * (frozen ? 0.25 : 1), []));
    this.spawnSystem?.update(dt, frozen);
    this.hazardSystem?.update(dt, this.player, frozen);
    this.meteorGroup.getChildren().forEach((m) => m.tick?.(dt, frozen));
    this.enemyGroup.getChildren().forEach((e) => e.tick?.(dt, this.player, frozen));
    this.bossGroup.getChildren().forEach((boss) => boss.tick?.(dt, this.player, frozen));
    this.powerUpGroup.getChildren().forEach((p) => p.tick?.(dt));
    this.collectibleGroup.getChildren().forEach((c) => c.tick?.(dt, this.player));
    this.checkWaveProgression();
  }

  checkWaveProgression() {
    if (this.spawnSystem.waveKills < this.spawnSystem.waveTargetKills) {
      return;
    }

    if (this.mode === 'endless') {
      this.spawnSystem.wave += 1;
      this.runState.wave = this.spawnSystem.wave;
      this.spawnSystem.waveKills = 0;
      this.spawnSystem.waveTargetKills = 14 + this.spawnSystem.wave * 3;
      this.runState.coins += 50;
      this.runState.gems += this.runState.wave % 3 === 0 ? 1 : 0;
      this.player.shield = Math.min(this.player.maxShield, this.player.shield + 20);
      recordDailyMissionProgress(storage, 'wave', 1);
      gameAudio.playWaveClear();
      this.showBanner(`ENDLESS WAVE ${this.runState.wave}! (+50 COINS)`);
      if (this.runState.wave % 5 === 0 && !this.activeBoss) {
        this.spawnEndlessBoss(this.runState.wave);
      }
      return;
    }

    if (this.spawnSystem.wave < this.phaseData.waves) {
      this.spawnSystem.wave += 1;
      this.runState.wave = this.spawnSystem.wave;
      this.spawnSystem.waveKills = 0;
      recordDailyMissionProgress(storage, 'wave', 1);
      gameAudio.playWaveClear();
      this.showBanner(`WAVE ${this.runState.wave} / ${this.phaseData.waves}`);
      return;
    }

    if (this.phaseData.boss && !this.spawnSystem.bossSpawned) {
      this.spawnPhaseBoss();
      return;
    }

    if (!this.phaseCompleted && (!this.activeBoss || !this.activeBoss.active)) {
      this.completeCampaignPhase();
    }
  }

  spawnPhaseBoss() {
    this.spawnSystem.bossSpawned = true;
    this.showBanner(`WARNING: ${this.phaseData.boss.name} APPROACHING!`);
    gameAudio.playBossWarning();
    if (!gameAudio.muted) gameAudio.startMusic('boss');
    this.activeBoss = new Boss(this, this.phaseData.boss);
    this.bossGroup.add(this.activeBoss);
  }

  spawnEndlessBoss(wave) {
    const bosses = [
      { id: 'boss_asteroid_king', name: 'ENDLESS ASTEROID KING', texture: 'boss_asteroid_king', hp: 1400, pattern: 'meteor_barrage' },
      { id: 'boss_darkness_overlord', name: 'ENDLESS OVERLORD', texture: 'boss_darkness_overlord', hp: 2200, pattern: 'void_spiral' },
      { id: 'boss_alien_emperor', name: 'ENDLESS EMPEROR', texture: 'boss_alien_emperor', hp: 3100, pattern: 'imperial_fleet' },
      { id: 'boss_cosmic_destiny', name: 'ENDLESS OMEGA', texture: 'boss_cosmic_destiny', hp: 4200, pattern: 'omega_cataclysm' }
    ];
    const base = bosses[Math.floor((wave / 5 - 1) % bosses.length)];
    const scaled = { ...base, hp: Math.round(base.hp * (1 + (wave - 5) * 0.08)) };
    this.showBanner(`ENDLESS BOSS: ${scaled.name}!`);
    gameAudio.playBossWarning();
    if (!gameAudio.muted) gameAudio.startMusic('boss');
    this.activeBoss = new Boss(this, scaled);
    this.bossGroup.add(this.activeBoss);
  }

  defeatBoss(boss) {
    if (!boss || !boss.active) return;
    const { x, y } = boss;
    boss.destroy();
    this.activeBoss = null;
    this.vfx?.spawnExplosion(x, y, { color: COLORS.amberHex, secondary: COLORS.crimsonHex, scale: 2.6, count: 28 });
    gameAudio.playExplosion(1.6);
    if (storage.getState().settings.screenShake) {
      this.cameras.main.shake(320, 0.012);
    }
    this.runState.score += 2500;
    this.runState.coins += 120;
    this.runState.gems += 4;
    const s = storage.getState();
    s.stats.bossesDefeated = (s.stats.bossesDefeated || 0) + 1;

    if (this.mode === 'endless' && !gameAudio.muted) {
      gameAudio.startMusic('combat');
    } else if (this.mode === 'campaign' && !this.phaseCompleted) {
      this.time.delayedCall(900, () => {
        if (this.scene.isActive()) this.completeCampaignPhase();
      });
    }
  }

  evaluateSecretMission() {
    const id = this.phaseData.secretMission?.id;
    if (!id) return false;
    if (id === 'sec_p1_no_hit') return !this.runState.tookHullDamage;
    if (id === 'sec_p2_combo') return this.runState.maxCombo >= 6;
    if (id === 'sec_p3_burning') return this.runState.burningKills >= 15;
    if (id === 'sec_p4_fast') return this.player.hp / this.player.maxHp > 0.75;
    if (id === 'sec_p5_boss') return !this.runState.usedTimeFreeze;
    if (id === 'sec_p6_coins') return this.runState.coins >= 120;
    if (id === 'sec_p7_combo') return this.runState.maxCombo >= 8;
    if (id === 'sec_p8_raiders') return this.runState.enemyKills >= 15;
    if (id === 'sec_p9_survive') return this.player.shield >= this.player.maxShield * 0.9;
    if (id === 'sec_p10_void') return true;
    if (id === 'sec_p11_plasma') return this.runState.maxCombo >= 10;
    if (id === 'sec_p12_stealth') return this.runState.stealthKills >= 12;
    if (id === 'sec_p13_hull') return this.player.hp / this.player.maxHp > 0.8;
    if (id === 'sec_p14_storm') return this.player.hp > 0;
    if (id === 'sec_p15_emperor') return true;
    if (id === 'sec_p16_gems') return this.runState.gems >= 3;
    if (id === 'sec_p17_combo') return this.runState.maxCombo >= 12;
    if (id === 'sec_p18_destroy') return this.runState.kills >= 45;
    if (id === 'sec_p19_ready') return this.player.hp / this.player.maxHp > 0.6;
    if (id === 'sec_p20_legend') return true;
    return false;
  }

  completeCampaignPhase() {
    this.phaseCompleted = true;
    const s = storage.getState();
    const hpRatio = this.player.hp / Math.max(1, this.player.maxHp);
    const stars = hpRatio >= 0.8 ? 3 : hpRatio >= 0.45 ? 2 : 1;

    const rewardCoins = this.phaseData.rewardCoins + this.runState.coins;
    let rewardGems = this.phaseData.rewardGems + this.runState.gems;

    const secretCleared = this.evaluateSecretMission();
    let secretBonusGems = 0;
    if (secretCleared && !s.campaign.secretMissionsCompleted.includes(this.phaseData.secretMission.id)) {
      s.campaign.secretMissionsCompleted.push(this.phaseData.secretMission.id);
      secretBonusGems = this.phaseData.secretMission.bonusGems;
      rewardGems += secretBonusGems;
    }

    s.currencies.coins += rewardCoins;
    s.currencies.gems += rewardGems;
    s.stats.coinsCollected = (s.stats.coinsCollected || 0) + rewardCoins;
    s.stats.gemsCollected = (s.stats.gemsCollected || 0) + rewardGems;
    s.stats.highestCombo = Math.max(s.stats.highestCombo || 0, this.runState.maxCombo);
    s.stats.bestScore = Math.max(s.stats.bestScore || 0, this.runState.score);
    s.stats.totalRuns = (s.stats.totalRuns || 0) + 1;
    if (!this.runState.tookHullDamage) {
      s.stats.noHitWaveClears = (s.stats.noHitWaveClears || 0) + 1;
    }

    const prevStars = s.campaign.completedPhases[this.phaseId]?.stars || 0;
    s.campaign.completedPhases[this.phaseId] = { stars: Math.max(prevStars, stars), bestScore: this.runState.score };
    if (this.phaseId < 20) {
      s.campaign.highestUnlockedPhase = Math.max(s.campaign.highestUnlockedPhase || 1, this.phaseId + 1);
    }

    let unlockedShipName = '';
    if (this.phaseId === 10 && !s.unlockedShips.includes('void_harbinger')) {
      s.unlockedShips.push('void_harbinger');
      s.shipUpgrades.void_harbinger = { hull: 0, speed: 0, shield: 0, power: 0 };
      unlockedShipName = 'Void Harbinger';
    } else if (this.phaseId === 20 && !s.unlockedShips.includes('cosmic_legend')) {
      s.unlockedShips.push('cosmic_legend');
      s.shipUpgrades.cosmic_legend = { hull: 0, speed: 0, shield: 0, power: 0 };
      unlockedShipName = 'Cosmic Legend';
    }

    storage.recordLeaderboardScore({
      score: this.runState.score,
      mode: 'CAMPAIGN',
      phase: this.phaseId,
      shipId: s.selectedShipId
    });
    recordDailyMissionProgress(storage, 'wave', 1);
    if (this.runState.coins > 0) recordDailyMissionProgress(storage, 'coin', this.runState.coins);
    evaluateAchievements(storage);

    this.hazardSystem?.destroy();
    this.scene.start('VictoryScene', {
      phaseId: this.phaseId,
      phaseName: this.phaseData.name,
      stars,
      score: this.runState.score,
      maxCombo: this.runState.maxCombo,
      rewardCoins,
      rewardGems,
      secretCleared,
      secretBonusGems,
      unlockedShipName
    });
  }

  applyPowerUp(pu) {
    const type = pu.powerType;
    const label = pu.spec.label;
    pu.destroy();
    gameAudio.playPowerUp();
    this.spawnFloatingText(this.player.x, this.player.y - 36, label, COLORS.emeraldCss);

    if (type === 'shield') {
      this.player.shield = Math.min(this.player.maxShield, this.player.shield + 50);
    } else if (type === 'repair') {
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 35);
    } else if (type === 'rapid') {
      this.player.rapidFireTimer = 7;
    } else if (type === 'overdrive') {
      this.player.overdriveTimer = 6;
    } else if (type === 'freeze') {
      this.runState.freezeTimer = 5;
      this.runState.usedTimeFreeze = true;
    } else if (type === 'magnet') {
      this.player.magnetTimer = 9;
    }
  }

  triggerShipSpecial() {
    const spec = this.player.shipDef.special;
    this.player.specialCooldown = spec.cooldown;
    gameAudio.playSpecial();
    this.spawnFloatingText(this.player.x, this.player.y - 40, spec.name.toUpperCase(), COLORS.purpleCss);

    if (spec.id === 'overdrive') {
      this.player.overdriveTimer = 4.5;
    } else if (spec.id === 'aegis_dome') {
      this.player.aegisTimer = 5;
      this.player.shield = this.player.maxShield;
    } else if (spec.id === 'time_freeze') {
      this.runState.freezeTimer = 4.5;
      this.runState.usedTimeFreeze = true;
    } else if (spec.id === 'hydra_salvo') {
      for (let i = 0; i < 12; i += 1) {
        const ang = -Math.PI + (i / 11) * Math.PI;
        this.playerBullets.add(
          new Projectile(this, this.player.x, this.player.y - 16, 'proj_plasma', {
            vx: Math.cos(ang) * 620,
            vy: Math.sin(ang) * 620,
            speed: 620,
            damage: 45,
            homing: true
          })
        );
      }
    } else {
      // Radial EMP / Solar Nova / Void Purge / Cosmic Judgment shockwave
      this.vfx?.spawnExplosion(this.player.x, this.player.y, { color: COLORS.purpleHex, scale: 3.2, count: 24 });
      if (spec.id === 'void_rift' || spec.id === 'cosmic_judgment') {
        this.player.shield = this.player.maxShield;
      }
      this.meteorGroup.getChildren().forEach((m) => {
        if (m.active && m.takeDamage(140)) this.destroyMeteor(m, false);
      });
      this.enemyGroup.getChildren().forEach((e) => {
        if (e.active && e.takeDamage(140)) this.destroyEnemy(e);
      });
    }
  }

  refreshWeaponHud() {
    if (!this.weaponText || !this.weaponSystem) return;
    const w = this.weaponSystem.getActiveWeaponStats();
    this.weaponText.setText(`WEAPON [Q/E]: ${w.name.toUpperCase()} LV.${w.level}`);
  }

  applyPlayerDamage(amount) {
    if (!this.player || this.player.invulnTimer > 0 || this.player.aegisTimer > 0) return;
    let remaining = amount;
    if (this.player.shield > 0) {
      const absorbed = Math.min(this.player.shield, remaining);
      this.player.shield -= absorbed;
      remaining -= absorbed;
    }
    if (remaining > 0) {
      this.runState.tookHullDamage = true;
    }
    this.player.hp = Math.max(0, this.player.hp - remaining);
    this.player.invulnTimer = 0.85;
    this.player.shieldRegenDelay = 3.5;
    gameAudio.playDamage();
    if (storage.getState().settings.screenShake) {
      this.cameras.main.shake(150, 0.008);
    }
    if (this.player.hp <= 0) {
      this.player.lives = Math.max(0, (this.player.lives ?? 1) - 1);
      if (this.player.lives > 0) {
        this.vfx?.spawnExplosion(this.player.x, this.player.y, {
          color: COLORS.crimsonHex,
          secondary: COLORS.amberHex,
          scale: 1.6,
          count: 18
        });
        gameAudio.playExplosion(1.1);
        this.player.respawn(this.scale.width / 2, this.scale.height * 0.82);
        this.showBanner(`HULL BREACHED — ${this.player.lives} ${this.player.lives === 1 ? 'LIFE' : 'LIVES'} LEFT`);
      } else {
        this.handleGameOver();
      }
    }
  }

  handleGameOver() {
    const s = storage.getState();
    s.currencies.coins += this.runState.coins;
    s.currencies.gems += this.runState.gems;
    s.stats.coinsCollected = (s.stats.coinsCollected || 0) + this.runState.coins;
    s.stats.gemsCollected = (s.stats.gemsCollected || 0) + this.runState.gems;
    s.stats.highestCombo = Math.max(s.stats.highestCombo || 0, this.runState.maxCombo);
    s.stats.bestScore = Math.max(s.stats.bestScore || 0, this.runState.score);
    s.stats.totalRuns = (s.stats.totalRuns || 0) + 1;
    if (this.mode === 'endless') {
      s.stats.endlessBestScore = Math.max(s.stats.endlessBestScore || 0, this.runState.score);
      s.stats.endlessBestWave = Math.max(s.stats.endlessBestWave || 0, this.runState.wave);
    }
    storage.recordLeaderboardScore({
      score: this.runState.score,
      mode: this.mode.toUpperCase(),
      phase: this.mode === 'endless' ? this.runState.wave : this.phaseId,
      shipId: s.selectedShipId
    });
    if (this.runState.coins > 0) recordDailyMissionProgress(storage, 'coin', this.runState.coins);
    evaluateAchievements(storage);
    this.scene.start('GameOverScene', {
      mode: this.mode,
      phaseId: this.phaseId,
      score: this.runState.score,
      kills: this.runState.kills,
      coins: this.runState.coins,
      gems: this.runState.gems
    });
  }

  spawnFloatingText(x, y, label, color = COLORS.textPrimary) {
    const txt = this.add
      .text(x, y, label, {
        fontFamily: 'Consolas, monospace',
        fontSize: '14px',
        fontStyle: 'bold',
        color
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.VFX + 2);
    this.tweens.add({
      targets: txt,
      y: y - 34,
      alpha: 0,
      duration: 520,
      onComplete: () => txt.destroy()
    });
  }

  applySplashDamage(cx, cy, radius, damage, ignoreTarget = null) {
    const ring = this.add
      .circle(cx, cy, 10, COLORS.amberHex, 0.25)
      .setStrokeStyle(2.5, COLORS.amberHex, 0.9)
      .setDepth(DEPTH.VFX);
    this.tweens.add({
      targets: ring,
      radius,
      alpha: 0,
      duration: 240,
      onComplete: () => ring.destroy()
    });

    this.meteorGroup.getChildren().forEach((m) => {
      if (!m.active || m === ignoreTarget) return;
      if (Phaser.Math.Distance.Between(cx, cy, m.x, m.y) <= radius) {
        if (m.takeDamage(damage)) {
          this.destroyMeteor(m, true);
        }
      }
    });

    this.enemyGroup.getChildren().forEach((e) => {
      if (!e.active || e === ignoreTarget) return;
      if (Phaser.Math.Distance.Between(cx, cy, e.x, e.y) <= radius) {
        if (e.takeDamage(damage)) {
          this.destroyEnemy(e);
        }
      }
    });

    this.bossGroup.getChildren().forEach((b) => {
      if (!b.active || b === ignoreTarget) return;
      if (Phaser.Math.Distance.Between(cx, cy, b.x, b.y) <= radius + 40) {
        if (b.takeDamage(damage)) {
          this.defeatBoss(b);
        }
      }
    });
  }

  registerScoreKill(baseScore) {
    this.runState.kills += 1;
    this.runState.combo = Math.min(10, this.runState.combo + 1);
    this.runState.comboTimer = 3.2;
    this.runState.maxCombo = Math.max(this.runState.maxCombo, this.runState.combo);
    const earned = Math.round(baseScore * this.runState.combo);
    this.runState.score += earned;
    this.spawnSystem.waveKills += 1;
    return earned;
  }

  destroyMeteor(meteor, splitAllowed = true) {
    if (!meteor || !meteor.active) return;
    const { x, y, tier, meteorType, spec } = meteor;
    meteor.destroy();
    if (meteorType === 'burning') this.runState.burningKills += 1;
    const earned = this.registerScoreKill(spec.score);
    const s = storage.getState();
    s.stats.meteorsDestroyed = (s.stats.meteorsDestroyed || 0) + 1;
    recordDailyMissionProgress(storage, 'meteor', 1);
    const colorMap = {
      burning: COLORS.amberHex,
      frozen: 0x7dd3fc,
      crystal: COLORS.purpleHex,
      rare: 0xffd700
    };
    this.vfx?.spawnExplosion(x, y, {
      color: colorMap[meteorType] ?? COLORS.cyanHex,
      secondary: COLORS.purpleHex,
      scale: tier * 0.45 + 0.35,
      count: 10 + tier * 4
    });
    gameAudio.playExplosion(tier * 0.5);
    if (storage.getState().settings.screenShake && tier >= 2) {
      this.cameras.main.shake(90, tier === 3 ? 0.006 : 0.003);
    }
    this.spawnFloatingText(x, y, `+${earned}`, spec.isRare ? COLORS.amberCss : COLORS.emeraldCss);

    if (spec.isRare || Math.random() < 0.14) {
      this.powerUpGroup?.add(new PowerUp(this, x, y));
    }
    this.collectibleGroup?.add(new Collectible(this, x, y, 'coin', spec.coins || 5));
    if (spec.isRare || Math.random() < 0.08) {
      this.collectibleGroup?.add(new Collectible(this, x + 14, y - 6, 'gem', 1));
    }

    // Elemental Meteor Evolution & Split Mechanics
    if (meteorType === 'burning' && tier >= 2) {
      this.applySplashDamage(x, y, 85, 22, meteor);
    } else if (meteorType === 'frozen') {
      this.runState.freezeTimer = Math.max(this.runState.freezeTimer, 1.2);
    }

    if (splitAllowed && tier > 1) {
      const splitCount = meteorType === 'crystal' ? 3 : 2;
      const evolvedType = meteorType === 'iron' ? 'stone' : meteorType;
      for (let i = 0; i < splitCount; i += 1) {
        const offset = splitCount === 3 ? (i - 1) : (i === 0 ? -1 : 1);
        this.spawnSystem.spawnMeteor({
          x: x + offset * 14,
          y,
          type: evolvedType,
          tier: tier - 1,
          vx: offset * (85 + Math.random() * 55),
          vy: 145 + Math.random() * 65
        });
      }
    }
  }

  destroyEnemy(enemy) {
    if (!enemy || !enemy.active) return;
    const { x, y, spec, enemyType } = enemy;
    enemy.destroy();
    this.runState.enemyKills += 1;
    if (enemyType === 'stealth') this.runState.stealthKills += 1;
    const earned = this.registerScoreKill(spec.score);
    const s = storage.getState();
    s.stats.enemiesDestroyed = (s.stats.enemiesDestroyed || 0) + 1;
    recordDailyMissionProgress(storage, 'enemy', 1);
    this.vfx?.spawnExplosion(x, y, { color: COLORS.crimsonHex, secondary: COLORS.amberHex, scale: 1.05, count: 16 });
    gameAudio.playExplosion(0.95);
    this.spawnFloatingText(x, y, `+${earned}`, COLORS.amberCss);
    this.collectibleGroup?.add(new Collectible(this, x, y, 'coin', spec.coins || 10));
    if (Math.random() < 0.16) {
      this.collectibleGroup?.add(new Collectible(this, x - 10, y, 'gem', 1));
    }
  }
}
