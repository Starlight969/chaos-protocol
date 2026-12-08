import Phaser from 'phaser';
import {
  GAME_HEIGHT,
  GAME_WIDTH
} from './config/constants.js';
import { BootScene } from './scenes/BootScene.js';
import { PreloadScene } from './scenes/PreloadScene.js';
import { HomeScene } from './scenes/HomeScene.js';
import { MenuScene } from './scenes/MenuScene.js';
import { LevelSelectScene } from './scenes/LevelSelectScene.js';
import { CustomChaosScene } from './scenes/CustomChaosScene.js';
import { AchievementsScene } from './scenes/AchievementsScene.js';
import { StatsScene } from './scenes/StatsScene.js';
import { HowToPlayScene } from './scenes/HowToPlayScene.js';
import { FriendDuelBriefingScene } from './scenes/FriendDuelBriefingScene.js';
import { ShareChallengeScene } from './scenes/ShareChallengeScene.js';
import { CreditsScene } from './scenes/CreditsScene.js';
import { SettingsScene } from './scenes/SettingsScene.js';
import { GameScene } from './scenes/GameScene.js';
import { PauseScene } from './scenes/PauseScene.js';
import { ResultsScene } from './scenes/ResultsScene.js';

export const gameConfig = {
  type: Phaser.AUTO,
  parent: 'game-container',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: '#08090d',

  scene: [
    BootScene,
    PreloadScene,
    HomeScene,
    MenuScene,
    LevelSelectScene,
    CustomChaosScene,
    AchievementsScene,
    StatsScene,
    HowToPlayScene,
    FriendDuelBriefingScene,
ShareChallengeScene,
    SettingsScene,
    GameScene,
    PauseScene,
    ResultsScene
  ],

  physics: {
    default: 'arcade',

    arcade: {
      gravity: {
        x: 0,
        y: 0
      },

      debug: false
    }
  },

  input: {
    activePointers: 3
  },

  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    expandParent: true,
    fullscreenTarget: 'app'
  },

  render: {
    antialias: true,
    pixelArt: false,
    roundPixels: false
  }
};
