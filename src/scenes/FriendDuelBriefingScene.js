import Phaser from 'phaser';
import {
  COLOURS,
  SCENE_KEYS
} from '../config/constants.js';
import {
  GAME_MODES
} from '../modes/GameModeConfig.js';
import {
  createButton,
  createGridBackground,
  createHeading,
  formatLevelId
} from '../ui/uiFactory.js';
import { applySceneAtmosphere } from '../ui/effects.js';

function formatSeed(seed) {
  return String(seed >>> 0)
    .padStart(10, '0');
}

function formatWeight(value) {
  return `${Math.round(
    Number(value) * 100
  )}%`;
}

export class FriendDuelBriefingScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.friendDuelBriefing);
    this.escapeKey = null;
  }

  create() {
    this.cameras.main.setBackgroundColor(
      COLOURS.background
    );

    createGridBackground(this, 0.28);

    createHeading(
      this,
      'SHARED CHALLENGE',
      'FRIEND DUEL',
      'Same seed. Same mutation pool. Same rules. Local scores only.'
    );

    const manager =
      window.CHAOS_PROTOCOL?.challengeManager;

    const summary =
      manager?.getSummary?.() ?? {
        status: 'none',
        error: null
      };

    if (summary.status === 'loaded') {
      this.createLoadedBriefing(
        manager.currentChallenge,
        manager
      );
    } else if (summary.status === 'invalid') {
      this.createInvalidBriefing(summary);
    } else {
      this.createMissingBriefing();
    }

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

  createPanel(
    x,
    y,
    width,
    height,
    accent = COLOURS.cyan
  ) {
    return this.add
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

  createLoadedBriefing(challenge, manager) {
    this.createPanel(
      480,
      312,
      790,
      352,
      COLOURS.cyan
    );

    this.add
      .text(
        480,
        152,
        challenge.challengeId,
        {
          fontFamily: 'monospace',
          fontSize: '34px',
          fontStyle: 'bold',
          color: '#22d3ee',
          letterSpacing: 3
        }
      )
      .setOrigin(0.5);

    this.add
      .text(
        480,
        188,
        'CHALLENGE VERIFIED',
        {
          fontFamily: 'monospace',
          fontSize: '12px',
          color: '#35f2a6',
          letterSpacing: 3
        }
      )
      .setOrigin(0.5);

    const rows = [
      [
        'LEVEL',
        `CLASSIC ${formatLevelId(
          challenge.levelId
        )}`
      ],
      [
        'DURATION',
        `${challenge.durationSeconds}s`
      ],
      [
        'DIFFICULTY',
        String(challenge.difficulty)
      ],
      [
        'SEED',
        formatSeed(challenge.seed)
      ],
      [
        'MUTATION POOL',
        `${challenge.mutationSequence.pool.length} mutations`
      ],
      [
        'CADENCE',
        `${(
          challenge.mutationIntervalMinMs /
          1000
        ).toFixed(1)}s - ${(
          challenge.mutationIntervalMaxMs /
          1000
        ).toFixed(1)}s`
      ],
      [
        'MAX STACK',
        String(challenge.maxActiveMutations)
      ]
    ];

    rows.forEach(
      ([label, value], index) => {
        const x =
          index < 4 ? 130 : 520;
        const y =
          index < 4
            ? 236 + index * 44
            : 236 + (index - 4) * 44;

        this.add
          .text(x, y, label, {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#85869a',
            letterSpacing: 1
          })
          .setOrigin(0, 0.5);

        this.add
          .text(x, y + 18, value, {
            fontFamily: 'monospace',
            fontSize: '17px',
            fontStyle: 'bold',
            color: '#f5f5f7'
          })
          .setOrigin(0, 0.5);
      }
    );

    const weights =
      challenge.scoringRules;

    this.add
      .text(
        130,
        424,
        `SCORING  SURVIVAL ${formatWeight(
          weights.survival
        )}  /  ACCURACY ${formatWeight(
          weights.accuracy
        )}  /  OBSTACLES ${formatWeight(
          weights.obstacles
        )}  /  ADAPTATION ${formatWeight(
          weights.adaptation
        )}`,
        {
          fontFamily: 'monospace',
          fontSize: '11px',
          color: '#fbbf24'
        }
      )
      .setOrigin(0, 0.5);

    this.add
      .text(
        480,
        476,
        'No online leaderboard is used yet. Compare the final score, survival time and challenge ID with your friend.',
        {
          fontFamily: 'Arial',
          fontSize: '14px',
          color: '#85869a',
          align: 'center',
          wordWrap: {
            width: 720
          }
        }
      )
      .setOrigin(0.5);

    createButton(this, {
      x: 286,
      y: 612,
      width: 330,
      height: 52,
      label: 'START FRIEND DUEL',
      accent: COLOURS.cyan,
      onClick: () =>
        this.scene.start(
          SCENE_KEYS.game,
          manager.getLaunchData()
        )
    });

    createButton(this, {
      x: 674,
      y: 612,
      width: 330,
      height: 52,
      label: 'BACK TO MENU',
      accent: COLOURS.purple,
      onClick: () =>
        this.scene.start(SCENE_KEYS.menu)
    });
  }

  createInvalidBriefing(summary) {
    this.createPanel(
      480,
      330,
      720,
      300,
      COLOURS.danger
    );

    this.add
      .text(
        480,
        238,
        'INVALID CHALLENGE LINK',
        {
          fontFamily: 'monospace',
          fontSize: '28px',
          fontStyle: 'bold',
          color: '#ff416c',
          letterSpacing: 2
        }
      )
      .setOrigin(0.5);

    this.add
      .text(
        480,
        286,
        summary.error ??
          'The challenge token could not be decoded.',
        {
          fontFamily: 'Arial',
          fontSize: '15px',
          color: '#f5f5f7',
          align: 'center',
          wordWrap: {
            width: 620
          }
        }
      )
      .setOrigin(0.5);

    this.add
      .text(
        480,
        350,
        'Ask your friend to send the full URL again. The game will continue to work normally without the challenge.',
        {
          fontFamily: 'Arial',
          fontSize: '14px',
          color: '#85869a',
          align: 'center',
          wordWrap: {
            width: 620
          }
        }
      )
      .setOrigin(0.5);

    createButton(this, {
      x: 286,
      y: 508,
      width: 330,
      height: 52,
      label: 'PLAY CLASSIC 01',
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
      x: 674,
      y: 508,
      width: 330,
      height: 52,
      label: 'BACK TO MENU',
      accent: COLOURS.purple,
      onClick: () =>
        this.scene.start(SCENE_KEYS.menu)
    });
  }

  createMissingBriefing() {
    this.createPanel(
      480,
      330,
      720,
      300,
      COLOURS.purple
    );

    this.add
      .text(
        480,
        244,
        'NO DUEL LOADED',
        {
          fontFamily: 'monospace',
          fontSize: '30px',
          fontStyle: 'bold',
          color: '#8b5cf6',
          letterSpacing: 2
        }
      )
      .setOrigin(0.5);

    this.add
      .text(
        480,
        302,
        'Friend Duel starts from a URL containing a valid ?challenge= token.',
        {
          fontFamily: 'Arial',
          fontSize: '15px',
          color: '#f5f5f7',
          align: 'center',
          wordWrap: {
            width: 620
          }
        }
      )
      .setOrigin(0.5);

    this.add
      .text(
        480,
        352,
        'Finish a run or open Challenge & Share from the home screen to generate a deterministic duel link.',
        {
          fontFamily: 'Arial',
          fontSize: '14px',
          color: '#85869a',
          align: 'center',
          wordWrap: {
            width: 620
          }
        }
      )
      .setOrigin(0.5);

    createButton(this, {
      x: 480,
      y: 508,
      width: 330,
      height: 52,
      label: 'BACK TO MENU',
      accent: COLOURS.cyan,
      onClick: () =>
        this.scene.start(SCENE_KEYS.menu)
    });
  }
}
