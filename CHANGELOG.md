# Changelog

All notable changes to **METEOR SMASH** are documented in this file.

## [1.1.0] - 2026-12-06

### Added & Fixed
- Added multi-life respawn system (`3` lives with HUD hearts & 2.4s respawn invulnerability) and distinct ringed planets/sector grids per space environment.
- Added elemental Meteor Evolution mechanics (`burning` ember splash, `crystal` 3-way fracture, `frozen` cryo shatter chill, and `iron` -> `stone` core splitting).
- Hardened keyboard focus (`tabindex="0"`), `preventDefault()` on arrow/space keys, Pause/Resume key reset, and Phaser 4 tint-mode + Arcade group velocity fixes.
- Completed full-scene Headless Chrome E2E verification across all 14 scenes with 0 console errors.

## [1.0.0] - 2026-12-05

### Added
- Initialized Vite + Phaser 3 project manifest (`package.json`), `.gitignore` build exclusions, and development roadmap tracking.
- Configured Vite bundler (`vite.config.js`), responsive HTML5 viewport (`index.html`), and futuristic dark-space CSS shell (`style.css`).
- Installed Phaser 3 (`phaser`) and configured `createGameConfig`, `BootScene`, and Arcade Physics runtime (`src/config/gameConfig.js`, `src/main.js`).
- Organized modular Phaser 3 directory architecture (`src/config`, `src/data`, `src/entities`, `src/scenes`, `src/systems`, `src/ui`, `docs/ARCHITECTURE.md`) and removed legacy vanilla modules on `develop`.
- Added global game constants (`src/config/constants.js`), full `StorageSystem` save/load schema (`src/systems/StorageSystem.js`), procedural `AudioSystem` (`src/systems/AudioSystem.js`), and foundation unit tests (`tests/foundation.test.mjs`).
- Added procedural `TextureFactory` generating crisp sprites for 8 ships, 6 meteor types, 6 enemies, 4 bosses, projectiles, and pickups (`src/systems/TextureFactory.js`), shared `NeonUI` builders (`src/ui/NeonUI.js`), and animated `PreloadScene` (`src/scenes/PreloadScene.js`).
- Implemented futuristic `MenuScene` (`src/scenes/MenuScene.js`) with galaxy backdrop, floating logo, active ship preview, campaign/endless/hangar/armory/meta navigation, and currency telemetry.
- Added `SettingsScene` (`src/scenes/SettingsScene.js`) with audio sliders, mute, auto-fire, mouse-follow, quality presets, fullscreen, and save reset, plus `HowToPlayScene` (`src/scenes/HowToPlayScene.js`).
- Added 8 unlockable/upgradeable spaceships (`src/data/ships.js`) and `HangarScene` (`src/scenes/HangarScene.js`) with live stat previews and special abilities.
- Added all 20 campaign phases (`src/data/phases.js`) and `LevelSelectScene` (`src/scenes/LevelSelectScene.js`) with sector navigation, boss indicators, and secret mission tracking.
- Implemented `Player` Arcade Physics entity (`src/entities/Player.js`) with banking tilt, shield aura, and thruster particles, plus `GameScene` (`src/scenes/GameScene.js`).
- Added unified `InputSystem` (`src/systems/InputSystem.js`) supporting Keyboard (`WASD`/Arrows/1–0/Q–E/Shift/Esc), Mouse-Follow steering, and Touch Virtual Joystick + Special pads.
- Implemented `Meteor` (`src/entities/Meteor.js`) with 6 elemental types & 3 tiers, plus `SpawnSystem` (`src/systems/SpawnSystem.js`) with wave pacing and meteor storms.
- Added Arcade Physics meteor collision detection, shield/hull damage handling, and multi-tier meteor splitting (`src/scenes/GameScene.js`).
- Implemented `Projectile` entity (`src/entities/Projectile.js`) and primary shooting mechanics with bullet-meteor hit detection.
- Added all 10 unlockable/upgradeable weapons (`src/data/weapons.js`) and `WeaponSystem` (`src/systems/WeaponSystem.js`) with Q/E, 1–0, and touch HUD switching.
- Implemented meteor destruction effects including floating damage/score popups, splash AOE rings, and impact screen shake (`src/scenes/GameScene.js`).
- Added `VFXSystem` (`src/systems/VFXSystem.js`) with shockwave rings, multi-color explosion particle bursts, and hit-spark effects.
- Implemented `Enemy` AI (`src/entities/Enemy.js`) across 6 archetypes (`scout`, `interceptor`, `bomber`, `sniper`, `carrier`, `stealth`) with enemy projectiles and collisions.
- Added `HudOverlay` (`src/ui/HudOverlay.js`), `PauseScene` (`src/scenes/PauseScene.js`), `GameOverScene` (`src/scenes/GameOverScene.js`), regenerating shields, and all 8 ship special abilities.
- Added `PowerUp` mechanics (`src/entities/PowerUp.js`) supporting Shield, Repair, Rapid Fire, Overdrive, Time Freeze, and Magnet buffs.
- Implemented `Collectible` Coin and Cosmic Gem drops (`src/entities/Collectible.js`) with magnetic pickup attraction.
- Added combo multiplier scoring system (`registerScoreKill`) and `LeaderboardScene` (`src/scenes/LeaderboardScene.js`) displaying Top 10 runs and career stats.
- Extracted `UpgradeSystem` (`src/systems/UpgradeSystem.js`) for ship/weapon unlocks and stat upgrades, integrated with `HangarScene` and unit tests.
- Implemented `ArmoryScene` (`src/scenes/ArmoryScene.js`) weapon upgrade shop for unlocking, equipping, and upgrading all 10 weapons up to Lv.5.
- Implemented campaign wave/phase progression, `VictoryScene` (`src/scenes/VictoryScene.js`), secret mission rewards, and Sector I hazards (Phases 1–5) in `HazardSystem`.
- Added Sector II hazards (Phases 6–10) including toxic nebula spore clouds, gravity surge currents, and active black hole gravity wells (`src/systems/HazardSystem.js`).
- Added Sector III hazards (Phases 11–15) including telegraphed plasma arcs, cyber matrix pulse lanes, quantum rift portals, and supernova heat flares.
- Added Sector IV hazards (Phases 16–20) including crystal shard storms and twin singularities in Cosmic Destiny, plus full 20-phase validation tests.
- Implemented multi-phase `Boss` battle system (`src/entities/Boss.js`) for Phases 5, 10, 15, and 20 with rage phase, barrage/spiral/fleet patterns, and boss health HUD.
- Expanded `AudioSystem` (`src/systems/AudioSystem.js`) with special ability, wave clear, and achievement chimes plus gameplay unlock hooks.
- Added full Save/Load progression integration (`src/data/achievements.js`, `src/systems/MissionSystem.js`, `src/scenes/AchievementsScene.js`) with 8 unlockable achievements and daily mission rewards.
- Enhanced Endless Survival Mode (`src/systems/SpawnSystem.js`, `src/scenes/GameScene.js`) with progressive meteor/enemy pools, wave survival bonuses, and Endless Boss encounters every 5 waves.
- Hardened performance and lifecycle cleanup: entity spawn caps, `hydra_salvo` scene context fix, splash AOE damage against enemies/bosses, focus-loss input reset, and `GameScene` shutdown cleanup.
- Completed documentation (`README.md`, `CONTRIBUTING.md`, `DEVELOPMENT_ROADMAP.md`) and full automated + browser QA suite.
