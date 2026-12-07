import Phaser from 'phaser';
import { gameConfig } from './gameConfig.js';
import './styles/main.css';

const game = new Phaser.Game(gameConfig);

window.CHAOS_PROTOCOL = {
  game,
  version: '0.1.0'
};
