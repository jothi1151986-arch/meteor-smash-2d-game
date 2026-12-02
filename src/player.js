import { clamp } from './collision.js';
import { drawSpaceship, getShipStats } from './ships.js';

export class Player {
  constructor(worldWidth, worldHeight, shipId, shipUpgrades) {
    this.worldWidth = worldWidth;
    this.worldHeight = worldHeight;
    this.stats = getShipStats(shipId, shipUpgrades);
    this.x = worldWidth / 2;
    this.y = worldHeight - 95;
    this.vx = 0;
    this.vy = 0;
    this.radius = 20;
    this.tilt = 0;

    this.maxHp = this.stats.maxHp;
    this.hp = this.maxHp;
    this.lives = this.stats.lives;
    this.maxShield = 120;
    this.shield = this.stats.id === 'aether_sovereign' ? 50 : 0;

    this.energy = 100;
    this.maxEnergy = 100;

    this.invulnTimer = 0;
    this.chillTimer = 0;
    this.fireCooldown = 0;
    this.alive = true;
    this.tookDamageThisLevel = false;

    // Power-up timers (seconds remaining)
    this.powerUps = {
      double_damage: 0,
      rapid_fire: 0,
      multi_shot: 0,
      laser_beam: 0,
      slow_motion: 0,
      magnetic_coins: 0
    };
  }

  getDamageMultiplier() {
    let mult = this.stats.damageMult;
    if (this.powerUps.double_damage > 0) mult *= 2;
    if (this.stats.id === 'solaris_viper' && Math.random() < 0.2) mult *= 2;
    return mult;
  }

  getFireRateMultiplier() {
    let mult = 1;
    if (this.stats.id === 'phantom_interceptor') mult *= 1.15;
    if (this.powerUps.rapid_fire > 0) mult *= 2.0;
    return mult;
  }

  update(dt, input) {
    if (!this.alive) return;

    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.chillTimer > 0) this.chillTimer = Math.max(0, this.chillTimer - dt);
    if (this.fireCooldown > 0) this.fireCooldown = Math.max(0, this.fireCooldown - dt);

    // Tick power-ups
    for (const key of Object.keys(this.powerUps)) {
      if (this.powerUps[key] > 0) {
        this.powerUps[key] = Math.max(0, this.powerUps[key] - dt);
      }
    }

    // Regenerate special energy
    this.energy = Math.min(this.maxEnergy, this.energy + this.stats.energyRegen * dt);

    const speedFactor = this.chillTimer > 0 ? 0.58 : 1;
    const maxSpeed = this.stats.speed * speedFactor;

    let moveX = input.moveX || 0;
    let moveY = input.moveY || 0;

    // Optional pointer steering when mouse is actively moved/held in hybrid mode
    if (input.pointerActive && moveX === 0 && moveY === 0) {
      const dx = input.pointerX - this.x;
      const dy = input.pointerY - this.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 6) {
        const factor = Math.min(1, dist / 60);
        moveX = (dx / dist) * factor;
        moveY = (dy / dist) * factor;
      }
    }

    const mag = Math.hypot(moveX, moveY);
    if (mag > 1) {
      moveX /= mag;
      moveY /= mag;
    }

    const targetVx = moveX * maxSpeed;
    const targetVy = moveY * maxSpeed;
    const accel = 14;
    this.vx += (targetVx - this.vx) * Math.min(1, accel * dt);
    this.vy += (targetVy - this.vy) * Math.min(1, accel * dt);

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Boundary clamping
    const margin = 28;
    this.x = clamp(this.x, margin, this.worldWidth - margin);
    this.y = clamp(this.y, margin + 45, this.worldHeight - margin - 20);

    // Smooth visual banking
    const targetTilt = clamp(this.vx / Math.max(1, maxSpeed), -1, 1);
    this.tilt += (targetTilt - this.tilt) * Math.min(1, 12 * dt);
  }

  applyChill(duration = 2.4) {
    if (this.stats.id === 'cryo_valkyrie') return;
    this.chillTimer = Math.max(this.chillTimer, duration);
  }

  takeDamage(amount, isCollision = false) {
    if (!this.alive || this.invulnTimer > 0) return { hit: false, lostLife: false, dead: false };

    let dmg = amount;
    if (isCollision && this.stats.id === 'titan_vanguard') {
      dmg *= 0.8;
    }
    dmg = Math.round(dmg);
    this.tookDamageThisLevel = true;

    if (this.shield > 0) {
      const absorbed = Math.min(this.shield, dmg);
      this.shield -= absorbed;
      dmg -= absorbed;
    }

    if (dmg > 0) {
      this.hp -= dmg;
    }

    this.invulnTimer = 1.05;

    if (this.hp <= 0) {
      this.lives -= 1;
      if (this.lives > 0) {
        this.hp = this.maxHp;
        this.invulnTimer = 2.2;
        this.x = this.worldWidth / 2;
        this.y = this.worldHeight - 95;
        this.vx = 0;
        this.vy = 0;
        return { hit: true, lostLife: true, dead: false };
      } else {
        this.hp = 0;
        this.alive = false;
        return { hit: true, lostLife: true, dead: true };
      }
    }

    return { hit: true, lostLife: false, dead: false };
  }

  render(ctx, time, energyShieldActive = false) {
    if (!this.alive) return;

    // Invulnerability blink
    if (this.invulnTimer > 0 && Math.floor(time * 18) % 2 === 0 && !energyShieldActive) {
      ctx.save();
      ctx.globalAlpha = 0.42;
      drawSpaceship(ctx, this.stats, this.x, this.y, this.tilt, 1, time);
      ctx.restore();
    } else {
      drawSpaceship(ctx, this.stats, this.x, this.y, this.tilt, 1, time);
    }

    // Chill aura
    if (this.chillTimer > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(103, 232, 249, 0.75)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(this.x, this.y, 28, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Shield / Energy Shield bubble
    if (this.shield > 0 || energyShieldActive) {
      ctx.save();
      const pulse = 31 + Math.sin(time * 8) * 2.5;
      ctx.strokeStyle = energyShieldActive ? '#00f5d4' : '#38bdf8';
      ctx.fillStyle = energyShieldActive ? 'rgba(0, 245, 212, 0.16)' : 'rgba(56, 189, 248, 0.12)';
      ctx.lineWidth = energyShieldActive ? 3 : 2;
      ctx.beginPath();
      ctx.arc(this.x, this.y, pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }
}
