import Phaser from 'phaser';
import {
  gameConfig
} from './gameConfig.js';
import {
  ChallengeManager
} from './systems/ChallengeManager.js';
import {
  RuntimeState
} from './systems/RuntimeState.js';
import './styles/main.css';

const runtime = new RuntimeState();

const challengeManager =
  new ChallengeManager();

const challengeLoadResult =
  challengeManager.loadFromLocation();

window.CHAOS_PROTOCOL = {
  game: null,
  runtime,
  challengeManager,
  challengeLoadResult,
  version: '0.7.5'
};

const game =
  new Phaser.Game(gameConfig);

window.CHAOS_PROTOCOL.game = game;
