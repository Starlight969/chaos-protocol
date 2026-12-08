import Phaser from 'phaser';
import {
  COLOURS,
  SCENE_KEYS
} from '../config/constants.js';
import {
  GAME_MODES,
  getGameModeConfig
} from '../modes/GameModeConfig.js';
import {
  createDailyChallenge
} from '../modes/ModeRuntime.js';
import {
  createButton,
  createGridBackground,
  formatScore
} from '../ui/uiFactory.js';
import {
  AMBIENCE_TRACKS,
  attachAudioUnlock,
  playAmbience
} from '../systems/audioBridge.js';
import {
  applySceneAtmosphere,
  particlesAllowed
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
    super(SCENE_KEYS.menu);
  }

  create() {
    this.cameras.main.setBackgroundColor(
      COLOURS.background
    );

    attachAudioUnlock(this);
    playAmbience(AMBIENCE_TRACKS.menu);

    createGridBackground(this);
    this.createFloatingParticles();
    this.createTitle();
    this.createModeGrid();

    applySceneAtmosphere(this);
  }

  createFloatingParticles() {
    if (!particlesAllowed()) {
      return;
    }

    for (
      let index = 0;
      index < 20;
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
        index % 2 === 0
          ? COLOURS.cyan
          : COLOURS.purple,
        0.35
      );

      this.tweens.add({
        targets: circle,
        y:
          circle.y +
          Phaser.Math.Between(-24, 24),
        alpha: 0.1,
        duration: Phaser.Math.Between(
          1800,
          3600
        ),
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      });
    }
  }

  createTitle() {
    this.add
      .text(
        this.scale.width / 2,
        78,
        'CHAOS PROTOCOL',
        {
          fontFamily: 'monospace',
          fontSize: '46px',
          fontStyle: 'bold',
          color: '#f5f5f7',
          letterSpacing: 3
        }
      )
      .setOrigin(0.5);

    this.add
      .text(
        this.scale.width / 2,
        124,
        'YOU CONTROL THE GAME. THE GAME CONTROLS EVERYTHING ELSE.',
        {
          fontFamily: 'monospace',
          fontSize: '12px',
          color: '#22d3ee',
          letterSpacing: 2
        }
      )
      .setOrigin(0.5);

    this.add
      .text(
        this.scale.width / 2,
        152,
        'Master the controls. Survive the mutations. Expect nothing.',
        {
          fontFamily: 'Arial',
          fontSize: '15px',
          color: '#85869a'
        }
      )
      .setOrigin(0.5);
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

    for (const entry of entries) {
      const mode = getGameModeConfig(
        entry.modeId
      );

      const enabled =
        entry.enabled ?? mode.available;

      createButton(this, {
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
      });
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
        totalMutations: 50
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

    this.add
      .text(
        this.scale.width / 2,
        534,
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
      .setOrigin(0.5);

    this.add
      .text(
        this.scale.width / 2,
        556,
        `ACHIEVEMENTS ${achievementSummary.unlockedCount}/${achievementSummary.totalAchievements}   /   MUTATIONS DISCOVERED ${achievementSummary.discoveredMutationCount}/${achievementSummary.totalMutations}`,
        {
          fontFamily: 'monospace',
          fontSize: '11px',
          color: '#fbbf24'
        }
      )
      .setOrigin(0.5);

    this.add
      .text(
        this.scale.width / 2,
        578,
        `CAMPAIGN ${progression.completedCount}/${progression.totalLevels}   /   RUNS ${progression.runs}   /   CAREER BEST ${formatScore(
          progression.bestScore
        )} ${progression.bestGrade ?? ''}   /   TOTAL TIME ${(
          progression.totalSurvivalMs / 1000
        ).toFixed(0)}s`,
        {
          fontFamily: 'monospace',
          fontSize: '11px',
          color: '#22d3ee'
        }
      )
      .setOrigin(0.5);

    createButton(this, {
      x: 205,
      y: 620,
      width: 250,
      height: 46,
      label: 'QUICK START / 01',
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
      x: 480,
      y: 620,
      width: 250,
      height: 46,
      label: 'HOW TO PLAY',
      accent: COLOURS.purple,
      onClick: () =>
        this.scene.start(
          SCENE_KEYS.howToPlay
        )
    });

    createButton(this, {
      x: 755,
      y: 620,
      width: 250,
      height: 46,
      label: 'STATISTICS',
      accent: COLOURS.success,
      onClick: () =>
        this.scene.start(
          SCENE_KEYS.stats
        )
    });

createButton(this, {
      x: 205,
      y: 676,
      width: 250,
      height: 40,
      label: 'ACHIEVEMENTS / COLLECTION',
      accent: COLOURS.warning,
      onClick: () =>
        this.scene.start(SCENE_KEYS.achievements)
    });

    createButton(this, {
      x: 480,
      y: 676,
      width: 250,
      height: 40,
      label: 'SHARE CHALLENGE LINK',
      accent: COLOURS.cyan,
      onClick: () =>
        this.scene.start(SCENE_KEYS.share)
    });

    createButton(this, {
      x: 755,
      y: 676,
      width: 250,
      height: 40,
      label: 'SETTINGS',
      accent: COLOURS.success,
      onClick: () =>
        this.scene.start(SCENE_KEYS.settings)
    });
  }
}
