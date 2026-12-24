import Phaser from 'phaser';
import { COLOURS, SCENE_KEYS } from '../config/constants.js';
import { createGridBackground } from '../ui/uiFactory.js';

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.preload);
  }

  create() {
    this.cameras.main.setBackgroundColor(COLOURS.background);
    createGridBackground(this, 0.24);

    const centreX = this.scale.width / 2;
    const centreY = this.scale.height / 2;

    const title = this.add
      .text(centreX, centreY - 52, 'CHAOS PROTOCOL', {
        fontFamily: 'monospace',
        fontSize: '34px',
        fontStyle: 'bold',
        color: '#f5f5f7',
        letterSpacing: 3
      })
      .setOrigin(0.5)
      .setAlpha(0);

    this.tweens.add({
      targets: title,
      alpha: 1,
      y: centreY - 42,
      duration: 360,
      ease: 'Cubic.easeOut'
    });

    const subtitle = this.add
      .text(centreX, centreY - 4, 'CALIBRATING MUTATION MATRIX', {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: '#8b5cf6',
        letterSpacing: 3
      })
      .setOrigin(0.5);

    const barWidth = 340;
    const barHeight = 10;
    const barX = centreX - barWidth / 2;
    const barY = centreY + 26;

    this.add
      .rectangle(centreX, barY, barWidth, barHeight, COLOURS.backgroundSecondary)
      .setStrokeStyle(1, COLOURS.purple, 0.7);

    const fill = this.add
      .rectangle(barX + 1, barY, barWidth - 2, barHeight - 2, COLOURS.cyan)
      .setOrigin(0, 0.5)
      .setScale(0, 1);

    const percentText = this.add
      .text(centreX, barY + 26, '0%', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#22d3ee',
        letterSpacing: 2
      })
      .setOrigin(0.5);

    const progress = { value: 0 };
    const statusSteps = [
      'CALIBRATING MUTATION MATRIX',
      'SYNCING PHYSICS ENGINE',
      'PROTOCOL READY'
    ];

    this.tweens.add({
      targets: fill,
      scaleX: 1,
      duration: 860,
      ease: 'Cubic.easeInOut'
    });

    this.tweens.add({
      targets: progress,
      value: 100,
      duration: 860,
      ease: 'Cubic.easeInOut',
      onUpdate: () => {
        const pct = Math.round(progress.value);
        percentText.setText(`${pct}%`);
        const stepIndex = pct < 40 ? 0 : pct < 85 ? 1 : 2;
        subtitle.setText(statusSteps[stepIndex]);
      },
      onComplete: () => {
        this.scene.start(SCENE_KEYS.menu);
      }
    });
  }
}
