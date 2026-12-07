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
      modeName:
        data.modeName ?? mode.name,
      levelId: data.levelId ?? 0,
      levelName:
        data.levelName ?? mode.name,
      completed:
        Boolean(data.completed),
      score: data.score ?? 0,
      survivalMs:
        data.survivalMs ?? 0,
      targetDurationSeconds:
        data.targetDurationSeconds ??
        null,
      bonus: data.bonus ?? 0,
      collisions:
        data.collisions ?? 0,
      mutationsSurvived:
        data.mutationsSurvived ?? 0,
      integrity: data.integrity ?? 0,
      endlessPhase:
        data.endlessPhase ?? 1,
      restartData:
        data.restartData ?? {
          modeId: mode.id
        },
      newBest:
        Boolean(data.newBest)
    };
  }

  create() {
    this.cameras.main.setBackgroundColor(
      COLOURS.background
    );

    createGridBackground(this, 0.3);

    const isClassic =
      this.result.modeId ===
      GAME_MODES.classic;

    const level = isClassic
      ? getClassicLevel(
          this.result.levelId
        )
      : null;

    const nextLevel =
      isClassic
        ? getNextClassicLevel(
            this.result.levelId
          )
        : null;

    this.createHeader(level);
    this.createResultPanel(level);
    this.createButtons(
      level,
      nextLevel
    );
  }

  createHeader(level) {
    let headline =
      this.result.completed
        ? 'PROTOCOL COMPLETE'
        : 'PROTOCOL FAILED';

    if (
      this.result.modeId ===
      GAME_MODES.endless
    ) {
      headline = 'ENDLESS RUN TERMINATED';
    }

    this.add
      .text(
        this.scale.width / 2,
        76,
        headline,
        {
          fontFamily: 'monospace',
          fontSize: '31px',
          fontStyle: 'bold',
          color:
            this.result.completed
              ? '#22d3ee'
              : '#ff416c',
          letterSpacing: 2
        }
      )
      .setOrigin(0.5);

    const subtitle = level
      ? `${this.result.modeName} / LEVEL ${formatLevelId(
          level.id
        )} / ${level.name}`
      : `${this.result.modeName} / ${this.result.levelName}`;

    this.add
      .text(
        this.scale.width / 2,
        118,
        subtitle,
        {
          fontFamily: 'monospace',
          fontSize: '13px',
          color: '#85869a'
        }
      )
      .setOrigin(0.5);

    if (this.result.newBest) {
      this.add
        .text(
          this.scale.width / 2,
          148,
          'NEW LOCAL BEST',
          {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#fbbf24',
            letterSpacing: 3
          }
        )
        .setOrigin(0.5);
    }
  }

  createResultPanel(level) {
    this.add
      .rectangle(
        this.scale.width / 2,
        330,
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
        this.result.modeId ===
        GAME_MODES.endless
          ? 'FINAL PHASE'
          : 'DIFFICULTY',
        this.result.modeId ===
        GAME_MODES.endless
          ? String(
              this.result.endlessPhase
            )
          : String(
              level?.difficulty ?? 8
            ),
        '#f5f5f7'
      ]
    ];

    rows.forEach(
      ([label, value, colour], index) => {
        const y = 208 + index * 38;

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
  }

  createButtons(level, nextLevel) {
    const y = 570;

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
          this.result.restartData
        )
    });

    const middleLabel =
      this.result.modeId ===
      GAME_MODES.custom
        ? 'CUSTOM SETUP'
        : this.result.modeId ===
          GAME_MODES.classic
          ? 'LEVELS'
          : 'MAIN MENU';

    createButton(this, {
      x: 480,
      y,
      width: 180,
      height: 48,
      label: middleLabel,
      accent: COLOURS.purple,
      onClick: () => {
        if (
          this.result.modeId ===
          GAME_MODES.custom
        ) {
          this.scene.start(
            SCENE_KEYS.customChaos
          );
          return;
        }

        if (
          this.result.modeId ===
          GAME_MODES.classic
        ) {
          this.scene.start(
            SCENE_KEYS.levelSelect
          );
          return;
        }

        this.scene.start(
          SCENE_KEYS.menu
        );
      }
    });

    const hasNext =
      this.result.modeId ===
        GAME_MODES.classic &&
      this.result.completed &&
      Boolean(nextLevel);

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
              modeId:
                GAME_MODES.classic,
              levelId: nextLevel.id
            }
          );
          return;
        }

        this.scene.start(
          SCENE_KEYS.menu
        );
      }
    });

    if (hasNext) {
      this.add
        .text(
          this.scale.width / 2,
          622,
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
