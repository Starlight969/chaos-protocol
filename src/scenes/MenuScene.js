import Phaser from 'phaser';
import { COLOURS, SCENE_KEYS } from '../config/constants.js';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.menu);
  }

  create() {
    this.cameras.main.setBackgroundColor(COLOURS.background);

    this.createBackground();
    this.createTitle();
    this.createStartButton();
  }

  createBackground() {
    const grid = this.add.graphics();

    grid.lineStyle(1, COLOURS.grid, 0.4);

    for (let x = 0; x <= this.scale.width; x += 40) {
      grid.lineBetween(x, 0, x, this.scale.height);
    }

    for (let y = 0; y <= this.scale.height; y += 40) {
      grid.lineBetween(0, y, this.scale.width, y);
    }

    for (let index = 0; index < 20; index += 1) {
      const circle = this.add.circle(
        Phaser.Math.Between(40, this.scale.width - 40),
        Phaser.Math.Between(40, this.scale.height - 40),
        Phaser.Math.Between(2, 5),
        index % 2 === 0 ? COLOURS.cyan : COLOURS.purple,
        0.35
      );

      this.tweens.add({
        targets: circle,
        y: circle.y + Phaser.Math.Between(-24, 24),
        alpha: 0.1,
        duration: Phaser.Math.Between(1800, 3600),
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      });
    }
  }

  createTitle() {
    this.add
      .text(this.scale.width / 2, 210, 'CHAOS PROTOCOL', {
        fontFamily: 'monospace',
        fontSize: '56px',
        fontStyle: 'bold',
        color: '#f5f5f7',
        letterSpacing: 3
      })
      .setOrigin(0.5);

    this.add
      .text(
        this.scale.width / 2,
        272,
        'YOU CONTROL THE GAME. THE GAME CONTROLS EVERYTHING ELSE.',
        {
          fontFamily: 'monospace',
          fontSize: '14px',
          color: '#22d3ee',
          letterSpacing: 2
        }
      )
      .setOrigin(0.5);

    this.add
      .text(
        this.scale.width / 2,
        306,
        'Master the controls. Survive the mutations. Expect nothing.',
        {
          fontFamily: 'Arial',
          fontSize: '17px',
          color: '#85869a'
        }
      )
      .setOrigin(0.5);
  }

  createStartButton() {
    const x = this.scale.width / 2;
    const y = 404;

    const button = this.add
      .rectangle(x, y, 320, 58, COLOURS.backgroundSecondary, 1)
      .setStrokeStyle(1, COLOURS.purple, 0.8)
      .setInteractive({ useHandCursor: true });

    const label = this.add
      .text(x, y, 'INITIATE PROTOCOL', {
        fontFamily: 'monospace',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#f5f5f7',
        letterSpacing: 1
      })
      .setOrigin(0.5);

    const note = this.add
      .text(x, y + 60, 'Gameplay arrives in Milestone 3.', {
        fontFamily: 'Arial',
        fontSize: '13px',
        color: '#85869a'
      })
      .setOrigin(0.5);

    button.on('pointerover', () => {
      button.setFillStyle(0x151722, 1);
      button.setStrokeStyle(2, COLOURS.cyan, 1);
      label.setColor('#22d3ee');
    });

    button.on('pointerout', () => {
      button.setFillStyle(COLOURS.backgroundSecondary, 1);
      button.setStrokeStyle(1, COLOURS.purple, 0.8);
      label.setColor('#f5f5f7');
    });

    button.on('pointerdown', () => {
      note.setText('Foundation confirmed. Phaser is running.');
      note.setColor('#22d3ee');

      this.cameras.main.flash(160, 139, 92, 246, false);
    });
  }
}
