export const METEOR_TYPES = {
  normal: {
    name: 'Normal Meteor',
    hpMult: 1.0,
    speedMult: 1.0,
    radiusRange: [20, 32],
    fill: '#475569',
    stroke: '#94a3b8',
    accent: '#cbd5e1',
    score: 40,
    coins: 6
  },
  giant: {
    name: 'Giant Meteor',
    hpMult: 3.6,
    speedMult: 0.58,
    radiusRange: [48, 62],
    fill: '#3f3f46',
    stroke: '#a1a1aa',
    accent: '#f59e0b',
    score: 160,
    coins: 24,
    splitsInto: 'normal',
    splitCount: 3
  },
  fast: {
    name: 'Fast Meteor',
    hpMult: 0.72,
    speedMult: 1.95,
    radiusRange: [15, 22],
    fill: '#7c2d12',
    stroke: '#fb923c',
    accent: '#fde047',
    score: 65,
    coins: 9
  },
  explosive: {
    name: 'Explosive Meteor',
    hpMult: 1.15,
    speedMult: 1.05,
    radiusRange: [24, 34],
    fill: '#7f1d1d',
    stroke: '#f87171',
    accent: '#fbbf24',
    score: 95,
    coins: 14,
    explosionRadius: 135,
    explosionDamage: 65
  },
  frozen: {
    name: 'Frozen Meteor',
    hpMult: 1.35,
    speedMult: 0.92,
    radiusRange: [23, 34],
    fill: '#0e7490',
    stroke: '#67e8f9',
    accent: '#e0f2fe',
    score: 85,
    coins: 12
  },
  armored: {
    name: 'Armored Meteor',
    hpMult: 2.3,
    speedMult: 0.82,
    radiusRange: [28, 38],
    fill: '#1e293b',
    stroke: '#e2e8f0',
    accent: '#38bdf8',
    armorFactor: 0.45,
    score: 120,
    coins: 18
  },
  splitting: {
    name: 'Splitting Meteor',
    hpMult: 1.45,
    speedMult: 1.08,
    radiusRange: [28, 37],
    fill: '#4c1d95',
    stroke: '#c084fc',
    accent: '#34d399',
    score: 100,
    coins: 15,
    splitsInto: 'fast',
    splitCount: 2
  },
  energy: {
    name: 'Energy Meteor',
    hpMult: 1.5,
    speedMult: 1.12,
    radiusRange: [24, 33],
    fill: '#064e3b',
    stroke: '#34d399',
    accent: '#00f5d4',
    score: 115,
    coins: 16
  }
};

let nextMeteorId = 1;

export class Meteor {
  constructor(opts) {
    this.id = nextMeteorId++;
    this.type = opts.type || 'normal';
    const def = METEOR_TYPES[this.type] || METEOR_TYPES.normal;

    const [minR, maxR] = def.radiusRange;
    this.radius = opts.radius ?? minR + Math.random() * (maxR - minR);
    const scaleFactor = this.radius / ((minR + maxR) * 0.5);
    const diff = opts.difficulty || 1;

    this.maxHp = Math.round((opts.hp ?? 32 * def.hpMult * scaleFactor) * (1 + (diff - 1) * 0.18));
    this.hp = this.maxHp;

    this.x = opts.x;
    this.y = opts.y;
    const baseSpeed = (95 + Math.random() * 65 + (diff - 1) * 10) * def.speedMult;
    this.vx = opts.vx ?? (Math.random() - 0.5) * 85;
    this.vy = opts.vy ?? baseSpeed;

    this.angle = Math.random() * Math.PI * 2;
    this.spin = (Math.random() - 0.5) * (this.type === 'fast' ? 4.5 : 2.2);

    this.def = def;
    this.score = Math.round(def.score * (1 + (diff - 1) * 0.1));
    this.coins = def.coins;
    this.canSplit = opts.canSplit ?? !!def.splitsInto;
    this.evolved = false;
    this.allowEvolution = opts.allowEvolution ?? false;
    this.age = 0;
    this.hitFlash = 0;
    this.stunTimer = 0;

    // Build jagged procedural polygon vertices
    const vertices = this.type === 'frozen' || this.type === 'energy' ? 8 : 11;
    this.shape = [];
    for (let i = 0; i < vertices; i++) {
      const a = (i / vertices) * Math.PI * 2;
      const jitter = 0.78 + Math.random() * 0.36;
      this.shape.push({
        cos: Math.cos(a) * jitter,
        sin: Math.sin(a) * jitter
      });
    }
  }

