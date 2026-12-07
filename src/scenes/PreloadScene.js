import Phaser from 'phaser';
import { COLOURS, SCENE_KEYS } from '../config/constants.js';

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.preload);
  }

  create() {
    this.cameras.main.setBackgroundColor(COLOURS.background);

    const centreX = this.scale.width / 2;
    const centreY = this.scale.height / 2;

    this.add
      .text(centreX, centreY - 40, 'CHAOS PROTOCOL', {
        fontFamily: 'monospace',
        fontSize: '30px',
        fontStyle: 'bold',
        color: '#f5f5f7',
        letterSpacing: 2
      })
      .setOrigin(0.5);

    const barWidth = 320;
    const barHeight = 10;
    const barX = centreX - barWidth / 2;
    const barY = centreY + 20;

    this.add
      .rectangle(centreX, barY, barWidth, barHeight, COLOURS.backgroundSecondary)
      .setStrokeStyle(1, COLOURS.grid, 1);

    const fill = this.add
      .rectangle(barX + 1, barY, barWidth - 2, barHeight - 2, COLOURS.cyan)
      .setOrigin(0, 0.5)
      .setScale(0, 1);

    this.tweens.add({
      targets: fill,
      scaleX: 1,
      duration: 900,
      ease: 'Sine.easeInOut',
      onComplete: () => {
        this.scene.start(SCENE_KEYS.menu);
      }
    });
  }
}
