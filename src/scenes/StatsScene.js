import Phaser from 'phaser';
import {
  COLOURS,
  SCENE_KEYS
} from '../config/constants.js';
import { ALL_MUTATIONS } from '../chaos/mutations/index.js';
import { ACHIEVEMENT_DEFINITIONS } from '../systems/AchievementManager.js';
import {
  CLASSIC_LEVELS
} from '../levels/levelDefinitions.js';
import {
  GAME_MODES,
  getGameModeConfig
} from '../modes/GameModeConfig.js';
import {
  bindClickRipple,
  createButton,
  createCursorHalo,
  createGridBackground,
  createHeading,
  createSceneFadeIn,
  createSweepAccent,
  formatLevelId,
  formatScore
} from '../ui/uiFactory.js';
import { playCue, SOUND_IDS } from '../systems/audioBridge.js';
import { applySceneAtmosphere } from '../ui/effects.js';

const gradeColours = Object.freeze({
  S: '#fbbf24',
  A: '#35f2a6',
  B: '#22d3ee',
  C: '#8b5cf6',
  D: '#85869a',
  F: '#ff416c'
});

function formatSeconds(ms) {
  return `${(Math.max(0, ms) / 1000).toFixed(
    1
  )}s`;
}

function formatClock(ms) {
  const totalSeconds = Math.floor(
    Math.max(0, ms) / 1000
  );

  const minutes = Math.floor(
    totalSeconds / 60
  );

  const seconds = totalSeconds % 60;

  return `${String(minutes).padStart(
    2,
    '0'
  )}:${String(seconds).padStart(2, '0')}`;
}

