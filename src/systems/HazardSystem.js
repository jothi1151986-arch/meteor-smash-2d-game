import Phaser from 'phaser';
import { COLORS, DEPTH } from '../config/constants.js';

/**
 * Environmental phase hazards across all 20 campaign sectors.
 */
export class HazardSystem {
  constructor(scene, phaseData) {
    this.scene = scene;
    this.phaseData = phaseData;
    this.hazard = phaseData.hazard;
    this.timer = 2.5;
    this.elapsed = 0;
    this.blackHoles = [];
    this.activeZones = [];

    this.#initHazard();
  }

  #initHazard() {
    const { width, height } = this.scene.scale;
    if (this.hazard === 'burning_embers' || this.hazard === 'supernova_heat') {
      this.scene.showBanner?.('HAZARD: THERMAL EMBERS DETECTED');
    } else if (this.hazard === 'cryo_drift') {
      this.scene.showBanner?.('HAZARD: CRYO DRIFT ACTIVE');
    } else if (this.hazard === 'meteor_storm') {
      this.scene.showBanner?.('HAZARD: HIGH-DENSITY METEOR STORM');
    }
    void width;
    void height;
  }

  update(dt, player, frozen = false) {
    if (!this.hazard || frozen) return;
    this.elapsed += dt;
    this.timer -= dt;

    if (this.hazard === 'burning_embers' && this.timer <= 0) {
      this.timer = 2.2;
      this.#spawnDriftParticle(COLORS.amberHex, 190);
    } else if (this.hazard === 'cryo_drift' && this.timer <= 0) {
      this.timer = 2.4;
      this.#spawnDriftParticle(0x7dd3fc, 150);
    }

    // Update active hazard zones (if any)
    for (let i = this.activeZones.length - 1; i >= 0; i -= 1) {
      const z = this.activeZones[i];
      z.life -= dt;
      if (z.life <= 0) {
        z.sprite.destroy();
        this.activeZones.splice(i, 1);
      } else if (player?.active && Phaser.Math.Distance.Between(player.x, player.y, z.sprite.x, z.sprite.y) < z.radius) {
        z.tickCd -= dt;
        if (z.tickCd <= 0) {
          z.tickCd = 0.65;
          this.scene.applyPlayerDamage?.(z.damage);
        }
      }
    }
  }

  #spawnDriftParticle(color, speedY) {
    const { width } = this.scene.scale;
    const x = 60 + Math.random() * (width - 120);
    const orb = this.scene.add
      .circle(x, -20, 12, color, 0.35)
      .setStrokeStyle(2, color, 0.85)
      .setDepth(DEPTH.HAZARD);
    this.scene.tweens.add({
      targets: orb,
      y: this.scene.scale.height + 30,
      x: x + (Math.random() - 0.5) * 140,
      duration: Math.round((this.scene.scale.height / speedY) * 1000),
      onComplete: () => orb.destroy()
    });
  }

  destroy() {
    this.blackHoles.forEach((b) => b.sprite?.destroy());
    this.activeZones.forEach((z) => z.sprite?.destroy());
    this.blackHoles = [];
    this.activeZones = [];
  }
}
