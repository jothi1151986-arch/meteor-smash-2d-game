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
    } else if (this.hazard === 'toxic_spores') {
      this.scene.showBanner?.('HAZARD: TOXIC NEBULA SPORES');
    } else if (this.hazard === 'gravity_surge') {
      this.scene.showBanner?.('HAZARD: GRAVITY CHAOS SURGES');
    } else if (this.hazard === 'black_hole') {
      this.scene.showBanner?.('HAZARD: BLACK HOLE GRAVITY WELL');
      if (this.phaseData.id >= 20) {
        this.#spawnBlackHole(width * 0.3, height * 0.34);
        this.#spawnBlackHole(width * 0.7, height * 0.34);
      } else {
        this.#spawnBlackHole(width * 0.5, height * 0.34);
      }
    } else if (this.hazard === 'crystal_shards') {
      this.scene.showBanner?.('HAZARD: CRYSTAL SHARD STORMS');
    } else if (this.hazard === 'plasma_arcs') {
      this.scene.showBanner?.('HAZARD: PLASMA ARC DISCHARGES');
    } else if (this.hazard === 'cyber_grid') {
      this.scene.showBanner?.('HAZARD: CYBER MATRIX PULSES');
    } else if (this.hazard === 'quantum_rifts') {
      this.scene.showBanner?.('HAZARD: QUANTUM RIFT PORTALS');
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
    } else if (this.hazard === 'toxic_spores' && this.timer <= 0) {
      this.timer = 3.6;
      this.#spawnSporeCloud();
    } else if (this.hazard === 'gravity_surge') {
      const pullX = Math.sin(this.elapsed * 1.4) * 95;
      if (player?.active) {
        player.x = Phaser.Math.Clamp(player.x + pullX * 0.35 * dt, 36, this.scene.scale.width - 36);
      }
      this.scene.meteorGroup?.getChildren().forEach((m) => {
        if (m.active && m.body) m.body.velocity.x += pullX * 0.6 * dt;
      });
    } else if (this.hazard === 'plasma_arcs' && this.timer <= 0) {
      this.timer = 4.2;
      this.#triggerPlasmaArc(player);
    } else if (this.hazard === 'cyber_grid' && this.timer <= 0) {
      this.timer = 3.8;
      this.#triggerCyberLane(player);
    } else if (this.hazard === 'quantum_rifts' && this.timer <= 0) {
      this.timer = 4.5;
      this.#spawnQuantumRift();
    } else if (this.hazard === 'supernova_heat' && this.timer <= 0) {
      this.timer = 2.0;
      this.#spawnDriftParticle(COLORS.amberHex, 240);
    } else if (this.hazard === 'crystal_shards' && this.timer <= 0) {
      this.timer = 3.2;
      this.scene.spawnSystem?.spawnMeteor({
        type: 'crystal',
        tier: 1,
        vx: (Math.random() - 0.5) * 260,
        vy: 260
      });
    }

    // Black hole radial gravity well pull
    for (const bh of this.blackHoles) {
      bh.ring.angle += 90 * dt;
      bh.core.setScale(1 + Math.sin(this.elapsed * 4) * 0.08);
      if (player?.active) {
        const dist = Phaser.Math.Distance.Between(player.x, player.y, bh.x, bh.y);
        if (dist < 320 && dist > 18) {
          const ang = Math.atan2(bh.y - player.y, bh.x - player.x);
          const force = (1 - dist / 320) * 145 * dt;
          player.x += Math.cos(ang) * force;
          player.y += Math.sin(ang) * force;
        }
      }
      this.scene.meteorGroup?.getChildren().forEach((m) => {
        if (!m.active || !m.body) return;
        const d = Phaser.Math.Distance.Between(m.x, m.y, bh.x, bh.y);
        if (d < 260 && d > 20) {
          const a = Math.atan2(bh.y - m.y, bh.x - m.x);
          m.body.velocity.x += Math.cos(a) * 160 * dt;
          m.body.velocity.y += Math.sin(a) * 160 * dt;
        }
      });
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

  #triggerPlasmaArc(player) {
    const { width, height } = this.scene.scale;
    const y = 160 + Math.random() * (height - 260);
    const warn = this.scene.add.rectangle(width / 2, y, width, 4, COLORS.crimsonHex, 0.5).setDepth(DEPTH.HAZARD);
    this.scene.time.delayedCall(950, () => {
      if (!warn.scene) return;
      warn.setFillStyle(COLORS.cyanHex, 0.85).setSize(width, 16);
      if (player?.active && Math.abs(player.y - y) < 26) {
        this.scene.applyPlayerDamage?.(16);
      }
      this.scene.time.delayedCall(220, () => warn.destroy());
    });
  }

  #triggerCyberLane(player) {
    const { width, height } = this.scene.scale;
    const x = 100 + Math.random() * (width - 200);
    const lane = this.scene.add.rectangle(x, height / 2, 6, height, COLORS.emeraldHex, 0.45).setDepth(DEPTH.HAZARD);
    this.scene.time.delayedCall(850, () => {
      if (!lane.scene) return;
      lane.setFillStyle(COLORS.emeraldHex, 0.85).setSize(22, height);
      if (player?.active && Math.abs(player.x - x) < 26) {
        this.scene.applyPlayerDamage?.(14);
      }
      this.scene.time.delayedCall(220, () => lane.destroy());
    });
  }

  #spawnQuantumRift() {
    const { width, height } = this.scene.scale;
    const x = 100 + Math.random() * (width - 200);
    const y = 110 + Math.random() * (height * 0.35);
    const rift = this.scene.add.circle(x, y, 28, COLORS.cyanHex, 0.2).setStrokeStyle(2.5, COLORS.purpleHex, 0.9).setDepth(DEPTH.HAZARD);
    this.scene.time.delayedCall(650, () => {
      if (!this.scene.sys.isActive()) return;
      this.scene.spawnSystem?.spawnMeteor({ x, y, type: 'crystal', tier: 2, vy: 210 });
      rift.destroy();
    });
  }

  #spawnBlackHole(x, y) {
    const ring = this.scene.add
      .circle(x, y, 56, COLORS.purpleHex, 0.14)
      .setStrokeStyle(3, COLORS.purpleHex, 0.85)
      .setDepth(DEPTH.HAZARD - 1);
    const core = this.scene.add
      .circle(x, y, 24, 0x020108, 0.96)
      .setStrokeStyle(2, COLORS.cyanHex, 0.75)
      .setDepth(DEPTH.HAZARD);
    this.blackHoles.push({ x, y, ring, core, sprite: ring });
  }

  #spawnSporeCloud() {
    const { width, height } = this.scene.scale;
    const x = 90 + Math.random() * (width - 180);
    const y = 140 + Math.random() * (height * 0.55);
    const cloud = this.scene.add
      .circle(x, y, 52, COLORS.emeraldHex, 0.16)
      .setStrokeStyle(2, COLORS.emeraldHex, 0.55)
      .setDepth(DEPTH.HAZARD);
    this.activeZones.push({ sprite: cloud, radius: 52, damage: 10, life: 4.5, tickCd: 0.25 });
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
    this.blackHoles.forEach((b) => {
      b.ring?.destroy();
      b.core?.destroy();
    });
    this.activeZones.forEach((z) => z.sprite?.destroy());
    this.blackHoles = [];
    this.activeZones = [];
  }
}
