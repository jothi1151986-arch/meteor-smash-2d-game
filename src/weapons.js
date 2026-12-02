export const WEAPONS = [
  {
    id: 'standard_laser',
    name: 'Standard Laser',
    cost: 0,
    baseDamage: 18,
    cooldown: 0.17,
    speed: 780,
    color: '#00f0ff',
    pattern: 'single',
    description: 'Reliable high-velocity pulse laser with crisp handling.'
  },
  {
    id: 'plasma_cannon',
    name: 'Plasma Cannon',
    cost: 300,
    baseDamage: 32,
    cooldown: 0.28,
    speed: 640,
    color: '#a855f7',
    pattern: 'plasma',
    splashRadius: 58,
    description: 'Superheated plasma spheres that detonate with splash damage.'
  },
  {
    id: 'triple_laser',
    name: 'Triple Laser',
    cost: 600,
    baseDamage: 16,
    cooldown: 0.21,
    speed: 760,
    color: '#38bdf8',
    pattern: 'triple',
    description: 'Three-way spread laser covering wide meteor lanes.'
  },
  {
    id: 'rocket_launcher',
    name: 'Rocket Launcher',
    cost: 1000,
    baseDamage: 48,
    cooldown: 0.42,
    speed: 520,
    color: '#f97316',
    pattern: 'rocket',
    splashRadius: 85,
    description: 'Heat-seeking micro-missiles with massive explosive AoE.'
  },
  {
    id: 'energy_blaster',
    name: 'Energy Blaster',
    cost: 1500,
    baseDamage: 24,
    cooldown: 0.14,
    speed: 860,
    color: '#10b981',
    pattern: 'blaster',
    pierce: 2,
    description: 'Rapid emerald hyper-bolts that pierce through light targets.'
  },
  {
    id: 'lightning_beam',
    name: 'Lightning Beam',
    cost: 2100,
    baseDamage: 34,
    cooldown: 0.24,
    speed: 0,
    color: '#fde047',
    pattern: 'lightning',
    chainCount: 4,
    description: 'Instantaneous arc lightning chaining across nearby threats.'
  },
  {
    id: 'quantum_laser',
    name: 'Quantum Laser',
    cost: 2900,
    baseDamage: 30,
    cooldown: 0.16,
    speed: 920,
    color: '#ec4899',
    pattern: 'quantum',
    pierce: 3,
    armorPiercing: true,
    description: 'Dual-helix phase lasers that bypass armor plating.'
  },
  {
    id: 'ultimate_destroyer',
    name: 'Ultimate Galaxy Destroyer',
    cost: 4500,
    baseDamage: 42,
    cooldown: 0.18,
    speed: 900,
    color: '#00f5d4',
    pattern: 'ultimate',
    pierce: 3,
    splashRadius: 50,
    armorPiercing: true,
    description: 'Apex cosmic weapon firing piercing beams and twin homing plasma.'
  }
];

export function getWeaponById(id) {
  return WEAPONS.find((w) => w.id === id) || WEAPONS[0];
}

export function getWeaponStats(weaponId, level = 1) {
  const base = getWeaponById(weaponId);
  const lv = Math.max(1, Math.min(5, level));
  return {
    ...base,
    level: lv,
    damage: Math.round(base.baseDamage * (1 + (lv - 1) * 0.24)),
    cooldown: +(base.cooldown * Math.pow(0.93, lv - 1)).toFixed(3),
    upgradeCost: lv < 5 ? Math.round((base.cost + 220) * lv * 0.55) : null
  };
}

export class Projectile {
  constructor(opts) {
    this.x = opts.x;
    this.y = opts.y;
    this.vx = opts.vx;
    this.vy = opts.vy;
    this.damage = opts.damage;
    this.radius = opts.radius || 5;
    this.color = opts.color || '#00f0ff';
    this.kind = opts.kind || 'laser';
    this.pierce = opts.pierce || 1;
    this.splashRadius = opts.splashRadius || 0;
    this.armorPiercing = !!opts.armorPiercing;
    this.homing = !!opts.homing;
    this.life = opts.life || 2.5;
    this.hitIds = new Set();
    this.age = 0;
  }