  evolve(particles) {
    if (this.evolved) return;
    this.evolved = true;
    this.radius *= 1.18;
    this.maxHp = Math.round(this.maxHp * 1.55);
    this.hp = this.maxHp;
    this.vx *= 1.2;
    this.vy *= 1.22;
    this.score = Math.round(this.score * 1.5);
    this.coins = Math.round(this.coins * 1.5);
    if (particles) {
      particles.spawnRing(this.x, this.y, this.radius * 2, '#f472b6', 0.45, 3);
      particles.spawnFloatingText(this.x, this.y - this.radius, 'EVOLVED!', '#f472b6', 12);
    }
  }

  takeDamage(rawDamage, armorPiercing = false) {
    let dmg = rawDamage;
    if (this.type === 'armored' && !armorPiercing) {
      dmg *= this.def.armorFactor;
    }
    dmg = Math.max(1, Math.round(dmg));
    this.hp -= dmg;
    this.hitFlash = 0.1;
    return dmg;
  }

  update(dt, timeScale = 1, particles = null) {
    if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt);
    if (this.stunTimer > 0) {
      this.stunTimer = Math.max(0, this.stunTimer - dt);
      return;
    }

    const effDt = dt * timeScale;
    this.age += effDt;
    this.x += this.vx * effDt;
    this.y += this.vy * effDt;
    this.angle += this.spin * effDt;

    // Meteor Evolution mechanic
    if (this.allowEvolution && !this.evolved && this.age >= 2.2 && this.y > 70 && this.y < 520) {
      this.evolve(particles);
    }

    // Fast meteor fiery trail
    if (this.type === 'fast' && particles && Math.random() < 0.45) {
      particles.spawnDirectional(this.x, this.y, -this.vx * 0.4, -this.vy * 0.4, '#fb923c', 1, 0.5, 3, 0.22);
    }
  }

  render(ctx, time = 0) {
    ctx.save();
    ctx.translate(this.x, this.y);

    // Evolved aura
    if (this.evolved) {
      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 6 + Math.sin(time * 9) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Energy pulsing ring
    if (this.type === 'energy') {
      ctx.strokeStyle = 'rgba(0, 245, 212, 0.55)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 4 + Math.sin(time * 10) * 3, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.rotate(this.angle);

    ctx.beginPath();
    this.shape.forEach((pt, idx) => {
      const px = pt.cos * this.radius;
      const py = pt.sin * this.radius;
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();

    ctx.fillStyle = this.hitFlash > 0 ? '#ffffff' : this.def.fill;
    ctx.strokeStyle = this.def.stroke;
    ctx.lineWidth = this.type === 'armored' ? 3.5 : 2;
    ctx.fill();
    ctx.stroke();

    // Inner core/cracks detail
    if (this.hitFlash <= 0) {
      ctx.fillStyle = this.def.accent;
      if (this.type === 'explosive') {
        ctx.globalAlpha = 0.55 + Math.sin(time * 12) * 0.35;
        ctx.beginPath();
        ctx.arc(0, 0, this.radius * 0.36, 0, Math.PI * 2);
        ctx.fill();
      } else if (this.type === 'armored') {
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, this.radius * 0.52, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.globalAlpha = 0.28;
        ctx.beginPath();
        ctx.arc(-this.radius * 0.24, -this.radius * 0.18, this.radius * 0.22, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // Mini HP bar when damaged
    if (this.hp < this.maxHp && this.hp > 0) {
      const w = Math.max(26, this.radius * 1.3);
      const bx = this.x - w / 2;
      const by = this.y - this.radius - 10;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(bx, by, w, 4);
      ctx.fillStyle = this.evolved ? '#f472b6' : '#38bdf8';
      ctx.fillRect(bx, by, w * Math.max(0, this.hp / this.maxHp), 4);
    }
  }
}

export function createSplitChildren(parent, difficulty = 1) {
  if (!parent.canSplit || !parent.def.splitsInto) return [];
  const count = parent.def.splitCount || 2;
  const childType = parent.def.splitsInto;
  const children = [];
  for (let i = 0; i < count; i++) {
    const spreadAngle = ((i - (count - 1) / 2) * 0.75);
    const speed = Math.hypot(parent.vx, parent.vy) * 1.35 + 45;
    children.push(
      new Meteor({
        type: childType,
        x: parent.x + (i - 0.5) * 18,
        y: parent.y,
        radius: Math.max(13, parent.radius * 0.44),
        vx: Math.sin(spreadAngle) * speed,
        vy: Math.abs(Math.cos(spreadAngle) * speed) + 40,
        hp: Math.max(18, parent.maxHp * 0.28),
        difficulty,
        canSplit: false
      })
    );
  }
  return children;
}
