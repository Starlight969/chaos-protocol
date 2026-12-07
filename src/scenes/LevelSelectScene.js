import Phaser from 'phaser';
import {
  COLOURS,
  SCENE_KEYS
} from '../config/constants.js';
import { CLASSIC_LEVELS } from '../levels/levelDefinitions.js';
import { GAME_MODES } from '../modes/GameModeConfig.js';
import {
  createButton,
  createGridBackground,
  createHeading,
  formatLevelId
} from '../ui/uiFactory.js';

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
      'Complete a level to unlock the next one. Progress lasts for this browser session.'
    );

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

  createLevelGrid(runtime) {
    const columns = 5;
    const cardWidth = 160;
    const cardHeight = 198;
    const gapX = 14;
    const gapY = 14;

    const totalWidth =
      columns * cardWidth +
      (columns - 1) * gapX;

    const startX =
      (this.scale.width - totalWidth) / 2 +
      cardWidth / 2;

    const startY = 246;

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

        this.createLevelCard({
          level,
          x,
          y,
          cardWidth,
          cardHeight,
          unlocked,
          completed
        });
      }
    );
  }

  createLevelCard({
    level,
    x,
    y,
    cardWidth,
    cardHeight,
    unlocked,
    completed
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
        y - 72,
        formatLevelId(level.id),
        {
          fontFamily: 'monospace',
          fontSize: '28px',
          fontStyle: 'bold',
          color: unlocked
            ? '#f5f5f7'
            : '#4c4d5c'
        }
      )
      .setOrigin(0.5);

    this.add
      .text(x, y - 43, level.name, {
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
        y - 2,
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
      level.mutationPool?.length ?? 50;

    this.add
      .text(
        x,
        y + 45,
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

    const statusText = this.add
      .text(
        x,
        y + 78,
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
