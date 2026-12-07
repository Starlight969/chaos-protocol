import Phaser from 'phaser';
import { gameConfig } from './gameConfig.js';
import { RuntimeState } from './systems/RuntimeState.js';
import './styles/main.css';

const runtime = new RuntimeState();
const game = new Phaser.Game(gameConfig);

window.CHAOS_PROTOCOL = {
  game,
  runtime,
  version: '0.7.3'
};
