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
  animateCounter,
  animateEntrance,
  bindClickRipple,
  createAnimatedBar,
  createButton,
  createCursorHalo,
  createGridBackground,
  createSceneFadeIn,
  formatLevelId,
  formatScore,
  pulseButton
} from '../ui/uiFactory.js';
import { AMBIENCE_TRACKS, playAmbience, playCue, SOUND_IDS } from '../systems/audioBridge.js';
import {
  applySceneAtmosphere,
  createBurstParticles,
  prefersReducedMotion
} from '../ui/effects.js';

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
    createSceneFadeIn(this, 200);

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

    createCursorHalo(this);
    bindClickRipple(this, this.result.completed ? COLOURS.cyan : COLOURS.danger);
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

    const headlineText = this.add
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

    const subtitleText = this.add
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

    const items = [headlineText, subtitleText];

    if (this.result.newBest) {
      const bestText = this.add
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
      items.push(bestText);
      if (!prefersReducedMotion() && this.tweens) {
        this.tweens.add({
          targets: bestText,
          alpha: { from: 0.55, to: 1 },
          duration: 750,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut'
        });
      }
    }

    animateEntrance(this, items, { offsetY: -10, duration: 280, stagger: 45 });
  }

  createGradeBadge() {
    const grade =
      this.result.grade ?? '-';

    const colour =
      gradeColours[grade] ?? '#85869a';
    const colourInt = Phaser.Display.Color.HexStringToColor(colour).color;

    const ring = this.add
      .circle(
        this.scale.width / 2,
        174,
        32,
        COLOURS.backgroundSecondary,
        0.96
      )
      .setStrokeStyle(3, colourInt, 0.95);

    const outerOrbit = this.add
      .rectangle(this.scale.width / 2, 174, 58, 58, colourInt, 0)
      .setStrokeStyle(1.5, colourInt, 0.48)
      .setAngle(45);

    const outerPulse = this.add
      .circle(this.scale.width / 2, 174, 38, colourInt, 0)
      .setStrokeStyle(2, colourInt, 0.55);

    const letter = this.add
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

    if (!prefersReducedMotion() && this.tweens) {
      ring.setScale(0.3);
      letter.setScale(0.3);
      outerPulse.setScale(0.6).setAlpha(0);
      this.tweens.add({
        targets: [ring, letter],
        scale: 1,
        duration: 440,
        delay: 80,
        ease: 'Back.easeOut'
      });
      this.tweens.add({
        targets: outerOrbit,
        angle: 405,
        duration: 12000,
        repeat: -1,
        ease: 'Linear'
      });
      this.tweens.add({
        targets: outerPulse,
        scale: { from: 0.9, to: 1.55 },
        alpha: { from: 0.72, to: 0 },
        duration: 1450,
        delay: 260,
        repeat: -1,
        ease: 'Sine.easeOut'
      });
      if (this.result.completed) {
        createBurstParticles(this, this.scale.width / 2, 174, colourInt, 20);
        this.time?.delayedCall?.(260, () => {
          createBurstParticles(this, this.scale.width / 2 - 140, 120, COLOURS.cyan, 14);
          createBurstParticles(this, this.scale.width / 2 + 140, 120, COLOURS.purple, 14);
        });
      }
    }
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
    const panelItems = [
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
        )
    ];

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

        panelItems.push(this.add
          .text(96, y, label, {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#85869a'
          })
          .setOrigin(0, 0.5));

        const valueText = this.add
          .text(428, y, value, {
            fontFamily: 'monospace',
            fontSize: '16px',
            fontStyle: 'bold',
            color: colour
          })
          .setOrigin(1, 0.5);
        panelItems.push(valueText);

        if (index === 0) {
          animateCounter(this, valueText, this.result.score, {
            duration: 720,
            delay: 140,
            format: (v) => formatScore(v)
          });
        }
      }
    );

    animateEntrance(this, [panelItems], { offsetX: -12, offsetY: 0, duration: 280, delay: 110 });
  }

  createScoreBars() {
    const breakdown =
      this.result.scoreBreakdown;

    const panelBg = this.add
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

    const heading = this.add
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

    animateEntrance(this, [[panelBg, heading]], { offsetX: 12, offsetY: 0, duration: 280, delay: 140 });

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
        const clampedRatio = Phaser.Math.Clamp(ratio, 0, 1);

        this.add
          .text(trackX, y - 13, label, {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#85869a'
          })
          .setOrigin(0, 0.5);

        const pctText = this.add
          .text(
            trackX + trackWidth,
            y - 13,
            `${Math.round(clampedRatio * 100)}%`,
            {
              fontFamily: 'monospace',
              fontSize: '11px',
              color: colour
            }
          )
          .setOrigin(1, 0.5);

        animateCounter(this, pctText, Math.round(clampedRatio * 100), {
          duration: 560,
          delay: 180 + index * 70,
          format: (v) => `${Math.round(v)}%`
        });

        createAnimatedBar(this, {
          x: trackX,
          y: y + 4,
          width: trackWidth,
          height: 8,
          ratio: clampedRatio,
          fillColour: Phaser.Display.Color.HexStringToColor(colour).color,
          trackColour: COLOURS.panel,
          delay: 180 + index * 70,
          duration: 580
        });
      }
    );
  }

  createButtons(level, nextLevel) {
    const y = 614;

    const retryBtn = createButton(this, {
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

    const midBtn = createButton(this, {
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

    const achBtn = createButton(this, {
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

    const endBtn = createButton(this, {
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

    animateEntrance(this, [retryBtn, midBtn, achBtn, endBtn], {
      offsetY: 14,
      duration: 240,
      stagger: 40,
      delay: 200
    });

    if (!prefersReducedMotion() && this.time?.delayedCall) {
      this.time.delayedCall(540, () => {
        pulseButton(this, hasNext ? endBtn : retryBtn, COLOURS.cyan);
      });
    }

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
