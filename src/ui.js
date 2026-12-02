import { LEVELS } from './levels.js';
import { ENVIRONMENTS } from './environments.js';
import { SHIPS, getShipStats, getShipById, drawSpaceship } from './ships.js';
import { WEAPONS, getWeaponStats, getWeaponById } from './weapons.js';
import { ABILITY_DEFS } from './abilities.js';
import { POWERUP_TYPES } from './powerups.js';
import { ACHIEVEMENTS, DAILY_MISSIONS, claimDailyMission, evaluateAchievements } from './achievements.js';

export class UIManager {
  constructor({ storage, audio, game }) {
    this.storage = storage;
    this.audio = audio;
    this.game = game;
    this.currentScreen = 'screen-menu';
    this.returnScreenFromSettings = 'screen-menu';
    this.abilitySlots = {};

    this.cacheElements();
    this.buildAbilityBar();
    this.bindEvents();
    this.syncSettingsInputs();
    this.refreshMenu();
  }

  cacheElements() {
    this.hud = document.getElementById('hud');
    this.touchControls = document.getElementById('touch-controls');
    this.bossHud = document.getElementById('boss-hud');
    this.bossWarning = document.getElementById('boss-warning');
    this.toastContainer = document.getElementById('toast-container');
  }

  buildAbilityBar() {
    const bar = document.getElementById('hud-abilities');
    bar.innerHTML = '';
    for (const def of ABILITY_DEFS) {
      const btn = document.createElement('button');
      btn.className = 'ability-slot';
      btn.title = `${def.label} (Key ${def.key}) — ${def.energyCost} Energy`;
      btn.innerHTML = `
        <span class="ability-key">${def.key}</span>
        <span class="ability-icon">${def.icon}</span>
        <span class="ability-label">${def.label}</span>
        <div class="ability-cd-mask" style="height:0%"></div>
        <span class="ability-cd-num hidden"></span>
      `;
      btn.addEventListener('click', () => this.game.triggerAbility(def.id));
      bar.appendChild(btn);
      this.abilitySlots[def.id] = {
        btn,
        mask: btn.querySelector('.ability-cd-mask'),
        num: btn.querySelector('.ability-cd-num'),
        def
      };
    }
  }

  showScreen(screenId) {
    document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
    if (screenId) {
      const target = document.getElementById(screenId);
      if (target) target.classList.add('active');
    }
    this.currentScreen = screenId;

    const playingOrPaused = this.game.state === 'playing' || this.game.state === 'paused';
    this.hud.classList.toggle('hidden', !playingOrPaused);
    this.updateTouchVisibility();
  }

