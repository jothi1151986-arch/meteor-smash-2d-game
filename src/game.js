import { Player } from './player.js';
import { Meteor, createSplitChildren, METEOR_TYPES } from './meteor.js';
import { EnemyShip } from './enemies.js';
import { Boss } from './bosses.js';
import { getLevelById } from './levels.js';
import { getWeaponStats, fireWeapon } from './weapons.js';
import { PowerUpPickup, ResourceDrop } from './powerups.js';
import { EnvironmentRenderer } from './environments.js';
import { AbilityManager } from './abilities.js';
import { ParticleSystem } from './particles.js';
import { circlesCollide, distanceSq } from './collision.js';
import { evaluateAchievements } from './achievements.js';

export const WORLD_WIDTH = 1200;
export const WORLD_HEIGHT = 720;

export class GameEngine {
  constructor({ canvas, storage, audio, onStateChange, onAchievementToast, onHudUpdate }) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.storage = storage;
    this.audio = audio;
    this.onStateChange = onStateChange;
    this.onAchievementToast = onAchievementToast;
    this.onHudUpdate = onHudUpdate;

    this.state = 'menu'; // 'menu' | 'playing' | 'paused' | 'victory' | 'gameover'
    this.mode = 'campaign'; // 'campaign' | 'survival'
    this.levelId = 1;
    this.levelDef = getLevelById(1);

    this.env = new EnvironmentRenderer(WORLD_WIDTH, WORLD_HEIGHT);
    this.particles = new ParticleSystem();
    this.abilities = new AbilityManager();

    this.player = null;
    this.meteors = [];
    this.enemies = [];
    this.projectiles = [];
    this.enemyBullets = [];
    this.powerups = [];
    this.drops = [];
    this.boss = null;

    this.time = 0;
    this.lastFrame = 0;
    this.rafId = null;
    this.shakeAmount = 0;

    // Run stats
    this.score = 0;
    this.runCoins = 0;
    this.meteorsKilledRun = 0;
    this.objectiveKills = 0;
    this.survivalWave = 1;
    this.comboKills = 0;
    this.comboTimer = 0;
    this.comboMult = 1;
    this.maxComboRun = 1;

    this.meteorSpawnTimer = 0.6;
    this.enemySpawnTimer = 4.0;
    this.bossSpawned = false;
    this.bossWarningTimer = 0;
    this.bossDefeatedBanner = 0;

    this.input = {
      moveX: 0,
      moveY: 0,
      firing: false,
      pointerActive: false,
      pointerX: WORLD_WIDTH / 2,
      pointerY: WORLD_HEIGHT - 100
    };

