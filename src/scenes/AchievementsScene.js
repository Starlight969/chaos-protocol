import Phaser from 'phaser';
import {
  COLOURS,
  SCENE_KEYS
} from '../config/constants.js';
import {
  ALL_MUTATIONS
} from '../chaos/mutations/index.js';
import {
  AchievementManager
} from '../systems/AchievementManager.js';
import {
  bindClickRipple,
  createAnimatedBar,
  createButton,
  createCursorHalo,
  createGridBackground,
  createHeading,
  createSceneFadeIn,
  createSweepAccent
} from '../ui/uiFactory.js';
import { playCue, SOUND_IDS } from '../systems/audioBridge.js';
import {
  applySceneAtmosphere,
  createBurstParticles,
  prefersReducedMotion
} from '../ui/effects.js';

const CATEGORY_ORDER = Object.freeze([
  'control',
  'physics',
  'visual',
  'environmental',
  'deception'
]);

const CATEGORY_COLOURS = Object.freeze({
  control: '#22d3ee',
  physics: '#8b5cf6',
  visual: '#35f2a6',
  environmental: '#fbbf24',
  deception: '#ff416c'
});

export class AchievementsScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.achievements);

    this.manager = null;
    this.escapeKey = null;
    this.resetArmed = false;
    this.resetButton = null;
  }

  create() {
    this.cameras.main.setBackgroundColor(
      COLOURS.background
    );
    createSceneFadeIn(this, 180);

    createGridBackground(this, 0.28);

    const runtime =
      window.CHAOS_PROTOCOL?.runtime;

    this.manager =
      runtime?.achievements ??
      new AchievementManager();
    this.resetArmed = false;

    createHeading(
      this,
      'PROGRESSION',
      'ACHIEVEMENTS',
      'Progress is stored in this browser and survives a refresh.'
    );

    this.createSummary();
    this.createAchievementList();
    this.createMutationCollection();
    this.createNavigation();

    createCursorHalo(this);
    bindClickRipple(this, COLOURS.warning);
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

  createSummary() {
    const unlocked =
      this.manager.getUnlockedCount();

    const total =
      this.manager.getTotalAchievementCount();

    const discovered =
      this.manager.getDiscoveredMutationCount();

    const totalMutations =
      this.manager.getTotalMutationCount();

    this.add
      .text(
        this.scale.width / 2,
        150,
        `${unlocked} / ${total} ACHIEVEMENTS UNLOCKED        ${discovered} / ${totalMutations} MUTATIONS DISCOVERED`,
        {
          fontFamily: 'monospace',
          fontSize: '12px',
          color: '#22d3ee',
          letterSpacing: 1
        }
      )
      .setOrigin(0.5);
  }

  createAchievementList() {
    const achievements =
      this.manager.getAchievements();

    achievements.forEach(
      (achievement, index) => {
        const y = 206 + index * 68;
        const progress =
          achievement.progress;

        const unlocked =
          progress.unlocked;

        this.add
          .rectangle(
            268,
            y,
            404,
            60,
            unlocked
              ? COLOURS.panel
              : COLOURS.backgroundSecondary,
            0.96
          )
          .setStrokeStyle(
            unlocked ? 2 : 1,
            unlocked
              ? COLOURS.warning
              : COLOURS.grid,
            unlocked ? 0.95 : 1
          );

        this.add
          .text(
            82,
            y - 16,
            unlocked
              ? '[UNLOCKED]'
              : '[LOCKED]',
            {
              fontFamily: 'monospace',
              fontSize: '10px',
              color: unlocked
                ? '#fbbf24'
                : '#4c4d5c'
            }
          )
          .setOrigin(0, 0.5);

        this.add
          .text(
            176,
            y - 16,
            achievement.name,
            {
              fontFamily: 'monospace',
              fontSize: '13px',
              fontStyle: 'bold',
              color: unlocked
                ? '#f5f5f7'
                : '#5f6072'
            }
          )
          .setOrigin(0, 0.5);

        this.add
          .text(
            82,
            y + 2,
            achievement.description,
            {
              fontFamily: 'Arial',
              fontSize: '10px',
              color: unlocked
                ? '#85869a'
                : '#4c4d5c',
              wordWrap: {
                width: 372
              }
            }
          )
          .setOrigin(0, 0.5);

        this.createProgressBar(
          82,
          y + 20,
          372,
          progress,
          unlocked
        );
      }
    );
  }

  createProgressBar(
    x,
    y,
    width,
    progress,
    unlocked
  ) {
    createAnimatedBar(this, {
      x,
      y,
      width,
      height: 6,
      ratio: progress.ratio,
      fillColour: unlocked ? COLOURS.warning : COLOURS.cyan,
      trackColour: COLOURS.grid,
      delay: 140,
      duration: 540
    });

    this.add
      .text(
        x + width,
        y - 12,
        this.formatProgressLabel(
          progress
        ),
        {
          fontFamily: 'monospace',
          fontSize: '9px',
          color: '#85869a'
        }
      )
      .setOrigin(1, 0.5);
  }

  formatProgressLabel(progress) {
    if (
      progress.unit === 'milliseconds'
    ) {
      return `${(
        progress.current / 1000
      ).toFixed(1)}s / ${(
        progress.target / 1000
      ).toFixed(0)}s`;
    }

    if (
      progress.unit === 'completion'
    ) {
      return progress.current >= 1
        ? 'COMPLETE'
        : 'NOT YET';
    }

    return `${progress.current} / ${progress.target}`;
  }

  createMutationCollection() {
    this.add
      .rectangle(
        698,
        406,
        404,
        468,
        COLOURS.backgroundSecondary,
        0.96
      )
      .setStrokeStyle(
        1,
        COLOURS.purple,
        0.72
      );
    createSweepAccent(this, 698, 173, 400, COLOURS.purple);

    this.add
      .text(
        516,
        192,
        'MUTATION COLLECTION',
        {
          fontFamily: 'monospace',
          fontSize: '11px',
          color: '#85869a',
          letterSpacing: 2
        }
      )
      .setOrigin(0, 0.5);

    const columns = 10;
    const cell = 36;
    const startX = 534;
    const startY = 228;

    const sorted = [
      ...ALL_MUTATIONS
    ].sort(
      (a, b) =>
        CATEGORY_ORDER.indexOf(
          a.category
        ) -
        CATEGORY_ORDER.indexOf(
          b.category
        )
    );

    sorted.forEach(
      (mutation, index) => {
        const column =
          index % columns;

        const row = Math.floor(
          index / columns
        );

        const x =
          startX + column * cell;

        const y =
          startY + row * cell;

        const discovered =
          this.manager.hasDiscoveredMutation(
            mutation.id
          );

        const colour =
          CATEGORY_COLOURS[
            mutation.category
          ] ?? '#85869a';
        const colourInt = Phaser.Display.Color.HexStringToColor(colour).color;

        const tile = this.add
          .rectangle(
            x,
            y,
            30,
            30,
            discovered
              ? COLOURS.panel
              : COLOURS.background,
            discovered ? 1 : 0.6
          )
          .setStrokeStyle(
            1,
            discovered
              ? colourInt
              : COLOURS.grid,
            discovered ? 0.9 : 1
          );

        const tileLabel = this.add
          .text(
            x,
            y,
            discovered
              ? String(index + 1).padStart(
                  2,
                  '0'
                )
              : '?',
            {
              fontFamily: 'monospace',
              fontSize: '10px',
              color: discovered
                ? colour
                : '#4c4d5c'
            }
          )
          .setOrigin(0.5);

        tile.setInteractive({
          useHandCursor: discovered
        });

        tile.on('pointerover', () => {
          tile.setDepth(5);
          tileLabel.setDepth(6);
          tile.setStrokeStyle(2, discovered ? colourInt : COLOURS.cyan, 1);
          if (!prefersReducedMotion() && this.tweens) {
            this.tweens.killTweensOf([tile, tileLabel]);
            this.tweens.add({
              targets: [tile, tileLabel],
              scale: 1.2,
              duration: 110,
              ease: 'Back.easeOut'
            });
          }
          if (discovered) {
            createBurstParticles(this, x, y, colourInt, 6);
          }
          playCue(SOUND_IDS.uiMove);
          this.detailText?.setColor(discovered ? colour : '#85869a');
          this.detailText?.setText(
            discovered
              ? `${mutation.name.toUpperCase()}  /  ${mutation.category.toUpperCase()}`
              : 'UNDISCOVERED MUTATION'
          );
        });

        tile.on('pointerout', () => {
          tile.setDepth(0);
          tileLabel.setDepth(0);
          tile.setStrokeStyle(1, discovered ? colourInt : COLOURS.grid, discovered ? 0.9 : 1);
          if (!prefersReducedMotion() && this.tweens) {
            this.tweens.killTweensOf([tile, tileLabel]);
            this.tweens.add({
              targets: [tile, tileLabel],
              scale: 1,
              duration: 120,
              ease: 'Cubic.easeOut'
            });
          }
        });
      }
    );

    this.detailText = this.add
      .text(
        698,
        468,
        'HOVER A TILE FOR DETAILS',
        {
          fontFamily: 'monospace',
          fontSize: '10px',
          color: '#85869a',
          align: 'center',
          wordWrap: {
            width: 372
          }
        }
      )
      .setOrigin(0.5);

    CATEGORY_ORDER.forEach(
      (category, index) => {
        this.add
          .text(
            534,
            506 + index * 18,
            `${category.toUpperCase()}`,
            {
              fontFamily: 'monospace',
              fontSize: '10px',
              color:
                CATEGORY_COLOURS[
                  category
                ]
            }
          )
          .setOrigin(0, 0.5);

        const discoveredInCategory =
          ALL_MUTATIONS.filter(
            (mutation) =>
              mutation.category ===
                category &&
              this.manager.hasDiscoveredMutation(
                mutation.id
              )
          ).length;

        const totalInCategory =
          ALL_MUTATIONS.filter(
            (mutation) =>
              mutation.category ===
              category
          ).length;

        this.add
          .text(
            862,
            506 + index * 18,
            `${discoveredInCategory} / ${totalInCategory}`,
            {
              fontFamily: 'monospace',
              fontSize: '10px',
              color: '#85869a'
            }
          )
          .setOrigin(1, 0.5);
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

    this.resetButton = createButton(this, {
      x: 268,
      y: 652,
      width: 404,
      height: 42,
      label: 'RESET ALL PROGRESS',
      accent: COLOURS.danger,
      onClick: () => this.handleReset()
    });

    this.resetButton.background.on('pointerout', () => {
      if (this.resetArmed) {
        this.resetButton.labelText.setColor('#ff416c');
      }
    });
  }

  handleReset() {
    if (!this.resetButton) {
      return;
    }

    if (!this.resetArmed) {
      this.resetArmed = true;
      this.resetButton.labelText.setText('CONFIRM? CLICK AGAIN');
      this.resetButton.labelText.setColor('#ff416c');
      return;
    }

    window.CHAOS_PROTOCOL?.runtime?.resetProgress?.();
    window.CHAOS_PROTOCOL?.challengeHistory?.clearAll?.();
    this.resetArmed = false;
    playCue(SOUND_IDS.uiBack);
    this.scene.restart();
  }
}
