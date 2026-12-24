import Phaser from 'phaser';
import {
  COLOURS,
  SCENE_KEYS
} from '../config/constants.js';
import { ALL_MUTATIONS } from '../chaos/mutations/index.js';
import {
  GAME_MODES,
  getGameModeConfig
} from '../modes/GameModeConfig.js';
import {
  createDailyChallenge
} from '../modes/ModeRuntime.js';
import {
  addTitleGlitchLoop,
  animateEntrance,
  bindClickRipple,
  createButton,
  createCursorHalo,
  createGridBackground,
  createSceneFadeIn,
  createSweepAccent,
  formatScore,
  pulseButton
} from '../ui/uiFactory.js';
import {
  AMBIENCE_TRACKS,
  attachAudioUnlock,
  playAmbience
} from '../systems/audioBridge.js';
import {
  applySceneAtmosphere,
  createAmbientCornerFrame,
  graphicsQualityLevel,
  particlesAllowed,
  prefersReducedMotion
} from '../ui/effects.js';

function getFriendDuelEntry(challengeSummary) {
  if (challengeSummary.status === 'loaded') {
    return {
      modeId: GAME_MODES.friendDuel,
      x: 690,
      y: 478,
      accent: COLOURS.cyan,
      enabled: true,
      label: 'FRIEND DUEL / READY',
      description: `${challengeSummary.challengeId} / ${challengeSummary.durationSeconds}s / ${challengeSummary.mutationCount} mutations`,
      onClick(scene) {
        scene.scene.start(
          SCENE_KEYS.friendDuelBriefing
        );
      }
    };
  }

  if (challengeSummary.status === 'invalid') {
    return {
      modeId: GAME_MODES.friendDuel,
      x: 690,
      y: 478,
      accent: COLOURS.danger,
      enabled: true,
      label: 'FRIEND DUEL / INVALID LINK',
      description:
        'Open briefing to see why the shared link failed.',
      onClick(scene) {
        scene.scene.start(
          SCENE_KEYS.friendDuelBriefing
        );
      }
    };
  }

  return {
    modeId: GAME_MODES.friendDuel,
    x: 690,
    y: 478,
    accent: COLOURS.cyan
  };
}

