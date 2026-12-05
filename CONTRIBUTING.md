# Contributing to METEOR SMASH

Thank you for your interest in contributing to **METEOR SMASH**!

## Project Structure

```text
meteor-smash-2d-game/
├── assets/               # Static icons and placeholder asset folders
├── docs/                 # Architecture notes
├── src/
│   ├── config/           # Phaser config, palette, and constants
│   ├── data/             # Ships, weapons, 20 campaign phases, achievements
│   ├── entities/         # Player, Meteor, Enemy, Boss, Projectile, PowerUp, Collectible
│   ├── scenes/           # Boot, Preload, Menu, Hangar, Armory, LevelSelect, Game, Pause, Victory, GameOver, Settings, HowToPlay, Achievements, Leaderboard
│   ├── systems/          # Storage, Audio, TextureFactory, Input, Weapon, Spawn, VFX, Hazard, Upgrade, Mission
│   ├── ui/               # NeonUI builders and HudOverlay
│   └── main.js           # Phaser 3 entry point
├── tests/                # Node built-in test runner suites
├── index.html
├── style.css
└── vite.config.js
```

## Branch Workflow

- `main`: Stable tagged releases (`v1.0.0`).
- `develop`: Active integration branch.
- `feature/*`: Feature branches (`feature/ui`, `feature/gameplay`, `feature/levels`).

## Development Guidelines

1. Keep gameplay data cleanly separated in `src/data/` so unit tests can run in Node without requiring a DOM.
2. Run `npm test` and `npm run build` before committing changes.
3. Verify keyboard, mouse, and mobile touch scaling in a browser after UI or gameplay updates.
4. Document notable changes in `CHANGELOG.md` and `DEVELOPMENT_ROADMAP.md`.
