import Phaser from 'phaser';
import {
  COLOURS,
  SCENE_KEYS
} from '../config/constants.js';
import { ALL_MUTATIONS } from '../chaos/mutations/index.js';
import { CLASSIC_LEVELS } from '../levels/levelDefinitions.js';
import { GAME_MODES } from '../modes/GameModeConfig.js';
import {
  createButton,
  createGridBackground,
  createHeading,
  formatLevelId,
  formatScore
} from '../ui/uiFactory.js';
import { applySceneAtmosphere } from '../ui/effects.js';

export class LevelSelectScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.levelSelect);
    this.escapeKey = null;
  }

  create() {
    this.cameras.main.setBackgroundColor(
      COLOURS.background
    );

    createGridBackground(this, 0.3);

    const runtime =
      window.CHAOS_PROTOCOL?.runtime;

    createHeading(
      this,
      'CLASSIC PROTOCOL',
      'SELECT LEVEL',
      'Complete a level to unlock the next one. Records are stored in this browser.'
    );

    this.createProgressLine(runtime);
    this.createLevelGrid(runtime);

    createButton(this, {
      x: 820,
      y: 64,
      width: 200,
      height: 44,
      label: 'BACK TO MENU',
      accent: COLOURS.cyan,
      onClick: () => {
        this.scene.start(SCENE_KEYS.menu);
      }
    });

    applySceneAtmosphere(this);

    this.escapeKey =
      this.input.keyboard.addKey(
        Phaser.Input.Keyboard.KeyCodes.ESC
      );
  }

  update() {
    if (
      this.escapeKey &&
      Phaser.Input.Keyboard.JustDown(
        this.escapeKey
      )
    ) {
      this.scene.start(SCENE_KEYS.menu);
    }
  }

  createProgressLine(runtime) {
    const summary =
      runtime?.getProgressionSummary?.() ?? {
        completedCount: 0,
        totalLevels: 10,
        runs: 0,
        bestScore: 0,
        bestGrade: null
      };

    this.add
      .text(
        this.scale.width / 2,
        156,
        `CAMPAIGN ${summary.completedCount}/${summary.totalLevels} COMPLETE   /   RUNS ${summary.runs}   /   CAREER BEST ${formatScore(
          summary.bestScore
        )}   /   TOP GRADE ${
          summary.bestGrade ?? '-'
        }`,
        {
          fontFamily: 'monospace',
          fontSize: '11px',
          color: '#22d3ee',
          letterSpacing: 1
        }
      )
      .setOrigin(0.5);
  }

  createLevelGrid(runtime) {
    const columns = 5;
    const cardWidth = 160;
    const cardHeight = 192;
    const gapX = 14;
    const gapY = 14;

    const totalWidth =
      columns * cardWidth +
      (columns - 1) * gapX;

    const startX =
      (this.scale.width - totalWidth) / 2 +
      cardWidth / 2;

    const startY = 278;

    CLASSIC_LEVELS.forEach(
      (level, index) => {
        const column = index % columns;
        const row = Math.floor(index / columns);

        const x =
          startX +
          column * (cardWidth + gapX);

        const y =
          startY +
          row * (cardHeight + gapY);

        const unlocked = runtime
          ? runtime.isLevelUnlocked(level.id)
          : level.id === 1;

        const completed = runtime
          ? runtime.isLevelCompleted(level.id)
          : false;

        const record =
          runtime?.getLevelRecord?.(
            level.id
          ) ?? null;

        this.createLevelCard({
          level,
          x,
          y,
          cardWidth,
          cardHeight,
          unlocked,
          completed,
          record
        });
      }
    );
  }

  formatRecordLine(record) {
    if (
      !record ||
      record.attempts === 0
    ) {
      return 'NO RECORD YET';
    }

    return `BEST ${formatScore(
      record.bestScore
    )} / ${record.bestGrade ?? '-'} / ${(
      record.bestSurvivalMs / 1000
    ).toFixed(1)}s`;
  }

  formatAttemptLine(record) {
    if (
      !record ||
      record.attempts === 0
    ) {
      return '';
    }

    const collisions =
      record.fewestCollisions === null
        ? '-'
        : String(
            record.fewestCollisions
          );

    return `RUNS ${record.attempts} / CLEARS ${record.completions} / MIN HITS ${collisions}`;
  }

  createLevelCard({
    level,
    x,
    y,
    cardWidth,
    cardHeight,
    unlocked,
    completed,
    record
  }) {
    const accent =
      Phaser.Display.Color.HexStringToColor(
        level.accent
      ).color;

    const card = this.add
      .rectangle(
        x,
        y,
        cardWidth,
        cardHeight,
        COLOURS.backgroundSecondary,
        unlocked ? 0.96 : 0.52
      )
      .setStrokeStyle(
        1,
        unlocked ? accent : COLOURS.grid,
        unlocked ? 0.75 : 1
      );

    this.add
      .text(
        x,
        y - 74,
        formatLevelId(level.id),
        {
          fontFamily: 'monospace',
          fontSize: '26px',
          fontStyle: 'bold',
          color: unlocked
            ? '#f5f5f7'
            : '#4c4d5c'
        }
      )
      .setOrigin(0.5);

    this.add
      .text(x, y - 48, level.name, {
        fontFamily: 'monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: unlocked
          ? level.accent
          : '#4c4d5c',
        align: 'center',
        wordWrap: {
          width: cardWidth - 18
        }
      })
      .setOrigin(0.5);

    this.add
      .text(
        x,
        y - 12,
        unlocked
          ? level.description
          : 'LOCKED',
        {
          fontFamily: 'Arial',
          fontSize: '10px',
          color: unlocked
            ? '#85869a'
            : '#4c4d5c',
          align: 'center',
          wordWrap: {
            width: cardWidth - 20
          }
        }
      )
      .setOrigin(0.5);

    const poolSize =
      level.mutationPool?.length ?? ALL_MUTATIONS.length;

    this.add
      .text(
        x,
        y + 30,
        unlocked
          ? `${level.durationSeconds}s / ${poolSize} MUTATIONS / STACK ${level.maxActiveMutations}`
          : `COMPLETE LEVEL ${formatLevelId(
              level.id - 1
            )}`,
        {
          fontFamily: 'monospace',
          fontSize: '8px',
          color: unlocked
            ? '#85869a'
            : '#4c4d5c',
          align: 'center',
          wordWrap: {
            width: cardWidth - 14
          }
        }
      )
      .setOrigin(0.5);

    if (unlocked) {
      this.add
        .text(
          x,
          y + 52,
          this.formatRecordLine(record),
          {
            fontFamily: 'monospace',
            fontSize: '8px',
            fontStyle: 'bold',
            align: 'center',
            wordWrap: {
              width: cardWidth - 12
            },
            color:
              record &&
              record.attempts > 0
                ? '#fbbf24'
                : '#4c4d5c'
          }
        )
        .setOrigin(0.5);

      const attemptLine =
        this.formatAttemptLine(record);

      if (attemptLine) {
        this.add
          .text(
            x,
            y + 68,
            attemptLine,
            {
              fontFamily: 'monospace',
              fontSize: '7px',
              align: 'center',
              wordWrap: {
                width: cardWidth - 12
              },
              color: '#85869a'
            }
          )
          .setOrigin(0.5);
      }
    }

    const statusText = this.add
      .text(
        x,
        y + 84,
        completed
          ? 'COMPLETE'
          : unlocked
            ? 'INITIATE'
            : 'LOCKED',
        {
          fontFamily: 'monospace',
          fontSize: '10px',
          fontStyle: 'bold',
          color: completed
            ? '#22d3ee'
            : unlocked
              ? '#f5f5f7'
              : '#4c4d5c'
        }
      )
      .setOrigin(0.5);

    if (!unlocked) {
      return;
    }

    card.setInteractive({
      useHandCursor: true
    });

    card.on('pointerover', () => {
      card.setFillStyle(COLOURS.panel, 1);

      card.setStrokeStyle(
        2,
        COLOURS.cyan,
        1
      );

      statusText.setColor('#22d3ee');
    });

    card.on('pointerout', () => {
      card.setFillStyle(
        COLOURS.backgroundSecondary,
        0.96
      );

      card.setStrokeStyle(
        1,
        accent,
        0.75
      );

      statusText.setColor(
        completed
          ? '#22d3ee'
          : '#f5f5f7'
      );
    });

    card.on('pointerdown', () => {
      this.scene.start(SCENE_KEYS.game, {
        modeId: GAME_MODES.classic,
        levelId: level.id
      });
    });
  }
}
