import { Projectile } from './weapons.js';

export const ABILITY_DEFS = [
  { id: 'energy_shield', key: '1', label: 'Shield', icon: '🛡', cooldown: 14, energyCost: 25, color: '#00f5d4' },
  { id: 'time_freeze', key: '2', label: 'Freeze', icon: '❄', cooldown: 18, energyCost: 35, color: '#22d3ee' },
  { id: 'meteor_storm', key: '3', label: 'Storm', icon: '☄', cooldown: 16, energyCost: 35, color: '#f97316' },
  { id: 'emp_blast', key: '4', label: 'EMP', icon: '⚡', cooldown: 15, energyCost: 30, color: '#a855f7' },
  { id: 'drone_assistance', key: '5', label: 'Drones', icon: '🤖', cooldown: 20, energyCost: 40, color: '#38bdf8' },
  { id: 'ultimate_explosion', key: '6', label: 'Nova', icon: '💥', cooldown: 26, energyCost: 60, color: '#ef4444' }
];

export class AbilityManager {
  constructor() {
    this.cooldowns = {};
    for (const a of ABILITY_DEFS) this.cooldowns[a.id] = 0;

    this.energyShieldTimer = 0;
    this.timeFreezeTimer = 0;
    this.stormTimer = 0;
    this.stormTick = 0;
    this.droneTimer = 0;
    this.droneFireTimer = 0;
    this.droneAngle = 0;
  }

  reset() {
    for (const a of ABILITY_DEFS) this.cooldowns[a.id] = 0;
    this.energyShieldTimer = 0;
    this.timeFreezeTimer = 0;
    this.stormTimer = 0;
    this.droneTimer = 0;
  }

  activate(id, ctxObj) {
    const def = ABILITY_DEFS.find((a) => a.id === id);
    if (!def) return false;
    const { player, particles, audio, meteors, enemies, enemyBullets, boss, addShake, damageTargetFn } = ctxObj;
    if (!player || !player.alive) return false;
    if (this.cooldowns[id] > 0 || player.energy < def.energyCost) return false;

    player.energy -= def.energyCost;
    this.cooldowns[id] = def.cooldown;
    audio.playAbility();
    particles.spawnFloatingText(player.x, player.y - 42, def.label.toUpperCase() + '!', def.color, 15);

    switch (id) {
      case 'energy_shield':
        this.energyShieldTimer = 5.5;
        player.shield = Math.min(player.maxShield, player.shield + 40);
        particles.spawnRing(player.x, player.y, 70, '#00f5d4', 0.4, 3);
        break;

      case 'time_freeze':
        this.timeFreezeTimer = 5.0;
        particles.spawnRing(player.x, player.y, 500, '#22d3ee', 0.65, 4);
        break;

      case 'meteor_storm':
        this.stormTimer = 4.5;
        this.stormTick = 0;
        break;

      case 'emp_blast': {
        particles.spawnRing(player.x, player.y, 440, '#a855f7', 0.5, 6);
        addShake(9);
        enemyBullets.length = 0;
        for (const m of meteors) {
          m.stunTimer = 2.6;
          damageTargetFn(m, 45, true);
        }
        for (const e of enemies) {
          e.stunTimer = 3.0;
          damageTargetFn(e, 70, true);
        }
        if (boss) {
          boss.stunTimer = 1.6;
          damageTargetFn(boss, 130, true);
        }
        break;
      }

      case 'drone_assistance':
        this.droneTimer = 12.0;
        this.droneFireTimer = 0;
        break;

      case 'ultimate_explosion': {
        particles.spawnRing(player.x, player.y, 760, '#ef4444', 0.7, 9);
        particles.spawnBurst(player.x, player.y, '#fde047', 42, 420, 5, 0.8);
        addShake(16);
        audio.playExplosion(true);
        enemyBullets.length = 0;
        for (const m of meteors) damageTargetFn(m, 220, true);
        for (const e of enemies) damageTargetFn(e, 240, true);
        if (boss) damageTargetFn(boss, 380, true);
        break;
      }
    }
    return true;
  }

  update(dt, { player, projectiles, targets, worldWidth, particles }) {
    for (const key of Object.keys(this.cooldowns)) {
      if (this.cooldowns[key] > 0) this.cooldowns[key] = Math.max(0, this.cooldowns[key] - dt);
    }
    if (this.energyShieldTimer > 0) this.energyShieldTimer = Math.max(0, this.energyShieldTimer - dt);
    if (this.timeFreezeTimer > 0) this.timeFreezeTimer = Math.max(0, this.timeFreezeTimer - dt);

    // Friendly Meteor Storm barrage
    if (this.stormTimer > 0) {
      this.stormTimer = Math.max(0, this.stormTimer - dt);
      this.stormTick -= dt;
      if (this.stormTick <= 0) {
        this.stormTick = 0.14;
        const sx = 60 + Math.random() * (worldWidth - 120);
        projectiles.push(
          new Projectile({
            x: sx,
            y: -15,
            vx: (Math.random() - 0.5) * 90,
            vy: 660,
            damage: 55,
            radius: 10,
            color: '#f97316',
            kind: 'plasma',
            splashRadius: 64,
            armorPiercing: true,
            life: 1.5
          })
        );
      }
    }

    // Orbiting Wingman Drones
    if (this.droneTimer > 0 && player && player.alive) {
      this.droneTimer = Math.max(0, this.droneTimer - dt);
      this.droneAngle += dt * 3.4;
      this.droneFireTimer -= dt;
      if (this.droneFireTimer <= 0) {
        this.droneFireTimer = 0.34;
        for (const side of [0, Math.PI]) {
          const dx = player.x + Math.cos(this.droneAngle + side) * 46;
          const dy = player.y + Math.sin(this.droneAngle + side) * 28;
          let vx = 0;
          let vy = -720;
          if (targets && targets.length > 0) {
            const target = targets[0];
            const ang = Math.atan2(target.y - dy, target.x - dx);
            vx = Math.cos(ang) * 720;
            vy = Math.sin(ang) * 720;
          }
          projectiles.push(
            new Projectile({
              x: dx,
              y: dy,
              vx,
              vy,
              damage: 20,
              radius: 4,
              color: '#38bdf8',
              kind: 'laser',
              life: 1.8
            })
          );
        }
        if (particles && Math.random() < 0.35) {
          particles.spawnDirectional(player.x, player.y, 0, -80, '#38bdf8', 1, 1, 2, 0.15);
        }
      }
    }
  }

  render(ctx, player) {
    if (!player || !player.alive) return;

    // Time freeze screen tint
    if (this.timeFreezeTimer > 0) {
      ctx.save();
      ctx.fillStyle = 'rgba(34, 211, 238, 0.08)';
      ctx.fillRect(0, 0, 1200, 720);
      ctx.restore();
    }

    // Orbiting Drones
    if (this.droneTimer > 0) {
      ctx.save();
      for (const side of [0, Math.PI]) {
        const dx = player.x + Math.cos(this.droneAngle + side) * 46;
        const dy = player.y + Math.sin(this.droneAngle + side) * 28;
        ctx.fillStyle = '#38bdf8';
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(dx, dy - 8);
        ctx.lineTo(dx + 7, dy + 6);
        ctx.lineTo(dx - 7, dy + 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }
}
