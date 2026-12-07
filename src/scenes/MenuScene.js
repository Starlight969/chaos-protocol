import Phaser from 'phaser';
import { COLOURS, SCENE_KEYS } from '../config/constants.js';
import {
  GAME_MODES,
  getGameModeConfig
} from '../modes/GameModeConfig.js';
import {
  createButton,
  createGridBackground
} from '../ui/uiFactory.js';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.menu);
  }

  create() {
    this.cameras.main.setBackgroundColor(
      COLOURS.background
    );

    createGridBackground(this);
    this.createFloatingParticles();
    this.createTitle();
    this.createModeGrid();
  }

  createFloatingParticles() {
    for (let index = 0; index < 20; index += 1) {
      const circle = this.add.circle(
        Phaser.Math.Between(
          40,
          this.scale.width - 40
        ),
        Phaser.Math.Between(
          40,
          this.scale.height - 40
        ),
        Phaser.Math.Between(2, 5),
        index % 2 === 0
          ? COLOURS.cyan
          : COLOURS.purple,
        0.35
      );

      this.tweens.add({
        targets: circle,
        y:
          circle.y +
          Phaser.Math.Between(-24, 24),
        alpha: 0.1,
        duration: Phaser.Math.Between(
          1800,
          3600
        ),
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      });
    }
  }

  createTitle() {
    this.add
      .text(
        this.scale.width / 2,
        92,
        'CHAOS PROTOCOL',
        {
          fontFamily: 'monospace',
          fontSize: '48px',
          fontStyle: 'bold',
          color: '#f5f5f7',
          letterSpacing: 3
        }
      )
      .setOrigin(0.5);

    this.add
      .text(
        this.scale.width / 2,
        140,
        'YOU CONTROL THE GAME. THE GAME CONTROLS EVERYTHING ELSE.',
        {
          fontFamily: 'monospace',
          fontSize: '12px',
          color: '#22d3ee',
          letterSpacing: 2
        }
      )
      .setOrigin(0.5);

    this.add
      .text(
        this.scale.width / 2,
        170,
        'Master the controls. Survive the mutations. Expect nothing.',
        {
          fontFamily: 'Arial',
          fontSize: '15px',
          color: '#85869a'
        }
      )
      .setOrigin(0.5);
  }

  createModeGrid() {
    const runtime =
      window.CHAOS_PROTOCOL?.runtime;

    const unlockedLevel =
      runtime?.unlockedLevel ?? 1;

    const modeCards = [
      {
        modeId: GAME_MODES.classic,
        x: 270,
        y: 258,
        accent: COLOURS.cyan,
        description:
          `10 levels / unlocked through ${String(
            unlockedLevel
          ).padStart(2, '0')}`,
        onClick: () => {
          this.scene.start(
            SCENE_KEYS.levelSelect
          );
        }
      },
      {
        modeId: GAME_MODES.endless,
        x: 690,
        y: 258,
        accent: COLOURS.purple
      },
      {
        modeId: GAME_MODES.custom,
        x: 270,
        y: 338,
        accent: COLOURS.purple
      },
      {
        modeId: GAME_MODES.daily,
        x: 690,
        y: 338,
        accent: COLOURS.danger
      },
      {
        modeId: GAME_MODES.survival,
        x: 270,
        y: 418,
        accent: COLOURS.danger
      },
      {
        modeId: GAME_MODES.roulette,
        x: 690,
        y: 418,
        accent: COLOURS.warning
      },
      {
        modeId: GAME_MODES.boss,
        x: 270,
        y: 498,
        accent: COLOURS.danger
      },
      {
        modeId: GAME_MODES.friendDuel,
        x: 690,
        y: 498,
        accent: COLOURS.cyan
      }
    ];

    for (const card of modeCards) {
      const mode = getGameModeConfig(
        card.modeId
      );

      createButton(this, {
        x: card.x,
        y: card.y,
        width: 380,
        height: 64,
        label: mode.available
          ? `${mode.name} / READY`
          : `${mode.name} / UNAVAILABLE`,
        description:
          card.description ??
          mode.description,
        accent: card.accent,
        enabled: mode.available,
        onClick: card.onClick
      });
    }

    this.add
      .text(
        this.scale.width / 2,
        570,
        'Milestone 6A: Classic is playable. Endless, Custom and Daily arrive in 6B.',
        {
          fontFamily: 'monospace',
          fontSize: '11px',
          color: '#85869a'
        }
      )
      .setOrigin(0.5);

    createButton(this, {
      x: this.scale.width / 2,
      y: 626,
      width: 380,
      height: 46,
      label: 'QUICK START / LEVEL 01',
      accent: COLOURS.cyan,
      onClick: () => {
        this.scene.start(SCENE_KEYS.game, {
          modeId: GAME_MODES.classic,
          levelId: 1
        });
      }
    });
  }
}
