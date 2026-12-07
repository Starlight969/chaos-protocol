import Phaser from 'phaser';
import { COLOURS, SCENE_KEYS } from '../config/constants.js';
import {
  createButton,
  createGridBackground
} from '../ui/uiFactory.js';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.menu);
  }

  create() {
    this.cameras.main.setBackgroundColor(COLOURS.background);

    createGridBackground(this);

    this.createFloatingParticles();
    this.createTitle();
    this.createButtons();
  }

  createFloatingParticles() {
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
      .text(this.scale.width / 2, 150, 'CHAOS PROTOCOL', {
        fontFamily: 'monospace',
        fontSize: '54px',
        fontStyle: 'bold',
        color: '#f5f5f7',
        letterSpacing: 3
      })
      .setOrigin(0.5);

    this.add
      .text(
        this.scale.width / 2,
        206,
        'YOU CONTROL THE GAME. THE GAME CONTROLS EVERYTHING ELSE.',
        {
          fontFamily: 'monospace',
          fontSize: '13px',
          color: '#22d3ee',
          letterSpacing: 2
        }
      )
      .setOrigin(0.5);

    this.add
      .text(
        this.scale.width / 2,
        238,
        'Master the controls. Survive the mutations. Expect nothing.',
        {
          fontFamily: 'Arial',
          fontSize: '16px',
          color: '#85869a'
        }
      )
      .setOrigin(0.5);
  }

  createButtons() {
    const runtime = window.CHAOS_PROTOCOL?.runtime;
    const unlockedLevel = runtime?.unlockedLevel ?? 1;

    createButton(this, {
      x: this.scale.width / 2,
      y: 330,
      width: 400,
      label: 'CLASSIC MODE',
      description: `Ten levels. Unlocked through Level ${String(
        unlockedLevel
      ).padStart(2, '0')}.`,
      accent: COLOURS.cyan,
      onClick: () => {
        this.scene.start(SCENE_KEYS.levelSelect);
      }
    });

    createButton(this, {
      x: this.scale.width / 2,
      y: 400,
      width: 400,
      label: 'QUICK ROUND',
      description: 'Jump straight into Level 01.',
      accent: COLOURS.purple,
      onClick: () => {
        this.scene.start(SCENE_KEYS.game, {
          levelId: 1
        });
      }
    });

    this.add
      .text(
        this.scale.width / 2,
        500,
        'Session progress only. Saved progress arrives in Milestone 7.',
        {
          fontFamily: 'Arial',
          fontSize: '12px',
          color: '#85869a'
        }
      )
      .setOrigin(0.5);

    this.add
      .text(
        this.scale.width / 2,
        528,
        'Player movement and mutations arrive in Milestones 3 and 4.',
        {
          fontFamily: 'Arial',
          fontSize: '12px',
          color: '#85869a'
        }
      )
      .setOrigin(0.5);
  }
}
