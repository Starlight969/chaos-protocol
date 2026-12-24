import Phaser from 'phaser';
import {
  COLOURS,
  SCENE_KEYS
} from '../config/constants.js';
import {
  CONTROL_GUIDE,
  GAME_LOOP_STEPS,
  MUTATION_CATEGORY_GUIDE,
  getMutationCountByCategory,
  getPlayerGuide,
  getScoringGuide
} from '../content/howToPlayContent.js';
import {
  GAME_MODES
} from '../modes/GameModeConfig.js';
import { GRADE_THRESHOLDS } from '../systems/ScoreManager.js';
import {
  createButton,
  createGridBackground,
  createHeading
} from '../ui/uiFactory.js';
import { applySceneAtmosphere } from '../ui/effects.js';

export class HowToPlayScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.howToPlay);
    this.escapeKey = null;
  }

  create() {
    this.cameras.main.setBackgroundColor(
      COLOURS.background
    );

    createGridBackground(this, 0.28);

    createHeading(
      this,
      'BRIEFING',
      'HOW TO PLAY',
      'Master the controls. Survive the mutations. Expect nothing.'
    );

    this.createControlsPanel();
    this.createLoopPanel();
    this.createMutationPanel();
    this.createScoringPanel();
    this.createNavigation();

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

  createPanel(x, y, width, height, accent) {
    this.add
      .rectangle(
        x,
        y,
        width,
        height,
        COLOURS.backgroundSecondary,
        0.96
      )
      .setStrokeStyle(1, accent, 0.72);
  }

  createPanelTitle(x, y, label, colour) {
    this.add
      .text(x, y, label, {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: colour,
        letterSpacing: 2
      })
      .setOrigin(0, 0.5);
  }

  createControlsPanel() {
    this.createPanel(
      262,
      218,
      404,
      150,
      COLOURS.cyan
    );

    this.createPanelTitle(
      78,
      160,
      'CONTROLS',
      '#22d3ee'
    );

    CONTROL_GUIDE.forEach(
      (entry, index) => {
        const y = 186 + index * 22;

        this.add
          .text(78, y, entry.input, {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#f5f5f7'
          })
          .setOrigin(0, 0.5);

        this.add
          .text(230, y, entry.action, {
            fontFamily: 'Arial',
            fontSize: '12px',
            color: '#85869a'
          })
          .setOrigin(0, 0.5);
      }
    );

    const player = getPlayerGuide();

    this.add
      .text(
        78,
        274,
        `INTEGRITY ${player.integrity} / ${player.invulnerabilitySeconds.toFixed(
          2
        )}s SHIELD / TOP SPEED ${player.maxSpeed}`,
        {
          fontFamily: 'monospace',
          fontSize: '8px',
          color: '#fbbf24',
          wordWrap: { width: 372 }
        }
      )
      .setOrigin(0, 0.5);
  }

  createLoopPanel() {
    this.createPanel(
      698,
      218,
      404,
      150,
      COLOURS.purple
    );

    this.createPanelTitle(
      514,
      160,
      'ROUND LOOP',
      '#8b5cf6'
    );

    GAME_LOOP_STEPS.forEach(
      (step, index) => {
        const y = 182 + index * 23;

        this.add
          .text(
            514,
            y,
            String(index + 1).padStart(
              2,
              '0'
            ),
            {
              fontFamily: 'monospace',
              fontSize: '10px',
              fontStyle: 'bold',
              color: '#8b5cf6'
            }
          )
          .setOrigin(0, 0.5);

        this.add
          .text(540, y, step, {
            fontFamily: 'Arial',
            fontSize: '10px',
            color: '#f5f5f7',
            wordWrap: {
              width: 344
            }
          })
          .setOrigin(0, 0.5);
      }
    );
  }

  createMutationPanel() {
    this.createPanel(
      262,
      458,
      404,
      296,
      COLOURS.warning
    );

    this.createPanelTitle(
      78,
      328,
      'MUTATION CATEGORIES',
      '#fbbf24'
    );

    const counts =
      getMutationCountByCategory();

    MUTATION_CATEGORY_GUIDE.forEach(
      (category, index) => {
        const y = 356 + index * 50;

        this.add
          .rectangle(
            84,
            y,
            6,
            34,
            Phaser.Display.Color.HexStringToColor(
              category.colour
            ).color,
            1
          )
          .setOrigin(0.5);

        this.add
          .text(
            100,
            y - 10,
            `${category.name}  /  ${String(
              counts[category.id] ?? 0
            ).padStart(2, '0')} MUTATIONS`,
            {
              fontFamily: 'monospace',
              fontSize: '11px',
              fontStyle: 'bold',
              color: category.colour
            }
          )
          .setOrigin(0, 0.5);

        this.add
          .text(
            100,
            y + 9,
            category.summary,
            {
              fontFamily: 'Arial',
              fontSize: '10px',
              color: '#85869a',
              wordWrap: {
                width: 346
              }
            }
          )
          .setOrigin(0, 0.5);
      }
    );
  }

  createScoringPanel() {
    this.createPanel(
      698,
      458,
      404,
      296,
      COLOURS.success
    );

    this.createPanelTitle(
      514,
      328,
      'SCORING',
      '#35f2a6'
    );

    const trackX = 514;
    const trackWidth = 368;

    getScoringGuide().forEach(
      (entry, index) => {
        const y = 362 + index * 52;

        this.add
          .text(
            trackX,
            y - 14,
            entry.name,
            {
              fontFamily: 'monospace',
              fontSize: '11px',
              fontStyle: 'bold',
              color: entry.colour
            }
          )
          .setOrigin(0, 0.5);

        this.add
          .text(
            trackX + trackWidth,
            y - 14,
            `${Math.round(
              entry.weight * 100
            )}%`,
            {
              fontFamily: 'monospace',
              fontSize: '11px',
              fontStyle: 'bold',
              color: entry.colour
            }
          )
          .setOrigin(1, 0.5);

        this.add
          .rectangle(
            trackX,
            y + 1,
            trackWidth,
            6,
            COLOURS.panel,
            1
          )
          .setOrigin(0, 0.5);

        this.add
          .rectangle(
            trackX,
            y + 1,
            Math.max(
              2,
              trackWidth * entry.weight
            ),
            6,
            Phaser.Display.Color.HexStringToColor(
              entry.colour
            ).color,
            1
          )
          .setOrigin(0, 0.5);

        this.add
          .text(
            trackX,
            y + 16,
            entry.summary,
            {
              fontFamily: 'Arial',
              fontSize: '10px',
              color: '#85869a',
              wordWrap: {
                width: trackWidth
              }
            }
          )
          .setOrigin(0, 0.5);
      }
    );

    const gradeGuide = GRADE_THRESHOLDS.map(
      ({ grade, minimumPerformance }) =>
        `${grade} ${Math.round(
          minimumPerformance * 100
        )}%`
    ).join('  /  ');

    this.add
      .text(
        698,
        582,
        `GRADES: ${gradeGuide}`,
        {
          fontFamily: 'monospace',
          fontSize: '9px',
          color: '#85869a'
        }
      )
      .setOrigin(0.5);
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
      label: 'START CLASSIC 01',
      accent: COLOURS.cyan,
      onClick: () =>
        this.scene.start(
          SCENE_KEYS.game,
          {
            modeId: GAME_MODES.classic,
            levelId: 1
          }
        )
    });

    createButton(this, {
      x: 698,
      y: 650,
      width: 404,
      height: 44,
      label: 'VIEW MUTATION COLLECTION',
      accent: COLOURS.warning,
      onClick: () =>
        this.scene.start(
          SCENE_KEYS.achievements
        )
    });
  }
}
