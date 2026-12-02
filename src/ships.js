export const SHIPS = [
  {
    id: 'nova_striker',
    name: 'Nova Striker',
    cost: 0,
    speed: 370,
    maxHp: 110,
    lives: 3,
    damageMult: 1.0,
    energyRegen: 6.5,
    primaryColor: '#00f0ff',
    secondaryColor: '#3b82f6',
    engineColor: '#38bdf8',
    perk: 'Balanced Core: +10% energy gain from crystals',
    description: 'Agile Earth-Defense interceptor built for reliable all-sector combat.'
  },
  {
    id: 'phantom_interceptor',
    name: 'Phantom Interceptor',
    cost: 450,
    speed: 470,
    maxHp: 95,
    lives: 3,
    damageMult: 1.12,
    energyRegen: 8.0,
    primaryColor: '#a855f7',
    secondaryColor: '#ec4899',
    engineColor: '#e879f9',
    perk: 'Hyper Thrusters: +25% movement speed & faster fire cooldown',
    description: 'Stealth delta-wing craft engineered for dodging dense meteor storms.'
  },
  {
    id: 'titan_vanguard',
    name: 'Titan Vanguard',
    cost: 850,
    speed: 315,
    maxHp: 185,
    lives: 4,
    damageMult: 1.15,
    energyRegen: 5.5,
    primaryColor: '#f59e0b',
    secondaryColor: '#64748b',
    engineColor: '#fb923c',
    perk: 'Fortress Hull: +1 extra life & 20% collision damage reduction',
    description: 'Heavy dreadnought armored for sustained boss engagements.'
  },
  {
    id: 'solaris_viper',
    name: 'Solaris Viper',
    cost: 1400,
    speed: 410,
    maxHp: 130,
    lives: 3,
    damageMult: 1.38,
    energyRegen: 7.5,
    primaryColor: '#ef4444',
    secondaryColor: '#fbbf24',
    engineColor: '#fde047',
    perk: 'Solar Overcharge: 20% chance for 2x critical weapon hits',
    description: 'High-output strike fighter forged around a miniature solar core.'
  },
  {
    id: 'cryo_valkyrie',
    name: 'Cryo Valkyrie',
    cost: 2100,
    speed: 425,
    maxHp: 155,
    lives: 4,
    damageMult: 1.28,
    energyRegen: 10.0,
    primaryColor: '#22d3ee',
    secondaryColor: '#e0f2fe',
    engineColor: '#67e8f9',
    perk: 'Cryo Immunity: Immune to Frozen Meteor slow & rapid ability recharge',
    description: 'Sub-zero research warship immune to frost hazards.'
  },
  {
    id: 'aether_sovereign',
    name: 'Aether Sovereign',
    cost: 3500,
    speed: 465,
    maxHp: 210,
    lives: 5,
    damageMult: 1.55,
    energyRegen: 11.5,
    primaryColor: '#00f5d4',
    secondaryColor: '#a855f7',
    engineColor: '#f472b6',
    perk: 'Apex Singularity: +50 starting shield & supreme firepower',
    description: 'Legendary flagship uniting alien quantum tech with human engineering.'
  }
];

export function getShipById(id) {
  return SHIPS.find((s) => s.id === id) || SHIPS[0];
}

export function getShipStats(shipId, upgrades = { hull: 1, thrusters: 1, reactor: 1 }) {
  const base = getShipById(shipId);
  const hullLv = upgrades?.hull || 1;
  const thrLv = upgrades?.thrusters || 1;
  const reaLv = upgrades?.reactor || 1;
  return {
    ...base,
    maxHp: Math.round(base.maxHp * (1 + (hullLv - 1) * 0.16)),
    speed: Math.round(base.speed * (1 + (thrLv - 1) * 0.08)),
    damageMult: +(base.damageMult * (1 + (reaLv - 1) * 0.1)).toFixed(2),
    energyRegen: +(base.energyRegen * (1 + (reaLv - 1) * 0.12)).toFixed(2)
  };
}

export function drawSpaceship(ctx, ship, x, y, tilt = 0, thrust = 1, time = 0, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.rotate(tilt * 0.18);

  // Engine flames
  const flicker = 0.8 + Math.sin(time * 42) * 0.22;
  const flameLen = (18 + thrust * 16) * flicker;
  const drawFlame = (ox, oy, w) => {
    const grad = ctx.createLinearGradient(ox, oy, ox, oy + flameLen);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.35, ship.engineColor);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(ox - w, oy);
    ctx.lineTo(ox + w, oy);
    ctx.lineTo(ox, oy + flameLen);
    ctx.closePath();
    ctx.fill();
  };

  if (ship.id === 'titan_vanguard' || ship.id === 'aether_sovereign') {
    drawFlame(-12, 18, 5);
    drawFlame(12, 18, 5);
    drawFlame(0, 20, 6);
  } else if (ship.id === 'phantom_interceptor' || ship.id === 'cryo_valkyrie') {
    drawFlame(-9, 17, 4.5);
    drawFlame(9, 17, 4.5);
  } else {
    drawFlame(0, 18, 6.5);
  }

  // Hull body per archetype
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = '#e0f2fe';
  ctx.fillStyle = ship.secondaryColor;

  if (ship.id === 'titan_vanguard') {
    // Broad armored hull
    ctx.beginPath();
    ctx.moveTo(0, -26);
    ctx.lineTo(14, -14);
    ctx.lineTo(26, 8);
    ctx.lineTo(20, 20);
    ctx.lineTo(-20, 20);
    ctx.lineTo(-26, 8);
    ctx.lineTo(-14, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (ship.id === 'phantom_interceptor') {
    // Sleek swept stealth blades
    ctx.beginPath();
    ctx.moveTo(0, -28);
    ctx.lineTo(8, -6);
    ctx.lineTo(27, 14);
    ctx.lineTo(11, 18);
    ctx.lineTo(0, 11);
    ctx.lineTo(-11, 18);
    ctx.lineTo(-27, 14);
    ctx.lineTo(-8, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (ship.id === 'aether_sovereign') {
    // Winged tri-prong flagship
    ctx.beginPath();
    ctx.moveTo(0, -30);
    ctx.lineTo(10, -10);
    ctx.lineTo(30, 4);
    ctx.lineTo(22, 19);
    ctx.lineTo(8, 14);
    ctx.lineTo(0, 22);
    ctx.lineTo(-8, 14);
    ctx.lineTo(-22, 19);
    ctx.lineTo(-30, 4);
    ctx.lineTo(-10, -10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Classic sharp starfighter (Nova / Solaris / Cryo)
    ctx.beginPath();
    ctx.moveTo(0, -27);
    ctx.lineTo(9, -6);
    ctx.lineTo(24, 14);
    ctx.lineTo(12, 18);
    ctx.lineTo(5, 13);
    ctx.lineTo(-5, 13);
    ctx.lineTo(-12, 18);
    ctx.lineTo(-24, 14);
    ctx.lineTo(-9, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Primary nose / armor trim
  ctx.fillStyle = ship.primaryColor;
  ctx.beginPath();
  ctx.moveTo(0, -24);
  ctx.lineTo(7, 4);
  ctx.lineTo(0, 12);
  ctx.lineTo(-7, 4);
  ctx.closePath();
  ctx.fill();

  // Cockpit canopy
  ctx.fillStyle = '#e0f2fe';
  ctx.beginPath();
  ctx.ellipse(0, -5, 4.2, 8.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}
