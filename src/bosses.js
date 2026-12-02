import { EnemyProjectile } from './enemies.js';

export const BOSS_DEFS = {
  giant_alien_destroyer: {
    id: 'giant_alien_destroyer',
    name: 'GIANT ALIEN DESTROYER',
    hp: 1650,
    radius: 66,
    color: '#ef4444',
    accent: '#fca5a5',
    score: 2500,
    coins: 220
  },
  meteor_king: {
    id: 'meteor_king',
    name: 'METEOR KING',
    hp: 2800,
    radius: 74,
    color: '#d97706',
    accent: '#fde047',
    score: 4000,
    coins: 340
  },
  dark_galaxy_dragon: {
    id: 'dark_galaxy_dragon',
    name: 'DARK GALAXY DRAGON',
    hp: 4200,
    radius: 78,
    color: '#9333ea',
    accent: '#f472b6',
    score: 6000,
    coins: 480
  },
  cosmic_titan: {
    id: 'cosmic_titan',
    name: 'COSMIC TITAN',
    hp: 5800,
    radius: 82,
    color: '#06b6d4',
    accent: '#a5f3fc',
    score: 8500,
    coins: 650
  },
  final_universe_destroyer: {
    id: 'final_universe_destroyer',
    name: 'FINAL UNIVERSE DESTROYER',
    hp: 8500,
    radius: 90,
    color: '#dc2626',
    accent: '#00f5d4',
    score: 15000,
    coins: 1200
  }
};

export class Boss {
  constructor(bossId, worldWidth, difficulty = 1) {
    const def = BOSS_DEFS[bossId] || BOSS_DEFS.giant_alien_destroyer;
    this.id = def.id;
    this.name = def.name;
    this.def = def;
    this.x = worldWidth / 2;
    this.y = -110;
    this.targetY = 128;
    this.worldWidth = worldWidth;
    this.radius = def.radius;
    this.maxHp = Math.round(def.hp * (1 + (difficulty - 1) * 0.1));
    this.hp = this.maxHp;
    this.phase = 1;
    this.age = 0;
    this.vx = 135;
    this.attackTimer = 1.6;
    this.specialTimer = 4.5;
    this.hitFlash = 0;
    this.stunTimer = 0;
    this.entering = true;
    this.score = def.score;
    this.coins = def.coins;
  }

  takeDamage(dmg) {
    if (this.entering) dmg *= 0.4;
    this.hp -= Math.max(1, Math.round(dmg));
    this.hitFlash = 0.08;
    const ratio = this.hp / this.maxHp;
    if (ratio < 0.35) this.phase = 3;
    else if (ratio < 0.7) this.phase = 2;
  }

  update(dt, timeScale, player, enemyBullets, spawnMeteorFn, spawnEnemyFn) {
    if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt);
    if (this.stunTimer > 0) {
      this.stunTimer = Math.max(0, this.stunTimer - dt);
      return;
    }

    const effDt = dt * timeScale;
    this.age += effDt;

    if (this.entering) {
      this.y += 110 * effDt;
      if (this.y >= this.targetY) {
        this.y = this.targetY;
        this.entering = false;
      }
      return;
    }

    // Lateral boss patrol
    const speedMult = this.phase === 3 ? 1.55 : this.phase === 2 ? 1.25 : 1;
    this.x += this.vx * speedMult * effDt;
    this.y = this.targetY + Math.sin(this.age * 2.1) * 22;

    if (this.x < this.radius + 36) {
      this.x = this.radius + 36;
      this.vx = Math.abs(this.vx);
    } else if (this.x > this.worldWidth - this.radius - 36) {
      this.x = this.worldWidth - this.radius - 36;
      this.vx = -Math.abs(this.vx);
    }

    this.attackTimer -= effDt;
    this.specialTimer -= effDt;

    if (this.attackTimer <= 0 && player && player.alive) {
      this.attackTimer = this.phase === 3 ? 0.75 : this.phase === 2 ? 1.0 : 1.3;
      this.firePattern(player, enemyBullets);
    }

