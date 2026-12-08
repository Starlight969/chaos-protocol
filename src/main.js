import Phaser from 'phaser';
import { gameConfig } from './gameConfig.js';
import { AudioManager } from './systems/AudioManager.js';
import { ChallengeHistory } from './systems/ChallengeHistory.js';
import { ChallengeManager } from './systems/ChallengeManager.js';
import { RuntimeState } from './systems/RuntimeState.js';
import './styles/main.css';

const runtime = new RuntimeState();
const challengeManager = new ChallengeManager();
const challengeHistory = new ChallengeHistory();
const audio = new AudioManager();
const challengeLoadResult = challengeManager.loadFromLocation();

window.CHAOS_PROTOCOL = {
  game: null,
  runtime,
  challengeManager,
  challengeHistory,
  challengeLoadResult,
  audio,
  lastRun: null,
  version: '0.7.8'
};

const game = new Phaser.Game(gameConfig);

window.CHAOS_PROTOCOL.game = game;