  update(dt, targets, particles) {
    this.age += dt;
    this.life -= dt;

    if (this.homing && targets && targets.length > 0) {
      let best = null;
      let bestDist = Infinity;
      for (const t of targets) {
        if (t.hp <= 0) continue;
        const d = (t.x - this.x) ** 2 + (t.y - this.y) ** 2;
        if (d < bestDist) {
          bestDist = d;
          best = t;
        }
      }
      if (best) {
        const desiredAngle = Math.atan2(best.y - this.y, best.x - this.x);
        const speed = Math.hypot(this.vx, this.vy) || 520;
        const curAngle = Math.atan2(this.vy, this.vx);
        let diff = desiredAngle - curAngle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        const maxTurn = 4.6 * dt;
        const nextAngle = curAngle + Math.max(-maxTurn, Math.min(maxTurn, diff));
        this.vx = Math.cos(nextAngle) * speed;
        this.vy = Math.sin(nextAngle) * speed;
      }
      if (particles && Math.random() < 0.65) {
        particles.spawnDirectional(this.x, this.y, -this.vx * 0.15, -this.vy * 0.15, '#fb923c', 1, 0.4, 2.5, 0.2);
      }
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;
  }

  render(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    const angle = Math.atan2(this.vy, this.vx) + Math.PI / 2;
    ctx.rotate(angle);

    if (this.kind === 'plasma') {
      ctx.fillStyle = this.color;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, this.radius * 0.55, 0, Math.PI * 2);
      ctx.fill();
    } else if (this.kind === 'rocket') {
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(4.5, 6);
      ctx.lineTo(-4.5, 6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(-2, 6, 4, 5);
    } else if (this.kind === 'quantum') {
      ctx.strokeStyle = this.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-3, 10);
      ctx.lineTo(3, -10);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-1.5, -11, 3, 20);
    } else {
      ctx.fillStyle = this.color;
      ctx.fillRect(-2.5, -11, 5, 22);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-1, -9, 2, 16);
    }
    ctx.restore();
  }
}

