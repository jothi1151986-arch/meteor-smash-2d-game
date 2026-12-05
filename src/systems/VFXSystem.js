import { COLORS, DEPTH } from '../config/constants.js';

/**
 * Manages explosion particle bursts, expanding shockwave rings, and impact sparks.
 */
export class VFXSystem {
  /**
   * @param {Phaser.Scene} scene
   * @param {string} [quality='high']
   */
  constructor(scene, quality = 'high') {
    this.scene = scene;
    this.quality = quality;
  }

  /**
   * Spawns a radial particle explosion & optional shockwave ring.
   * @param {number} x
   * @param {number} y
   * @param {object} [options]
   */
  spawnExplosion(x, y, options = {}) {
    const color = options.color ?? COLORS.cyanHex;
    const secondary = options.secondary ?? COLORS.purpleHex;
    const scale = Number(options.scale ?? 1);
    const qualityMul = this.quality === 'low' ? 0.45 : this.quality === 'medium' ? 0.75 : 1;
    const count = Math.max(4, Math.round((options.count ?? 14) * qualityMul));

    // Expanding shockwave ring
    const ring = this.scene.add
      .circle(x, y, 8 * scale, color, 0.16)
      .setStrokeStyle(2.2, color, 0.85)
      .setDepth(DEPTH.VFX);
    this.scene.tweens.add({
      targets: ring,
      radius: 46 * scale,
      alpha: 0,
      duration: 280,
      onComplete: () => ring.destroy()
    });

    // Radial particle burst
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const speed = (65 + Math.random() * 145) * scale;
      const p = this.scene.add
        .image(x, y, 'particle_glow')
        .setScale((0.35 + Math.random() * 0.45) * scale)
        .setTint(i % 2 === 0 ? color : secondary)
        .setDepth(DEPTH.VFX + 1);

      this.scene.tweens.add({
        targets: p,
        x: x + Math.cos(angle) * speed * 0.35,
        y: y + Math.sin(angle) * speed * 0.35,
        scale: 0.05,
        alpha: 0,
        duration: 240 + Math.random() * 180,
        ease: 'Cubic.easeOut',
        onComplete: () => p.destroy()
      });
    }
  }

  /**
   * Spawns small impact sparks on bullet hit.
   */
  spawnHitSpark(x, y, color = COLORS.cyanHex) {
    if (this.quality === 'low') return;
    for (let i = 0; i < 3; i += 1) {
      const p = this.scene.add
        .image(x, y, 'particle_glow')
        .setScale(0.28)
        .setTint(color)
        .setDepth(DEPTH.VFX);
      this.scene.tweens.add({
        targets: p,
        x: x + (Math.random() - 0.5) * 44,
        y: y + (Math.random() - 0.5) * 44,
        alpha: 0,
        scale: 0.04,
        duration: 160,
        onComplete: () => p.destroy()
      });
    }
  }
}