export class MenuScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.play);
  }

  create() {
    this.cameras.main.setBackgroundColor(
      COLOURS.background
    );
    createSceneFadeIn(this, 180);

    attachAudioUnlock(this);
    playAmbience(AMBIENCE_TRACKS.menu);

    createGridBackground(this);
    this.createFloatingParticles();
    this.createTitle();
    this.createModeGrid();

    createButton(this, {
      x: 112,
      y: 64,
      width: 150,
      height: 48,
      label: 'HOME',
      accent: COLOURS.cyan,
      onClick: () => this.scene.start(SCENE_KEYS.menu)
    });

    createCursorHalo(this);
    bindClickRipple(this, COLOURS.cyan);
    applySceneAtmosphere(this);
    if (graphicsQualityLevel() !== 'low') createAmbientCornerFrame(this);
  }

  createFloatingParticles() {
    if (!particlesAllowed()) {
      return;
    }

    for (
      let index = 0;
      index < 26;
      index += 1
    ) {
      const circle = this.add.circle(
        Phaser.Math.Between(
          40,
          this.scale.width - 40
        ),
        Phaser.Math.Between(
          40,
          this.scale.height - 40
        ),
        Phaser.Math.Between(2, 5),
        index % 3 === 0
          ? COLOURS.cyan
          : index % 3 === 1
            ? COLOURS.purple
            : COLOURS.danger,
        0.4
      );

      this.tweens.add({
        targets: circle,
        y:
          circle.y +
          Phaser.Math.Between(-34, 34),
        alpha: 0.08,
        duration: Phaser.Math.Between(
          1500,
          3000
        ),
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      });
    }
  }

  createTitle() {
    const title = this.add
      .text(
        this.scale.width / 2 + 24,
        68,
        'SELECT YOUR PROTOCOL',
        {
          fontFamily: 'monospace',
          fontSize: '26px',
          fontStyle: 'bold',
          color: '#f5f5f7',
          letterSpacing: 2
        }
      )
      .setOrigin(0.5);

    const sweep = createSweepAccent(this, this.scale.width / 2 + 24, 96, 360, COLOURS.cyan);

    const eyebrow = this.add
      .text(
        this.scale.width / 2,
        124,
        'CHOOSE HOW YOU WANT TO SURVIVE THE CHAOS.',
        {
          fontFamily: 'monospace',
          fontSize: '12px',
          color: '#22d3ee',
          letterSpacing: 2
        }
      )
      .setOrigin(0.5);

    const sub = this.add
      .text(
        this.scale.width / 2,
        152,
        'Every mode rewrites the rules. Pick your challenge.',
        {
          fontFamily: 'Arial',
          fontSize: '15px',
          color: '#85869a'
        }
      )
      .setOrigin(0.5);

    if (!prefersReducedMotion() && this.tweens) {
      this.time?.delayedCall?.(350, () => {
        addTitleGlitchLoop(this, title, 2800);
      });
      animateEntrance(this, [[title, sweep], eyebrow, sub], {
        offsetY: -12,
        duration: 280,
        stagger: 45
      });
    }
  }

  createModeGrid() {
    const runtime =
      window.CHAOS_PROTOCOL?.runtime;

    const challengeManager =
      window.CHAOS_PROTOCOL
        ?.challengeManager;

    const challengeSummary =
      challengeManager?.getSummary?.() ?? {
        status: 'none'
      };

    const unlockedLevel =
      runtime?.unlockedLevel ?? 1;

    const daily =
      createDailyChallenge();

    const entries = [
      {
        modeId: GAME_MODES.classic,
        x: 270,
        y: 238,
        accent: COLOURS.cyan,
        description: `10 levels / unlocked through ${String(
          unlockedLevel
        ).padStart(2, '0')}`,
        onClick: () =>
          this.scene.start(
            SCENE_KEYS.levelSelect
          )
      },
      {
        modeId: GAME_MODES.endless,
        x: 690,
        y: 238,
        accent: COLOURS.purple,
        description:
          'Escalates every 30 seconds / no time limit',
        onClick: () =>
          this.scene.start(
            SCENE_KEYS.game,
            {
              modeId:
                GAME_MODES.endless
            }
          )
      },
      {
        modeId: GAME_MODES.custom,
        x: 270,
        y: 318,
        accent: COLOURS.purple,
        description:
          'Choose pool, duration, cadence and stack',
        onClick: () =>
          this.scene.start(
            SCENE_KEYS.customChaos
          )
      },
      {
        modeId: GAME_MODES.daily,
        x: 690,
        y: 318,
        accent: COLOURS.danger,
        description: `${daily.dateKey} UTC / shared 90-second seed`,
        onClick: () =>
          this.scene.start(
            SCENE_KEYS.game,
            {
              modeId: GAME_MODES.daily,
              dailyChallenge: daily
            }
          )
      },
      {
        modeId: GAME_MODES.survival,
        x: 270,
        y: 398,
        accent: COLOURS.danger
      },
      {
        modeId: GAME_MODES.roulette,
        x: 690,
        y: 398,
        accent: COLOURS.warning
      },
      {
        modeId: GAME_MODES.boss,
        x: 270,
        y: 478,
        accent: COLOURS.danger
      },
      getFriendDuelEntry(
        challengeSummary
      )
    ];

    const modeButtons = [];
    for (const entry of entries) {
      const mode = getGameModeConfig(
        entry.modeId
      );

      const enabled =
        entry.enabled ?? mode.available;

      modeButtons.push(createButton(this, {
        x: entry.x,
        y: entry.y,
        width: 380,
        height: 62,
        label:
          entry.label ??
          (enabled
            ? `${mode.name} / READY`
            : `${mode.name} / UNAVAILABLE`),
        description:
          entry.description ??
          mode.description,
        accent: entry.accent,
        enabled,
        onClick: () =>
          entry.onClick?.(this)
      }));
    }

    const endlessBest =
      runtime?.getModeBest(
        GAME_MODES.endless
      );

    const dailyBest =
      runtime?.getModeBest(
        GAME_MODES.daily
      );

    const achievementSummary =
      runtime?.getAchievementSummary?.() ?? {
        unlockedCount: 0,
        totalAchievements: 5,
        discoveredMutationCount: 0,
        totalMutations: ALL_MUTATIONS.length
      };

    const progression =
      runtime?.getProgressionSummary?.() ?? {
        completedCount: 0,
        totalLevels: 10,
        runs: 0,
        bestScore: 0,
        bestGrade: null,
        totalSurvivalMs: 0
      };

    const summaryCard = this.add
      .rectangle(this.scale.width / 2, 558, 800, 74, COLOURS.backgroundSecondary, 0.8)
      .setStrokeStyle(1, COLOURS.grid, 0.9);

    const summaryLines = [
      this.add
        .text(
          this.scale.width / 2,
          536,
          `ENDLESS BEST ${(
            (endlessBest?.survivalMs ?? 0) /
            1000
          ).toFixed(1)}s   /   DAILY BEST ${formatScore(
            dailyBest?.score ?? 0
          )}`,
          {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#85869a'
          }
        )
        .setOrigin(0.5),
      this.add
        .text(
          this.scale.width / 2,
          558,
          `ACHIEVEMENTS ${achievementSummary.unlockedCount}/${achievementSummary.totalAchievements}   /   MUTATIONS DISCOVERED ${achievementSummary.discoveredMutationCount}/${achievementSummary.totalMutations}`,
          {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#fbbf24'
          }
        )
        .setOrigin(0.5),
      this.add
        .text(
          this.scale.width / 2,
          580,
          `CAMPAIGN ${progression.completedCount}/${progression.totalLevels}   /   RUNS ${progression.runs}   /   BEST ${formatScore(
            progression.bestScore
          )} ${progression.bestGrade ?? ''}`,
          {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#22d3ee'
          }
        )
        .setOrigin(0.5)
    ];

    const quickStartBtn = createButton(this, {
      x: this.scale.width / 2,
      y: 650,
      width: 360,
      height: 54,
      label: `QUICK START / LEVEL ${String(unlockedLevel).padStart(2, '0')}`,
      accent: COLOURS.cyan,
      onClick: () =>
        this.scene.start(
          SCENE_KEYS.game,
          {
            modeId: GAME_MODES.classic,
            levelId: unlockedLevel
          }
        )
    });

    animateEntrance(this, [
      ...modeButtons,
      [summaryCard, ...summaryLines],
      quickStartBtn
    ], { offsetY: 14, duration: 260, stagger: 32, delay: 40 });

    if (!prefersReducedMotion() && this.time?.delayedCall) {
      this.time.delayedCall(460, () => {
        pulseButton(this, quickStartBtn, COLOURS.cyan);
      });
    }
  }
}