export function fireWeapon({ player, weaponStats, projectiles, targets, particles, audio }) {
  const dmg = Math.round(weaponStats.damage * player.getDamageMultiplier());
  const x = player.x;
  const y = player.y - 24;
  const multiBoost = player.powerUps.multi_shot > 0;
  const beamBoost = player.powerUps.laser_beam > 0;

  // Laser Beam power-up fires extra high-pierce central hyper-laser alongside weapon
  if (beamBoost) {
    projectiles.push(
      new Projectile({
        x,
        y: y - 8,
        vx: 0,
        vy: -1080,
        damage: Math.round(dmg * 1.15),
        radius: 9,
        color: '#00f5d4',
        kind: 'quantum',
        pierce: 6,
        armorPiercing: true
      })
    );
  }

  const spawnBolt = (ox, oy, angleDeg, overrides = {}) => {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    const spd = overrides.speed || weaponStats.speed || 760;
    projectiles.push(
      new Projectile({
        x: ox,
        y: oy,
        vx: Math.cos(rad) * spd,
        vy: Math.sin(rad) * spd,
        damage: overrides.damage ?? dmg,
        radius: overrides.radius ?? 5,
        color: overrides.color ?? weaponStats.color,
        kind: overrides.kind ?? 'laser',
        pierce: overrides.pierce ?? weaponStats.pierce ?? 1,
        splashRadius: overrides.splashRadius ?? weaponStats.splashRadius ?? 0,
        armorPiercing: overrides.armorPiercing ?? weaponStats.armorPiercing ?? false,
        homing: overrides.homing ?? false
      })
    );
  };

  switch (weaponStats.pattern) {
    case 'single': {
      if (multiBoost) {
        spawnBolt(x - 10, y, -7);
        spawnBolt(x, y - 4, 0);
        spawnBolt(x + 10, y, 7);
      } else {
        spawnBolt(x, y, 0);
        if (weaponStats.level >= 4) {
          spawnBolt(x - 10, y + 6, 0, { damage: Math.round(dmg * 0.5) });
          spawnBolt(x + 10, y + 6, 0, { damage: Math.round(dmg * 0.5) });
        }
      }
      break;
    }
    case 'plasma': {
      spawnBolt(x, y, 0, { kind: 'plasma', radius: 9 });
      if (multiBoost) {
        spawnBolt(x - 12, y + 4, -10, { kind: 'plasma', radius: 7, damage: Math.round(dmg * 0.75) });
        spawnBolt(x + 12, y + 4, 10, { kind: 'plasma', radius: 7, damage: Math.round(dmg * 0.75) });
      }
      break;
    }
    case 'triple': {
      const angles = multiBoost ? [-16, -8, 0, 8, 16] : [-11, 0, 11];
      for (const a of angles) spawnBolt(x + a * 0.6, y, a);
      break;
    }
    case 'rocket': {
      spawnBolt(x - 10, y + 2, -6, { kind: 'rocket', radius: 7, homing: true });
      spawnBolt(x + 10, y + 2, 6, { kind: 'rocket', radius: 7, homing: true });
      if (multiBoost) {
        spawnBolt(x, y - 4, 0, { kind: 'rocket', radius: 8, homing: true });
      }
      break;
    }
    case 'blaster': {
      spawnBolt(x - 8, y, -3, { radius: 6 });
      spawnBolt(x + 8, y, 3, { radius: 6 });
      if (multiBoost) {
        spawnBolt(x, y - 4, 0, { radius: 7 });
      }
      break;
    }
    case 'lightning': {
      // Instant chain lightning hit!
      const hitResults = fireChainLightning(player, dmg, weaponStats.chainCount + (multiBoost ? 2 : 0), targets, particles);
      if (hitResults === 0) {
        // Aesthetic upward arc if no target on screen
        particles.spawnLightning(
          [
            { x, y },
            { x: x + (Math.random() - 0.5) * 24, y: y - 90 },
            { x: x + (Math.random() - 0.5) * 32, y: y - 190 }
          ],
          '#fde047',
          0.12
        );
      }
      break;
    }
    case 'quantum': {
      spawnBolt(x - 10, y, 0, { kind: 'quantum', radius: 6 });
      spawnBolt(x + 10, y, 0, { kind: 'quantum', radius: 6 });
      if (multiBoost) {
        spawnBolt(x - 18, y + 4, -10, { kind: 'quantum', radius: 5 });
        spawnBolt(x + 18, y + 4, 10, { kind: 'quantum', radius: 5 });
      }
      break;
    }
    case 'ultimate': {
      const angles = multiBoost ? [-18, -9, 0, 9, 18] : [-10, 0, 10];
      for (const a of angles) {
        spawnBolt(x + a * 0.7, y, a, { kind: 'quantum', radius: 7 });
      }
      spawnBolt(x - 18, y + 6, -24, { kind: 'rocket', radius: 6, homing: true, damage: Math.round(dmg * 0.85) });
      spawnBolt(x + 18, y + 6, 24, { kind: 'rocket', radius: 6, homing: true, damage: Math.round(dmg * 0.85) });
      break;
    }
  }

  particles.spawnDirectional(x, y, 0, -140, weaponStats.color, 3, 0.9, 2.5, 0.16);
  audio.playLaser(weaponStats.id);
}

function fireChainLightning(player, dmg, maxChains, targets, particles) {
  const valid = targets.filter((t) => t.hp > 0 && t.y < player.y + 40);
  if (valid.length === 0) return 0;
  valid.sort((a, b) => (a.x - player.x) ** 2 + (a.y - player.y) ** 2 - ((b.x - player.x) ** 2 + (b.y - player.y) ** 2));

  const points = [{ x: player.x, y: player.y - 22 }];
  const chosen = [];
  let curX = player.x;
  let curY = player.y - 22;

  for (let c = 0; c < maxChains; c++) {
    let next = null;
    let bestD = 340 * 340;
    for (const t of valid) {
      if (chosen.includes(t)) continue;
      const d = (t.x - curX) ** 2 + (t.y - curY) ** 2;
      if (d < bestD) {
        bestD = d;
        next = t;
      }
    }
    if (!next) break;
    chosen.push(next);
    const midX = (curX + next.x) * 0.5 + (Math.random() - 0.5) * 26;
    const midY = (curY + next.y) * 0.5 + (Math.random() - 0.5) * 26;
    points.push({ x: midX, y: midY }, { x: next.x, y: next.y });
    next._pendingLightningDmg = (next._pendingLightningDmg || 0) + Math.round(dmg * Math.pow(0.84, c));
    curX = next.x;
    curY = next.y;
  }

  if (chosen.length > 0) {
    particles.spawnLightning(points, '#fde047', 0.15);
  }
  return chosen.length;
}
