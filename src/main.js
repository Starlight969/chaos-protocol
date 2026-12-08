import Phaser from 'phaser';
import { gameConfig } from './gameConfig.js';
import { AudioManager } from './systems/AudioManager.js';
import { ChallengeHistory } from './systems/ChallengeHistory.js';
import { ChallengeManager } from './systems/ChallengeManager.js';
import { RuntimeState } from './systems/RuntimeState.js';
import { SettingsManager } from './systems/SettingsManager.js';
import { installTextScaling } from './ui/textScale.js';
import './styles/main.css';

const runtime = new RuntimeState();
const challengeManager = new ChallengeManager();
const challengeHistory = new ChallengeHistory();
const audio = new AudioManager();
const settingsManager = new SettingsManager();
const challengeLoadResult = challengeManager.loadFromLocation();

window.CHAOS_PROTOCOL = {
  game: null,
  runtime,
  challengeManager,
  challengeHistory,
  challengeLoadResult,
  audio,
  settingsManager,
  settings: settingsManager.values,
  lastRun: null,
  version: '0.8.2'
};

installTextScaling();

const game = new Phaser.Game(gameConfig);

window.CHAOS_PROTOCOL.game = game;
