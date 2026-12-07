import Phaser from 'phaser';
import {
  COLOURS,
  SCENE_KEYS
} from '../config/constants.js';
import {
  GAME_MODES,
  getGameModeConfig
} from '../modes/GameModeConfig.js';
import {
  createDailyChallenge
} from '../modes/ModeRuntime.js';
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
    for (
      let index = 0;
      index < 20;
      index += 1
    ) {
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
        82,
        'CHAOS PROTOCOL',
        {
          fontFamily: 'monospace',
          fontSize: '46px',
          fontStyle: 'bold',
          color: '#f5f5f7',
          letterSpacing: 3
        }
      )
      .setOrigin(0.5);

    this.add
      .text(
        this.scale.width / 2,
        128,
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
        158,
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

    const daily =
      createDailyChallenge();

    const modeCards = [
      {
        modeId: GAME_MODES.classic,
        x: 270,
        y: 244,
        accent: COLOURS.cyan,
        description:
          `10 levels / unlocked through ${String(
            unlockedLevel
          ).padStart(2, '0')}`,
        onClick: () =>
          this.scene.start(
            SCENE_KEYS.levelSelect
          )
      },
      {
        modeId: GAME_MODES.endless,
        x: 690,
        y: 244,
        accent: COLOURS.purple,
        description:
          'Escalates every 30 seconds / no time limit',
        onClick: () =>
          this.scene.start(
            SCENE_KEYS.game,
            {
              modeId: GAME_MODES.endless
            }
          )
      },
      {
        modeId: GAME_MODES.custom,
        x: 270,
        y: 326,
        accent: COLOURS.purple,
        description:
          'Choose pool, duration, cadence and stack',
        onClick: () =>
          this.scene.start(
            SCENE_KEYS.customChaos
          )
      },
      {
        modeId: GAME_MODES.daily,
        x: 690,
        y: 326,
        accent: COLOURS.danger,
        description:
          `${daily.dateKey} UTC / shared 90-second seed`,
        onClick: () =>
          this.scene.start(
            SCENE_KEYS.game,
            {
              modeId: GAME_MODES.daily,
              dailyChallenge: daily
            }
          )
      },
      {
        modeId: GAME_MODES.survival,
        x: 270,
        y: 408,
        accent: COLOURS.danger
      },
      {
        modeId: GAME_MODES.roulette,
        x: 690,
        y: 408,
        accent: COLOURS.warning
      },
      {
        modeId: GAME_MODES.boss,
        x: 270,
        y: 490,
        accent: COLOURS.danger
      },
      {
        modeId: GAME_MODES.friendDuel,
        x: 690,
        y: 490,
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

    const endlessBest =
      runtime?.getModeBest(
        GAME_MODES.endless
      );

    const dailyBest =
      runtime?.getModeBest(
        GAME_MODES.daily
      );

    this.add
      .text(
        this.scale.width / 2,
        554,
        `ENDLESS BEST ${(
          (endlessBest?.survivalMs ?? 0) /
          1000
        ).toFixed(1)}s   /   DAILY BEST ${String(
          dailyBest?.score ?? 0
        ).padStart(6, '0')}`,
        {
          fontFamily: 'monospace',
          fontSize: '11px',
          color: '#85869a'
        }
      )
      .setOrigin(0.5);

    createButton(this, {
      x: this.scale.width / 2,
      y: 616,
      width: 380,
      height: 46,
      label: 'QUICK START / CLASSIC 01',
      accent: COLOURS.cyan,
      onClick: () =>
        this.scene.start(
          SCENE_KEYS.game,
          {
            modeId: GAME_MODES.classic,
            levelId: 1
          }
        )
    });
  }
}
