import Phaser from 'phaser';
import {
  COLOURS,
  SCENE_KEYS
} from '../config/constants.js';
import { ALL_MUTATIONS } from '../chaos/mutations/index.js';
import { CLASSIC_LEVELS } from '../levels/levelDefinitions.js';
import { GAME_MODES } from '../modes/GameModeConfig.js';
import {
  animateEntrance,
  bindClickRipple,
  createAnimatedBar,
  createButton,
  createCursorHalo,
  createGridBackground,
  createHeading,
  createSceneFadeIn,
  formatLevelId,
  formatScore
} from '../ui/uiFactory.js';
import { playCue, SOUND_IDS } from '../systems/audioBridge.js';
import { applySceneAtmosphere, createBurstParticles, prefersReducedMotion } from '../ui/effects.js';

export class LevelSelectScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.levelSelect);
    this.escapeKey = null;
  }

  create() {
    this.cameras.main.setBackgroundColor(
      COLOURS.background
    );
    createSceneFadeIn(this, 180);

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
        150,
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

    createAnimatedBar(this, {
      x: 112,
      y: 168,
      width: 736,
      height: 5,
      ratio: summary.completedCount / Math.max(1, summary.totalLevels),
      fillColour: COLOURS.cyan,
      trackColour: COLOURS.panel,
      delay: 140,
      duration: 620
    });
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

    const startY = 282;
    const cards = [];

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

        const isNext = unlocked && !completed && level.id === (runtime?.unlockedLevel ?? 1);

        cards.push(this.createLevelCard({
          level,
          x,
          y,
          cardWidth,
          cardHeight,
          unlocked,
          completed,
          isNext,
          record
        }));
      }
    );

    animateEntrance(this, cards, {
      offsetY: 18,
      duration: 280,
      stagger: 34,
      delay: 70
    });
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
    isNext,
    record
  }) {
    const accent =
      Phaser.Display.Color.HexStringToColor(
        level.accent
      ).color;

    const parts = [];

    const card = this.add
      .rectangle(
        x,
        y,
        cardWidth,
        cardHeight,
        COLOURS.backgroundSecondary,
        unlocked ? 0.96 : 0.48
      )
      .setStrokeStyle(
        isNext ? 2 : 1,
        unlocked ? accent : COLOURS.grid,
        unlocked ? (isNext ? 0.98 : 0.72) : 0.85
      );
    parts.push(card);

    const topStrip = this.add
      .rectangle(
        x,
        y - cardHeight / 2 + 2,
        cardWidth - 2,
        4,
        unlocked ? accent : COLOURS.grid,
        unlocked ? 0.95 : 0.35
      );
    parts.push(topStrip);

    const idText = this.add
      .text(
        x,
        y - 70,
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
    parts.push(idText);

    parts.push(this.add
      .text(x, y - 46, level.name, {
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
      .setOrigin(0.5));

    parts.push(this.add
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
      .setOrigin(0.5));

    const poolSize =
      level.mutationPool?.length ?? ALL_MUTATIONS.length;

    parts.push(this.add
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
      .setOrigin(0.5));

    if (unlocked) {
      parts.push(this.add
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
        .setOrigin(0.5));

      const attemptLine =
        this.formatAttemptLine(record);

      if (attemptLine) {
        parts.push(this.add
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
          .setOrigin(0.5));
      }
    }

    const statusLabel = completed
      ? 'COMPLETE'
      : isNext
        ? 'NEXT • PLAY'
        : unlocked
          ? 'INITIATE'
          : 'LOCKED';

    const statusText = this.add
      .text(
        x,
        y + 84,
        statusLabel,
        {
          fontFamily: 'monospace',
          fontSize: '10px',
          fontStyle: 'bold',
          color: completed || isNext
            ? '#22d3ee'
            : unlocked
              ? '#f5f5f7'
              : '#4c4d5c'
        }
      )
      .setOrigin(0.5);
    parts.push(statusText);

    if (isNext && !prefersReducedMotion() && this.tweens) {
      const nextAura = this.add
        .rectangle(x, y, cardWidth + 10, cardHeight + 10, COLOURS.cyan, 0)
        .setStrokeStyle(2, COLOURS.cyan, 0.72);
      parts.unshift(nextAura);
      this.tweens.add({
        targets: nextAura,
        alpha: { from: 0.25, to: 1 },
        scaleX: { from: 1, to: 1.04 },
        scaleY: { from: 1, to: 1.04 },
        duration: 1050,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      });
    }

    if (!unlocked) {
      return parts;
    }

    const liftTargets = [card, topStrip, idText, statusText];

    card.setInteractive({
      useHandCursor: true
    });

    card.on('pointerover', () => {
      card.setFillStyle(COLOURS.panel, 1);
      card.setStrokeStyle(2, COLOURS.cyan, 1);
      statusText.setColor('#22d3ee');
      topStrip.setFillStyle(COLOURS.cyan, 1);
      playCue(SOUND_IDS.uiMove);
      if (!prefersReducedMotion() && this.tweens) {
        this.tweens.killTweensOf(liftTargets);
        this.tweens.add({
          targets: liftTargets,
          scaleX: 1.06,
          scaleY: 1.06,
          duration: 140,
          ease: 'Back.easeOut'
        });
      }
    });

    card.on('pointerout', () => {
      card.setFillStyle(COLOURS.backgroundSecondary, 0.96);
      card.setStrokeStyle(isNext ? 2 : 1, accent, isNext ? 0.98 : 0.72);
      topStrip.setFillStyle(accent, 0.95);
      statusText.setColor(
        completed || isNext
          ? '#22d3ee'
          : '#f5f5f7'
      );
      if (!prefersReducedMotion() && this.tweens) {
        this.tweens.killTweensOf(liftTargets);
        this.tweens.add({
          targets: liftTargets,
          scaleX: 1,
          scaleY: 1,
          duration: 140,
          ease: 'Cubic.easeOut'
        });
      }
    });

    card.on('pointerdown', () => {
      createBurstParticles(this, x, y, accent, 12);
      playCue(SOUND_IDS.uiSelect);
      this.scene.start(SCENE_KEYS.game, {
        modeId: GAME_MODES.classic,
        levelId: level.id
      });
    });

    return parts;
  }
}
