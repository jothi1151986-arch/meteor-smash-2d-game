# METEOR SMASH — Architecture Overview

- `src/config/`: Global constants, Phaser 3 config, color palette, and runtime settings defaults.
- `src/data/`: Immutable definitions for 8 spaceships, 10 weapons, 20 campaign phases, achievements, and missions.
- `src/entities/`: Phaser Arcade Physics entities (`Player`, `Meteor`, `Enemy`, `Boss`, `Projectile`, `PowerUp`, `Collectible`).
- `src/scenes/`: Phaser 3 scenes (`Boot`, `Preload`, `Menu`, `Settings`, `Hangar`, `Armory`, `LevelSelect`, `Game`, `Pause`, `Achievements`, `Leaderboard`, `GameOver`, `Victory`).
- `src/systems/`: Core managers (`StorageSystem`, `AudioSystem`, `TextureFactory`, `InputSystem`, `WeaponSystem`, `SpawnSystem`, `VFXSystem`, `MissionSystem`).
- `src/ui/`: Reusable Phaser UI builders (neon buttons, cards, HUD gauges, virtual joystick).
- `tests/`: Automated Node unit tests for game data, progression, economy, and combat math.
