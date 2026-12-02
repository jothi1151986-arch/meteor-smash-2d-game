export const ENVIRONMENTS = {
  earth_orbit: {
    id: 'earth_orbit',
    name: 'Earth Orbit',
    topColor: '#020817',
    bottomColor: '#0b2545',
    nebulaColor: 'rgba(56, 189, 248, 0.16)',
    starTint: '#e0f2fe',
    planetColor: '#1d4ed8',
    planetRim: '#38bdf8',
    ambientKind: 'sparkle'
  },
  moon_zone: {
    id: 'moon_zone',
    name: 'Moon Zone',
    topColor: '#06080f',
    bottomColor: '#1e293b',
    nebulaColor: 'rgba(148, 163, 184, 0.14)',
    starTint: '#f1f5f9',
    planetColor: '#64748b',
    planetRim: '#cbd5e1',
    ambientKind: 'dust'
  },
  mars_battlefield: {
    id: 'mars_battlefield',
    name: 'Mars Battlefield',
    topColor: '#120508',
    bottomColor: '#3b1014',
    nebulaColor: 'rgba(239, 68, 68, 0.16)',
    starTint: '#fed7aa',
    planetColor: '#b91c1c',
    planetRim: '#fb923c',
    ambientKind: 'dust'
  },
  asteroid_belt: {
    id: 'asteroid_belt',
    name: 'Asteroid Belt',
    topColor: '#0c0906',
    bottomColor: '#291e14',
    nebulaColor: 'rgba(217, 119, 6, 0.15)',
    starTint: '#fef3c7',
    planetColor: '#78350f',
    planetRim: '#f59e0b',
    ambientKind: 'rock'
  },
  frozen_galaxy: {
    id: 'frozen_galaxy',
    name: 'Frozen Galaxy',
    topColor: '#02101f',
    bottomColor: '#083344',
    nebulaColor: 'rgba(34, 211, 238, 0.18)',
    starTint: '#cffafe',
    planetColor: '#0284c7',
    planetRim: '#67e8f9',
    ambientKind: 'ice'
  },
  lava_planet: {
    id: 'lava_planet',
    name: 'Lava Planet',
    topColor: '#140404',
    bottomColor: '#450a0a',
    nebulaColor: 'rgba(249, 115, 22, 0.2)',
    starTint: '#fecaca',
    planetColor: '#991b1b',
    planetRim: '#f97316',
    ambientKind: 'ember'
  },
  alien_dimension: {
    id: 'alien_dimension',
    name: 'Alien Dimension',
    topColor: '#051614',
    bottomColor: '#240b36',
    nebulaColor: 'rgba(16, 185, 129, 0.18)',
    starTint: '#a7f3d0',
    planetColor: '#047857',
    planetRim: '#c084fc',
    ambientKind: 'warp'
  },
  dark_nebula: {
    id: 'dark_nebula',
    name: 'Dark Nebula',
    topColor: '#03020a',
    bottomColor: '#1e0b36',
    nebulaColor: 'rgba(168, 85, 247, 0.22)',
    starTint: '#e9d5ff',
    planetColor: '#4c1d95',
    planetRim: '#f472b6',
    ambientKind: 'warp'
  }
};

export class EnvironmentRenderer {
  constructor(worldWidth, worldHeight) {
    this.w = worldWidth;
    this.h = worldHeight;
    this.env = ENVIRONMENTS.earth_orbit;
    this.stars = [];
    this.motes = [];

    // 3 parallax star layers
    for (let i = 0; i < 120; i++) {
      const layer = i < 55 ? 1 : i < 95 ? 2 : 3;
      this.stars.push({
        x: Math.random() * worldWidth,
        y: Math.random() * worldHeight,
        size: layer * 0.85,
        speed: layer * 24,
        twinkle: Math.random() * Math.PI * 2
      });
    }

    for (let i = 0; i < 28; i++) {
      this.motes.push({
        x: Math.random() * worldWidth,
        y: Math.random() * worldHeight,
        size: 2 + Math.random() * 4,
        speed: 35 + Math.random() * 55,
        drift: (Math.random() - 0.5) * 24
      });
    }
  }

  setEnvironment(envId) {
    this.env = ENVIRONMENTS[envId] || ENVIRONMENTS.earth_orbit;
  }

