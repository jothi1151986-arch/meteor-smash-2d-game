export const ENEMY_TYPES = {
  scout: {
    name: 'Alien Scout',
    hp: 45,
    speed: 145,
    radius: 18,
    fireRate: 1.9,
    color: '#f43f5e',
    accent: '#fda4af',
    score: 120,
    coins: 15
  },
  interceptor: {
    name: 'Viper Interceptor',
    hp: 80,
    speed: 175,
    radius: 21,
    fireRate: 1.45,
    color: '#a855f7',
    accent: '#e9d5ff',
    score: 190,
    coins: 22
  },
  gunship: {
    name: 'Heavy Gunship',
    hp: 175,
    speed: 85,
    radius: 29,
    fireRate: 2.1,
    color: '#f97316',
    accent: '#fed7aa',
    score: 300,
    coins: 36
  },
  raider: {
    name: 'Kamikaze Raider',
    hp: 55,
    speed: 235,
    radius: 17,
    fireRate: 99,
    color: '#ef4444',
    accent: '#fef08a',
    score: 150,
    coins: 18
  },
  carrier: {
    name: 'Shielded Carrier',
    hp: 240,
    speed: 65,
    radius: 34,
    fireRate: 2.6,
    color: '#14b8a6',
    accent: '#99f6e4',
    score: 420,
    coins: 50
  }
};

let nextEnemyId = 1;

export class EnemyProjectile {
  constructor(x, y, vx, vy, damage = 18, color = '#fb7185', radius = 5) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.damage = damage;
    this.color = color;
    this.radius = radius;
    this.life = 5;
  }

  update(dt, timeScale = 1) {
    const effDt = dt * timeScale;
    this.life -= effDt;
    this.x += this.vx * effDt;
    this.y += this.vy * effDt;
  }

  render(ctx) {
    ctx.save();
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export class EnemyShip {
  constructor(type = 'scout', x = 600, y = -40, difficulty = 1) {
    this.id = nextEnemyId++;
    this.type = type;
    const def = ENEMY_TYPES[type] || ENEMY_TYPES.scout;
    this.def = def;
    this.x = x;
    this.y = y;
    this.radius = def.radius;
    this.maxHp = Math.round(def.hp * (1 + (difficulty - 1) * 0.22));
    this.hp = this.maxHp;
    this.speed = def.speed;
    this.fireTimer = 0.7 + Math.random() * 1.1;
    this.age = Math.random() * 4;
    this.targetY = 95 + Math.random() * 170;
    this.vx = (Math.random() < 0.5 ? -1 : 1) * def.speed * 0.65;
    this.vy = def.speed;
    this.score = Math.round(def.score * (1 + (difficulty - 1) * 0.12));
    this.coins = def.coins;
    this.hitFlash = 0;
    this.stunTimer = 0;
    this.difficulty = difficulty;
  }

  takeDamage(dmg) {
    this.hp -= Math.max(1, Math.round(dmg));
    this.hitFlash = 0.09;
  }

  update(dt, timeScale, player, enemyBullets, worldWidth, spawnEnemyFn) {
    if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt);
    if (this.stunTimer > 0) {
      this.stunTimer = Math.max(0, this.stunTimer - dt);
      return;
    }

    const effDt = dt * timeScale;
    this.age += effDt;

    if (this.type === 'raider' && player && player.alive) {
      const dx = player.x - this.x;
      const dy = player.y - this.y;
      const dist = Math.hypot(dx, dy) || 1;
      this.vx = (dx / dist) * this.speed;
      this.vy = (dy / dist) * this.speed;
      this.x += this.vx * effDt;
      this.y += this.vy * effDt;
    } else {
      if (this.y < this.targetY) {
        this.y += this.speed * 0.85 * effDt;
      } else {
        this.y += Math.sin(this.age * 2.2) * 24 * effDt;
      }
      this.x += this.vx * effDt;
      if (this.x < 45) {
        this.x = 45;
        this.vx = Math.abs(this.vx);
      } else if (this.x > worldWidth - 45) {
        this.x = worldWidth - 45;
        this.vx = -Math.abs(this.vx);
      }
    }

    this.fireTimer -= effDt;
    if (this.fireTimer <= 0 && player && player.alive && this.y > 20) {
      this.fireTimer = this.def.fireRate / (1 + (this.difficulty - 1) * 0.05);
      const angle = Math.atan2(player.y - this.y, player.x - this.x);
      const bSpeed = 270 + this.difficulty * 12;

      if (this.type === 'scout') {
        enemyBullets.push(new EnemyProjectile(this.x, this.y + 14, Math.cos(angle) * bSpeed, Math.sin(angle) * bSpeed, 15));
      } else if (this.type === 'interceptor') {
        for (const offset of [-0.14, 0.14]) {
          enemyBullets.push(new EnemyProjectile(this.x, this.y + 14, Math.cos(angle + offset) * (bSpeed + 30), Math.sin(angle + offset) * (bSpeed + 30), 17, '#c084fc'));
        }
      } else if (this.type === 'gunship') {
        for (const offset of [-0.26, 0, 0.26]) {
          enemyBullets.push(new EnemyProjectile(this.x, this.y + 18, Math.cos(angle + offset) * (bSpeed - 20), Math.sin(angle + offset) * (bSpeed - 20), 22, '#fb923c', 6));
        }
      } else if (this.type === 'carrier') {
        if (spawnEnemyFn && Math.random() < 0.45) {
          spawnEnemyFn('scout', this.x + (Math.random() - 0.5) * 35, this.y + 20);
        } else {
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2 + this.age;
            enemyBullets.push(new EnemyProjectile(this.x, this.y, Math.cos(a) * 195, Math.sin(a) * 195, 16, '#2dd4bf', 5));
          }
        }
      }
    }
  }

  render(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    const fill = this.hitFlash > 0 ? '#ffffff' : this.def.color;
    ctx.fillStyle = fill;
    ctx.strokeStyle = this.def.accent;
    ctx.lineWidth = 2;

    if (this.type === 'gunship' || this.type === 'carrier') {
      ctx.beginPath();
      ctx.moveTo(0, this.radius);
      ctx.lineTo(this.radius, -6);
      ctx.lineTo(this.radius * 0.55, -this.radius);
      ctx.lineTo(-this.radius * 0.55, -this.radius);
      ctx.lineTo(-this.radius, -6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(0, this.radius);
      ctx.lineTo(this.radius * 0.95, -this.radius * 0.7);
      ctx.lineTo(0, -this.radius * 0.3);
      ctx.lineTo(-this.radius * 0.95, -this.radius * 0.7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Core eye
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(0, 0, this.radius * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (this.hp < this.maxHp) {
      const w = this.radius * 2;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.fillRect(this.x - w / 2, this.y - this.radius - 10, w, 4);
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(this.x - w / 2, this.y - this.radius - 10, w * Math.max(0, this.hp / this.maxHp), 4);
    }
  }
}
