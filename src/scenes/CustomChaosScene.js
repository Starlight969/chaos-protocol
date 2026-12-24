import Phaser from 'phaser';
import {
  COLOURS,
  SCENE_KEYS
} from '../config/constants.js';
import { ALL_MUTATIONS } from '../chaos/mutations/index.js';
import {
  CUSTOM_CADENCE_OPTIONS,
  CUSTOM_DURATION_OPTIONS,
  CUSTOM_STACK_OPTIONS,
  DEFAULT_CUSTOM_MUTATIONS,
  validateCustomConfig
} from '../modes/ModeRuntime.js';
import { GAME_MODES } from '../modes/GameModeConfig.js';
import {
  createButton,
  createGridBackground,
  createHeading
} from '../ui/uiFactory.js';
import { applySceneAtmosphere } from '../ui/effects.js';

const PAGE_SIZE = 7;

export class CustomChaosScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.customChaos);

    this.selectedIds = new Set();
    this.category = 'all';
    this.page = 0;
    this.durationIndex = 1;
    this.cadenceIndex = 0;
    this.stackIndex = 1;

    this.dynamicObjects = [];
    this.selectionText = null;
    this.validationText = null;
    this.startButton = null;
    this.escapeKey = null;
  }

  create() {
    this.cameras.main.setBackgroundColor(
      COLOURS.background
    );

    createGridBackground(this, 0.28);

    this.selectedIds = new Set(
      DEFAULT_CUSTOM_MUTATIONS
    );

    this.category = 'all';
    this.page = 0;
    this.durationIndex = 1;
    this.cadenceIndex = 0;
    this.stackIndex = 1;
    this.dynamicObjects = [];

    createHeading(
      this,
      'CUSTOM CHAOS',
      'BUILD YOUR PROTOCOL',
      'Choose a mutation pool, round duration, cadence and stacking limit.'
    );

    this.createCategoryButtons();
    this.createConfigurationControls();
    this.createFooter();
    this.renderMutationPage();
    this.updateValidation();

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

  createCategoryButtons() {
    const categories = [
      ['all', 'ALL'],
      ['control', 'CONTROL'],
      ['physics', 'PHYSICS'],
      ['visual', 'VISUAL'],
      ['environmental', 'ARENA'],
      ['deception', 'DECEPTION']
    ];

    categories.forEach(
      ([id, label], index) => {
        createButton(this, {
          x: 118 + index * 145,
          y: 150,
          width: 136,
          height: 36,
          label,
          accent:
            id === 'all'
              ? COLOURS.cyan
              : COLOURS.purple,
          onClick: () => {
            this.category = id;
            this.page = 0;
            this.renderMutationPage();
          }
        });
      }
    );
  }

  createConfigurationControls() {
    this.createCycleControl({
      x: 754,
      y: 236,
      title: 'DURATION',
      getValue: () =>
        `${CUSTOM_DURATION_OPTIONS[
          this.durationIndex
        ]} SECONDS`,
      previous: () => {
        this.durationIndex =
          Phaser.Math.Wrap(
            this.durationIndex - 1,
            0,
            CUSTOM_DURATION_OPTIONS.length
          );
      },
      next: () => {
        this.durationIndex =
          Phaser.Math.Wrap(
            this.durationIndex + 1,
            0,
            CUSTOM_DURATION_OPTIONS.length
          );
      }
    });

    this.createCycleControl({
      x: 754,
      y: 330,
      title: 'CADENCE',
      getValue: () =>
        CUSTOM_CADENCE_OPTIONS[
          this.cadenceIndex
        ].name,
      previous: () => {
        this.cadenceIndex =
          Phaser.Math.Wrap(
            this.cadenceIndex - 1,
            0,
            CUSTOM_CADENCE_OPTIONS.length
          );
      },
      next: () => {
        this.cadenceIndex =
          Phaser.Math.Wrap(
            this.cadenceIndex + 1,
            0,
            CUSTOM_CADENCE_OPTIONS.length
          );
      }
    });

    this.createCycleControl({
      x: 754,
      y: 424,
      title: 'MAXIMUM STACK',
      getValue: () =>
        String(
          CUSTOM_STACK_OPTIONS[
            this.stackIndex
          ]
        ),
      previous: () => {
        this.stackIndex =
          Phaser.Math.Wrap(
            this.stackIndex - 1,
            0,
            CUSTOM_STACK_OPTIONS.length
          );
      },
      next: () => {
        this.stackIndex =
          Phaser.Math.Wrap(
            this.stackIndex + 1,
            0,
            CUSTOM_STACK_OPTIONS.length
          );
      }
    });
  }

  createCycleControl({
    x,
    y,
    title,
    getValue,
    previous,
    next
  }) {
    this.add
      .text(x, y - 36, title, {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#85869a',
        letterSpacing: 2
      })
      .setOrigin(0.5);

    const valueText = this.add
      .text(x, y, getValue(), {
        fontFamily: 'monospace',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#f5f5f7'
      })
      .setOrigin(0.5);

    createButton(this, {
      x: x - 112,
      y,
      width: 42,
      height: 34,
      label: '<',
      accent: COLOURS.purple,
      onClick: () => {
        previous();
        valueText.setText(getValue());
        this.updateValidation();
      }
    });

    createButton(this, {
      x: x + 112,
      y,
      width: 42,
      height: 34,
      label: '>',
      accent: COLOURS.purple,
      onClick: () => {
        next();
        valueText.setText(getValue());
        this.updateValidation();
      }
    });
  }

  createFooter() {
    this.selectionText = this.add
      .text(54, 624, '', {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#22d3ee'
      });

    this.validationText = this.add
      .text(54, 650, '', {
        fontFamily: 'Arial',
        fontSize: '12px',
        color: '#85869a'
      });

    this.startButton = createButton(this, {
      x: 754,
      y: 586,
      width: 300,
      height: 50,
      label: 'INITIATE CUSTOM CHAOS',
      accent: COLOURS.cyan,
      onClick: () => this.startCustomRun()
    });

    createButton(this, {
      x: 754,
      y: 648,
      width: 300,
      height: 42,
      label: 'BACK TO MENU',
      accent: COLOURS.danger,
      onClick: () =>
        this.scene.start(SCENE_KEYS.menu)
    });
  }

  getFilteredMutations() {
    if (this.category === 'all') {
      return ALL_MUTATIONS;
    }

    return ALL_MUTATIONS.filter(
      (mutation) =>
        mutation.category === this.category
    );
  }

  clearDynamicObjects() {
    for (const object of this.dynamicObjects) {
      object?.destroy?.();
    }

    this.dynamicObjects = [];
  }

  renderMutationPage() {
    this.clearDynamicObjects();

    const filtered =
      this.getFilteredMutations();

    const pageCount = Math.max(
      1,
      Math.ceil(filtered.length / PAGE_SIZE)
    );

    this.page = Phaser.Math.Clamp(
      this.page,
      0,
      pageCount - 1
    );

    const pageItems = filtered.slice(
      this.page * PAGE_SIZE,
      this.page * PAGE_SIZE + PAGE_SIZE
    );

    pageItems.forEach(
      (mutation, index) => {
        const y = 208 + index * 53;
        const selected =
          this.selectedIds.has(mutation.id);

        const background = this.add
          .rectangle(
            318,
            y,
            530,
            43,
            selected
              ? COLOURS.panel
              : COLOURS.backgroundSecondary,
            0.98
          )
          .setStrokeStyle(
            selected ? 2 : 1,
            selected
              ? COLOURS.cyan
              : COLOURS.grid,
            selected ? 0.95 : 1
          )
          .setInteractive({
            useHandCursor: true
          });

        const marker = this.add
          .text(
            74,
            y,
            selected ? '[X]' : '[ ]',
            {
              fontFamily: 'monospace',
              fontSize: '13px',
              color: selected
                ? '#22d3ee'
                : '#85869a'
            }
          )
          .setOrigin(0, 0.5);

        const name = this.add
          .text(116, y - 8, mutation.name, {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#f5f5f7'
          })
          .setOrigin(0, 0.5);

        const description = this.add
          .text(
            116,
            y + 10,
            mutation.description,
            {
              fontFamily: 'Arial',
              fontSize: '10px',
              color: '#85869a'
            }
          )
          .setOrigin(0, 0.5);

        background.on('pointerdown', () => {
          if (this.selectedIds.has(mutation.id)) {
            this.selectedIds.delete(mutation.id);
          } else {
            this.selectedIds.add(mutation.id);
          }

          this.renderMutationPage();
          this.updateValidation();
        });

        this.dynamicObjects.push(
          background,
          marker,
          name,
          description
        );
      }
    );

    const pageText = this.add
      .text(
        318,
        592,
        `PAGE ${this.page + 1} / ${pageCount}`,
        {
          fontFamily: 'monospace',
          fontSize: '11px',
          color: '#85869a'
        }
      )
      .setOrigin(0.5);

    const previous = this.add
      .text(198, 592, '< PREVIOUS', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color:
          this.page > 0
            ? '#22d3ee'
            : '#4c4d5c'
      })
      .setOrigin(0.5);

    const next = this.add
      .text(438, 592, 'NEXT >', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color:
          this.page < pageCount - 1
            ? '#22d3ee'
            : '#4c4d5c'
      })
      .setOrigin(0.5);

    if (this.page > 0) {
      previous
        .setInteractive({
          useHandCursor: true
        })
        .on('pointerdown', () => {
          this.page -= 1;
          this.renderMutationPage();
        });
    }

    if (this.page < pageCount - 1) {
      next
        .setInteractive({
          useHandCursor: true
        })
        .on('pointerdown', () => {
          this.page += 1;
          this.renderMutationPage();
        });
    }

    this.dynamicObjects.push(
      pageText,
      previous,
      next
    );
  }

  getCurrentConfig() {
    return {
      selectedMutationIds: [
        ...this.selectedIds
      ],
      durationSeconds:
        CUSTOM_DURATION_OPTIONS[
          this.durationIndex
        ],
      cadenceId:
        CUSTOM_CADENCE_OPTIONS[
          this.cadenceIndex
        ].id,
      maxActiveMutations:
        CUSTOM_STACK_OPTIONS[
          this.stackIndex
        ]
    };
  }

  updateValidation() {
    const result = validateCustomConfig(
      this.getCurrentConfig()
    );

    this.selectionText?.setText(
      `${this.selectedIds.size} / ${ALL_MUTATIONS.length} MUTATIONS SELECTED`
    );

    this.validationText
      ?.setText(
        result.valid
          ? 'Protocol valid. Compatibility rules will also protect every live stack.'
          : result.errors[0]
      )
      .setColor(
        result.valid
          ? '#35f2a6'
          : '#ff416c'
      );

    if (typeof this.startButton?.setEnabled === 'function') {
      this.startButton.setEnabled(result.valid);
    } else {
      this.startButton?.labelText.setColor(
        result.valid
          ? '#f5f5f7'
          : '#5f6072'
      );
    }

    return result;
  }

  startCustomRun() {
    const result = this.updateValidation();

    if (!result.valid) {
      return;
    }

    this.scene.start(SCENE_KEYS.game, {
      modeId: GAME_MODES.custom,
      customConfig: result.config
    });
  }
}