export class StatsScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.stats);
    this.escapeKey = null;
  }

  create() {
    this.cameras.main.setBackgroundColor(
      COLOURS.background
    );
    createSceneFadeIn(this, 180);

    createGridBackground(this, 0.28);

    const runtime =
      window.CHAOS_PROTOCOL?.runtime;

    createHeading(
      this,
      'PROFILE',
      'STATISTICS',
      'Every run counts toward your career. Records are stored in this browser.'
    );

    this.createCareerPanel(runtime);
    this.createModePanel(runtime);
    this.createLevelTable(runtime);
    this.createNavigation();

    createCursorHalo(this);
    bindClickRipple(this, COLOURS.cyan);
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

  createCareerPanel(runtime) {
    const totals =
      runtime?.getCareerTotals?.() ?? {
        runs: 0,
        completions: 0,
        totalSurvivalMs: 0,
        totalCollisions: 0,
        totalMutationsSurvived: 0,
        totalObstaclesAvoided: 0,
        bestScore: 0,
        bestGrade: null
      };

    const achievements =
      runtime?.getAchievementSummary?.() ?? {
        unlockedCount: 0,
        totalAchievements: ACHIEVEMENT_DEFINITIONS.length,
        discoveredMutationCount: 0,
        totalMutations: ALL_MUTATIONS.length
      };

    const completionRate =
      totals.runs > 0
        ? Math.round(
            (totals.completions /
              totals.runs) *
              100
          )
        : 0;

    const discoveryRate =
      achievements.totalMutations > 0
        ? Math.round(
            (achievements.discoveredMutationCount /
              achievements.totalMutations) *
              100
          )
        : 0;

    const averageSurvival =
      totals.runs > 0
        ? totals.totalSurvivalMs /
          totals.runs
        : 0;

    this.add
      .rectangle(
        262,
        250,
        404,
        214,
        COLOURS.backgroundSecondary,
        0.96
      )
      .setStrokeStyle(
        1,
        COLOURS.cyan,
        0.72
      );

    this.add
      .text(78, 160, 'CAREER', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#22d3ee',
        letterSpacing: 2
      })
      .setOrigin(0, 0.5);

    const rows = [
      [
        'TOTAL RUNS',
        String(totals.runs),
        '#f5f5f7'
      ],
      [
        'COMPLETION RATE',
        `${completionRate}%  (${totals.completions}/${totals.runs})`,
        '#35f2a6'
      ],
      [
        'TIME SURVIVED',
        formatClock(
          totals.totalSurvivalMs
        ),
        '#22d3ee'
      ],
      [
        'AVERAGE RUN',
        formatSeconds(averageSurvival),
        '#f5f5f7'
      ],
      [
        'MUTATIONS SURVIVED',
        String(
          totals.totalMutationsSurvived
        ),
        '#fbbf24'
      ],
      [
        'NEAR MISSES',
        String(
          totals.totalObstaclesAvoided
        ),
        '#8b5cf6'
      ],
      [
        'COLLISIONS',
        String(totals.totalCollisions),
        '#ff416c'
      ],
      [
        'CAREER BEST',
        `${formatScore(
          totals.bestScore
        )}  ${totals.bestGrade ?? ''}`.trim(),
        gradeColours[
          totals.bestGrade
        ] ?? '#f5f5f7'
      ],
      [
        'DISCOVERY RATE',
        `${discoveryRate}%  (${achievements.discoveredMutationCount}/${achievements.totalMutations})`,
        '#fbbf24'
      ]
    ];

    rows.forEach(
      ([label, value, colour], index) => {
        const y = 186 + index * 19;

        this.add
          .text(78, y, label, {
            fontFamily: 'monospace',
            fontSize: '10px',
            color: '#85869a'
          })
          .setOrigin(0, 0.5);

        this.add
          .text(446, y, value, {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: colour
          })
          .setOrigin(1, 0.5);
      }
    );
  }

  createModePanel(runtime) {
    this.add
      .rectangle(
        698,
        250,
        404,
        214,
        COLOURS.backgroundSecondary,
        0.96
      )
      .setStrokeStyle(
        1,
        COLOURS.purple,
        0.72
      );

    this.add
      .text(514, 160, 'MODE BESTS', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#8b5cf6',
        letterSpacing: 2
      })
      .setOrigin(0, 0.5);

    const modeIds = [
      GAME_MODES.classic,
      GAME_MODES.endless,
      GAME_MODES.custom,
      GAME_MODES.daily
    ];

    modeIds.forEach((modeId, index) => {
      const mode = getGameModeConfig(
        modeId
      );

      const best =
        runtime?.getModeBest?.(modeId) ?? {
          score: 0,
          survivalMs: 0,
          completed: false
        };

      const y = 190 + index * 44;

      this.add
        .text(514, y - 10, mode.name, {
          fontFamily: 'monospace',
          fontSize: '12px',
          fontStyle: 'bold',
          color: '#f5f5f7'
        })
        .setOrigin(0, 0.5);

      this.add
        .text(
          882,
          y - 10,
          best.completed
            ? 'CLEARED'
            : best.score > 0
              ? 'ATTEMPTED'
              : 'UNPLAYED',
          {
            fontFamily: 'monospace',
            fontSize: '9px',
            color: best.completed
              ? '#35f2a6'
              : best.score > 0
                ? '#fbbf24'
                : '#4c4d5c'
          }
        )
        .setOrigin(1, 0.5);

      this.add
        .text(
          514,
          y + 8,
          `BEST ${formatScore(
            best.score
          )}   /   LONGEST ${formatSeconds(
            best.survivalMs
          )}`,
          {
            fontFamily: 'monospace',
            fontSize: '10px',
            color: '#85869a'
          }
        )
        .setOrigin(0, 0.5);
    });
  }

  createLevelTable(runtime) {
    const records =
      runtime?.getLevelRecords?.() ?? {};

    this.add
      .rectangle(
        480,
        486,
        840,
        238,
        COLOURS.backgroundSecondary,
        0.96
      )
      .setStrokeStyle(
        1,
        COLOURS.warning,
        0.72
      );
    createSweepAccent(this, 480, 368, 836, COLOURS.warning);

    this.add
      .text(78, 378, 'CLASSIC LEVEL RECORDS', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#fbbf24',
        letterSpacing: 2
      })
      .setOrigin(0, 0.5);

    const columns = [
      ['LVL', 78, 0],
      ['NAME', 118, 0],
      ['RUNS', 338, 1],
      ['CLEARS', 408, 1],
      ['BEST', 500, 1],
      ['GRADE', 556, 1],
      ['TIME', 626, 1],
      ['ACC', 690, 1],
      ['HITS', 748, 1],
      ['STATUS', 882, 1]
    ];

    columns.forEach(([label, x, origin]) => {
      this.add
        .text(x, 398, label, {
          fontFamily: 'monospace',
          fontSize: '9px',
          color: '#85869a',
          letterSpacing: 1
        })
        .setOrigin(origin, 0.5);
    });

    CLASSIC_LEVELS.forEach(
      (level, index) => {
        const record =
          records[level.id] ?? {
            attempts: 0,
            completions: 0,
            bestScore: 0,
            bestGrade: null,
            bestSurvivalMs: 0,
            bestAccuracy: 0,
            fewestCollisions: null
          };

        const y = 418 + index * 19;

        const unlocked =
          runtime?.isLevelUnlocked?.(
            level.id
          ) ?? level.id === 1;

        const completed =
          runtime?.isLevelCompleted?.(
            level.id
          ) ?? false;

        const played =
          record.attempts > 0;

        const baseColour = unlocked
          ? '#f5f5f7'
          : '#4c4d5c';

        const mutedColour = unlocked
          ? '#85869a'
          : '#4c4d5c';

        const rowBg = this.add
          .rectangle(
            480,
            y,
            820,
            18,
            COLOURS.panel,
            index % 2 === 0 ? 0.5 : 0.01
          )
          .setOrigin(0.5);

        if (unlocked) {
          rowBg.setInteractive({ useHandCursor: true });
          rowBg.on('pointerover', () => {
            rowBg.setFillStyle(COLOURS.panel, 0.95);
            rowBg.setStrokeStyle(1, COLOURS.cyan, 0.55);
            playCue(SOUND_IDS.uiMove);
          });
          rowBg.on('pointerout', () => {
            rowBg.setFillStyle(COLOURS.panel, index % 2 === 0 ? 0.5 : 0.01);
            rowBg.setStrokeStyle(0, COLOURS.cyan, 0);
          });
          rowBg.on('pointerdown', () => {
            playCue(SOUND_IDS.uiSelect);
            this.scene.start(SCENE_KEYS.game, {
              modeId: GAME_MODES.classic,
              levelId: level.id
            });
          });
        }

        const cells = [
          [
            formatLevelId(level.id),
            78,
            0,
            unlocked
              ? level.accent
              : '#4c4d5c'
          ],
          [level.name, 118, 0, baseColour],
          [
            played
              ? String(record.attempts)
              : '-',
            338,
            1,
            mutedColour
          ],
          [
            played
              ? String(record.completions)
              : '-',
            408,
            1,
            mutedColour
          ],
          [
            played
              ? formatScore(
                  record.bestScore
                )
              : '-',
            500,
            1,
            baseColour
          ],
          [
            record.bestGrade ?? '-',
            556,
            1,
            gradeColours[
              record.bestGrade
            ] ?? mutedColour
          ],
          [
            played
              ? formatSeconds(
                  record.bestSurvivalMs
                )
              : '-',
            626,
            1,
            mutedColour
          ],
          [
            played
              ? `${Math.round(
                  record.bestAccuracy * 100
                )}%`
              : '-',
            690,
            1,
            mutedColour
          ],
          [
            record.fewestCollisions ===
            null
              ? '-'
              : String(
                  record.fewestCollisions
                ),
            748,
            1,
            mutedColour
          ],
          [
            completed
              ? 'COMPLETE'
              : unlocked
                ? 'OPEN'
                : 'LOCKED',
            882,
            1,
            completed
              ? '#22d3ee'
              : unlocked
                ? '#fbbf24'
                : '#4c4d5c'
          ]
        ];

        cells.forEach(
          ([value, x, origin, colour]) => {
            this.add
              .text(x, y, value, {
                fontFamily: 'monospace',
                fontSize: '10px',
                color: colour
              })
              .setOrigin(origin, 0.5);
          }
        );
      }
    );
  }

  createNavigation() {
    createButton(this, {
      x: 820,
      y: 64,
      width: 200,
      height: 44,
      label: 'BACK TO MENU',
      accent: COLOURS.cyan,
      onClick: () =>
        this.scene.start(SCENE_KEYS.menu)
    });

    createButton(this, {
      x: 262,
      y: 650,
      width: 404,
      height: 44,
      label: 'ACHIEVEMENTS / COLLECTION',
      accent: COLOURS.warning,
      onClick: () =>
        this.scene.start(
          SCENE_KEYS.achievements
        )
    });

    createButton(this, {
      x: 698,
      y: 650,
      width: 404,
      height: 44,
      label: 'SELECT LEVEL',
      accent: COLOURS.purple,
      onClick: () =>
        this.scene.start(
          SCENE_KEYS.levelSelect
        )
    });
  }
}
