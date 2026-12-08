import Phaser from 'phaser';
import {
  COLOURS,
  SCENE_KEYS
} from '../config/constants.js';
import {
  createButton,
  createGridBackground,
  createHeading
} from '../ui/uiFactory.js';

export class CreditsScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.credits);
    this.escapeKey = null;
  }

  create() {
    this.cameras.main.setBackgroundColor(COLOURS.background);
    createGridBackground(this, 0.28);

    createHeading(
      this,
      'THE PEOPLE BEHIND THE CHAOS',
      'CREDITS',
      'Every protocol starts with an idea.'
    );

    this.createCreatorPanel();
    this.createNavigation();

    this.escapeKey = this.input.keyboard.addKey(
      Phaser.Input.Keyboard.KeyCodes.ESC
    );
  }

  update() {
    if (
      this.escapeKey &&
      Phaser.Input.Keyboard.JustDown(this.escapeKey)
    ) {
      this.scene.start(SCENE_KEYS.menu);
    }
  }

  createCreatorPanel() {
    this.add.rectangle(
      480,
      376,
      700,
      316,
      COLOURS.backgroundSecondary,
      0.96
    ).setStrokeStyle(1, COLOURS.purple, 0.78);

    this.add.rectangle(
      160,
      376,
      3,
      220,
      COLOURS.cyan,
      0.95
    );

    this.add.circle(480, 278, 42, COLOURS.purple, 0.16)
      .setStrokeStyle(1, COLOURS.purple, 0.8);

    this.add.text(480, 278, 'S', {
      fontFamily: 'monospace',
      fontSize: '42px',
      fontStyle: 'bold',
      color: '#22d3ee'
    }).setOrigin(0.5);

    this.add.text(480, 354, 'CREATED BY', {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: '#85869a',
      letterSpacing: 4
    }).setOrigin(0.5);

    this.add.text(480, 414, 'SHUBHAM', {
      fontFamily: 'monospace',
      fontSize: '42px',
      fontStyle: 'bold',
      color: '#f5f5f7',
      letterSpacing: 5
    }).setOrigin(0.5);

    this.add.text(480, 464, 'VIBECODED BY SHUBHAM', {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: '#22d3ee',
      letterSpacing: 2
    }).setOrigin(0.5);

    this.add.rectangle(480, 508, 340, 1, COLOURS.purple, 0.48);

    this.add.text(480, 544, 'CHAOS PROTOCOL', {
      fontFamily: 'monospace',
      fontSize: '14px',
      fontStyle: 'bold',
      color: '#85869a',
      letterSpacing: 3
    }).setOrigin(0.5);

    this.add.text(480, 572, 'AN INDEPENDENT RULE-MUTATION ARCADE', {
      fontFamily: 'monospace',
      fontSize: '9px',
      color: '#4c4d5c',
      letterSpacing: 1
    }).setOrigin(0.5);
  }

  createNavigation() {
    createButton(this, {
      x: 480,
      y: 650,
      width: 260,
      height: 48,
      label: 'BACK TO HOME',
      accent: COLOURS.cyan,
      onClick: () => this.scene.start(SCENE_KEYS.menu)
    });
  }
}
