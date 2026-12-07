import Phaser from 'phaser';
import {
  COLOURS,
  SCENE_KEYS
} from '../config/constants.js';
import {
  getClassicLevel,
  getNextClassicLevel
} from '../levels/levelDefinitions.js';
import {
  GAME_MODES,
  getGameModeConfig
} from '../modes/GameModeConfig.js';
import {
  createButton,
  createGridBackground,
  formatLevelId,
  formatScore
} from '../ui/uiFactory.js';

export class ResultsScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.results);
    this.result = null;
  }

  init(data = {}) {
    const mode = getGameModeConfig(
      data.modeId ?? GAME_MODES.classic
    );

    this.result = {
      modeId: mode.id,
      modeName: data.modeName ?? mode.name,
      levelId: data.levelId ?? 1,
      completed: Boolean(data.completed),
      score: data.score ?? 0,
      survivalMs: data.survivalMs ?? 0,
      targetDurationSeconds:
        data.targetDurationSeconds ?? 0,
      bonus: data.bonus ?? 0,
      collisions: data.collisions ?? 0,
      mutationsSurvived:
        data.mutationsSurvived ?? 0,
      integrity: data.integrity ?? 0
    };
  }

  create() {
    this.cameras.main.setBackgroundColor(
      COLOURS.background
    );

    createGridBackground(this, 0.3);

    const level = getClassicLevel(
      this.result.levelId
    );

    const nextLevel =
      this.result.modeId ===
      GAME_MODES.classic
        ? getNextClassicLevel(
            this.result.levelId
          )
        : null;

    this.createHeader(level);
    this.createResultPanel(level);
    this.createButtons(level, nextLevel);
  }

  createHeader(level) {
    this.add
      .text(
        this.scale.width / 2,
        82,
        this.result.completed
          ? 'PROTOCOL COMPLETE'
          : 'PROTOCOL FAILED',
        {
          fontFamily: 'monospace',
          fontSize: '32px',
          fontStyle: 'bold',
          color: this.result.completed
            ? '#22d3ee'
            : '#ff416c',
          letterSpacing: 2
        }
      )
      .setOrigin(0.5);

    this.add
      .text(
        this.scale.width / 2,
        124,
        `${this.result.modeName} / LEVEL ${formatLevelId(
          level.id
        )} / ${level.name}`,
        {
          fontFamily: 'monospace',
          fontSize: '13px',
          color: '#85869a'
        }
      )
      .setOrigin(0.5);
  }

  createResultPanel(level) {
    this.add
      .rectangle(
        this.scale.width / 2,
        326,
        600,
        310,
        COLOURS.backgroundSecondary,
        0.96
      )
      .setStrokeStyle(
        1,
        this.result.completed
          ? COLOURS.cyan
          : COLOURS.danger,
        0.72
      );

    const rows = [
      [
        'FINAL SCORE',
        formatScore(this.result.score),
        '#22d3ee'
      ],
      [
        'SURVIVAL TIME',
        `${(
          this.result.survivalMs / 1000
        ).toFixed(1)}s`,
        '#f5f5f7'
      ],
      [
        'COMPLETION BONUS',
        this.result.bonus > 0
          ? `+${this.result.bonus}`
          : '0',
        '#8b5cf6'
      ],
      [
        'MUTATIONS SURVIVED',
        String(
          this.result.mutationsSurvived
        ),
        '#fbbf24'
      ],
      [
        'COLLISIONS',
        String(this.result.collisions),
        '#ff416c'
      ],
      [
        'INTEGRITY LEFT',
        String(this.result.integrity),
        '#f5f5f7'
      ],
      [
        'DIFFICULTY',
        String(level.difficulty),
        '#f5f5f7'
      ]
    ];

    rows.forEach(
      ([label, value, colour], index) => {
        const y = 204 + index * 38;

        this.add
          .text(220, y, label, {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#85869a'
          })
          .setOrigin(0, 0.5);

        this.add
          .text(740, y, value, {
            fontFamily: 'monospace',
            fontSize: '17px',
            fontStyle: 'bold',
            color: colour
          })
          .setOrigin(1, 0.5);
      }
    );

    this.add
      .text(
        this.scale.width / 2,
        506,
        this.result.completed
          ? 'The next Classic level is unlocked for this browser session.'
          : 'Zero integrity ends the protocol. Retry and survive the full timer.',
        {
          fontFamily: 'Arial',
          fontSize: '12px',
          color: '#85869a'
        }
      )
      .setOrigin(0.5);
  }

  createButtons(level, nextLevel) {
    const y = 576;

    createButton(this, {
      x: 268,
      y,
      width: 180,
      height: 48,
      label: 'RETRY',
      accent: COLOURS.cyan,
      onClick: () =>
        this.scene.start(
          SCENE_KEYS.game,
          {
            modeId: this.result.modeId,
            levelId: level.id
          }
        )
    });

    createButton(this, {
      x: 480,
      y,
      width: 180,
      height: 48,
      label: 'LEVELS',
      accent: COLOURS.purple,
      onClick: () =>
        this.scene.start(
          SCENE_KEYS.levelSelect
        )
    });

    const hasNext = Boolean(
      this.result.completed &&
      nextLevel
    );

    createButton(this, {
      x: 692,
      y,
      width: 180,
      height: 48,
      label: hasNext
        ? 'NEXT LEVEL'
        : 'MAIN MENU',
      accent: COLOURS.danger,
      onClick: () => {
        if (hasNext) {
          this.scene.start(
            SCENE_KEYS.game,
            {
              modeId: GAME_MODES.classic,
              levelId: nextLevel.id
            }
          );
          return;
        }

        this.scene.start(SCENE_KEYS.menu);
      }
    });

    if (hasNext) {
      this.add
        .text(
          this.scale.width / 2,
          628,
          `LEVEL ${formatLevelId(
            nextLevel.id
          )} UNLOCKED / ${nextLevel.name}`,
          {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#22d3ee'
          }
        )
        .setOrigin(0.5);
    }
  }
}
