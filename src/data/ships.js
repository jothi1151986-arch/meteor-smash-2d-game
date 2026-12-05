/**
 * @fileoverview Catalog of all 8 unlockable METEOR SMASH spaceships, abilities, and upgrade scaling.
 */

export const SHIPS = Object.freeze([
  {
    id: 'nova_interceptor',
    name: 'Nova Interceptor',
    role: 'Balanced Starfighter',
    texture: 'ship_nova_interceptor',
    costCoins: 0,
    costGems: 0,
    hidden: false,
    secretHint: 'Unlocked by default',
    stats: { maxHp: 100, maxShield: 60, speed: 390, fireRateMul: 1.0, damageMul: 1.0 },
    special: { id: 'emp_pulse', name: 'EMP Shockwave', desc: 'Blasts nearby meteors & stuns enemies', cooldown: 10 }
  },
  {
    id: 'cyber_viper',
    name: 'Cyber Viper',
    role: 'High-Speed Striker',
    texture: 'ship_cyber_viper',
    costCoins: 300,
    costGems: 0,
    hidden: false,
    secretHint: 'Purchase with Coins',
    stats: { maxHp: 90, maxShield: 55, speed: 470, fireRateMul: 1.2, damageMul: 1.05 },
    special: { id: 'overdrive', name: 'Hyper Overdrive', desc: 'Doubles fire rate for 4 seconds', cooldown: 11 }
  },
  {
    id: 'titan_aegis',
    name: 'Titan Aegis',
    role: 'Heavy Armored Dreadnought',
    texture: 'ship_titan_aegis',
    costCoins: 550,
    costGems: 2,
    hidden: false,
    secretHint: 'Purchase with Coins & Gems',
    stats: { maxHp: 170, maxShield: 120, speed: 330, fireRateMul: 0.95, damageMul: 1.2 },
    special: { id: 'aegis_dome', name: 'Aegis Fortress', desc: 'Grants 5s invulnerable plasma shield', cooldown: 13 }
  },
  {
    id: 'quantum_phantom',
    name: 'Quantum Phantom',
    role: 'Chrono Recon Craft',
    texture: 'ship_quantum_phantom',
    costCoins: 750,
    costGems: 5,
    hidden: false,
    secretHint: 'Purchase with Coins & Gems',
    stats: { maxHp: 110, maxShield: 85, speed: 455, fireRateMul: 1.15, damageMul: 1.15 },
    special: { id: 'time_freeze', name: 'Chrono Freeze', desc: 'Freezes meteors & enemy fire for 4.5s', cooldown: 12 }
  },
  {
    id: 'solar_valkyrie',
    name: 'Solar Valkyrie',
    role: 'Thermal Assault Gunship',
    texture: 'ship_solar_valkyrie',
    costCoins: 1050,
    costGems: 8,
    hidden: false,
    secretHint: 'Purchase with Coins & Gems',
    stats: { maxHp: 135, maxShield: 85, speed: 420, fireRateMul: 1.18, damageMul: 1.3 },
    special: { id: 'solar_nova', name: 'Solar Nova', desc: 'Ignites screen-wide thermal radial burst', cooldown: 12 }
  },
  {
    id: 'plasma_hydra',
    name: 'Plasma Hydra',
    role: 'Multi-Core Destroyer',
    texture: 'ship_plasma_hydra',
    costCoins: 1400,
    costGems: 12,
    hidden: false,
    secretHint: 'Purchase with Coins & Gems',
    stats: { maxHp: 150, maxShield: 110, speed: 405, fireRateMul: 1.28, damageMul: 1.35 },
    special: { id: 'hydra_salvo', name: 'Hydra Salvo', desc: 'Fires 16 homing plasma bolts', cooldown: 11 }
  },
  {
    id: 'void_harbinger',
    name: 'Void Harbinger',
    role: 'Hidden Singularity Fighter',
    texture: 'ship_void_harbinger',
    costCoins: 1800,
    costGems: 18,
    hidden: true,
    secretHint: 'Hidden Unlock: Defeat Darkness Overlord (Phase 10) or unlock with Gems',
    stats: { maxHp: 165, maxShield: 130, speed: 450, fireRateMul: 1.3, damageMul: 1.45 },
    special: { id: 'void_rift', name: 'Void Purge', desc: 'Crushes all active meteors & heals shield', cooldown: 12 }
  },
  {
    id: 'cosmic_legend',
    name: 'Cosmic Legend',
    role: 'Ultimate Mythic Flagship',
    texture: 'ship_cosmic_legend',
    costCoins: 2500,
    costGems: 25,
    hidden: true,
    secretHint: 'Hidden Unlock: Conquer Phase 20 (Cosmic Destiny) or unlock with Gems',
    stats: { maxHp: 210, maxShield: 160, speed: 480, fireRateMul: 1.4, damageMul: 1.6 },
    special: { id: 'cosmic_judgment', name: 'Cosmic Judgment', desc: 'Unleashes omega beam + full shield restore', cooldown: 10 }
  }
]);

export function getShipById(shipId) {
  return SHIPS.find((s) => s.id === shipId) || SHIPS[0];
}

export function getShipEffectiveStats(shipId, saveState) {
  const ship = getShipById(shipId);
  const upg = saveState?.shipUpgrades?.[ship.id] || { hull: 0, speed: 0, shield: 0, power: 0 };
  return {
    maxHp: Math.round(ship.stats.maxHp + (upg.hull || 0) * 20),
    maxShield: Math.round(ship.stats.maxShield + (upg.shield || 0) * 15),
    speed: Math.round(ship.stats.speed + (upg.speed || 0) * 22),
    fireRateMul: Number((ship.stats.fireRateMul + (upg.power || 0) * 0.06).toFixed(2)),
    damageMul: Number((ship.stats.damageMul + (upg.power || 0) * 0.1).toFixed(2))
  };
}
