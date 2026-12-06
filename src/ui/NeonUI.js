import { COLORS, DEPTH } from '../config/constants.js';

/**
 * Adds an animated parallax starfield & nebula backdrop to any Phaser Scene.
 * Returns an update(dt) callback to invoke from scene.update().
 */
export function createSpaceBackdrop(scene, theme = {}) {
  const { width, height } = scene.scale;
  const bgColor = theme.bgHex ?? COLORS.voidHex;
  const nebulaA = theme.nebulaA ?? COLORS.purpleHex;
  const nebulaB = theme.nebulaB ?? COLORS.cyanHex;
  const speedMul = theme.speedMul ?? 1;
  const phaseId = Number(theme.phaseId || 0);

  scene.cameras.main.setBackgroundColor(bgColor);

  const glowA = scene.add.circle(width * 0.22, height * 0.3, 250, nebulaA, 0.1).setDepth(DEPTH.BG_NEBULA);
  const glowB = scene.add.circle(width * 0.78, height * 0.68, 290, nebulaB, 0.09).setDepth(DEPTH.BG_NEBULA);

  // Distinct sector landmarks for multiple space environments
  let planet = null;
  let planetRing = null;
  if (phaseId > 0) {
    const px = width * (0.16 + ((phaseId * 17) % 68) / 100);
    const py = height * (0.2 + ((phaseId * 23) % 35) / 100);
    const radius = 34 + (phaseId % 4) * 10;
    planet = scene.add.circle(px, py, radius, nebulaA, 0.22).setStrokeStyle(1.5, nebulaB, 0.38).setDepth(DEPTH.BG_NEBULA + 1);
    if (phaseId % 2 === 1) {
      planetRing = scene.add
        .ellipse(px, py, radius * 3.1, radius * 0.75, nebulaB, 0)
        .setStrokeStyle(1.4, nebulaB, 0.32)
        .setRotation(-0.32)
        .setDepth(DEPTH.BG_NEBULA + 1);
    }
    if (phaseId >= 11 && phaseId <= 15) {
      // Cyber / Plasma / Quantum sector grid overlay
      const grid = scene.add.grid(width / 2, height / 2, width, height, 80, 80, 0x000000, 0, nebulaB, 0.06).setDepth(DEPTH.BG_NEBULA);
      void grid;
    }
  }

  const stars = [];
  const layers = [
    { count: 55, speed: 22, minR: 0.8, maxR: 1.5, alpha: 0.45, color: 0x9ec5ff },
    { count: 40, speed: 50, minR: 1.3, maxR: 2.2, alpha: 0.75, color: 0xffffff },
    { count: 18, speed: 92, minR: 2.0, maxR: 3.1, alpha: 0.92, color: 0x00f5ff }
  ];

  layers.forEach((layer) => {
    for (let i = 0; i < layer.count; i += 1) {
      const r = layer.minR + Math.random() * (layer.maxR - layer.minR);
      const star = scene.add
        .circle(Math.random() * width, Math.random() * height, r, layer.color, layer.alpha)
        .setDepth(DEPTH.BG_STARS);
      stars.push({
        sprite: star,
        speed: layer.speed * (0.85 + Math.random() * 0.3),
        phase: Math.random() * Math.PI * 2,
        baseAlpha: layer.alpha
      });
    }
  });

  let elapsed = 0;
  return (dt, boost = 1) => {
    elapsed += dt;
    glowA.x = width * 0.22 + Math.sin(elapsed * 0.28) * 26;
    glowB.y = height * 0.68 + Math.cos(elapsed * 0.22) * 20;
    if (planet) {
      planet.y += Math.sin(elapsed * 0.5) * 4 * dt;
      if (planetRing) planetRing.y = planet.y;
    }

    for (const s of stars) {
      s.sprite.y += s.speed * speedMul * boost * dt;
      s.sprite.alpha = s.baseAlpha * (0.65 + 0.35 * Math.sin(elapsed * 2.4 + s.phase));
      if (s.sprite.y > height + 6) {
        s.sprite.y = -6;
        s.sprite.x = Math.random() * width;
      }
    }
  };
}

