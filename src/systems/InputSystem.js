import Phaser from 'phaser';
import { COLORS, DEPTH } from '../config/constants.js';

/**
 * Unified Keyboard, Mouse-Follow, and Touch Virtual Joystick InputSystem.
 */
export class InputSystem {
  /**
   * @param {Phaser.Scene} scene
   * @param {object} settings
   */
  constructor(scene, settings = {}) {
    this.scene = scene;
    this.settings = settings;

    this.cursors = scene.input.keyboard.createCursorKeys();
    this.keys = scene.input.keyboard.addKeys({
      w: Phaser.Input.Keyboard.KeyCodes.W,
      a: Phaser.Input.Keyboard.KeyCodes.A,
      s: Phaser.Input.Keyboard.KeyCodes.S,
      d: Phaser.Input.Keyboard.KeyCodes.D,
      space: Phaser.Input.Keyboard.KeyCodes.SPACE,
      shift: Phaser.Input.Keyboard.KeyCodes.SHIFT,
      f: Phaser.Input.Keyboard.KeyCodes.F,
      q: Phaser.Input.Keyboard.KeyCodes.Q,
      e: Phaser.Input.Keyboard.KeyCodes.E,
      p: Phaser.Input.Keyboard.KeyCodes.P,
      esc: Phaser.Input.Keyboard.KeyCodes.ESC,
      one: Phaser.Input.Keyboard.KeyCodes.ONE,
      two: Phaser.Input.Keyboard.KeyCodes.TWO,
      three: Phaser.Input.Keyboard.KeyCodes.THREE,
      four: Phaser.Input.Keyboard.KeyCodes.FOUR,
      five: Phaser.Input.Keyboard.KeyCodes.FIVE,
      six: Phaser.Input.Keyboard.KeyCodes.SIX,
      seven: Phaser.Input.Keyboard.KeyCodes.SEVEN,
      eight: Phaser.Input.Keyboard.KeyCodes.EIGHT,
      nine: Phaser.Input.Keyboard.KeyCodes.NINE,
      zero: Phaser.Input.Keyboard.KeyCodes.ZERO
    });

    this.joystick = { active: false, pointerId: null, x: 0, y: 0, baseX: 118, baseY: scene.scale.height - 118, radius: 52 };
    this.touchFire = false;
    this.touchSpecial = false;
    this.pointerFollowActive = false;

    this.#buildTouchUI();
    this.#bindPointers();
  }

