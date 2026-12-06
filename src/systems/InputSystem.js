import Phaser from 'phaser';
import { COLORS, DEPTH } from '../config/constants.js';

const PREVENT_DEFAULT_CODES = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Space'
]);

const EDGE_TRACKED_CODES = new Set([
  'ShiftLeft',
  'ShiftRight',
  'KeyF',
  'KeyQ',
  'KeyE',
  'KeyP',
  'Escape',
  'Digit1',
  'Digit2',
  'Digit3',
  'Digit4',
  'Digit5',
  'Digit6',
  'Digit7',
  'Digit8',
  'Digit9',
  'Digit0'
]);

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

    this.heldCodes = new Set();
    this.justPressedCodes = new Set();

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

    scene.input.keyboard.addCapture([
      Phaser.Input.Keyboard.KeyCodes.UP,
      Phaser.Input.Keyboard.KeyCodes.DOWN,
      Phaser.Input.Keyboard.KeyCodes.LEFT,
      Phaser.Input.Keyboard.KeyCodes.RIGHT,
      Phaser.Input.Keyboard.KeyCodes.SPACE
    ]);

    this.joystick = { active: false, pointerId: null, x: 0, y: 0, baseX: 118, baseY: scene.scale.height - 118, radius: 52 };
    this.touchFire = false;
    this.touchSpecial = false;
    this.pointerFollowActive = false;

    this.#ensureCanvasFocusable();
    this.#buildTouchUI();
    this.#bindPointers();
    this.#bindKeyboard();
    this.#bindSceneLifecycle();
    this.focusCanvas();
  }

  #boundKeyDown;
  #boundKeyUp;
  #boundBlur;
  #boundVisibilityChange;
  #boundCanvasPointerDown;
  #boundScenePause;
  #boundSceneResume;

  #ensureCanvasFocusable() {
    const canvas = this.scene.game?.canvas;
    if (!canvas) return;
    if (!canvas.hasAttribute('tabindex')) {
      canvas.setAttribute('tabindex', '0');
    }
    canvas.style.outline = 'none';
  }

  focusCanvas() {
    const canvas = this.scene.game?.canvas;
    if (!canvas || typeof canvas.focus !== 'function') return;
    try {
      canvas.focus({ preventScroll: true });
    } catch {
      canvas.focus();
    }
  }

  resetKeys() {
    this.heldCodes.clear();
    this.justPressedCodes.clear();
    this.joystick.active = false;
    this.joystick.pointerId = null;
    this.joystick.x = 0;
    this.joystick.y = 0;
    this.touchFire = false;
    this.touchSpecial = false;
    this.pointerFollowActive = false;
    this.joyKnob?.setPosition(this.joystick.baseX, this.joystick.baseY);
    this.scene.input.keyboard?.resetKeys();
  }

  #bindKeyboard() {
    if (typeof window === 'undefined') return;

    this.#boundKeyDown = (event) => {
      if (!this.scene.scene.isActive() || this.scene.scene.isPaused()) {
        return;
      }

      const code = event.code;
      if (PREVENT_DEFAULT_CODES.has(code)) {
        event.preventDefault();
      }

      if (!event.repeat && EDGE_TRACKED_CODES.has(code) && !this.heldCodes.has(code)) {
        this.justPressedCodes.add(code);
      }
      if (code) {
        this.heldCodes.add(code);
      }
    };

    this.#boundKeyUp = (event) => {
      if (event.code) {
        this.heldCodes.delete(event.code);
      }
    };

    this.#boundBlur = () => {
      this.resetKeys();
    };

    this.#boundVisibilityChange = () => {
      if (typeof document !== 'undefined' && document.hidden) {
        this.resetKeys();
      }
    };

    window.addEventListener('keydown', this.#boundKeyDown, { passive: false });
    window.addEventListener('keyup', this.#boundKeyUp);
    window.addEventListener('blur', this.#boundBlur);
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.#boundVisibilityChange);
    }

    const canvas = this.scene.game?.canvas;
    if (canvas) {
      this.#boundCanvasPointerDown = () => this.focusCanvas();
      canvas.addEventListener('pointerdown', this.#boundCanvasPointerDown);
    }
  }

  #bindSceneLifecycle() {
    this.#boundScenePause = () => {
      this.resetKeys();
    };
    this.#boundSceneResume = () => {
      this.resetKeys();
      if (this.scene.input.keyboard) {
        this.scene.input.keyboard.enabled = true;
      }
      this.focusCanvas();
    };

    this.scene.events.on('pause', this.#boundScenePause);
    this.scene.events.on('resume', this.#boundSceneResume);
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
      this.focusCanvas();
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
  }

  destroy() {
    if (typeof window !== 'undefined') {
      if (this.#boundKeyDown) window.removeEventListener('keydown', this.#boundKeyDown);
      if (this.#boundKeyUp) window.removeEventListener('keyup', this.#boundKeyUp);
      if (this.#boundBlur) window.removeEventListener('blur', this.#boundBlur);
    }
    if (typeof document !== 'undefined' && this.#boundVisibilityChange) {
      document.removeEventListener('visibilitychange', this.#boundVisibilityChange);
    }
    const canvas = this.scene.game?.canvas;
    if (canvas && this.#boundCanvasPointerDown) {
      canvas.removeEventListener('pointerdown', this.#boundCanvasPointerDown);
    }
    if (this.#boundScenePause) this.scene.events.off('pause', this.#boundScenePause);
    if (this.#boundSceneResume) this.scene.events.off('resume', this.#boundSceneResume);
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

  #isHeld(code, phaserKey) {
    return this.heldCodes.has(code) || Boolean(phaserKey?.isDown);
  }

  #consumeJustPressed(code, phaserKey) {
    const domHit = this.justPressedCodes.delete(code);
    const phaserHit = phaserKey ? Phaser.Input.Keyboard.JustDown(phaserKey) : false;
    return domHit || phaserHit;
  }

  /**
   * Computes current movement vector, firing flag, special trigger, and weapon switch events.
   * @param {Phaser.Physics.Arcade.Sprite} player
   */
  readFrameInput(player) {
    let moveX = 0;
    let moveY = 0;

    if (this.#isHeld('ArrowLeft', this.cursors.left) || this.#isHeld('KeyA', this.keys.a)) moveX -= 1;
    if (this.#isHeld('ArrowRight', this.cursors.right) || this.#isHeld('KeyD', this.keys.d)) moveX += 1;
    if (this.#isHeld('ArrowUp', this.cursors.up) || this.#isHeld('KeyW', this.keys.w)) moveY -= 1;
    if (this.#isHeld('ArrowDown', this.cursors.down) || this.#isHeld('KeyS', this.keys.s)) moveY += 1;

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
    const spaceHeld = this.#isHeld('Space', this.keys.space);
    const firing = Boolean(this.settings.autoFire || spaceHeld || pointerDown || this.touchFire);

    const specialTriggered =
      this.#consumeJustPressed('ShiftLeft', this.keys.shift) ||
      this.#consumeJustPressed('ShiftRight', null) ||
      this.#consumeJustPressed('KeyF', this.keys.f) ||
      this.touchSpecial;
    this.touchSpecial = false;

    const pauseTriggered =
      this.#consumeJustPressed('Escape', this.keys.esc) ||
      this.#consumeJustPressed('KeyP', this.keys.p);

    let weaponCycle = 0;
    if (this.#consumeJustPressed('KeyQ', this.keys.q)) weaponCycle = -1;
    if (this.#consumeJustPressed('KeyE', this.keys.e)) weaponCycle = 1;

    let weaponSlot = -1;
    const slotPairs = [
      ['Digit1', 'one'],
      ['Digit2', 'two'],
      ['Digit3', 'three'],
      ['Digit4', 'four'],
      ['Digit5', 'five'],
      ['Digit6', 'six'],
      ['Digit7', 'seven'],
      ['Digit8', 'eight'],
      ['Digit9', 'nine'],
      ['Digit0', 'zero']
    ];
    for (let i = 0; i < slotPairs.length; i += 1) {
      const [code, keyName] = slotPairs[i];
      if (this.#consumeJustPressed(code, this.keys[keyName])) {
        weaponSlot = i;
        break;
      }
    }

    this.justPressedCodes.clear();
    return { moveX, moveY, firing, specialTriggered, pauseTriggered, weaponCycle, weaponSlot };
  }
}
