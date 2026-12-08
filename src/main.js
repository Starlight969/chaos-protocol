import Phaser from 'phaser';
import { gameConfig } from './gameConfig.js';
import { ChallengeHistory } from './systems/ChallengeHistory.js';
import { ChallengeManager } from './systems/ChallengeManager.js';
import { RuntimeState } from './systems/RuntimeState.js';
import './styles/main.css';

const runtime = new RuntimeState();
const challengeManager = new ChallengeManager();
const challengeHistory = new ChallengeHistory();
const challengeLoadResult = challengeManager.loadFromLocation();

window.CHAOS_PROTOCOL = {
  game: null,
  runtime,
  challengeManager,
  challengeHistory,
  challengeLoadResult,
  lastRun: null,
  version: '0.7.6'
};

const game = new Phaser.Game(gameConfig);

window.CHAOS_PROTOCOL.game = game;
