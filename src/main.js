import { StorageManager } from './storage.js';
import { SoundEngine } from './audio.js';
import { GameEngine, WORLD_WIDTH, WORLD_HEIGHT } from './game.js';
import { UIManager } from './ui.js';
import { ABILITY_DEFS } from './abilities.js';

const storage = new StorageManager();
const audio = new SoundEngine(storage.data.settings);
const canvas = document.getElementById('game-canvas');

let ui = null;

const game = new GameEngine({
  canvas,
  storage,
  audio,
  onStateChange: (state, payload) => {
    if (ui) ui.onGameStateChange(state, payload);
  },
  onAchievementToast: (ach) => {
    audio.playUnlock();
    if (ui) ui.showToast('ACHIEVEMENT UNLOCKED!', `${ach.name} (+${ach.reward} ⬡)`);
  },
  onHudUpdate: (data) => {
    if (ui) ui.updateHud(data);
  }
});

ui = new UIManager({ storage, audio, game });

// Keyboard state
const keys = new Set();
function syncKeyboardInput() {
  let mx = 0;
  let my = 0;
  if (keys.has('ArrowLeft') || keys.has('KeyA')) mx -= 1;
  if (keys.has('ArrowRight') || keys.has('KeyD')) mx += 1;
  if (keys.has('ArrowUp') || keys.has('KeyW')) my -= 1;
  if (keys.has('ArrowDown') || keys.has('KeyS')) my += 1;
  if (mx !== 0 || my !== 0) {
    game.input.pointerActive = false;
  }
  game.input.moveX = mx;
  game.input.moveY = my;
  game.input.firing = keys.has('Space') || keys.has('KeyZ') || keys.has('KeyJ') || pointerDown;
}

let pointerDown = false;

window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
    if (game.state === 'playing') e.preventDefault();
  }
  keys.add(e.code);
  syncKeyboardInput();

  if (e.code === 'KeyP' || e.code === 'Escape') {
    if (game.state === 'playing') game.pause();
    else if (game.state === 'paused') game.resume();
  }

  if (game.state === 'playing') {
    const abIndex = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6'].indexOf(e.code);
    if (abIndex !== -1 && ABILITY_DEFS[abIndex]) {
      game.triggerAbility(ABILITY_DEFS[abIndex].id);
    }
  }
});

window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
  syncKeyboardInput();
});

// Mouse controls (when control mode allows mouse/hybrid)
function toWorldCoords(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * WORLD_WIDTH,
    y: ((clientY - rect.top) / rect.height) * WORLD_HEIGHT
  };
}

canvas.addEventListener('mousemove', (e) => {
  if (storage.data.settings.controls === 'keyboard') {
    game.input.pointerActive = false;
    return;
  }
  if (game.state !== 'playing') return;
  const pt = toWorldCoords(e.clientX, e.clientY);
  game.input.pointerX = pt.x;
  game.input.pointerY = pt.y;
  game.input.pointerActive = true;
});

canvas.addEventListener('mouseleave', () => {
  game.input.pointerActive = false;
  pointerDown = false;
  syncKeyboardInput();
});

canvas.addEventListener('mousedown', (e) => {
  audio.ensureContext();
  if (e.button === 0 && storage.data.settings.controls !== 'keyboard') {
    pointerDown = true;
    syncKeyboardInput();
  }
});

window.addEventListener('mouseup', () => {
  if (pointerDown) {
    pointerDown = false;
    syncKeyboardInput();
  }
});

// Touch virtual joystick & fire button
const joyZone = document.getElementById('touch-joystick-zone');
const joyStick = document.getElementById('touch-joystick-stick');
const fireBtn = document.getElementById('touch-fire-btn');
let joyTouchId = null;

function handleJoystickMove(clientX, clientY) {
  const rect = joyZone.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const maxDist = 42;
  let dx = clientX - cx;
  let dy = clientY - cy;
  const dist = Math.hypot(dx, dy);
  if (dist > maxDist) {
    dx = (dx / dist) * maxDist;
    dy = (dy / dist) * maxDist;
  }
  joyStick.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
  game.input.moveX = dx / maxDist;
  game.input.moveY = dy / maxDist;
  game.input.pointerActive = false;
}

joyZone.addEventListener('touchstart', (e) => {
  e.preventDefault();
  audio.ensureContext();
  const t = e.changedTouches[0];
  joyTouchId = t.identifier;
  handleJoystickMove(t.clientX, t.clientY);
}, { passive: false });

joyZone.addEventListener('touchmove', (e) => {
  e.preventDefault();
  for (const t of e.changedTouches) {
    if (t.identifier === joyTouchId) {
      handleJoystickMove(t.clientX, t.clientY);
    }
  }
}, { passive: false });

const resetJoystick = (e) => {
  for (const t of e.changedTouches) {
    if (t.identifier === joyTouchId) {
      joyTouchId = null;
      joyStick.style.transform = 'translate(-50%, -50%)';
      game.input.moveX = 0;
      game.input.moveY = 0;
    }
  }
};
joyZone.addEventListener('touchend', resetJoystick);
joyZone.addEventListener('touchcancel', resetJoystick);

fireBtn.addEventListener('touchstart', (e) => {
  e.preventDefault();
  audio.ensureContext();
  pointerDown = true;
  syncKeyboardInput();
}, { passive: false });

fireBtn.addEventListener('touchend', () => {
  pointerDown = false;
  syncKeyboardInput();
});

window.addEventListener('resize', () => game.configureCanvasDpr());

// Start game loop (menu starfield animates immediately)
game.startLoop();

// Expose read-only debug handle on window for testing/inspection
window.__METEOR_SMASH__ = { game, storage, ui, audio };