/**
 * Creates a futuristic glowing neon button container in Phaser.
 */
export function createNeonButton(scene, x, y, label, onClick, options = {}) {
  const {
    width = 250,
    height = 48,
    accentHex = COLORS.cyanHex,
    fillHex = 0x0a1638,
    fontSize = '16px',
    audio = null
  } = options;

  const container = scene.add.container(x, y).setDepth(DEPTH.HUD);
  const bg = scene.add
    .rectangle(0, 0, width, height, fillHex, 0.88)
    .setStrokeStyle(2, accentHex, 0.82);

  const text = scene.add
    .text(0, 0, label, {
      fontFamily: 'Orbitron, Segoe UI, sans-serif',
      fontSize,
      fontStyle: 'bold',
      color: COLORS.textPrimary
    })
    .setOrigin(0.5);

  container.add([bg, text]);
  container.setSize(width, height);
  container.setInteractive({ useHandCursor: true });

  container.on('pointerover', () => {
    bg.setFillStyle(accentHex, 0.22);
    bg.setStrokeStyle(2.5, COLORS.whiteHex, 0.95);
    scene.tweens.add({ targets: container, scaleX: 1.03, scaleY: 1.03, duration: 100 });
    audio?.playUiHover();
  });

  container.on('pointerout', () => {
    bg.setFillStyle(fillHex, 0.88);
    bg.setStrokeStyle(2, accentHex, 0.82);
    scene.tweens.add({ targets: container, scaleX: 1, scaleY: 1, duration: 100 });
  });

  container.on('pointerdown', async () => {
    if (audio) {
      await audio.unlock();
      audio.playUiClick();
    }
    scene.tweens.add({
      targets: container,
      scaleX: 0.96,
      scaleY: 0.96,
      duration: 60,
      yoyo: true,
      onComplete: () => onClick?.()
    });
  });

  container.setLabel = (nextLabel) => text.setText(nextLabel);
  container.setAccent = (nextHex) => bg.setStrokeStyle(2, nextHex, 0.85);
  return container;
}

/**
 * Draws a standard neon panel card container.
 */
export function createPanelCard(scene, x, y, width, height, borderHex = COLORS.cyanHex) {
  const card = scene.add
    .rectangle(x, y, width, height, 0x070e26, 0.88)
    .setStrokeStyle(1.8, borderHex, 0.72)
    .setDepth(DEPTH.HUD - 2);
  return card;
}

/**
 * Displays coins, gems, and a back button at the top of sub-scenes.
 */
export function createSceneHeader(scene, titleText, storage, audio, onBack) {
  const { width } = scene.scale;
  const state = storage.getState();

  scene.add
    .text(width / 2, 42, titleText, {
      fontFamily: 'Orbitron, Segoe UI, sans-serif',
      fontSize: '30px',
      fontStyle: 'bold',
      color: COLORS.cyanCss
    })
    .setOrigin(0.5)
    .setDepth(DEPTH.HUD);

  const currencyText = scene.add
    .text(width - 28, 36, `COINS: ${state.currencies.coins}   |   GEMS: ${state.currencies.gems}`, {
      fontFamily: 'Consolas, monospace',
      fontSize: '16px',
      fontStyle: 'bold',
      color: COLORS.amberCss
    })
    .setOrigin(1, 0.5)
    .setDepth(DEPTH.HUD);

  createNeonButton(scene, 110, 42, '← BACK', onBack, {
    width: 150,
    height: 40,
    accentHex: COLORS.purpleHex,
    fontSize: '14px',
    audio
  });

  return {
    refreshCurrency: () => {
      const latest = storage.getState().currencies;
      currencyText.setText(`COINS: ${latest.coins}   |   GEMS: ${latest.gems}`);
    }
  };
}
