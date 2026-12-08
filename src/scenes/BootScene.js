import Phaser from 'phaser';
import { COLOURS, SCENE_KEYS } from '../config/constants.js';
import { attachAudioUnlock } from '../systems/audioBridge.js';

export class BootScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.boot);
  }

  create() {
    attachAudioUnlock(this);
    this.cameras.main.setBackgroundColor(COLOURS.background);

    const message = this.add
      .text(this.scale.width / 2, this.scale.height / 2, 'INITIALISING PROTOCOL', {
        fontFamily: 'monospace',
        fontSize: '16px',
        color: '#22d3ee',
        letterSpacing: 3
      })
      .setOrigin(0.5)
      .setAlpha(0.2);

    this.tweens.add({
      targets: message,
      alpha: 1,
      duration: 420,
      yoyo: true,
      repeat: 1,
      onComplete: () => {
        this.scene.start(SCENE_KEYS.preload);
      }
    });
  }
}
