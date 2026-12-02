# METEOR SMASH 🚀

A complete, futuristic neon 2D space shooter built across 20 structured development phases using **HTML5 Canvas**, **CSS3**, **ES6+ JavaScript**, **LocalStorage**, and the **Web Audio API**.

## Features

- **20-Sector Galaxy Campaign + Survival Mode + Final Galaxy Challenge**
- **8 Galaxy Environments:** Earth Orbit, Moon Zone, Mars Battlefield, Asteroid Belt, Frozen Galaxy, Lava Planet, Alien Dimension, Dark Nebula
- **8 Meteor Varieties + Meteor Evolution:** Normal, Giant, Fast, Explosive, Frozen, Armored, Splitting, and Energy Meteors
- **8 Upgradeable Weapons:** Standard Laser, Plasma Cannon, Triple Laser, Rocket Launcher, Energy Blaster, Lightning Beam, Quantum Laser, Ultimate Galaxy Destroyer
- **6 Unlockable Spaceships:** Nova Striker, Phantom Interceptor, Titan Vanguard, Solaris Viper, Cryo Valkyrie, Aether Sovereign (each with Hull, Thrusters, and Reactor upgrades)
- **6 Special Abilities (`1`–`6`):** Energy Shield, Time Freeze, Meteor Storm, EMP Blast, Drone Assistance, Ultimate Explosion
- **8 Collectible Power-Ups:** Double Damage, Rapid Fire, Shield, Health Recovery, Multi-Shot, Laser Beam, Slow Motion, Magnetic Coin Collection
- **5 Multi-Phase Boss Battles:** Giant Alien Destroyer, Meteor King, Dark Galaxy Dragon, Cosmic Titan, Final Universe Destroyer
- **Procedural Web Audio API Sound & Adaptive Space Music**
- **Achievements, Secret Rewards, Daily Missions & Persistent LocalStorage Saves**

## Controls

- **Move:** `WASD` / `Arrow Keys`, Mouse Cursor (Hybrid mode), or On-Screen Touch Joystick
- **Fire:** `Space` / `Z` / `J` / Left Click (or toggle Auto-Fire in Settings)
- **Special Abilities:** `1` – `6` or click HUD ability slots
- **Pause:** `P` or `Escape`

## Running Locally

Because the game uses native ES6 modules (`<script type="module">`), serve the folder over a local HTTP server:

```bash
# Using Python 3
python -m http.server 8080

# Or using Node.js
npx serve .
```

Then open `http://localhost:8080` in any modern web browser.

## Running Automated Tests

```bash
node tests/game.test.mjs
```

## Project Structure

```text
meteor-smash-2d-game/
├── index.html
├── style.css
├── README.md
├── .gitignore
├── src/
│   ├── main.js
│   ├── game.js
│   ├── player.js
│   ├── meteor.js
│   ├── enemies.js
│   ├── weapons.js
│   ├── levels.js
│   ├── collision.js
│   ├── particles.js
│   ├── audio.js
│   ├── powerups.js
│   ├── bosses.js
│   ├── achievements.js
│   ├── storage.js
│   ├── ships.js
│   ├── abilities.js
│   ├── environments.js
│   └── ui.js
├── assets/
│   └── images/
│       ├── favicon.svg
│       └── logo.svg
├── docs/
│   └── development-phases.md
└── tests/
    └── game.test.mjs
```

## GitHub Release Commands

To initialize a repository and push all phases to GitHub under `meteor-smash-2d-game`:

```bash
git init
git branch -M main
git add .
git commit -m "Phase 1-20: Complete Meteor Smash 2D Space Shooter"
git remote add origin https://github.com/<YOUR_USERNAME>/meteor-smash-2d-game.git
git push -u origin main
```
