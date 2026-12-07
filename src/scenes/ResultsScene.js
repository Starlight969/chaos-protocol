import Phaser from 'phaser';
import { COLOURS, SCENE_KEYS } from '../config/constants.js';
import {
  getClassicLevel,
  getNextClassicLevel
} from '../levels/levelDefinitions.js';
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
    this.result = {
      levelId: data.levelId ?? 1,
      completed: Boolean(data.completed),
      score: data.score ?? 0,
      survivalMs: data.survivalMs ?? 0,
      bonus: data.bonus ?? 0
    };
  }

  create() {
    this.cameras.main.setBackgroundColor(COLOURS.background);

    createGridBackground(this, 0.3);

    const level = getClassicLevel(
      this.result.levelId
    );

    const nextLevel = getNextClassicLevel(
      this.result.levelId
    );

    this.createHeader(level);
    this.createResultPanel(level);
    this.createButtons(level, nextLevel);
  }

  createHeader(level) {
    this.add
      .text(
        this.scale.width / 2,
        92,
        this.result.completed
          ? 'PROTOCOL COMPLETE'
          : 'PROTOCOL ENDED',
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
        134,
        `LEVEL ${formatLevelId(level.id)} / ${level.name}`,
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
        320,
        560,
        230,
        COLOURS.backgroundSecondary,
        0.96
      )
      .setStrokeStyle(1, COLOURS.purple, 0.72);

    const rows = [
      [
        'FINAL SCORE',
        formatScore(this.result.score),
        '#22d3ee'
      ],
      [
        'SURVIVAL TIME',
        `${(this.result.survivalMs / 1000).toFixed(1)}s`,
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
        'DIFFICULTY',
        String(level.difficulty),
        '#f5f5f7'
      ]
    ];

    rows.forEach(
      ([label, value, colour], index) => {
        const y = 246 + index * 42;

        this.add
          .text(240, y, label, {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#85869a'
          })
          .setOrigin(0, 0.5);

        this.add
          .text(720, y, value, {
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
        462,
        'Scoring is provisional. Full scoring and records arrive in Milestone 7.',
        {
          fontFamily: 'Arial',
          fontSize: '12px',
          color: '#85869a'
        }
      )
      .setOrigin(0.5);
  }

  createButtons(level, nextLevel) {
    const y = 548;

    createButton(this, {
      x: 268,
      y,
      width: 180,
      height: 48,
      label: 'RETRY',
      accent: COLOURS.cyan,
      onClick: () => {
        this.scene.start(SCENE_KEYS.game, {
          levelId: level.id
        });
      }
    });

    createButton(this, {
      x: 480,
      y,
      width: 180,
      height: 48,
      label: 'LEVELS',
      accent: COLOURS.purple,
      onClick: () => {
        this.scene.start(SCENE_KEYS.levelSelect);
      }
    });

    const hasNext =
      this.result.completed &&
      nextLevel;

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
          this.scene.start(SCENE_KEYS.game, {
            levelId: nextLevel.id
          });

          return;
        }

        this.scene.start(SCENE_KEYS.menu);
      }
    });

    if (hasNext) {
      this.add
        .text(
          this.scale.width / 2,
          600,
          `LEVEL ${formatLevelId(nextLevel.id)} UNLOCKED / ${nextLevel.name}`,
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