  #buildTouchUI() {
    const { width, height } = this.scene.scale;
    const isTouchCapable =
      this.scene.sys.game.device.input.touch ||
      (typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0));

    this.touchContainer = this.scene.add.container(0, 0).setDepth(DEPTH.HUD + 2);
    this.touchContainer.setVisible(Boolean(isTouchCapable));

    this.joyBase = this.scene.add
      .circle(this.joystick.baseX, this.joystick.baseY, this.joystick.radius, 0x07122e, 0.45)
      .setStrokeStyle(2, COLORS.cyanHex, 0.72);
    this.joyKnob = this.scene.add
      .circle(this.joystick.baseX, this.joystick.baseY, 22, COLORS.cyanHex, 0.72)
      .setStrokeStyle(2, COLORS.whiteHex, 0.9);

    this.specialPad = this.scene.add
      .circle(width - 96, height - 105, 36, 0x1e0b36, 0.65)
      .setStrokeStyle(2.2, COLORS.purpleHex, 0.9)
      .setInteractive();
    this.specialPadText = this.scene.add
      .text(width - 96, height - 105, 'SPEC', {
        fontFamily: 'Orbitron, sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: COLORS.textPrimary
      })
      .setOrigin(0.5);

    this.specialPad.on('pointerdown', () => {
      this.touchSpecial = true;
    });

    this.touchContainer.add([this.joyBase, this.joyKnob, this.specialPad, this.specialPadText]);
  }

  #bindPointers() {
    this.scene.input.on('pointerdown', (pointer) => {
      if (pointer.wasTouch) {
        this.touchContainer.setVisible(true);
        if (pointer.x < this.scene.scale.width * 0.55) {
          this.joystick.active = true;
          this.joystick.pointerId = pointer.id;
          this.#updateJoystick(pointer);
        } else {
          this.touchFire = true;
        }
      } else if (this.settings.mouseFollow) {
        this.pointerFollowActive = true;
      }
    });

    this.scene.input.on('pointermove', (pointer) => {
      if (pointer.wasTouch && this.joystick.active && pointer.id === this.joystick.pointerId) {
        this.#updateJoystick(pointer);
      } else if (!pointer.wasTouch && this.settings.mouseFollow && pointer.isDown) {
        this.pointerFollowActive = true;
      }
    });

    this.scene.input.on('pointerup', (pointer) => {
      if (pointer.id === this.joystick.pointerId) {
        this.joystick.active = false;
        this.joystick.pointerId = null;
        this.joystick.x = 0;
        this.joystick.y = 0;
        this.joyKnob.setPosition(this.joystick.baseX, this.joystick.baseY);
      }
      if (pointer.wasTouch && pointer.x >= this.scene.scale.width * 0.55) {
        this.touchFire = false;
      }
    });

    this.scene.input.on('gameout', () => {
      this.pointerFollowActive = false;
    });

    this.#boundBlur = () => {
      this.joystick.active = false;
      this.joystick.pointerId = null;
      this.joystick.x = 0;
      this.joystick.y = 0;
      this.touchFire = false;
      this.pointerFollowActive = false;
      this.joyKnob?.setPosition(this.joystick.baseX, this.joystick.baseY);
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('blur', this.#boundBlur);
    }
  }

  #boundBlur;

  destroy() {
    if (typeof window !== 'undefined' && this.#boundBlur) {
      window.removeEventListener('blur', this.#boundBlur);
    }
  }

  #updateJoystick(pointer) {
    const dx = pointer.x - this.joystick.baseX;
    const dy = pointer.y - this.joystick.baseY;
    const dist = Math.hypot(dx, dy);
    const maxR = this.joystick.radius;
    const clamped = Math.min(dist, maxR);
    const angle = Math.atan2(dy, dx);

    const knobX = this.joystick.baseX + Math.cos(angle) * clamped;
    const knobY = this.joystick.baseY + Math.sin(angle) * clamped;
    this.joyKnob.setPosition(knobX, knobY);

    this.joystick.x = dist > 4 ? (Math.cos(angle) * clamped) / maxR : 0;
    this.joystick.y = dist > 4 ? (Math.sin(angle) * clamped) / maxR : 0;
  }

  /**
   * Computes current movement vector, firing flag, special trigger, and weapon switch events.
   * @param {Phaser.Physics.Arcade.Sprite} player
   */
  readFrameInput(player) {
    let moveX = 0;
    let moveY = 0;

    if (this.cursors.left.isDown || this.keys.a.isDown) moveX -= 1;
    if (this.cursors.right.isDown || this.keys.d.isDown) moveX += 1;
    if (this.cursors.up.isDown || this.keys.w.isDown) moveY -= 1;
    if (this.cursors.down.isDown || this.keys.s.isDown) moveY += 1;

    if (moveX !== 0 || moveY !== 0) {
      const m = Math.hypot(moveX, moveY);
      moveX /= m;
      moveY /= m;
    } else if (this.joystick.active) {
      moveX = this.joystick.x;
      moveY = this.joystick.y;
    } else if (this.settings.mouseFollow && player) {
      const pointer = this.scene.input.activePointer;
      if (pointer && (this.pointerFollowActive || pointer.isDown)) {
        const dx = pointer.worldX - player.x;
        const dy = pointer.worldY - player.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 12) {
          const throttle = Math.min(1, dist / 85);
          moveX = (dx / dist) * throttle;
          moveY = (dy / dist) * throttle;
        }
      }
    }

    const pointerDown = this.scene.input.activePointer?.isDown && !this.scene.input.activePointer?.wasTouch;
    const firing = Boolean(this.settings.autoFire || this.keys.space.isDown || pointerDown || this.touchFire);

    const specialTriggered =
      Phaser.Input.Keyboard.JustDown(this.keys.shift) ||
      Phaser.Input.Keyboard.JustDown(this.keys.f) ||
      this.touchSpecial;
    this.touchSpecial = false;

    const pauseTriggered =
      Phaser.Input.Keyboard.JustDown(this.keys.esc) ||
      Phaser.Input.Keyboard.JustDown(this.keys.p);

    let weaponCycle = 0;
    if (Phaser.Input.Keyboard.JustDown(this.keys.q)) weaponCycle = -1;
    if (Phaser.Input.Keyboard.JustDown(this.keys.e)) weaponCycle = 1;

    let weaponSlot = -1;
    const slotKeys = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'zero'];
    for (let i = 0; i < slotKeys.length; i += 1) {
      if (Phaser.Input.Keyboard.JustDown(this.keys[slotKeys[i]])) {
        weaponSlot = i;
        break;
      }
    }

    return { moveX, moveY, firing, specialTriggered, pauseTriggered, weaponCycle, weaponSlot };
  }
}
