import Phaser from 'phaser';
import { createGameConfig } from './config/gameConfig.js';
import { BootScene } from './scenes/BootScene.js';
import { PreloadScene } from './scenes/PreloadScene.js';
import { MenuScene } from './scenes/MenuScene.js';
import { SettingsScene } from './scenes/SettingsScene.js';
import { HowToPlayScene } from './scenes/HowToPlayScene.js';
import { HangarScene } from './scenes/HangarScene.js';
import { LevelSelectScene } from './scenes/LevelSelectScene.js';
import { GameScene } from './scenes/GameScene.js';
import { PauseScene } from './scenes/PauseScene.js';
import { GameOverScene } from './scenes/GameOverScene.js';
import { VictoryScene } from './scenes/VictoryScene.js';
import { LeaderboardScene } from './scenes/LeaderboardScene.js';
import { ArmoryScene } from './scenes/ArmoryScene.js';
import { AchievementsScene } from './scenes/AchievementsScene.js';

export function launchGame() {
  const scenes = [
    BootScene,
    PreloadScene,
    MenuScene,
    SettingsScene,
    HowToPlayScene,
    HangarScene,
    ArmoryScene,
    LevelSelectScene,
    GameScene,
    PauseScene,
    GameOverScene,
    VictoryScene,
    LeaderboardScene,
    AchievementsScene
  ];
  return new Phaser.Game(createGameConfig(scenes));
}

if (typeof window !== 'undefined') {
  window.addEventListener('DOMContentLoaded', () => {
    launchGame();
  });
}
