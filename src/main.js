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
import { verifyChallengeDeterminism } from './dev/verifyChallengeDeterminism.js';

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
  lastRun: null,
  verifyDeterminism(challenge = challengeManager.currentChallenge) {
    return verifyChallengeDeterminism(challenge);
  },
  version: '0.7.6'
};

const game =
  new Phaser.Game(gameConfig);

window.CHAOS_PROTOCOL.game = game;