  update(dt, speedMult = 1) {
    for (const s of this.stars) {
      s.y += s.speed * speedMult * dt;
      s.twinkle += dt * 3;
      if (s.y > this.h + 4) {
        s.y = -4;
        s.x = Math.random() * this.w;
      }
    }
    for (const m of this.motes) {
      const dir = this.env.ambientKind === 'ember' ? -1 : 1;
      m.y += m.speed * dir * dt;
      m.x += m.drift * dt;
      if (m.y > this.h + 10) {
        m.y = -10;
        m.x = Math.random() * this.w;
      } else if (m.y < -10) {
        m.y = this.h + 10;
        m.x = Math.random() * this.w;
      }
      if (m.x < 0) m.x = this.w;
      if (m.x > this.w) m.x = 0;
    }
  }

  render(ctx, time = 0, quality = 'high') {
    const env = this.env;
    const bgGrad = ctx.createLinearGradient(0, 0, 0, this.h);
    bgGrad.addColorStop(0, env.topColor);
    bgGrad.addColorStop(1, env.bottomColor);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, this.w, this.h);

    if (quality !== 'low') {
      // Nebula cloud glow
      const neb = ctx.createRadialGradient(this.w * 0.28, this.h * 0.3, 40, this.w * 0.28, this.h * 0.3, 430);
      neb.addColorStop(0, env.nebulaColor);
      neb.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = neb;
      ctx.fillRect(0, 0, this.w, this.h);

      // Distant Planet Silhouette
      ctx.save();
      const px = this.w * 0.82;
      const py = this.h * 0.24;
      const pr = 115;
      const pGrad = ctx.createRadialGradient(px - 35, py - 35, 18, px, py, pr);
      pGrad.addColorStop(0, env.planetRim);
      pGrad.addColorStop(0.65, env.planetColor);
      pGrad.addColorStop(1, 'rgba(2, 6, 23, 0.92)');
      ctx.globalAlpha = 0.42;
      ctx.fillStyle = pGrad;
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Parallax Stars
    ctx.fillStyle = env.starTint;
    for (const s of this.stars) {
      ctx.globalAlpha = 0.45 + 0.45 * Math.sin(s.twinkle);
      ctx.fillRect(s.x, s.y, s.size, s.size);
    }
    ctx.globalAlpha = 1;

    // Atmospheric Motes
    if (quality !== 'low') {
      ctx.save();
      for (const m of this.motes) {
        if (env.ambientKind === 'ice') {
          ctx.fillStyle = 'rgba(165, 243, 252, 0.35)';
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.size * 0.65, 0, Math.PI * 2);
          ctx.fill();
        } else if (env.ambientKind === 'ember') {
          ctx.fillStyle = 'rgba(251, 146, 60, 0.45)';
          ctx.fillRect(m.x, m.y, m.size * 0.7, m.size * 0.7);
        } else if (env.ambientKind === 'warp') {
          ctx.strokeStyle = 'rgba(192, 132, 252, 0.32)';
          ctx.lineWidth = 1.2;
          ctx.strokeRect(m.x, m.y, m.size, m.size);
        } else {
          ctx.fillStyle = 'rgba(226, 232, 240, 0.18)';
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.size * 0.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // Subtle scanline/horizon accent for Earth Orbit / Lava Planet
    if (env.id === 'earth_orbit') {
      ctx.save();
      const horizon = ctx.createLinearGradient(0, this.h - 90, 0, this.h);
      horizon.addColorStop(0, 'rgba(56, 189, 248, 0)');
      horizon.addColorStop(1, 'rgba(56, 189, 248, 0.18)');
      ctx.fillStyle = horizon;
      ctx.fillRect(0, this.h - 90, this.w, 90);
      ctx.restore();
    } else if (env.id === 'lava_planet') {
      ctx.save();
      const magma = ctx.createLinearGradient(0, this.h - 80, 0, this.h);
      magma.addColorStop(0, 'rgba(239, 68, 68, 0)');
      magma.addColorStop(1, `rgba(249, 115, 22, ${0.18 + Math.sin(time * 3) * 0.05})`);
      ctx.fillStyle = magma;
      ctx.fillRect(0, this.h - 80, this.w, 80);
      ctx.restore();
    }
  }
}
