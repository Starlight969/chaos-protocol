import Phaser from 'phaser';
import {
  COLOURS,
  SCENE_KEYS
} from '../config/constants.js';
import { ALL_MUTATIONS } from '../chaos/mutations/index.js';
import { ACHIEVEMENT_DEFINITIONS } from '../systems/AchievementManager.js';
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
import { AMBIENCE_TRACKS, playAmbience, playCue, SOUND_IDS } from '../systems/audioBridge.js';
import { applySceneAtmosphere } from '../ui/effects.js';

const gradeColours = Object.freeze({
  S: '#fbbf24',
  A: '#35f2a6',
  B: '#22d3ee',
  C: '#8b5cf6',
  D: '#85869a',
  F: '#ff416c'
});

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
      grade: data.grade ?? null,
      scoreBreakdown:
        data.scoreBreakdown ?? null,
      survivalMs:
        data.survivalMs ?? 0,
      targetDurationSeconds:
        data.targetDurationSeconds ??
        null,
      difficulty: data.difficulty ?? null,
      collisions:
        data.collisions ?? 0,
      mutationsSurvived:
        data.mutationsSurvived ?? 0,
      integrity: data.integrity ?? 0,
      endlessPhase:
        data.endlessPhase ?? 1,
      achievementResult:
        data.achievementResult ?? null,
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
    playAmbience(AMBIENCE_TRACKS.menu);

    const isClassic =
      this.result.modeId ===
      GAME_MODES.classic;

    const level = isClassic
      ? getClassicLevel(
          this.result.levelId
        )
      : null;

    const nextLevel = isClassic
      ? getNextClassicLevel(
          this.result.levelId
        )
      : null;

    this.createHeader(level);
    this.createGradeBadge();
    this.createAchievementStrip();
    this.createResultPanel(level);
    this.createScoreBars();
    this.createButtons(
      level,
      nextLevel
    );

    applySceneAtmosphere(this);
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
      headline =
        'ENDLESS RUN TERMINATED';
    }

    this.add
      .text(
        this.scale.width / 2,
        62,
        headline,
        {
          fontFamily: 'monospace',
          fontSize: '29px',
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
        98,
        subtitle,
        {
          fontFamily: 'monospace',
          fontSize: '12px',
          color: '#85869a'
        }
      )
      .setOrigin(0.5);

    if (this.result.newBest) {
      this.add
        .text(
          this.scale.width / 2,
          122,
          'NEW LOCAL BEST',
          {
            fontFamily: 'monospace',
            fontSize: '11px',
            fontStyle: 'bold',
            color: '#fbbf24',
            letterSpacing: 3
          }
        )
        .setOrigin(0.5);
    }
  }

  createGradeBadge() {
    const grade =
      this.result.grade ?? '-';

    const colour =
      gradeColours[grade] ?? '#85869a';

    this.add
      .circle(
        this.scale.width / 2,
        174,
        32,
        COLOURS.backgroundSecondary,
        0.96
      )
      .setStrokeStyle(
        3,
        Phaser.Display.Color.HexStringToColor(
          colour
        ).color,
        0.95
      );

    this.add
      .text(
        this.scale.width / 2,
        174,
        grade,
        {
          fontFamily: 'monospace',
          fontSize: '32px',
          fontStyle: 'bold',
          color: colour
        }
      )
      .setOrigin(0.5);

    this.add
      .text(
        this.scale.width / 2,
        212,
        'GRADE',
        {
          fontFamily: 'monospace',
          fontSize: '10px',
          color: '#85869a',
          letterSpacing: 3
        }
      )
      .setOrigin(0.5);
  }

  createAchievementStrip() {
    const achievementResult =
      this.result.achievementResult;

    if (!achievementResult) {
      return;
    }

    const newlyUnlocked = Array.isArray(
      achievementResult.newlyUnlocked
    )
      ? achievementResult.newlyUnlocked
      : [];

    const discovered =
      achievementResult
        .discoveredMutationCount ?? 0;

    const totalMutations =
      achievementResult
        .totalMutations ?? ALL_MUTATIONS.length;

    const unlockedCount =
      achievementResult
        .unlockedCount ?? 0;

    const totalAchievements =
      achievementResult
        .totalAchievements ?? ACHIEVEMENT_DEFINITIONS.length;

    this.add
      .text(
        this.scale.width / 2,
        238,
        `ACHIEVEMENTS ${unlockedCount}/${totalAchievements}   /   MUTATIONS DISCOVERED ${discovered}/${totalMutations}`,
        {
          fontFamily: 'monospace',
          fontSize: '11px',
          color: '#85869a',
          letterSpacing: 1
        }
      )
      .setOrigin(0.5);

    if (!newlyUnlocked.length) {
      return;
    }

    playCue(SOUND_IDS.achievement);

    const visibleBadges = newlyUnlocked.slice(0, 2);
    const overflowCount = Math.max(0, newlyUnlocked.length - visibleBadges.length);
    const lineCount = visibleBadges.length + (overflowCount > 0 ? 1 : 0);
    const bannerHeight = 28 + lineCount * 16;

    this.add
      .rectangle(
        this.scale.width / 2,
        254 + bannerHeight / 2,
        560,
        Math.min(bannerHeight, 76),
        COLOURS.backgroundSecondary,
        0.96
      )
      .setStrokeStyle(
        2,
        COLOURS.warning,
        0.9
      );

    this.add
      .text(
        this.scale.width / 2,
        266,
        'ACHIEVEMENT UNLOCKED',
        {
          fontFamily: 'monospace',
          fontSize: '10px',
          fontStyle: 'bold',
          color: '#fbbf24',
          letterSpacing: 3
        }
      )
      .setOrigin(0.5);

    visibleBadges.forEach(
      (achievement, index) => {
        this.add
          .text(
            this.scale.width / 2,
            284 + index * 16,
            `${achievement.name}  /  ${achievement.requirement}`,
            {
              fontFamily: 'monospace',
              fontSize: '10px',
              color: '#f5f5f7'
            }
          )
          .setOrigin(0.5);
      }
    );

    if (overflowCount > 0) {
      this.add
        .text(
          this.scale.width / 2,
          284 + visibleBadges.length * 16,
          `+${overflowCount} MORE IN ACHIEVEMENTS`,
          {
            fontFamily: 'monospace',
            fontSize: '9px',
            color: '#fbbf24'
          }
        )
        .setOrigin(0.5);
    }
  }

  createResultPanel(level) {
    this.add
      .rectangle(
        262,
        452,
        404,
        232,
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
              level?.difficulty ?? this.result.difficulty ?? 8
            ),
        '#f5f5f7'
      ]
    ];

    rows.forEach(
      ([label, value, colour], index) => {
        const y = 370 + index * 33;

        this.add
          .text(96, y, label, {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#85869a'
          })
          .setOrigin(0, 0.5);

        this.add
          .text(428, y, value, {
            fontFamily: 'monospace',
            fontSize: '16px',
            fontStyle: 'bold',
            color: colour
          })
          .setOrigin(1, 0.5);
      }
    );
  }

  createScoreBars() {
    const breakdown =
      this.result.scoreBreakdown;

    this.add
      .rectangle(
        698,
        452,
        404,
        232,
        COLOURS.backgroundSecondary,
        0.96
      )
      .setStrokeStyle(
        1,
        COLOURS.purple,
        0.72
      );

    this.add
      .text(
        512,
        352,
        'SCORE COMPOSITION',
        {
          fontFamily: 'monospace',
          fontSize: '11px',
          color: '#85869a',
          letterSpacing: 2
        }
      )
      .setOrigin(0, 0.5);

    if (!breakdown?.performance) {
      this.add
        .text(
          698,
          452,
          'BREAKDOWN UNAVAILABLE',
          {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#4c4d5c'
          }
        )
        .setOrigin(0.5);

      return;
    }

    const bars = [
      [
        'SURVIVAL',
        breakdown.performance.survival,
        '#22d3ee'
      ],
      [
        'ACCURACY',
        breakdown.performance.accuracy,
        '#35f2a6'
      ],
      [
        'OBSTACLES',
        breakdown.performance.obstacles,
        '#8b5cf6'
      ],
      [
        'ADAPTATION',
        breakdown.performance.adaptation,
        '#fbbf24'
      ]
    ];

    const trackX = 512;
    const trackWidth = 372;

    bars.forEach(
      ([label, ratio, colour], index) => {
        const y = 388 + index * 42;

        this.add
          .text(trackX, y - 13, label, {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#85869a'
          })
          .setOrigin(0, 0.5);

        this.add
          .text(
            trackX + trackWidth,
            y - 13,
            `${Math.round(
              ratio * 100
            )}%`,
            {
              fontFamily: 'monospace',
              fontSize: '11px',
              color: colour
            }
          )
          .setOrigin(1, 0.5);

        this.add
          .rectangle(
            trackX,
            y + 4,
            trackWidth,
            8,
            COLOURS.panel,
            1
          )
          .setOrigin(0, 0.5);

        this.add
          .rectangle(
            trackX,
            y + 4,
            Math.max(
              2,
              trackWidth *
                Phaser.Math.Clamp(
                  ratio,
                  0,
                  1
                )
            ),
            8,
            Phaser.Display.Color.HexStringToColor(
              colour
            ).color,
            1
          )
          .setOrigin(0, 0.5);
      }
    );
  }

  createButtons(level, nextLevel) {
    const y = 614;

    createButton(this, {
      x: 196,
      y,
      width: 168,
      height: 46,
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
      x: 385,
      y,
      width: 168,
      height: 46,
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

    createButton(this, {
      x: 574,
      y,
      width: 168,
      height: 46,
      label: 'ACHIEVEMENTS',
      accent: COLOURS.warning,
      onClick: () =>
        this.scene.start(
          SCENE_KEYS.achievements
        )
    });

    const hasNext =
      this.result.modeId ===
        GAME_MODES.classic &&
      this.result.completed &&
      Boolean(nextLevel);

    createButton(this, {
      x: 763,
      y,
      width: 168,
      height: 46,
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
          664,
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