    if (this.specialTimer <= 0) {
      this.specialTimer = this.phase === 3 ? 3.8 : 5.2;
      this.triggerSpecial(enemyBullets, spawnMeteorFn, spawnEnemyFn);
    }
  }

  firePattern(player, enemyBullets) {
    const aim = Math.atan2(player.y - this.y, player.x - this.x);
    if (this.id === 'giant_alien_destroyer') {
      const spread = this.phase >= 2 ? [-0.35, -0.15, 0, 0.15, 0.35] : [-0.22, 0, 0.22];
      for (const s of spread) {
        enemyBullets.push(new EnemyProjectile(this.x, this.y + 42, Math.cos(aim + s) * 290, Math.sin(aim + s) * 290, 20, '#f87171', 6));
      }
    } else if (this.id === 'meteor_king') {
      for (let i = -2; i <= 2; i++) {
        enemyBullets.push(new EnemyProjectile(this.x + i * 22, this.y + 30, i * 45, 270, 22, '#fbbf24', 7));
      }
    } else if (this.id === 'dark_galaxy_dragon') {
      const count = this.phase === 3 ? 12 : 8;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + this.age * 1.3;
        enemyBullets.push(new EnemyProjectile(this.x, this.y, Math.cos(a) * 240, Math.sin(a) * 240, 20, '#e879f9', 6));
      }
    } else if (this.id === 'cosmic_titan') {
      for (const ox of [-48, 0, 48]) {
        enemyBullets.push(new EnemyProjectile(this.x + ox, this.y + 38, Math.cos(aim) * 340, Math.sin(aim) * 340, 24, '#22d3ee', 7));
      }
    } else {
      // Final Universe Destroyer: twin spiral + aimed burst
      const count = this.phase === 3 ? 14 : 10;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + this.age * 1.8;
        enemyBullets.push(new EnemyProjectile(this.x, this.y, Math.cos(a) * 260, Math.sin(a) * 260, 24, '#00f5d4', 6));
      }
      for (const s of [-0.18, 0, 0.18]) {
        enemyBullets.push(new EnemyProjectile(this.x, this.y + 44, Math.cos(aim + s) * 350, Math.sin(aim + s) * 350, 26, '#f43f5e', 7));
      }
    }
  }

  triggerSpecial(enemyBullets, spawnMeteorFn, spawnEnemyFn) {
    if (this.id === 'meteor_king' && spawnMeteorFn) {
      spawnMeteorFn('explosive', this.x - 65, this.y + 30);
      spawnMeteorFn('armored', this.x + 65, this.y + 30);
    } else if (this.id === 'giant_alien_destroyer' && spawnEnemyFn) {
      spawnEnemyFn('scout', this.x - 80, this.y + 20);
      spawnEnemyFn('scout', this.x + 80, this.y + 20);
    } else if (this.id === 'dark_galaxy_dragon' && spawnMeteorFn) {
      spawnMeteorFn('splitting', this.x, this.y + 40);
    } else if (this.id === 'cosmic_titan' && spawnEnemyFn) {
      spawnEnemyFn('interceptor', this.x - 95, this.y + 25);
      spawnEnemyFn('interceptor', this.x + 95, this.y + 25);
    } else if (this.id === 'final_universe_destroyer') {
      if (spawnMeteorFn) spawnMeteorFn('energy', this.x - 75, this.y + 35);
      if (spawnEnemyFn) spawnEnemyFn('raider', this.x + 75, this.y + 35);
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        enemyBullets.push(new EnemyProjectile(this.x, this.y, Math.cos(a) * 210, Math.sin(a) * 210, 22, '#fbbf24', 6));
      }
    }
  }

  render(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);

    // Outer rotating energy ring for cosmic bosses
    ctx.save();
    ctx.rotate(this.age * 1.2);
    ctx.strokeStyle = this.def.accent;
    ctx.lineWidth = 2.2;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, this.radius + 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    const fill = this.hitFlash > 0 ? '#ffffff' : this.def.color;
    ctx.fillStyle = fill;
    ctx.strokeStyle = this.def.accent;
    ctx.lineWidth = 3;

    if (this.id === 'meteor_king') {
      // Crowned giant rocky core
      ctx.beginPath();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const r = this.radius * (i % 2 === 0 ? 1.05 : 0.82);
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (this.id === 'dark_galaxy_dragon') {
      // Winged dragon dreadnought
      ctx.beginPath();
      ctx.moveTo(0, this.radius);
      ctx.lineTo(this.radius * 1.35, -10);
      ctx.lineTo(this.radius * 0.75, -this.radius * 0.85);
      ctx.lineTo(20, -this.radius * 0.45);
      ctx.lineTo(0, -this.radius);
      ctx.lineTo(-20, -this.radius * 0.45);
      ctx.lineTo(-this.radius * 0.75, -this.radius * 0.85);
      ctx.lineTo(-this.radius * 1.35, -10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // Dreadnought octagon hull
      ctx.beginPath();
      ctx.moveTo(0, this.radius);
      ctx.lineTo(this.radius * 0.95, 16);
      ctx.lineTo(this.radius * 1.15, -24);
      ctx.lineTo(this.radius * 0.45, -this.radius * 0.85);
      ctx.lineTo(-this.radius * 0.45, -this.radius * 0.85);
      ctx.lineTo(-this.radius * 1.15, -24);
      ctx.lineTo(-this.radius * 0.95, 16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Glowing Reactor Core
    ctx.fillStyle = this.phase === 3 ? '#fef08a' : '#0f172a';
    ctx.beginPath();
    ctx.arc(0, 0, this.radius * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.restore();
  }
}