    this.applySettings();
    this.configureCanvasDpr();
  }

  configureCanvasDpr() {
    if (typeof window === 'undefined') return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = WORLD_WIDTH * dpr;
    this.canvas.height = WORLD_HEIGHT * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  applySettings() {
    const s = this.storage.data.settings;
    this.particles.setQuality(s.graphics);
    this.audio.updateSettings(s);
  }

  startLoop() {
    this.lastFrame = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrame) / 1000));
      this.lastFrame = now;
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  startCampaignLevel(levelId) {
    this.mode = 'campaign';
    this.levelId = levelId;
    this.levelDef = getLevelById(levelId);
    this.setupMatch();
  }

  startSurvivalMode() {
    this.mode = 'survival';
    this.levelId = 0;
    this.levelDef = {
      id: 0,
      name: 'Endless Survival',
      environment: 'dark_nebula',
      targetCount: 999999,
      meteorTypes: ['normal', 'fast', 'giant', 'explosive', 'frozen', 'armored', 'splitting', 'energy'],
      enemyTypes: ['scout', 'interceptor', 'gunship', 'raider', 'carrier'],
      spawnInterval: 0.85,
      enemyInterval: 4.5,
      difficulty: 1.15,
      allowEvolution: true,
      bossId: null,
      rewardCoins: 0
    };
    this.setupMatch();
  }

  setupMatch() {
    const save = this.storage.data;
    save.stats.gamesPlayed += 1;
    this.storage.save();

    this.env.setEnvironment(this.levelDef.environment);
    this.particles.clear();
    this.abilities.reset();

    const shipId = save.equippedShip;
    const shipUpg = save.shipUpgrades[shipId] || { hull: 1, thrusters: 1, reactor: 1 };
    this.player = new Player(WORLD_WIDTH, WORLD_HEIGHT, shipId, shipUpg);

    this.meteors = [];
    this.enemies = [];
    this.projectiles = [];
    this.enemyBullets = [];
    this.powerups = [];
    this.drops = [];
    this.boss = null;

    this.score = 0;
    this.runCoins = 0;
    this.meteorsKilledRun = 0;
    this.objectiveKills = 0;
    this.survivalWave = 1;
    this.comboKills = 0;
    this.comboTimer = 0;
    this.comboMult = 1;
    this.maxComboRun = 1;

    this.meteorSpawnTimer = 0.5;
    this.enemySpawnTimer = 3.2;
    this.bossSpawned = false;
    this.bossWarningTimer = 0;
    this.bossDefeatedBanner = 0;
    this.shakeAmount = 0;

    this.state = 'playing';
    this.audio.startMusic(false);
    this.onStateChange(this.state);
    this.emitHud();
  }

  pause() {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    this.onStateChange('paused');
  }

  resume() {
    if (this.state !== 'paused') return;
    this.state = 'playing';
    this.onStateChange('playing');
  }

  quitToMenu() {
    this.state = 'menu';
    this.boss = null;
    this.audio.setBossIntensity(false);
    this.env.setEnvironment('earth_orbit');
    this.onStateChange('menu');
  }

  addShake(amount) {
    if (!this.storage.data.settings.screenShake) return;
    this.shakeAmount = Math.min(22, this.shakeAmount + amount);
  }

  triggerFlash(color = 'rgba(239, 68, 68, 0.35)') {
    if (typeof document === 'undefined') return;
    const el = document.getElementById('screen-flash');
    if (!el) return;
    el.style.background = color;
    el.style.opacity = '1';
    setTimeout(() => {
      el.style.opacity = '0';
    }, 110);
  }

  triggerAbility(abilityId) {
    if (this.state !== 'playing') return false;
    return this.abilities.activate(abilityId, {
      player: this.player,
      particles: this.particles,
      audio: this.audio,
      meteors: this.meteors,
      enemies: this.enemies,
      enemyBullets: this.enemyBullets,
      boss: this.boss,
      addShake: (v) => this.addShake(v),
      damageTargetFn: (target, dmg, pierce) => this.applyDamageToTarget(target, dmg, pierce)
    });
  }

  update(dt) {
    this.time += dt;

    if (this.state === 'menu') {
      this.env.update(dt, 0.65);
      return;
    }
    if (this.state !== 'playing') return;

    if (this.shakeAmount > 0) {
      this.shakeAmount = Math.max(0, this.shakeAmount - 38 * dt);
    }

    const slowScale = this.abilities.timeFreezeTimer > 0 ? 0.12 : this.player.powerUps.slow_motion > 0 ? 0.42 : 1.0;
    this.env.update(dt, slowScale);

    // Combo decay
    if (this.comboTimer > 0) {
      this.comboTimer = Math.max(0, this.comboTimer - dt);
      if (this.comboTimer === 0) {
        this.comboKills = 0;
        this.comboMult = 1;
      }
    }

    // Player update & weapon firing
    this.player.update(dt, this.input);
    const shouldFire = this.input.firing || this.storage.data.settings.autoFire;
    if (shouldFire && this.player.alive && this.player.fireCooldown <= 0) {
      const eqWep = this.storage.data.equippedWeapon;
      const wLevel = this.storage.data.weaponLevels[eqWep] || 1;
      const wStats = getWeaponStats(eqWep, wLevel);
      this.player.fireCooldown = wStats.cooldown / this.player.getFireRateMultiplier();
      const targets = [...this.meteors, ...this.enemies];
      if (this.boss) targets.push(this.boss);
      fireWeapon({
        player: this.player,
        weaponStats: wStats,
        projectiles: this.projectiles,
        targets,
        particles: this.particles,
        audio: this.audio
      });
    }

    // Special Abilities update
    const allTargets = [...this.enemies, ...this.meteors];
    if (this.boss) allTargets.unshift(this.boss);
    this.abilities.update(dt, {
      player: this.player,
      projectiles: this.projectiles,
      targets: allTargets,
      worldWidth: WORLD_WIDTH,
      particles: this.particles
    });

    // Apply any instant chain lightning damage queued this frame
    for (const t of allTargets) {
      if (t._pendingLightningDmg) {
        const d = t._pendingLightningDmg;
        t._pendingLightningDmg = 0;
        this.applyDamageToTarget(t, d, false);
      }
    }

    // Spawning logic (Campaign vs Survival)
    this.updateSpawners(dt, slowScale);

    // Update Projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.update(dt, allTargets, this.particles);
      if (p.life <= 0 || p.y < -40 || p.y > WORLD_HEIGHT + 40 || p.x < -40 || p.x > WORLD_WIDTH + 40) {
        this.projectiles.splice(i, 1);
      }
    }

    // Update Meteors
    for (let i = this.meteors.length - 1; i >= 0; i--) {
      const m = this.meteors[i];
      m.update(dt, slowScale, this.particles);
      if (m.y > WORLD_HEIGHT + 80 || m.x < -110 || m.x > WORLD_WIDTH + 110) {
        this.meteors.splice(i, 1);
      }
    }

    // Update Enemies
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      e.update(dt, slowScale, this.player, this.enemyBullets, WORLD_WIDTH, (type, sx, sy) => {
        this.enemies.push(new EnemyShip(type, sx, sy, this.getEffectiveDifficulty()));
      });
      if (e.y > WORLD_HEIGHT + 70) {
        this.enemies.splice(i, 1);
      }
    }

    // Update Boss
    if (this.boss) {
      this.boss.update(
        dt,
        slowScale,
        this.player,
        this.enemyBullets,
        (mType, sx, sy) => {
          this.meteors.push(
            new Meteor({
              type: mType,
              x: sx,
              y: sy,
              difficulty: this.getEffectiveDifficulty(),
              allowEvolution: false
            })
          );
        },
        (eType, sx, sy) => {
          this.enemies.push(new EnemyShip(eType, sx, sy, this.getEffectiveDifficulty()));
        }
      );
    }

    // Update Enemy Bullets
    for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
      const b = this.enemyBullets[i];
      b.update(dt, slowScale);
      if (b.life <= 0 || b.y > WORLD_HEIGHT + 30 || b.y < -30 || b.x < -30 || b.x > WORLD_WIDTH + 30) {
        this.enemyBullets.splice(i, 1);
      }
    }

    // Update Power-ups & Drops
    for (let i = this.powerups.length - 1; i >= 0; i--) {
      const pu = this.powerups[i];
      pu.update(dt, this.player);
      if (pu.y > WORLD_HEIGHT + 40) this.powerups.splice(i, 1);
    }
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      d.update(dt, this.player);
      if (d.y > WORLD_HEIGHT + 40) this.drops.splice(i, 1);
    }

    this.handleCollisions();
    this.cleanupDestroyedEntities();
    this.particles.update(dt);
    this.emitHud();
  }

  getEffectiveDifficulty() {
    if (this.mode === 'survival') {
      return 1.1 + (this.survivalWave - 1) * 0.35;
    }
    return this.levelDef.difficulty;
  }

  updateSpawners(dt, slowScale) {
    const effDt = dt * slowScale;
    const diff = this.getEffectiveDifficulty();

    // Boss warning countdown
    if (this.bossWarningTimer > 0) {
      this.bossWarningTimer -= dt;
      if (this.bossWarningTimer <= 0 && !this.boss) {
        const bId = this.mode === 'survival' ? this.pickSurvivalBoss() : this.levelDef.bossId;
        this.boss = new Boss(bId, WORLD_WIDTH, diff);
        this.audio.setBossIntensity(true);
      }
    }

    // Campaign Boss trigger once objective meteors cleared
    if (this.mode === 'campaign' && this.levelDef.bossId && !this.bossSpawned && this.objectiveKills >= this.levelDef.targetCount) {
      this.bossSpawned = true;
      this.bossWarningTimer = 2.4;
      this.audio.playBossWarning();
    }

    const pauseHeavySpawns = this.bossWarningTimer > 0;
    if (pauseHeavySpawns) return;

    // Meteor spawner
    this.meteorSpawnTimer -= effDt;
    const interval = this.mode === 'survival' ? Math.max(0.38, 0.92 - this.survivalWave * 0.045) : this.levelDef.spawnInterval;
    if (this.meteorSpawnTimer <= 0 && this.meteors.length < 22) {
      this.meteorSpawnTimer = interval * (this.boss ? 1.55 : 1);
      const types = this.levelDef.meteorTypes;
      const type = types[Math.floor(Math.random() * types.length)];
      this.meteors.push(
        new Meteor({
          type,
          x: 55 + Math.random() * (WORLD_WIDTH - 110),
          y: -45,
          difficulty: diff,
          allowEvolution: this.levelDef.allowEvolution || (this.mode === 'survival' && this.survivalWave >= 3)
        })
      );
    }

    // Enemy spawner
    if (this.levelDef.enemyTypes.length > 0 && !this.boss) {
      this.enemySpawnTimer -= effDt;
      const eInt = this.mode === 'survival' ? Math.max(2.2, 5.2 - this.survivalWave * 0.25) : this.levelDef.enemyInterval;
      if (this.enemySpawnTimer <= 0 && this.enemies.length < 6) {
        this.enemySpawnTimer = eInt;
        const eTypes = this.levelDef.enemyTypes;
        const eType = eTypes[Math.floor(Math.random() * eTypes.length)];
        this.enemies.push(new EnemyShip(eType, 70 + Math.random() * (WORLD_WIDTH - 140), -35, diff));
      }
    }
  }

  pickSurvivalBoss() {
    const order = ['giant_alien_destroyer', 'meteor_king', 'dark_galaxy_dragon', 'cosmic_titan', 'final_universe_destroyer'];
    const idx = Math.floor((this.survivalWave / 5 - 1)) % order.length;
    return order[Math.max(0, idx)];
  }

  applyDamageToTarget(target, dmg, armorPiercing = false) {
    if (!target || target.hp <= 0) return;
    if (target instanceof Meteor) {
      target.takeDamage(dmg, armorPiercing);
      this.audio.playMeteorHit(target.type === 'armored');
    } else {
      target.takeDamage(dmg);
    }
    this.particles.spawnBurst(target.x, target.y, '#e2e8f0', 4, 110, 2.2, 0.25);
  }

  handleCollisions() {
    // 1. Player Projectiles vs Meteors / Enemies / Boss
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      let consumed = false;

      const hitList = [...this.meteors, ...this.enemies];
      if (this.boss) hitList.push(this.boss);

      for (const target of hitList) {
        if (target.hp <= 0) continue;
        const tid = target.id || 'boss';
        if (p.hitIds.has(tid)) continue;

        if (circlesCollide(p, target)) {
          p.hitIds.add(tid);
          this.applyDamageToTarget(target, p.damage, p.armorPiercing);

          // Splash damage (Plasma / Rocket / Ultimate)
          if (p.splashRadius > 0) {
            this.particles.spawnRing(p.x, p.y, p.splashRadius, p.color, 0.28, 3);
            this.audio.playExplosion(false);
            const rSq = p.splashRadius * p.splashRadius;
            for (const other of hitList) {
              if (other === target || other.hp <= 0) continue;
              if (distanceSq(p.x, p.y, other.x, other.y) <= rSq) {
                this.applyDamageToTarget(other, Math.round(p.damage * 0.55), p.armorPiercing);
              }
            }
          }

          p.pierce -= 1;
          if (p.pierce <= 0) {
            consumed = true;
            break;
          }
        }
      }

      if (consumed) this.projectiles.splice(i, 1);
    }

    // 2. Player vs Power-ups & Drops
    if (this.player.alive) {
      for (let i = this.powerups.length - 1; i >= 0; i--) {
        const pu = this.powerups[i];
        if (circlesCollide(this.player, pu)) {
          pu.apply(this.player, this.particles, this.audio);
          this.powerups.splice(i, 1);
        }
      }
      for (let i = this.drops.length - 1; i >= 0; i--) {
        const d = this.drops[i];
        if (circlesCollide(this.player, d)) {
          if (d.kind === 'coin') {
            this.runCoins += d.value;
            this.storage.addCoins(d.value);
            this.audio.playCoin();
            this.particles.spawnFloatingText(d.x, d.y, `+${d.value}`, '#fbbf24', 12);
          } else {
            const bonus = this.player.stats.id === 'nova_striker' ? 1.1 : 1.0;
            this.player.energy = Math.min(this.player.maxEnergy, this.player.energy + Math.round(d.value * bonus));
            this.audio.playPowerUp();
            this.particles.spawnFloatingText(d.x, d.y, '+ENERGY', '#c084fc', 11);
          }
          this.drops.splice(i, 1);
        }
      }
    }

    // 3. Player vs Meteors, Enemies, Enemy Bullets, Boss
    if (!this.player.alive) return;

    const energyShield = this.abilities.energyShieldTimer > 0;

    for (const m of this.meteors) {
      if (m.hp <= 0) continue;
      if (circlesCollide(this.player, m)) {
        if (energyShield) {
          m.takeDamage(999, true);
          this.particles.spawnRing(m.x, m.y, 48, '#00f5d4', 0.25, 3);
        } else {
          const dmg = Math.round(22 + m.radius * 0.45);
          const res = this.player.takeDamage(dmg, true);
          if (res.hit) {
            if (m.type === 'frozen') this.player.applyChill(2.5);
            this.onPlayerDamaged(res);
          }
          m.takeDamage(60, true);
        }
      }
    }

    for (const e of this.enemies) {
      if (e.hp <= 0) continue;
      if (circlesCollide(this.player, e)) {
        if (energyShield) {
          e.takeDamage(999);
        } else {
          const res = this.player.takeDamage(32, true);
          if (res.hit) this.onPlayerDamaged(res);
          e.takeDamage(80);
        }
      }
    }

    if (this.boss && circlesCollide(this.player, this.boss)) {
      if (!energyShield) {
        const res = this.player.takeDamage(38, true);
        if (res.hit) this.onPlayerDamaged(res);
      }
    }

    for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
      const b = this.enemyBullets[i];
      if (circlesCollide(this.player, b)) {
        this.enemyBullets.splice(i, 1);
        if (!energyShield) {
          const res = this.player.takeDamage(b.damage, false);
          if (res.hit) this.onPlayerDamaged(res);
        } else {
          this.particles.spawnBurst(b.x, b.y, '#00f5d4', 5, 120, 2.5, 0.2);
        }
      }
    }
  }

  onPlayerDamaged(res) {
    this.audio.playPlayerHit();
    this.addShake(res.lostLife ? 14 : 7);
    this.triggerFlash('rgba(239, 68, 68, 0.35)');
    this.particles.spawnBurst(this.player.x, this.player.y, '#ef4444', 18, 220, 3.5, 0.45);
    this.comboKills = 0;
    this.comboMult = 1;
    this.comboTimer = 0;

    if (res.dead) {
      this.endGameOver();
    }
  }

  cleanupDestroyedEntities() {
    if (this.state !== 'playing') return;
    const save = this.storage.data;
    const diff = this.getEffectiveDifficulty();
    const newChildren = [];

    for (let i = this.meteors.length - 1; i >= 0; i--) {
      const m = this.meteors[i];
      if (m.hp > 0) continue;

      this.meteors.splice(i, 1);
      this.registerKill(m.score, m.coins, m.x, m.y);
      this.meteorsKilledRun += 1;
      this.objectiveKills += 1;
      save.stats.meteorsDestroyed += 1;
      save.dailyMissions.progress.meteors += 1;
      if (m.evolved) save.stats.evolvedMeteorsKilled += 1;

      this.audio.playMeteorDestroy(m.radius > 36);
      this.particles.spawnBurst(m.x, m.y, m.def.stroke, m.radius > 36 ? 24 : 14, 210, 3.6, 0.55);
      this.particles.spawnRing(m.x, m.y, m.radius * 1.7, m.def.accent, 0.32, 2.5);

      if (m.radius > 36) this.addShake(4);

      // Explosive Meteor AoE
      if (m.type === 'explosive') {
        const expR = METEOR_TYPES.explosive.explosionRadius;
        const expDmg = METEOR_TYPES.explosive.explosionDamage;
        this.audio.playExplosion(true);
        this.addShake(9);
        this.particles.spawnRing(m.x, m.y, expR, '#f97316', 0.4, 5);
        this.particles.spawnBurst(m.x, m.y, '#fbbf24', 24, 300, 4, 0.6);
        for (const other of this.meteors) {
          if (other.hp > 0 && distanceSq(m.x, m.y, other.x, other.y) <= expR * expR) {
            other.takeDamage(expDmg, true);
          }
        }
        for (const e of this.enemies) {
          if (e.hp > 0 && distanceSq(m.x, m.y, e.x, e.y) <= expR * expR) {
            e.takeDamage(expDmg);
          }
        }
        if (this.boss && distanceSq(m.x, m.y, this.boss.x, this.boss.y) <= (expR + this.boss.radius) ** 2) {
          this.boss.takeDamage(expDmg);
        }
      }

      // Energy Meteor crystal bonus
      if (m.type === 'energy') {
        this.drops.push(new ResourceDrop(m.x, m.y, 'energy', 18));
      }

      // Splitting / Giant Meteor children
      if (m.canSplit) {
        newChildren.push(...createSplitChildren(m, diff));
      }

      // Loot drops
      this.maybeSpawnDrops(m.x, m.y, m.coins, 0.11);
    }

    if (newChildren.length > 0) {
      this.meteors.push(...newChildren);
    }

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.hp > 0) continue;
      this.enemies.splice(i, 1);
      this.registerKill(e.score, e.coins, e.x, e.y);
      this.objectiveKills += 1;
      save.stats.enemiesDestroyed += 1;

      this.audio.playExplosion(false);
      this.addShake(4);
      this.particles.spawnBurst(e.x, e.y, e.def.color, 20, 230, 3.6, 0.5);
      this.particles.spawnRing(e.x, e.y, 52, e.def.accent, 0.32, 3);
      this.maybeSpawnDrops(e.x, e.y, e.coins, 0.22);
    }

    // Boss Defeated
    if (this.boss && this.boss.hp <= 0) {
      const defeated = this.boss;
      this.boss = null;
      this.audio.setBossIntensity(false);
      this.audio.playExplosion(true);
      this.addShake(18);
      this.particles.spawnBurst(defeated.x, defeated.y, '#fbbf24', 55, 380, 5, 0.9);
      this.particles.spawnRing(defeated.x, defeated.y, 240, '#ef4444', 0.65, 7);

      this.registerKill(defeated.score, defeated.coins, defeated.x, defeated.y);
      if (!save.stats.bossesDefeated.includes(defeated.id)) {
        save.stats.bossesDefeated.push(defeated.id);
      }

      if (this.mode === 'campaign') {
        this.endVictory();
        return;
      } else {
        this.survivalWave += 1;
        save.dailyMissions.progress.waves += 1;
      }
    }

    // Campaign Victory check (non-boss level)
    if (this.mode === 'campaign' && !this.levelDef.bossId && this.objectiveKills >= this.levelDef.targetCount) {
      this.endVictory();
      return;
    }

    // Survival Wave progression every 18 kills (spawn boss every 5 waves)
    if (this.mode === 'survival') {
      const targetWave = 1 + Math.floor(this.objectiveKills / 18);
      if (targetWave > this.survivalWave && !this.boss && this.bossWarningTimer <= 0) {
        this.survivalWave = targetWave;
        save.dailyMissions.progress.waves += 1;
        this.particles.spawnFloatingText(WORLD_WIDTH / 2, 160, `WAVE ${this.survivalWave}!`, '#00f0ff', 24);
        if (this.survivalWave % 5 === 0) {
          this.bossWarningTimer = 2.4;
          this.audio.playBossWarning();
        }
      }
    }

    evaluateAchievements(this.storage, this.onAchievementToast);
  }

  registerKill(baseScore, baseCoins, x, y) {
    this.comboKills += 1;
    this.comboTimer = 3.2;
    this.comboMult = Math.min(10, 1 + Math.floor(this.comboKills / 3));
    if (this.comboMult > this.maxComboRun) this.maxComboRun = this.comboMult;
    if (this.comboMult > this.storage.data.stats.maxCombo) {
      this.storage.data.stats.maxCombo = this.comboMult;
    }

    const pts = baseScore * this.comboMult;
    this.score += pts;
    if (this.score > this.storage.data.highScore) {
      this.storage.data.highScore = this.score;
    }

    const directCoins = Math.max(1, Math.round(baseCoins * 0.4));
    this.runCoins += directCoins;
    this.storage.addCoins(directCoins);
    this.particles.spawnFloatingText(x, y - 10, `+${pts}`, this.comboMult > 1 ? '#fbbf24' : '#e2e8f0', 13);
  }

  maybeSpawnDrops(x, y, coinsValue, powerupChance) {
    if (Math.random() < 0.72) {
      this.drops.push(new ResourceDrop(x, y, 'coin', Math.max(4, Math.round(coinsValue * 0.6))));
    }
    if (Math.random() < powerupChance) {
      this.powerups.push(new PowerUpPickup(x, y));
    }
  }

  endVictory() {
    this.state = 'victory';
    this.audio.setBossIntensity(false);
    this.audio.playUnlock();

    const save = this.storage.data;
    const reward = this.levelDef.rewardCoins || 100;
    this.runCoins += reward;
    this.storage.addCoins(reward);
    save.stats.levelsCompleted += 1;
    save.dailyMissions.progress.waves += 1;

    if (!this.player.tookDamageThisLevel) {
      save.stats.noDamageWins += 1;
    }

    // Stars calculation
    let stars = 1;
    if (!this.player.tookDamageThisLevel || (this.player.lives === this.player.stats.lives && this.player.hp > this.player.maxHp * 0.65)) {
      stars = 3;
    } else if (this.player.lives >= this.player.stats.lives - 1) {
      stars = 2;
    }
    save.levelStars[this.levelId] = Math.max(save.levelStars[this.levelId] || 0, stars);

    if (this.levelId >= save.unlockedLevel && this.levelId < 21) {
      save.unlockedLevel = this.levelId + 1;
    }

    this.storage.save();
    evaluateAchievements(this.storage, this.onAchievementToast);
    this.onStateChange('victory', {
      stars,
      score: this.score,
      coins: this.runCoins,
      maxCombo: this.maxComboRun,
      meteors: this.meteorsKilledRun,
      levelId: this.levelId
    });
  }

  endGameOver() {
    this.state = 'gameover';
    this.audio.setBossIntensity(false);
    const save = this.storage.data;
    if (this.mode === 'survival') {
      if (this.score > save.survivalBestScore) save.survivalBestScore = this.score;
      if (this.survivalWave > save.survivalBestWave) save.survivalBestWave = this.survivalWave;
    }
    this.storage.save();
    evaluateAchievements(this.storage, this.onAchievementToast);

    const progressPct =
      this.mode === 'survival'
        ? `Wave ${this.survivalWave}`
        : `${Math.min(100, Math.round((this.objectiveKills / this.levelDef.targetCount) * 100))}%`;

    this.onStateChange('gameover', {
      score: this.score,
      coins: this.runCoins,
      progress: progressPct,
      maxCombo: this.maxComboRun,
      mode: this.mode
    });
  }

  emitHud() {
    if (!this.onHudUpdate || !this.player) return;
    this.onHudUpdate({
      player: this.player,
      score: this.score,
      coins: this.storage.data.coins,
      comboMult: this.comboMult,
      comboRatio: this.comboTimer / 3.2,
      mode: this.mode,
      levelDef: this.levelDef,
      objectiveKills: this.objectiveKills,
      survivalWave: this.survivalWave,
      boss: this.boss,
      bossWarningTimer: this.bossWarningTimer,
      abilities: this.abilities
    });
  }

  render() {
    const ctx = this.ctx;
    ctx.save();
    if (this.shakeAmount > 0.2 && this.state === 'playing') {
      const sx = (Math.random() - 0.5) * this.shakeAmount;
      const sy = (Math.random() - 0.5) * this.shakeAmount;
      ctx.translate(sx, sy);
    }

    const quality = this.storage.data.settings.graphics;
    this.env.render(ctx, this.time, quality);

    if (this.state !== 'menu') {
      for (const d of this.drops) d.render(ctx);
      for (const pu of this.powerups) pu.render(ctx);
      for (const m of this.meteors) m.render(ctx, this.time);
      for (const e of this.enemies) e.render(ctx);
      if (this.boss) this.boss.render(ctx);

      if (quality === 'high') {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (const p of this.projectiles) p.render(ctx);
        for (const b of this.enemyBullets) b.render(ctx);
        ctx.restore();
      } else {
        for (const p of this.projectiles) p.render(ctx);
        for (const b of this.enemyBullets) b.render(ctx);
      }

      if (this.player) {
        this.player.render(ctx, this.time, this.abilities.energyShieldTimer > 0);
        this.abilities.render(ctx, this.player);
      }

      this.particles.render(ctx);
    }

    ctx.restore();
  }
}
