/**
 * @fileoverview All 10 weapons for METEOR SMASH with upgrade scaling and firing profiles.
 */

export const WEAPONS = Object.freeze([
  {
    id: 'laser_blaster',
    name: 'Laser Blaster',
    texture: 'proj_laser',
    costCoins: 0,
    costGems: 0,
    damage: 20,
    cooldown: 0.17,
    speed: 780,
    count: 1,
    spreadDeg: 0,
    pierce: 0,
    splashRadius: 0,
    meteorBonus: 1,
    homing: false,
    pitch: 1.0,
    desc: 'Reliable twin-phase cyan pulse cannon.'
  },
  {
    id: 'plasma_cannon',
    name: 'Plasma Cannon',
    texture: 'proj_plasma',
    costCoins: 240,
    costGems: 0,
    damage: 34,
    cooldown: 0.25,
    speed: 680,
    count: 1,
    spreadDeg: 0,
    pierce: 1,
    splashRadius: 0,
    meteorBonus: 1.15,
    homing: false,
    pitch: 0.78,
    desc: 'High-energy purple plasma spheres that pierce 1 target.'
  },
  {
    id: 'rocket_launcher',
    name: 'Rocket Launcher',
    texture: 'proj_rocket',
    costCoins: 420,
    costGems: 2,
    damage: 52,
    cooldown: 0.42,
    speed: 560,
    count: 1,
    spreadDeg: 0,
    pierce: 0,
    splashRadius: 95,
    meteorBonus: 1.25,
    homing: true,
    pitch: 0.62,
    desc: 'Heat-seeking warheads with explosive splash radius.'
  },
  {
    id: 'triple_laser',
    name: 'Triple Laser',
    texture: 'proj_laser',
    costCoins: 600,
    costGems: 3,
    damage: 18,
    cooldown: 0.21,
    speed: 780,
    count: 3,
    spreadDeg: 18,
    pierce: 0,
    splashRadius: 0,
    meteorBonus: 1.0,
    homing: false,
    pitch: 1.15,
    desc: 'Fires a 3-beam fan spread covering wide lanes.'
  },
  {
    id: 'electric_beam',
    name: 'Electric Beam',
    texture: 'proj_quantum',
    costCoins: 820,
    costGems: 5,
    damage: 24,
    cooldown: 0.14,
    speed: 960,
    count: 1,
    spreadDeg: 0,
    pierce: 3,
    splashRadius: 0,
    meteorBonus: 1.1,
    homing: false,
    pitch: 1.38,
    desc: 'Hyper-velocity lightning lance piercing up to 3 foes.'
  },
  {
    id: 'quantum_cannon',
    name: 'Quantum Cannon',
    texture: 'proj_quantum',
    costCoins: 1050,
    costGems: 7,
    damage: 28,
    cooldown: 0.2,
    speed: 820,
    count: 4,
    spreadDeg: 26,
    pierce: 1,
    splashRadius: 0,
    meteorBonus: 1.15,
    homing: false,
    pitch: 1.22,
    desc: 'Quad quantum burst with piercing sub-particles.'
  },
  {
    id: 'energy_bomb',
    name: 'Energy Bomb',
    texture: 'proj_bomb',
    costCoins: 1300,
    costGems: 9,
    damage: 78,
    cooldown: 0.56,
    speed: 470,
    count: 1,
    spreadDeg: 0,
    pierce: 0,
    splashRadius: 150,
    meteorBonus: 1.35,
    homing: false,
    pitch: 0.52,
    desc: 'Detonates a wide plasma shockwave clearing clusters.'
  },
  {
    id: 'meteor_destroyer',
    name: 'Meteor Destroyer',
    texture: 'proj_rocket',
    costCoins: 1600,
    costGems: 12,
    damage: 48,
    cooldown: 0.24,
    speed: 740,
    count: 2,
    spreadDeg: 8,
    pierce: 1,
    splashRadius: 65,
    meteorBonus: 2.0,
    homing: false,
    pitch: 0.86,
    desc: 'Armor-shredding twin shells dealing 200% damage to meteors.'
  },
  {
    id: 'nova_beam',
    name: 'Nova Beam',
    texture: 'proj_plasma',
    costCoins: 1950,
    costGems: 15,
    damage: 36,
    cooldown: 0.16,
    speed: 920,
    count: 3,
    spreadDeg: 14,
    pierce: 2,
    splashRadius: 0,
    meteorBonus: 1.25,
    homing: true,
    pitch: 1.3,
    desc: 'Triple-guided nova rays locking onto nearby targets.'
  },
  {
    id: 'ultimate_cosmic_weapon',
    name: 'Ultimate Cosmic Weapon',
    texture: 'proj_cosmic',
    costCoins: 2600,
    costGems: 22,
    damage: 54,
    cooldown: 0.15,
    speed: 940,
    count: 5,
    spreadDeg: 32,
    pierce: 2,
    splashRadius: 85,
    meteorBonus: 1.6,
    homing: true,
    pitch: 1.48,
    desc: '5-stream homing cosmic barrage with explosive impact.'
  }
]);

export function getWeaponById(weaponId) {
  return WEAPONS.find((w) => w.id === weaponId) || WEAPONS[0];
}

export function getWeaponStats(weaponId, level = 1) {
  const w = getWeaponById(weaponId);
  const lv = Math.max(1, Math.min(5, Number(level) || 1));
  const dmgMul = 1 + (lv - 1) * 0.22;
  const cdMul = Math.max(0.68, 1 - (lv - 1) * 0.06);
  return {
    ...w,
    level: lv,
    damage: Math.round(w.damage * dmgMul),
    cooldown: Number((w.cooldown * cdMul).toFixed(3)),
    splashRadius: w.splashRadius > 0 ? Math.round(w.splashRadius + (lv - 1) * 12) : 0
  };
}
