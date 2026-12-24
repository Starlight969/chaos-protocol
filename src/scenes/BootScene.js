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

    const cx = this.scale.width / 2;
    const cy = this.scale.height / 2;

    const ringOuter = this.add
      .circle(cx, cy - 36, 30, COLOURS.purple, 0)
      .setStrokeStyle(2, COLOURS.purple, 0.65);

    const ringInner = this.add
      .circle(cx, cy - 36, 16, COLOURS.cyan, 0.14)
      .setStrokeStyle(2, COLOURS.cyan, 0.9);

    this.tweens.add({
      targets: ringOuter,
      scale: 1.4,
      alpha: 0.15,
      duration: 600,
      yoyo: true,
      repeat: 1,
      ease: 'Sine.easeInOut'
    });

    this.tweens.add({
      targets: ringInner,
      scale: 0.78,
      duration: 420,
      yoyo: true,
      repeat: 1,
      ease: 'Sine.easeInOut'
    });

    const message = this.add
      .text(cx, cy + 28, 'INITIALISING PROTOCOL', {
        fontFamily: 'monospace',
        fontSize: '15px',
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
