export class ParticleSystem {
  constructor(maxParticles = 450) {
    this.maxParticles = maxParticles;
    this.particles = [];
    this.rings = [];
    this.texts = [];
    this.bolts = [];
    this.quality = 'high';
  }

  setQuality(quality) {
    this.quality = quality || 'high';
    if (this.quality === 'low') this.maxParticles = 140;
    else if (this.quality === 'medium') this.maxParticles = 280;
    else this.maxParticles = 450;
  }

  clear() {
    this.particles.length = 0;
    this.rings.length = 0;
    this.texts.length = 0;
    this.bolts.length = 0;
  }

  spawnBurst(x, y, color, count = 14, speed = 180, size = 3.5, life = 0.55) {
    const scale = this.quality === 'low' ? 0.35 : this.quality === 'medium' ? 0.65 : 1;
    const total = Math.max(2, Math.round(count * scale));
    for (let i = 0; i < total; i++) {
      if (this.particles.length >= this.maxParticles) {
        this.particles.shift();
      }
      const angle = Math.random() * Math.PI * 2;
      const spd = speed * (0.25 + Math.random() * 0.9);
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        size: size * (0.6 + Math.random() * 0.8),
        color,
        life,
        maxLife: life,
        drag: 0.96
      });
    }
  }

  spawnDirectional(x, y, vxBase, vyBase, color, count = 4, spread = 0.5, size = 3, life = 0.28) {
    if (this.quality === 'low' && Math.random() < 0.6) return;
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= this.maxParticles) this.particles.shift();
      const angle = Math.atan2(vyBase, vxBase) + (Math.random() - 0.5) * spread;
      const mag = Math.hypot(vxBase, vyBase) * (0.7 + Math.random() * 0.6);
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * mag,
        vy: Math.sin(angle) * mag,
        size: size * (0.7 + Math.random() * 0.5),
        color,
        life,
        maxLife: life,
        drag: 0.94
      });
    }
  }

  spawnRing(x, y, maxRadius, color = '#00f0ff', duration = 0.45, lineWidth = 4) {
    this.rings.push({
      x,
      y,
      radius: 6,
      maxRadius,
      color,
      life: duration,
      maxLife: duration,
      lineWidth
    });
  }

  spawnFloatingText(x, y, text, color = '#fbbf24', size = 15) {
    if (this.texts.length > 50) this.texts.shift();
    this.texts.push({
      x,
      y,
      vy: -42,
      text,
      color,
      size,
      life: 0.85,
      maxLife: 0.85
    });
  }

  spawnLightning(points, color = '#38bdf8', duration = 0.14) {
    this.bolts.push({
      points,
      color,
      life: duration,
      maxLife: duration
    });
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vx *= p.drag;
      p.vy *= p.drag;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt;
      if (r.life <= 0) {
        this.rings.splice(i, 1);
        continue;
      }
      const t = 1 - r.life / r.maxLife;
      r.radius = 6 + (r.maxRadius - 6) * t;
    }

    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.life -= dt;
      if (t.life <= 0) {
        this.texts.splice(i, 1);
        continue;
      }
      t.y += t.vy * dt;
    }

    for (let i = this.bolts.length - 1; i >= 0; i--) {
      this.bolts[i].life -= dt;
      if (this.bolts[i].life <= 0) this.bolts.splice(i, 1);
    }
  }

  render(ctx) {
    ctx.save();
    if (this.quality === 'high') {
      ctx.globalCompositeOperation = 'lighter';
    }

    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(0.8, p.size * alpha), 0, Math.PI * 2);
      ctx.fill();
    }

    for (const r of this.rings) {
      const alpha = Math.max(0, r.life / r.maxLife);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = r.lineWidth * alpha;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.stroke();
    }

    for (const b of this.bolts) {
      if (b.points.length < 2) continue;
      const alpha = Math.max(0, b.life / b.maxLife);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(b.points[0].x, b.points[0].y);
      for (let i = 1; i < b.points.length; i++) {
        ctx.lineTo(b.points[i].x, b.points[i].y);
      }
      ctx.stroke();
    }

    ctx.globalCompositeOperation = 'source-over';
    ctx.textAlign = 'center';
    for (const t of this.texts) {
      const alpha = Math.max(0, t.life / t.maxLife);
      ctx.globalAlpha = alpha;
      ctx.font = `700 ${t.size}px Orbitron, Segoe UI, sans-serif`;
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.restore();
  }
}