  updateTouchVisibility() {
    const mode = this.storage.data.settings.controls;
    const isPlaying = this.game.state === 'playing';
    const hasTouch = typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0);
    const showTouch = isPlaying && (mode === 'touch' || (mode === 'hybrid' && hasTouch));
    this.touchControls.classList.toggle('hidden', !showTouch);
  }

  bindEvents() {
    const click = (id, fn) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('click', () => {
          this.audio.playMenuClick();
          fn();
        });
      }
    };

    click('btn-play-campaign', () => {
      this.renderLevels();
      this.showScreen('screen-levels');
    });

    click('btn-play-survival', () => {
      this.game.startSurvivalMode();
    });

    click('btn-play-final', () => {
      if (this.storage.data.unlockedLevel >= 21) {
        this.game.startCampaignLevel(21);
      } else {
        this.showToast('LOCKED', 'Complete Sector 20 to unlock the Final Galaxy Challenge!');
      }
    });

    click('btn-open-hangar', () => {
      this.renderHangar();
      this.showScreen('screen-hangar');
    });

    click('btn-open-weapons', () => {
      this.renderWeapons();
      this.showScreen('screen-weapons');
    });

    click('btn-open-achievements', () => {
      this.renderAchievements();
      this.showScreen('screen-achievements');
    });

    click('btn-open-howto', () => this.showScreen('screen-howto'));
    click('btn-open-settings', () => {
      this.returnScreenFromSettings = 'screen-menu';
      this.syncSettingsInputs();
      this.showScreen('screen-settings');
    });
    click('btn-open-credits', () => this.showScreen('screen-credits'));

    document.querySelectorAll('.back-to-menu').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playMenuClick();
        if (this.currentScreen === 'screen-settings' && this.returnScreenFromSettings === 'screen-pause') {
          this.showScreen('screen-pause');
        } else {
          this.refreshMenu();
          this.showScreen('screen-menu');
        }
      });
    });

    // HUD & Pause buttons
    click('btn-hud-pause', () => this.game.pause());
    click('btn-resume', () => this.game.resume());
    click('btn-restart-pause', () => {
      if (this.game.mode === 'survival') this.game.startSurvivalMode();
      else this.game.startCampaignLevel(this.game.levelId);
    });
    click('btn-pause-settings', () => {
      this.returnScreenFromSettings = 'screen-pause';
      this.syncSettingsInputs();
      this.showScreen('screen-settings');
    });
    click('btn-quit-menu', () => this.game.quitToMenu());

    // Victory buttons
    click('btn-next-level', () => {
      const next = Math.min(21, this.game.levelId + 1);
      this.game.startCampaignLevel(next);
    });
    click('btn-replay-level', () => this.game.startCampaignLevel(this.game.levelId));
    click('btn-victory-menu', () => this.game.quitToMenu());

    // Game Over buttons
    click('btn-retry-level', () => {
      if (this.game.mode === 'survival') this.game.startSurvivalMode();
      else this.game.startCampaignLevel(this.game.levelId);
    });
    click('btn-go-hangar', () => {
      this.game.quitToMenu();
      this.renderHangar();
      this.showScreen('screen-hangar');
    });
    click('btn-go-menu', () => this.game.quitToMenu());

    // Settings bindings
    const bindRange = (id, labelId, key) => {
      const input = document.getElementById(id);
      const label = document.getElementById(labelId);
      input.addEventListener('input', () => {
        const val = Number(input.value) / 100;
        this.storage.data.settings[key] = val;
        label.textContent = `${input.value}%`;
        this.game.applySettings();
        this.storage.save();
      });
    };
    bindRange('set-master-vol', 'val-master-vol', 'masterVol');
    bindRange('set-sfx-vol', 'val-sfx-vol', 'sfxVol');
    bindRange('set-music-vol', 'val-music-vol', 'musicVol');

    document.getElementById('set-graphics').addEventListener('change', (e) => {
      this.storage.data.settings.graphics = e.target.value;
      this.game.applySettings();
      this.storage.save();
    });

    document.getElementById('set-controls').addEventListener('change', (e) => {
      this.storage.data.settings.controls = e.target.value;
      this.storage.save();
      this.updateTouchVisibility();
    });

    document.getElementById('set-autofire').addEventListener('change', (e) => {
      this.storage.data.settings.autoFire = e.target.checked;
      this.storage.save();
    });

    document.getElementById('set-shake').addEventListener('change', (e) => {
      this.storage.data.settings.screenShake = e.target.checked;
      this.storage.save();
    });

    let resetArmed = false;
    const resetBtn = document.getElementById('btn-reset-save');
    resetBtn.addEventListener('click', () => {
      if (!resetArmed) {
        resetArmed = true;
        resetBtn.textContent = 'CLICK AGAIN TO CONFIRM RESET';
        setTimeout(() => {
          resetArmed = false;
          resetBtn.textContent = 'RESET ALL PROGRESS';
        }, 3500);
        return;
      }
      resetArmed = false;
      resetBtn.textContent = 'RESET ALL PROGRESS';
      this.storage.reset();
      this.game.applySettings();
      this.syncSettingsInputs();
      this.refreshMenu();
      this.showToast('SYSTEM', 'All save progress has been reset.');
    });
  }

  syncSettingsInputs() {
    const s = this.storage.data.settings;
    document.getElementById('set-master-vol').value = Math.round(s.masterVol * 100);
    document.getElementById('val-master-vol').textContent = `${Math.round(s.masterVol * 100)}%`;
    document.getElementById('set-sfx-vol').value = Math.round(s.sfxVol * 100);
    document.getElementById('val-sfx-vol').textContent = `${Math.round(s.sfxVol * 100)}%`;
    document.getElementById('set-music-vol').value = Math.round(s.musicVol * 100);
    document.getElementById('val-music-vol').textContent = `${Math.round(s.musicVol * 100)}%`;
    document.getElementById('set-graphics').value = s.graphics;
    document.getElementById('set-controls').value = s.controls;
    document.getElementById('set-autofire').checked = !!s.autoFire;
    document.getElementById('set-shake').checked = !!s.screenShake;
  }

  refreshMenu() {
    const save = this.storage.data;
    document.getElementById('menu-coins').textContent = save.coins.toLocaleString();
    document.getElementById('menu-highscore').textContent = save.highScore.toLocaleString();
    document.getElementById('menu-ship').textContent = getShipById(save.equippedShip).name;
    document.getElementById('menu-weapon').textContent = getWeaponById(save.equippedWeapon).name;

    const finalUnlocked = save.unlockedLevel >= 21;
    const finalBtn = document.getElementById('btn-play-final');
    const finalLabel = document.getElementById('btn-final-label');
    finalLabel.textContent = finalUnlocked ? 'FINAL CHALLENGE' : 'FINAL CHALLENGE 🔒';
    finalBtn.title = finalUnlocked ? 'Unlocked! Enter the Final Galaxy Challenge' : 'Complete Sector 20 to unlock';

    document.querySelectorAll('.global-coins').forEach((el) => {
      el.textContent = save.coins.toLocaleString();
    });
  }

  renderLevels() {
    this.refreshMenu();
    const save = this.storage.data;
    const grid = document.getElementById('levels-grid');
    grid.innerHTML = '';

    for (const lv of LEVELS) {
      const unlocked = lv.id <= save.unlockedLevel;
      const stars = save.levelStars[lv.id] || 0;
      const envName = ENVIRONMENTS[lv.environment]?.name || lv.environment;

      const card = document.createElement('button');
      card.className = `level-card${lv.bossId ? ' boss-level' : ''}${unlocked ? '' : ' locked'}`;
      card.disabled = !unlocked;
      card.innerHTML = `
        <div class="level-top">
          <span>SECTOR ${String(lv.id).padStart(2, '0')}</span>
          ${lv.bossId ? '<span class="level-boss-tag">BOSS</span>' : ''}
        </div>
        <div class="level-name">${lv.name}</div>
        <div class="level-env">${envName}</div>
        <div class="level-env">${lv.challenge}</div>
        <div class="level-bottom">
          <span class="level-stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</span>
          <span style="color:#fbbf24">+${lv.rewardCoins} ⬡</span>
        </div>
      `;
      if (unlocked) {
        card.addEventListener('click', () => {
          this.audio.playMenuClick();
          this.game.startCampaignLevel(lv.id);
        });
      }
      grid.appendChild(card);
    }
  }

  renderHangar() {
    this.refreshMenu();
    const save = this.storage.data;
    const grid = document.getElementById('hangar-grid');
    grid.innerHTML = '';

    for (const ship of SHIPS) {
      const unlocked = save.unlockedShips.includes(ship.id);
      const equipped = save.equippedShip === ship.id;
      const upg = save.shipUpgrades[ship.id] || { hull: 1, thrusters: 1, reactor: 1 };
      const stats = getShipStats(ship.id, upg);

      const card = document.createElement('div');
      card.className = `item-card${equipped ? ' equipped' : ''}`;
      card.innerHTML = `
        <div class="item-head">
          <div>
            <div class="item-title">${ship.name}</div>
            <div style="font-size:0.75rem;color:#38bdf8">${ship.perk}</div>
          </div>
          <span class="item-badge${equipped ? ' equipped' : ''}">${equipped ? 'EQUIPPED' : unlocked ? 'OWNED' : `${ship.cost} ⬡`}</span>
        </div>
        <canvas class="ship-preview" width="220" height="72" style="width:100%;height:72px;background:rgba(4,9,26,0.75);border-radius:8px;border:1px solid rgba(56,189,248,0.2)"></canvas>
        <p class="item-desc">${ship.description}</p>
        <div class="stat-bars">
          <div class="stat-bar-row"><span>HULL (${upg.hull}/5)</span><div class="stat-track"><div class="stat-fill" style="width:${Math.min(100, (stats.maxHp / 320) * 100)}%"></div></div><span>${stats.maxHp}</span></div>
          <div class="stat-bar-row"><span>SPEED (${upg.thrusters}/5)</span><div class="stat-track"><div class="stat-fill" style="width:${Math.min(100, (stats.speed / 600) * 100)}%"></div></div><span>${stats.speed}</span></div>
          <div class="stat-bar-row"><span>POWER (${upg.reactor}/5)</span><div class="stat-track"><div class="stat-fill" style="width:${Math.min(100, (stats.damageMult / 2.2) * 100)}%"></div></div><span>${stats.damageMult}x</span></div>
        </div>
        <div class="item-actions"></div>
      `;

      // Render ship preview on mini canvas
      const preview = card.querySelector('.ship-preview');
      const pctx = preview.getContext('2d');
      drawSpaceship(pctx, ship, 110, 38, 0, 0.7, 0.4, 0.9);

      const actions = card.querySelector('.item-actions');
      if (!unlocked) {
        const buyBtn = document.createElement('button');
        buyBtn.className = 'neon-btn primary';
        buyBtn.textContent = `UNLOCK (${ship.cost} ⬡)`;
        buyBtn.disabled = save.coins < ship.cost;
        buyBtn.addEventListener('click', () => {
          if (this.storage.spendCoins(ship.cost)) {
            save.unlockedShips.push(ship.id);
            save.shipUpgrades[ship.id] = { hull: 1, thrusters: 1, reactor: 1 };
            save.equippedShip = ship.id;
            this.storage.save();
            this.audio.playUnlock();
            evaluateAchievements(this.storage, (a) => this.showToast('ACHIEVEMENT!', `${a.name} (+${a.reward} ⬡)`));
            this.renderHangar();
          }
        });
        actions.appendChild(buyBtn);
      } else {
        if (!equipped) {
          const eqBtn = document.createElement('button');
          eqBtn.className = 'neon-btn primary';
          eqBtn.textContent = 'EQUIP';
          eqBtn.addEventListener('click', () => {
            save.equippedShip = ship.id;
            this.storage.save();
            this.audio.playMenuClick();
            this.renderHangar();
          });
          actions.appendChild(eqBtn);
        }
        // Cycle upgrade of lowest-level subsystem
        const minKey = ['hull', 'thrusters', 'reactor'].reduce((a, b) => (upg[a] <= upg[b] ? a : b));
        const curLv = upg[minKey];
        const upgCost = curLv < 5 ? Math.round((ship.cost * 0.25 + 140) * curLv) : null;
        const upgBtn = document.createElement('button');
        upgBtn.className = 'neon-btn';
        upgBtn.textContent = upgCost ? `UPG ${minKey.toUpperCase()} (${upgCost} ⬡)` : 'MAXED OUT';
        upgBtn.disabled = !upgCost || save.coins < upgCost;
        upgBtn.addEventListener('click', () => {
          if (upgCost && this.storage.spendCoins(upgCost)) {
            save.shipUpgrades[ship.id] = { ...upg, [minKey]: curLv + 1 };
            this.storage.save();
            this.audio.playUnlock();
            this.renderHangar();
          }
        });
        actions.appendChild(upgBtn);
      }

      grid.appendChild(card);
    }
  }

  renderWeapons() {
    this.refreshMenu();
    const save = this.storage.data;
    const grid = document.getElementById('weapons-grid');
    grid.innerHTML = '';

    for (const w of WEAPONS) {
      const unlocked = save.unlockedWeapons.includes(w.id);
      const equipped = save.equippedWeapon === w.id;
      const lv = save.weaponLevels[w.id] || 1;
      const stats = getWeaponStats(w.id, lv);

      const card = document.createElement('div');
      card.className = `item-card${equipped ? ' equipped' : ''}`;
      card.innerHTML = `
        <div class="item-head">
          <div>
            <div class="item-title" style="color:${w.color}">${w.name}</div>
            <div style="font-size:0.75rem;color:#94a3b8">Level ${lv} / 5</div>
          </div>
          <span class="item-badge${equipped ? ' equipped' : ''}">${equipped ? 'EQUIPPED' : unlocked ? 'OWNED' : `${w.cost} ⬡`}</span>
        </div>
        <p class="item-desc">${w.description}</p>
        <div class="stat-bars">
          <div class="stat-bar-row"><span>DAMAGE</span><div class="stat-track"><div class="stat-fill" style="width:${Math.min(100, (stats.damage / 110) * 100)}%"></div></div><span>${stats.damage}</span></div>
          <div class="stat-bar-row"><span>FIRE RATE</span><div class="stat-track"><div class="stat-fill" style="width:${Math.min(100, (0.14 / stats.cooldown) * 70)}%"></div></div><span>${(1 / stats.cooldown).toFixed(1)}/s</span></div>
        </div>
        <div class="item-actions"></div>
      `;

      const actions = card.querySelector('.item-actions');
      if (!unlocked) {
        const buyBtn = document.createElement('button');
        buyBtn.className = 'neon-btn primary';
        buyBtn.textContent = `UNLOCK (${w.cost} ⬡)`;
        buyBtn.disabled = save.coins < w.cost;
        buyBtn.addEventListener('click', () => {
          if (this.storage.spendCoins(w.cost)) {
            save.unlockedWeapons.push(w.id);
            save.weaponLevels[w.id] = 1;
            save.equippedWeapon = w.id;
            this.storage.save();
            this.audio.playUnlock();
            evaluateAchievements(this.storage, (a) => this.showToast('ACHIEVEMENT!', `${a.name} (+${a.reward} ⬡)`));
            this.renderWeapons();
          }
        });
        actions.appendChild(buyBtn);
      } else {
        if (!equipped) {
          const eqBtn = document.createElement('button');
          eqBtn.className = 'neon-btn primary';
          eqBtn.textContent = 'EQUIP';
          eqBtn.addEventListener('click', () => {
            save.equippedWeapon = w.id;
            this.storage.save();
            this.audio.playMenuClick();
            this.renderWeapons();
          });
          actions.appendChild(eqBtn);
        }
        const upgBtn = document.createElement('button');
        upgBtn.className = 'neon-btn';
        upgBtn.textContent = stats.upgradeCost ? `UPGRADE (${stats.upgradeCost} ⬡)` : 'MAX LEVEL';
        upgBtn.disabled = !stats.upgradeCost || save.coins < stats.upgradeCost;
        upgBtn.addEventListener('click', () => {
          if (stats.upgradeCost && this.storage.spendCoins(stats.upgradeCost)) {
            save.weaponLevels[w.id] = lv + 1;
            this.storage.save();
            this.audio.playUnlock();
            this.renderWeapons();
          }
        });
        actions.appendChild(upgBtn);
      }

      grid.appendChild(card);
    }
  }

  renderAchievements() {
    this.refreshMenu();
    const save = this.storage.data;
    const dm = save.dailyMissions;

    const mList = document.getElementById('missions-list');
    mList.innerHTML = '';
    for (const m of DAILY_MISSIONS) {
      const cur = Math.min(m.target, dm.progress[m.key] || 0);
      const done = cur >= m.target;
      const claimed = dm.claimed.includes(m.id);

      const card = document.createElement('div');
      card.className = `ach-card${claimed ? ' unlocked' : ''}`;
      card.innerHTML = `
        <div class="ach-top">
          <span class="ach-name">${m.name}</span>
          <span class="ach-reward">+${m.reward} ⬡</span>
        </div>
        <div class="ach-desc">${m.desc} (${cur} / ${m.target})</div>
        <div class="stat-track"><div class="stat-fill" style="width:${(cur / m.target) * 100}%"></div></div>
      `;
      if (done && !claimed) {
        const btn = document.createElement('button');
        btn.className = 'neon-btn small primary';
        btn.textContent = 'CLAIM REWARD';
        btn.addEventListener('click', () => {
          if (claimDailyMission(this.storage, m.id)) {
            this.audio.playUnlock();
            this.showToast('MISSION COMPLETE', `+${m.reward} Coins claimed!`);
            this.renderAchievements();
          }
        });
        card.appendChild(btn);
      } else if (claimed) {
        const tag = document.createElement('div');
        tag.style.cssText = 'font-size:0.75rem;color:#6ee7b7;font-weight:700';
        tag.textContent = '✓ CLAIMED TODAY';
        card.appendChild(tag);
      }
      mList.appendChild(card);
    }

    const aList = document.getElementById('achievements-list');
    aList.innerHTML = '';
    document.getElementById('ach-count').textContent = `${save.achievements.length}/${ACHIEVEMENTS.length}`;

    for (const a of ACHIEVEMENTS) {
      const unlocked = save.achievements.includes(a.id);
      const card = document.createElement('div');
      card.className = `ach-card${unlocked ? ' unlocked' : ''}`;
      const desc = a.secret && !unlocked ? 'Hidden secret challenge — discover by playing!' : a.description;
      card.innerHTML = `
        <div class="ach-top">
          <span class="ach-name">${unlocked ? '🏆 ' : '🔒 '}${a.name}</span>
          <span class="ach-reward">${unlocked ? 'UNLOCKED' : `+${a.reward} ⬡`}</span>
        </div>
        <div class="ach-desc">${desc}</div>
      `;
      aList.appendChild(card);
    }
  }

  onGameStateChange(state, payload = {}) {
    if (state === 'menu') {
      this.refreshMenu();
      this.showScreen('screen-menu');
    } else if (state === 'playing') {
      this.showScreen(null);
    } else if (state === 'paused') {
      const envName = ENVIRONMENTS[this.game.levelDef.environment]?.name || '';
      document.getElementById('pause-sector-info').textContent =
        this.game.mode === 'survival' ? `Endless Survival — Wave ${this.game.survivalWave}` : `Sector ${this.game.levelId}: ${this.game.levelDef.name} (${envName})`;
      this.showScreen('screen-pause');
    } else if (state === 'victory') {
      document.getElementById('victory-title').textContent =
        payload.levelId === 21 ? 'GALAXY SAVED — APEX CHAMPION!' : `SECTOR ${payload.levelId} CLEARED!`;
      document.getElementById('victory-stars').textContent = '★'.repeat(payload.stars) + '☆'.repeat(3 - payload.stars);
      document.getElementById('vic-score').textContent = payload.score.toLocaleString();
      document.getElementById('vic-coins').textContent = `+${payload.coins}`;
      document.getElementById('vic-combo').textContent = `x${payload.maxCombo}`;
      document.getElementById('vic-meteors').textContent = payload.meteors;
      document.getElementById('btn-next-level').classList.toggle('hidden', payload.levelId >= 21);
      this.showScreen('screen-victory');
    } else if (state === 'gameover') {
      document.getElementById('go-score').textContent = payload.score.toLocaleString();
      document.getElementById('go-coins').textContent = `+${payload.coins}`;
      document.getElementById('go-progress').textContent = payload.progress;
      document.getElementById('go-combo').textContent = `x${payload.maxCombo}`;
      this.showScreen('screen-gameover');
    }
  }

  updateHud(data) {
    const { player, score, coins, comboMult, comboRatio, mode, levelDef, objectiveKills, survivalWave, boss, bossWarningTimer, abilities } = data;

    document.getElementById('hud-hp-fill').style.width = `${(player.hp / player.maxHp) * 100}%`;
    document.getElementById('hud-hp-text').textContent = `${Math.ceil(player.hp)} / ${player.maxHp}`;

    document.getElementById('hud-shield-fill').style.width = `${(player.shield / player.maxShield) * 100}%`;
    document.getElementById('hud-shield-text').textContent = Math.ceil(player.shield);

    document.getElementById('hud-lives').textContent = '▲ '.repeat(Math.max(0, player.lives)).trim() || 'LAST STAND';
    document.getElementById('hud-energy-text').textContent = `${Math.floor(player.energy)}%`;

    document.getElementById('hud-score').textContent = score.toLocaleString();
    document.getElementById('hud-coins').textContent = coins.toLocaleString();
    document.getElementById('hud-combo').textContent = `x${comboMult}`;
    document.getElementById('hud-combo-fill').style.width = `${Math.max(0, Math.min(100, comboRatio * 100))}%`;

    const envName = ENVIRONMENTS[levelDef.environment]?.name || '';
    if (mode === 'survival') {
      document.getElementById('hud-level-name').textContent = `SURVIVAL MODE — WAVE ${survivalWave}`;
      const rem = 18 - (objectiveKills % 18);
      document.getElementById('hud-objective-text').textContent = boss ? `DEFEAT BOSS: ${boss.name}` : `Next Wave in ${rem} kills`;
      document.getElementById('hud-obj-fill').style.width = `${((18 - rem) / 18) * 100}%`;
    } else {
      document.getElementById('hud-level-name').textContent = `SECTOR ${String(levelDef.id).padStart(2, '0')} — ${envName.toUpperCase()}`;
      if (boss) {
        document.getElementById('hud-objective-text').textContent = `BOSS FIGHT: ${boss.name}`;
        document.getElementById('hud-obj-fill').style.width = '100%';
      } else {
        const cur = Math.min(levelDef.targetCount, objectiveKills);
        document.getElementById('hud-objective-text').textContent = `${levelDef.bossId ? 'Clear Wave' : 'Destroy Targets'}: ${cur} / ${levelDef.targetCount}`;
        document.getElementById('hud-obj-fill').style.width = `${(cur / levelDef.targetCount) * 100}%`;
      }
    }

    // Weapon & Ship HUD labels
    const save = this.storage.data;
    const wep = getWeaponById(save.equippedWeapon);
    const wLv = save.weaponLevels[wep.id] || 1;
    document.getElementById('hud-weapon-name').textContent = `${wep.name} Lv.${wLv}`;
    document.getElementById('hud-ship-name').textContent = player.stats.name;

    // Boss Warning & Boss Bar
    if (bossWarningTimer > 0) {
      this.bossWarning.classList.remove('hidden');
      document.getElementById('boss-warning-name').textContent = levelDef.bossId ? levelDef.bossId.replace(/_/g, ' ').toUpperCase() : 'GALAXY BOSS APPROACHING';
    } else {
      this.bossWarning.classList.add('hidden');
    }

    if (boss) {
      this.bossHud.classList.remove('hidden');
      document.getElementById('boss-name').textContent = boss.name;
      document.getElementById('boss-phase').textContent = `PHASE ${boss.phase}`;
      const pct = Math.max(0, (boss.hp / boss.maxHp) * 100);
      document.getElementById('boss-hp-fill').style.width = `${pct}%`;
      document.getElementById('boss-hp-text').textContent = `${Math.ceil(boss.hp)} / ${boss.maxHp}`;
    } else {
      this.bossHud.classList.add('hidden');
    }

    // Active Power-ups
    const puWrap = document.getElementById('hud-powerups');
    puWrap.innerHTML = '';
    for (const def of POWERUP_TYPES) {
      const rem = player.powerUps[def.id];
      if (rem > 0) {
        const chip = document.createElement('div');
        chip.className = 'powerup-chip';
        chip.style.borderColor = def.color;
        chip.style.color = def.color;
        chip.textContent = `${def.icon} ${def.label} ${rem.toFixed(1)}s`;
        puWrap.appendChild(chip);
      }
    }

    // Special Ability cooldown overlays
    for (const [id, slot] of Object.entries(this.abilitySlots)) {
      const cd = abilities.cooldowns[id] || 0;
      const enoughEnergy = player.energy >= slot.def.energyCost;
      slot.btn.classList.toggle('on-cooldown', cd > 0 || !enoughEnergy);
      if (cd > 0) {
        slot.mask.style.height = `${(cd / slot.def.cooldown) * 100}%`;
        slot.num.classList.remove('hidden');
        slot.num.textContent = Math.ceil(cd);
      } else {
        slot.mask.style.height = '0%';
        slot.num.classList.add('hidden');
      }
    }
  }

  showToast(title, body) {
    if (!this.toastContainer) return;
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `<div class="toast-title">${title}</div><div class="toast-body">${body}</div>`;
    this.toastContainer.appendChild(toast);
    setTimeout(() => toast.remove(), 3800);
  }
}
