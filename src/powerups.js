export const POWERUP_TYPES = [
  { id: 'double_damage', label: '2X DMG', color: '#ef4444', icon: '⚡', duration: 9 },
  { id: 'rapid_fire', label: 'RAPID', color: '#f59e0b', icon: '🔥', duration: 9 },
  { id: 'shield', label: 'SHIELD', color: '#38bdf8', icon: '🛡', duration: 0 },
  { id: 'health_recovery', label: 'REPAIR', color: '#10b981', icon: '✚', duration: 0 },
  { id: 'multi_shot', label: 'MULTI', color: '#a855f7', icon: '✦', duration: 10 },
  { id: 'laser_beam', label: 'BEAM', color: '#00f5d4', icon: '┃', duration: 8 },
  { id: 'slow_motion', label: 'SLOW-MO', color: '#22d3ee', icon: '⏱', duration: 7 },
  { id: 'magnetic_coins', label: 'MAGNET', color: '#fbbf24', icon: '🧲', duration: 12 }
];

export class PowerUpPickup {
  constructor(x, y, typeId = null) {
    const def = typeId
      ? POWERUP_TYPES.find((p) => p.id === typeId) || POWERUP_TYPES[0]
      : POWERUP_TYPES[Math.floor(Math.random() * POWERUP_TYPES.length)];
    this.type = def.id;
    this.label = def.label;
    this.color = def.color;
    this.icon = def.icon;
    this.duration = def.duration;
    this.x = x;
    this.y = y;
    this.vy = 92;
    this.radius = 16;
    this.age = 0;
    this.collected = false;
  }

  update(dt, player) {
    this.age += dt;
    this.y += this.vy * dt;
    if (player && player.alive) {
      const dx = player.x - this.x;
      const dy = player.y - this.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 130 && dist > 1) {
        this.x += (dx / dist) * 240 * dt;
        this.y += (dy / dist) * 240 * dt;
      }
    }
  }

  apply(player, particles, audio) {
    this.collected = true;
    audio.playPowerUp();
    particles.spawnRing(this.x, this.y, 48, this.color, 0.35, 3);
    particles.spawnFloatingText(player.x, player.y - 34, this.label + '!', this.color, 14);

    if (this.type === 'shield') {
      player.shield = Math.min(player.maxShield, player.shield + 60);
    } else if (this.type === 'health_recovery') {
      if (player.hp >= player.maxHp && player.lives < 5) {
        player.lives += 1;
      } else {
        player.hp = Math.min(player.maxHp, player.hp + Math.round(player.maxHp * 0.45));
      }
    } else if (player.powerUps[this.type] !== undefined) {
      player.powerUps[this.type] = Math.max(player.powerUps[this.type], this.duration);
    }
  }

  render(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    const pulse = 1 + Math.sin(this.age * 7) * 0.1;
    ctx.scale(pulse, pulse);

    ctx.fillStyle = 'rgba(8, 15, 38, 0.85)';
    ctx.strokeStyle = this.color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = this.color;
    ctx.font = '700 13px Orbitron, Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.icon, 0, 1);
    ctx.restore();
  }
}

export class ResourceDrop {
  constructor(x, y, kind = 'coin', value = 10) {
    this.x = x;
    this.y = y;
    this.vx = (Math.random() - 0.5) * 90;
    this.vy = -50 + Math.random() * 40;
    this.kind = kind; // 'coin' | 'energy'
    this.value = value;
    this.radius = kind === 'coin' ? 9 : 10;
    this.age = 0;
    this.collected = false;
  }

  update(dt, player) {
    this.age += dt;
    this.vy += 170 * dt;
    this.vy = Math.min(this.vy, 165);
    this.vx *= 0.96;

    if (player && player.alive) {
      const dx = player.x - this.x;
      const dy = player.y - this.y;
      const dist = Math.hypot(dx, dy);
      const magnetRadius = player.powerUps.magnetic_coins > 0 ? 780 : 125;
      if (dist < magnetRadius && dist > 1) {
        const pull = player.powerUps.magnetic_coins > 0 ? 540 : 280;
        this.vx = (dx / dist) * pull;
        this.vy = (dy / dist) * pull;
      }
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;
  }

  render(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    if (this.kind === 'coin') {
      ctx.fillStyle = '#fbbf24';
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#78350f';
      ctx.font = '700 10px Orbitron, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('$', 0, 0.5);
    } else {
      ctx.rotate(this.age * 3);
      ctx.fillStyle = '#a855f7';
      ctx.strokeStyle = '#e9d5ff';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(8, 0);
      ctx.lineTo(0, 10);
      ctx.lineTo(-8, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }
}
