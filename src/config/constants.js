export const GAME_WIDTH = 1280;
export const GAME_HEIGHT = 720;

export const GAME_INFO = Object.freeze({
  title: 'METEOR SMASH',
  tagline: 'DESTROY THE METEORS. CONQUER THE GALAXY. BECOME THE LEGEND.',
  version: '0.1.0-alpha'
});

export const COLORS = Object.freeze({
  voidHex: 0x03050e,
  deepSpaceHex: 0x070d24,
  cyanHex: 0x00f5ff,
  blueHex: 0x2997ff,
  purpleHex: 0xa855f7,
  emeraldHex: 0x22ffa8,
  amberHex: 0xffb020,
  crimsonHex: 0xff3b6b,
  whiteHex: 0xffffff,
  cyanCss: '#00f5ff',
  blueCss: '#2997ff',
  purpleCss: '#a855f7',
  emeraldCss: '#22ffa8',
  amberCss: '#ffb020',
  crimsonCss: '#ff3b6b',
  textPrimary: '#eef6ff',
  textSecondary: '#9fb7d6'
});

export const DEPTH = Object.freeze({
  BG_FAR: 0,
  BG_NEBULA: 2,
  BG_STARS: 5,
  HAZARD: 12,
  PICKUP: 18,
  TRAIL: 22,
  PLAYER: 30,
  PROJECTILE: 35,
  ENEMY: 40,
  BOSS: 45,
  VFX: 55,
  HUD: 80,
  OVERLAY: 100
});

export const DEFAULT_SETTINGS = Object.freeze({
  musicVolume: 0.55,
  sfxVolume: 0.8,
  muted: false,
  autoFire: true,
  mouseFollow: false,
  graphicsQuality: 'high',
  screenShake: true
});
