/**
 * @fileoverview Procedural Canvas texture generator for all METEOR SMASH ships,
 * meteors, enemies, bosses, projectiles, power-ups, collectibles, and particles.
 */

function makeCanvasTexture(scene, key, width, height, drawFn) {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, width, height);
  const ctx = tex.getContext();
  ctx.clearRect(0, 0, width, height);
  drawFn(ctx, width, height);
  tex.refresh();
}

function drawShipHull(ctx, w, h, palette, variant = 0) {
  const cx = w / 2;
  const cy = h / 2;

  ctx.save();
  ctx.translate(cx, cy);

  // Subtle engine glow port
  ctx.fillStyle = palette.accent;
  ctx.globalAlpha = 0.35;
  ctx.beginPath();
  ctx.arc(0, 14, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Wings by variant
  ctx.fillStyle = palette.wing;
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 2;

  ctx.beginPath();
  if (variant % 4 === 0) {
    // Swept interceptor
    ctx.moveTo(0, -24);
    ctx.lineTo(28, 12);
    ctx.lineTo(22, 22);
    ctx.lineTo(9, 16);
    ctx.lineTo(-9, 16);
    ctx.lineTo(-22, 22);
    ctx.lineTo(-28, 12);
  } else if (variant % 4 === 1) {
    // Forward-swept viper
    ctx.moveTo(0, -26);
    ctx.lineTo(14, -4);
    ctx.lineTo(30, -6);
    ctx.lineTo(24, 18);
    ctx.lineTo(8, 22);
    ctx.lineTo(-8, 22);
    ctx.lineTo(-24, 18);
    ctx.lineTo(-30, -6);
    ctx.lineTo(-14, -4);
  } else if (variant % 4 === 2) {
    // Heavy armored Aegis/Hydra
    ctx.moveTo(0, -24);
    ctx.lineTo(18, -10);
    ctx.lineTo(31, 6);
    ctx.lineTo(27, 24);
    ctx.lineTo(12, 20);
    ctx.lineTo(-12, 20);
    ctx.lineTo(-27, 24);
    ctx.lineTo(-31, 6);
    ctx.lineTo(-18, -10);
  } else {
    // Twin-prong cosmic/quantum delta
    ctx.moveTo(0, -28);
    ctx.lineTo(11, -12);
    ctx.lineTo(20, -20);
    ctx.lineTo(29, 14);
    ctx.lineTo(15, 24);
    ctx.lineTo(0, 14);
    ctx.lineTo(-15, 24);
    ctx.lineTo(-29, 14);
    ctx.lineTo(-20, -20);
    ctx.lineTo(-11, -12);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Central fuselage
  const hullGrad = ctx.createLinearGradient(-10, -28, 10, 24);
  hullGrad.addColorStop(0, '#ffffff');
  hullGrad.addColorStop(0.28, palette.hullTop);
  hullGrad.addColorStop(1, palette.hullBottom);
  ctx.fillStyle = hullGrad;
  ctx.beginPath();
  ctx.moveTo(0, -28);
  ctx.lineTo(10, -6);
  ctx.lineTo(10, 20);
  ctx.lineTo(0, 25);
  ctx.lineTo(-10, 20);
  ctx.lineTo(-10, -6);
  ctx.closePath();
  ctx.fill();

  // Canopy
  ctx.fillStyle = palette.canopy;
  ctx.beginPath();
  ctx.ellipse(0, -6, 4.5, 9.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.ellipse(-1.2, -9, 1.3, 3.8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Thruster nozzles
  ctx.fillStyle = '#090f24';
  ctx.fillRect(-11, 18, 6, 6);
  ctx.fillRect(5, 18, 6, 6);

  ctx.restore();
}

function drawMeteorTexture(ctx, w, h, fillColors, crackColor, spikes = 9) {
  const cx = w / 2;
  const cy = h / 2;
  const baseR = w * 0.38;

  ctx.save();
  ctx.translate(cx, cy);

  const grad = ctx.createRadialGradient(-baseR * 0.3, -baseR * 0.3, 4, 0, 0, baseR * 1.15);
  grad.addColorStop(0, fillColors[0]);
  grad.addColorStop(0.65, fillColors[1]);
  grad.addColorStop(1, fillColors[2]);

  ctx.fillStyle = grad;
  ctx.strokeStyle = crackColor;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let i = 0; i < spikes; i += 1) {
    const angle = (i / spikes) * Math.PI * 2;
    const wobble = 0.78 + ((i * 37) % 11) / 30;
    const r = baseR * wobble;
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Craters / crystal veins
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.beginPath();
  ctx.arc(-baseR * 0.25, -baseR * 0.12, baseR * 0.18, 0, Math.PI * 2);
  ctx.arc(baseR * 0.26, baseR * 0.22, baseR * 0.14, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = crackColor;
  ctx.globalAlpha = 0.7;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-baseR * 0.45, 0);
  ctx.lineTo(-baseR * 0.05, baseR * 0.12);
  ctx.lineTo(baseR * 0.35, -baseR * 0.2);
  ctx.stroke();

  ctx.restore();
}

function drawEnemyTexture(ctx, w, h, mainColor, accentColor, shape = 'scout') {
  const cx = w / 2;
  const cy = h / 2;
  ctx.save();
  ctx.translate(cx, cy);

  ctx.fillStyle = mainColor;
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 2;

  ctx.beginPath();
  if (shape === 'bomber') {
    ctx.moveTo(0, 24);
    ctx.lineTo(26, 4);
    ctx.lineTo(22, -20);
    ctx.lineTo(0, -14);
    ctx.lineTo(-22, -20);
    ctx.lineTo(-26, 4);
  } else if (shape === 'sniper') {
    ctx.moveTo(0, 28);
    ctx.lineTo(14, -8);
    ctx.lineTo(24, -22);
    ctx.lineTo(0, -10);
    ctx.lineTo(-24, -22);
    ctx.lineTo(-14, -8);
  } else if (shape === 'carrier') {
    ctx.moveTo(0, 26);
    ctx.lineTo(30, 12);
    ctx.lineTo(28, -22);
    ctx.lineTo(-28, -22);
    ctx.lineTo(-30, 12);
  } else {
    ctx.moveTo(0, 24);
    ctx.lineTo(22, -6);
    ctx.lineTo(12, -22);
    ctx.lineTo(0, -12);
    ctx.lineTo(-12, -22);
    ctx.lineTo(-22, -6);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Enemy visor core
  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.arc(0, 2, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawBossTexture(ctx, w, h, primary, accent) {
  const cx = w / 2;
  const cy = h / 2;
  ctx.save();
  ctx.translate(cx, cy);

  const grad = ctx.createRadialGradient(0, 0, 10, 0, 0, w * 0.45);
  grad.addColorStop(0, accent);
  grad.addColorStop(0.5, primary);
  grad.addColorStop(1, '#090d20');

  ctx.fillStyle = grad;
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.44);
  ctx.lineTo(w * 0.44, h * 0.08);
  ctx.lineTo(w * 0.36, -h * 0.36);
  ctx.lineTo(w * 0.14, -h * 0.24);
  ctx.lineTo(0, -h * 0.42);
  ctx.lineTo(-w * 0.14, -h * 0.24);
  ctx.lineTo(-w * 0.36, -h * 0.36);
  ctx.lineTo(-w * 0.44, h * 0.08);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 4, 14, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 4, 24, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

/**
 * Generates all runtime textures into the Phaser TextureManager.
 * @param {Phaser.Scene} scene
 */
export function generateAllTextures(scene) {
  // 8 Spaceships
  const shipPalettes = [
    ['ship_nova_interceptor', { wing: '#163168', hullTop: '#38bdf8', hullBottom: '#0f172a', canopy: '#00f5ff', accent: '#00f5ff' }, 0],
    ['ship_cyber_viper', { wing: '#231942', hullTop: '#60a5fa', hullBottom: '#1e1b4b', canopy: '#38bdf8', accent: '#a855f7' }, 1],
    ['ship_titan_aegis', { wing: '#1e3a5f', hullTop: '#94a3b8', hullBottom: '#0f172a', canopy: '#22ffa8', accent: '#22ffa8' }, 2],
    ['ship_quantum_phantom', { wing: '#1a103d', hullTop: '#c084fc', hullBottom: '#09051a', canopy: '#e879f9', accent: '#00f5ff' }, 3],
    ['ship_solar_valkyrie', { wing: '#4a1d1f', hullTop: '#fbbf24', hullBottom: '#2b090c', canopy: '#fef08a', accent: '#ff8800' }, 0],
    ['ship_plasma_hydra', { wing: '#0b3b3c', hullTop: '#2dd4bf', hullBottom: '#062026', canopy: '#67e8f9', accent: '#22ffa8' }, 2],
    ['ship_void_harbinger', { wing: '#1c0f30', hullTop: '#818cf8', hullBottom: '#05020d', canopy: '#f43f5e', accent: '#f43f5e' }, 1],
    ['ship_cosmic_legend', { wing: '#172554', hullTop: '#f8fafc', hullBottom: '#312e81', canopy: '#00f5ff', accent: '#ffd700' }, 3]
  ];

  shipPalettes.forEach(([key, pal, variant]) => {
    makeCanvasTexture(scene, key, 72, 72, (ctx, w, h) => drawShipHull(ctx, w, h, pal, variant));
  });

  // Meteors
  makeCanvasTexture(scene, 'meteor_stone', 80, 80, (ctx, w, h) =>
    drawMeteorTexture(ctx, w, h, ['#94a3b8', '#475569', '#1e293b'], '#cbd5e1', 9)
  );
  makeCanvasTexture(scene, 'meteor_iron', 84, 84, (ctx, w, h) =>
    drawMeteorTexture(ctx, w, h, ['#cbd5e1', '#64748b', '#0f172a'], '#38bdf8', 10)
  );
  makeCanvasTexture(scene, 'meteor_crystal', 80, 80, (ctx, w, h) =>
    drawMeteorTexture(ctx, w, h, ['#e0faff', '#a855f7', '#3b0764'], '#00f5ff', 8)
  );
  makeCanvasTexture(scene, 'meteor_burning', 82, 82, (ctx, w, h) =>
    drawMeteorTexture(ctx, w, h, ['#fde047', '#ea580c', '#450a0a'], '#fb923c', 11)
  );
  makeCanvasTexture(scene, 'meteor_frozen', 80, 80, (ctx, w, h) =>
    drawMeteorTexture(ctx, w, h, ['#ffffff', '#38bdf8', '#0c4a6e'], '#bae6fd', 8)
  );
  makeCanvasTexture(scene, 'meteor_rare', 76, 76, (ctx, w, h) =>
    drawMeteorTexture(ctx, w, h, ['#fef08a', '#f59e0b', '#78350f'], '#00f5ff', 10)
  );

  // Enemies
  makeCanvasTexture(scene, 'enemy_scout', 60, 60, (ctx, w, h) =>
    drawEnemyTexture(ctx, w, h, '#3f1d38', '#ff3b6b', 'scout')
  );
  makeCanvasTexture(scene, 'enemy_interceptor', 64, 64, (ctx, w, h) =>
    drawEnemyTexture(ctx, w, h, '#2e1065', '#c084fc', 'sniper')
  );
  makeCanvasTexture(scene, 'enemy_bomber', 68, 68, (ctx, w, h) =>
    drawEnemyTexture(ctx, w, h, '#451a03', '#fb923c', 'bomber')
  );
  makeCanvasTexture(scene, 'enemy_sniper', 64, 64, (ctx, w, h) =>
    drawEnemyTexture(ctx, w, h, '#083344', '#22d3ee', 'sniper')
  );
  makeCanvasTexture(scene, 'enemy_carrier', 76, 76, (ctx, w, h) =>
    drawEnemyTexture(ctx, w, h, '#1e1b4b', '#38bdf8', 'carrier')
  );
  makeCanvasTexture(scene, 'enemy_stealth', 62, 62, (ctx, w, h) =>
    drawEnemyTexture(ctx, w, h, '#0f172a', '#a855f7', 'scout')
  );

  // Bosses
  makeCanvasTexture(scene, 'boss_asteroid_king', 160, 140, (ctx, w, h) =>
    drawBossTexture(ctx, w, h, '#78350f', '#fbbf24')
  );
  makeCanvasTexture(scene, 'boss_darkness_overlord', 168, 148, (ctx, w, h) =>
    drawBossTexture(ctx, w, h, '#3b0764', '#e879f9')
  );
  makeCanvasTexture(scene, 'boss_alien_emperor', 176, 154, (ctx, w, h) =>
    drawBossTexture(ctx, w, h, '#064e3b', '#22ffa8')
  );
  makeCanvasTexture(scene, 'boss_cosmic_destiny', 188, 166, (ctx, w, h) =>
    drawBossTexture(ctx, w, h, '#1e3a8a', '#00f5ff')
  );

  // Projectiles
  const projSpecs = [
    ['proj_laser', 12, 30, '#00f5ff', '#ffffff'],
    ['proj_plasma', 20, 26, '#a855f7', '#f5d0fe'],
    ['proj_rocket', 16, 32, '#fb923c', '#fef08a'],
    ['proj_quantum', 22, 24, '#38bdf8', '#e0f2fe'],
    ['proj_bomb', 28, 28, '#ff3b6b', '#fde047'],
    ['proj_cosmic', 26, 36, '#ffd700', '#00f5ff'],
    ['proj_enemy', 14, 18, '#ff3b6b', '#fecdd3']
  ];
  projSpecs.forEach(([key, w, h, outer, inner]) => {
    makeCanvasTexture(scene, key, w, h, (ctx) => {
      const grad = ctx.createRadialGradient(w / 2, h / 2, 1, w / 2, h / 2, Math.max(w, h) * 0.5);
      grad.addColorStop(0, inner);
      grad.addColorStop(0.55, outer);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    });
  });

  // Power-ups & collectibles
  const iconTokens = [
    ['pu_shield', '#00f5ff', 'S'],
    ['pu_rapid', '#ffb020', 'R'],
    ['pu_overdrive', '#a855f7', 'O'],
    ['pu_freeze', '#7dd3fc', 'F'],
    ['pu_magnet', '#22ffa8', 'M'],
    ['pu_repair', '#4ade80', '+'],
    ['item_coin', '#fbbf24', '$'],
    ['item_gem', '#e879f9', '♦']
  ];
  iconTokens.forEach(([key, color, glyph]) => {
    makeCanvasTexture(scene, key, 34, 34, (ctx) => {
      ctx.save();
      ctx.translate(17, 17);
      ctx.fillStyle = 'rgba(7, 14, 36, 0.9)';
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = color;
      ctx.font = 'bold 16px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(glyph, 0, 1);
      ctx.restore();
    });
  });

  // Particles
  makeCanvasTexture(scene, 'particle_glow', 24, 24, (ctx) => {
    const grad = ctx.createRadialGradient(12, 12, 1, 12, 12, 12);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.45, 'rgba(0,245,255,0.75)');
    grad.addColorStop(1, 'rgba(0,245,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 24, 24);
  });
}
