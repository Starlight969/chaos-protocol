import Phaser from 'phaser';
import {
  ARENA_BOUNDS,
  CHAOS_CONFIG,
  COLOURS,
  COUNTDOWN_SECONDS,
  PLAYER_CONFIG,
  SCENE_KEYS
} from '../config/constants.js';
import { ChaosEngine } from '../chaos/ChaosEngine.js';
import { ArenaManager } from '../gameplay/ArenaManager.js';
import { InputManager } from '../gameplay/InputManager.js';
import { ObstacleManager } from '../gameplay/ObstacleManager.js';
import { Player } from '../gameplay/Player.js';
import { ScoreManager } from '../systems/ScoreManager.js';
import {
  getClassicLevel
} from '../levels/levelDefinitions.js';
import {
  GAME_MODES,
  getGameModeConfig
} from '../modes/GameModeConfig.js';
import {
  createDailyChallenge,
  getEndlessPhase,
  normaliseCustomConfig
} from '../modes/ModeRuntime.js';
import {
  createGridBackground,
  formatLevelId,
  formatScore
} from '../ui/uiFactory.js';
import {
  AMBIENCE_TRACKS,
  playAmbience,
  playCue,
  setAmbienceTension,
  SOUND_IDS,
  stopAmbience
} from '../systems/audioBridge.js';
import {
  applySceneAtmosphere,
  createBurstParticles,
  flashTint,
  prefersReducedMotion,
  screenShakeAllowed,
  triggerGlitch,
  triggerRipple
} from '../ui/effects.js';

const MODE_SCORE_MULTIPLIERS =
  Object.freeze({
    [GAME_MODES.classic]: 1,
    [GAME_MODES.endless]: 1.15,
    [GAME_MODES.custom]: 1,
    [GAME_MODES.daily]: 1.25,
    [GAME_MODES.friendDuel]: 1
  });

function resolveFriendChallenge(data) {
  if (data.friendChallenge) {
    return data.friendChallenge;
  }

  return (
    window.CHAOS_PROTOCOL
      ?.challengeManager
      ?.currentChallenge ?? null
  );
}

function canLaunchFriendDuel(data) {
  return Boolean(
    resolveFriendChallenge(data)
  );
}

export class GameScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.game);

    this.mode = null;
    this.level = null;
    this.runConfig = null;
    this.restartData = null;

    this.roundDurationSeconds = null;
    this.roundState = 'idle';
    this.elapsedMs = 0;
    this.scoreManager = null;
    this.collisions = 0;
    this.mutationsSurvived = 0;
    this.activatedMutationIds = null;
    this.activatedMutationLog = null;
    this.endlessPhase = 1;

    this.arenaManager = null;
    this.inputManager = null;
    this.obstacleManager = null;
    this.player = null;
    this.chaosEngine = null;

    this.timerText = null;
    this.scoreText = null;
    this.integrityText = null;
    this.statusText = null;
    this.phaseText = null;
    this.mutationHud = null;
    this.warningPanel = null;
    this.warningEvent = null;
    this.pauseKeys = null;
    this.countdownEvent = null;
    this.collider = null;
  }

  init(data = {}) {
    const requestedMode =
      getGameModeConfig(
        data.modeId ?? GAME_MODES.classic
      );

    const friendDuelAllowed =
      requestedMode.id ===
        GAME_MODES.friendDuel &&
      canLaunchFriendDuel(data);

    this.mode =
      requestedMode.available ||
      friendDuelAllowed
        ? requestedMode
        : getGameModeConfig(
            GAME_MODES.classic
          );

    this.configureRun(data);

    this.roundState = 'countdown';
    this.elapsedMs = 0;
    this.collisions = 0;
    this.mutationsSurvived = 0;
    this.activatedMutationIds =
      new Set();
    this.activatedMutationLog = [];
    this.endlessPhase = 1;
    this.idleMs = 0;
    this.idleWarned = false;
    this.idleAborted = false;

    this.scoreManager =
      new ScoreManager({
        difficulty:
          this.runConfig.difficulty,
        targetDurationSeconds:
          this.roundDurationSeconds,
        modeMultiplier:
          MODE_SCORE_MULTIPLIERS[
            this.mode.id
          ] ?? 1,
        weights:
          this.runConfig.scoringWeights
      });
  }

  configureRun(data) {
    if (
      this.mode.id === GAME_MODES.classic
    ) {
      this.level = getClassicLevel(
        data.levelId ?? 1
      );

      this.runConfig = {
        seed:
          this.level.id * 7919 + 505,
        difficulty:
          this.level.difficulty,
        allowedMutationIds:
          this.level.mutationPool,
        mutationIntervalMinMs:
          this.level
            .mutationIntervalMinMs,
        mutationIntervalMaxMs:
          this.level
            .mutationIntervalMaxMs,
        maxActiveMutations:
          this.level
            .maxActiveMutations,
        scoringWeights: null
      };

      this.roundDurationSeconds =
        this.level.durationSeconds;

      this.restartData = {
        modeId: GAME_MODES.classic,
        levelId: this.level.id
      };

      return;
    }

    if (
      this.mode.id === GAME_MODES.endless
    ) {
      const phase = getEndlessPhase(0);

      this.level =
        this.createModeLevel({
          id: 0,
          name: 'ESCALATION PROTOCOL',
          objective:
            'Survive as long as possible.',
          difficulty: phase.difficulty,
          accent: '#8b5cf6'
        });

      this.runConfig = {
        seed:
          Number(data.seed) ||
          Date.now(),
        difficulty: phase.difficulty,
        allowedMutationIds: null,
        mutationIntervalMinMs:
          phase.mutationIntervalMinMs,
        mutationIntervalMaxMs:
          phase.mutationIntervalMaxMs,
        maxActiveMutations:
          phase.maxActiveMutations,
        scoringWeights: null
      };

      this.roundDurationSeconds =
        null;

      this.restartData = {
        modeId: GAME_MODES.endless
      };

      return;
    }

    if (
      this.mode.id === GAME_MODES.custom
    ) {
      const custom =
        normaliseCustomConfig(
          data.customConfig
        );

      this.level =
        this.createModeLevel({
          id: 0,
          name: 'USER DEFINED',
          objective:
            `Survive ${custom.durationSeconds} seconds.`,
          difficulty: Math.min(
            10,
            3 +
              custom.maxActiveMutations *
                2
          ),
          accent: '#8b5cf6'
        });

      this.runConfig = {
        seed: custom.seed,
        difficulty:
          this.level.difficulty,
        allowedMutationIds:
          custom.selectedMutationIds,
        mutationIntervalMinMs:
          custom.mutationIntervalMinMs,
        mutationIntervalMaxMs:
          custom.mutationIntervalMaxMs,
        maxActiveMutations:
          custom.maxActiveMutations,
        customConfig: custom,
        scoringWeights: null
      };

      this.roundDurationSeconds =
        custom.durationSeconds;

      this.restartData = {
        modeId: GAME_MODES.custom,
        customConfig: custom
      };

      return;
    }

    if (
      this.mode.id ===
      GAME_MODES.friendDuel
    ) {
      const challenge =
        resolveFriendChallenge(data);

      if (!challenge) {
        this.mode =
          getGameModeConfig(
            GAME_MODES.classic
          );

        this.configureRun({
          modeId: GAME_MODES.classic,
          levelId: 1
        });

        return;
      }

      const baseLevel =
        getClassicLevel(
          challenge.levelId
        );

      this.level = {
        ...baseLevel,
        id: challenge.levelId,
        name:
          `DUEL ${challenge.challengeId}`,
        objective:
          `Survive ${challenge.durationSeconds} seconds on the shared challenge.`,
        difficulty:
          challenge.difficulty,
        accent: '#22d3ee',
        durationSeconds:
          challenge.durationSeconds,
        mutationPool:
          challenge.mutationSequence.pool,
        mutationIntervalMinMs:
          challenge.mutationIntervalMinMs,
        mutationIntervalMaxMs:
          challenge.mutationIntervalMaxMs,
        maxActiveMutations:
          challenge.maxActiveMutations
      };

      this.runConfig = {
        seed: challenge.seed,
        difficulty:
          challenge.difficulty,
        allowedMutationIds:
          challenge.mutationSequence.pool,
        mutationIntervalMinMs:
          challenge.mutationIntervalMinMs,
        mutationIntervalMaxMs:
          challenge.mutationIntervalMaxMs,
        maxActiveMutations:
          challenge.maxActiveMutations,
        scoringWeights:
          challenge.scoringRules,
        friendChallenge: challenge
      };

      this.roundDurationSeconds =
        challenge.durationSeconds;

      this.restartData = {
        modeId:
          GAME_MODES.friendDuel,
        friendChallenge: challenge
      };

      return;
    }

    const daily =
      data.dailyChallenge ??
      createDailyChallenge();

    this.level =
      this.createModeLevel({
        id: 0,
        name: `UTC ${daily.dateKey}`,
        objective:
          'Survive the shared 90-second disaster.',
        difficulty:
          daily.difficulty,
        accent: '#ff416c'
      });

    this.runConfig = {
      seed: daily.seed,
      difficulty:
        daily.difficulty,
      allowedMutationIds: null,
      mutationIntervalMinMs:
        daily.mutationIntervalMinMs,
      mutationIntervalMaxMs:
        daily.mutationIntervalMaxMs,
      maxActiveMutations:
        daily.maxActiveMutations,
      dailyChallenge: daily,
      scoringWeights: null
    };

    this.roundDurationSeconds =
      daily.durationSeconds;

    this.restartData = {
      modeId: GAME_MODES.daily,
      dailyChallenge: daily
    };
  }

  createModeLevel({
    id,
    name,
    objective,
    difficulty,
    accent
  }) {
    return {
      id,
      name,
      objective,
      difficulty,
      accent,
      durationSeconds:
        this.roundDurationSeconds ?? 0,
      mutationPool: null,
      mutationIntervalMinMs:
        this.mode
          .mutationIntervalMinMs,
      mutationIntervalMaxMs:
        this.mode
          .mutationIntervalMaxMs,
      maxActiveMutations:
        this.mode.maxActiveMutations
    };
  }

  create() {
    this.cameras.main.setBackgroundColor(
      COLOURS.background
    );

    createGridBackground(this, 0.3);
    playAmbience(AMBIENCE_TRACKS.gameplay);
    this.ambienceTension = 0;
    this.tensionTimer = 0;

    this.arenaManager =
      new ArenaManager(
        this,
        this.level
      ).create();

    this.obstacleManager =
      new ObstacleManager(
        this,
        this.level
      ).create();

    this.player =
      new Player(
        this,
        this.arenaManager
      ).create();

    this.inputManager =
      new InputManager(
        this,
        this.arenaManager
      ).create();

    this.inputManager.setEnabled(false);

    this.createHud();
    this.createMutationHud();
    this.createPauseInput();
    this.createCollisionHandling();
    this.createChaosEngine();
    this.runCountdown();

    applySceneAtmosphere(this, { vignetteAlpha: 0.38 });

    this.events.once(
      Phaser.Scenes.Events.SHUTDOWN,
      this.shutdownScene,
      this
    );
  }

  createChaosEngine() {
    this.chaosEngine =
      new ChaosEngine(this, {
        seed: this.runConfig.seed,
        difficulty:
          this.runConfig.difficulty,
        maxActive: Math.min(
          CHAOS_CONFIG.maxActiveMutations,
          this.runConfig
            .maxActiveMutations
        ),
        allowedMutationIds:
          this.runConfig
            .allowedMutationIds,
        mutationIntervalMinMs:
          this.runConfig
            .mutationIntervalMinMs,
        mutationIntervalMaxMs:
          this.runConfig
            .mutationIntervalMaxMs,
        context: {
          scene: this,
          player: this.player,
          scoreManager: this.scoreManager,
          inputManager:
            this.inputManager,
          arenaManager:
            this.arenaManager,
          obstacleManager:
            this.obstacleManager,
          onMutationCollision: () =>
            this.handlePlayerHazardCollision(
              null
            )
        },
        onWarning: (mutation) =>
          this.showMutationWarning(
            mutation
          ),
        onActivate: (mutation) =>
          this.onMutationActivated(
            mutation
          ),
        onDeactivate: (mutation) =>
          this.onMutationDeactivated(
            mutation
          )
      });
  }

  createHud() {
    const levelLabel =
      this.mode.id ===
        GAME_MODES.classic ||
      this.mode.id ===
        GAME_MODES.friendDuel
        ? ` / LEVEL ${formatLevelId(
            this.level.id
          )}`
        : '';

    this.add.text(
      58,
      24,
      `${this.mode.name}${levelLabel}`,
      {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: this.level.accent,
        letterSpacing: 2
      }
    );

    this.add.text(
      58,
      44,
      this.level.name,
      {
        fontFamily: 'monospace',
        fontSize: '22px',
        fontStyle: 'bold',
        color: '#f5f5f7'
      }
    );

    this.phaseText = this.add
      .text(480, 24, '', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#8b5cf6',
        letterSpacing: 2
      })
      .setOrigin(0.5, 0);

    if (
      this.mode.id === GAME_MODES.endless
    ) {
      this.phaseText.setText(
        'PHASE 01 / DIFFICULTY 2'
      );
    }

    if (
      this.mode.id ===
      GAME_MODES.friendDuel
    ) {
      this.phaseText.setText(
        this.runConfig.friendChallenge
          .challengeId
      );
      this.phaseText.setColor(
        '#22d3ee'
      );
    }

    this.timerText = this.add
      .text(
        902,
        24,
        this.roundDurationSeconds ===
          null
          ? '0.0'
          : this.roundDurationSeconds.toFixed(
              1
            ),
        {
          fontFamily: 'monospace',
          fontSize: '30px',
          fontStyle: 'bold',
          color: '#22d3ee'
        }
      )
      .setOrigin(1, 0);

    this.scoreText = this.add
      .text(
        902,
        64,
        formatScore(0),
        {
          fontFamily: 'monospace',
          fontSize: '16px',
          color: '#f5f5f7'
        }
      )
      .setOrigin(1, 0);

    this.integrityText = this.add
      .text(
        732,
        64,
        `INTEGRITY ${PLAYER_CONFIG.maxIntegrity}`,
        {
          fontFamily: 'monospace',
          fontSize: '16px',
          color: '#f5f5f7'
        }
      )
      .setOrigin(1, 0);

    this.statusText = this.add
      .text(
        480,
        676,
        this.level.objective,
        {
          fontFamily: 'monospace',
          fontSize: '12px',
          color: '#85869a'
        }
      )
      .setOrigin(0.5);

    this.add
      .text(
        58,
        698,
        'MOVE: WASD / ARROWS / CLICK     PAUSE: P / ESC',
        {
          fontFamily: 'monospace',
          fontSize: '11px',
          color: '#4c4d5c'
        }
      )
      .setOrigin(0, 0.5);
  }

  createMutationHud() {
    this.mutationHud = this.add
      .text(480, 82, '', {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#fbbf24',
        align: 'center'
      })
      .setOrigin(0.5)
      .setDepth(10);
  }

  createPauseInput() {
    this.pauseKeys =
      this.input.keyboard.addKeys({
        escape:
          Phaser.Input.Keyboard
            .KeyCodes.ESC,
        p: Phaser.Input.Keyboard
          .KeyCodes.P
      });
  }

  createCollisionHandling() {
    this.collider =
      this.physics.add.overlap(
        this.player.container,
        this.obstacleManager.group,
        (_playerObject, hazard) =>
          this.handlePlayerHazardCollision(
            hazard
          )
      );
  }

  popText(target, scale = 1.24, duration = 200) {
    if (!target || prefersReducedMotion() || !this.tweens) return;
    this.tweens.killTweensOf(target);
    target.setScale(scale);
    this.tweens.add({
      targets: target,
      scale: 1,
      duration,
      ease: 'Back.easeOut'
    });
  }

  spawnFloatingLabel(x, y, text, colour = '#35f2a6') {
    if (prefersReducedMotion() || !this.add || !this.tweens) return;
    const label = this.add
      .text(x, y, text, {
        fontFamily: 'monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: colour,
        letterSpacing: 1
      })
      .setOrigin(0.5)
      .setDepth(75);
    this.tweens.add({
      targets: label,
      y: y - 42,
      alpha: 0,
      duration: 920,
      ease: 'Cubic.easeOut',
      onComplete: () => label.destroy()
    });
  }

  runCountdown() {
    const centreX =
      ARENA_BOUNDS.x +
      ARENA_BOUNDS.width / 2;

    const centreY =
      ARENA_BOUNDS.y +
      ARENA_BOUNDS.height / 2;

    const accentInt = Phaser.Display.Color.HexStringToColor(this.level.accent).color;

    const overlay = this.add
      .rectangle(
        centreX,
        centreY,
        ARENA_BOUNDS.width,
        ARENA_BOUNDS.height,
        COLOURS.background,
        0.74
      )
      .setDepth(80);

    const title = this.add
      .text(
        centreX,
        centreY - 66,
        `${this.mode.name} START`,
        {
          fontFamily: 'monospace',
          fontSize: '18px',
          color: this.level.accent,
          letterSpacing: 3
        }
      )
      .setOrigin(0.5)
      .setDepth(81);

    const countText = this.add
      .text(
        centreX,
        centreY + 14,
        String(COUNTDOWN_SECONDS),
        {
          fontFamily: 'monospace',
          fontSize: '84px',
          fontStyle: 'bold',
          color: '#f5f5f7'
        }
      )
      .setOrigin(0.5)
      .setDepth(81);

    const slamCount = (colour) => {
      if (prefersReducedMotion()) return;
      countText.setScale(1.85);
      this.tweens.killTweensOf(countText);
      this.tweens.add({
        targets: countText,
        scale: 1,
        duration: 340,
        ease: 'Back.easeOut'
      });
      triggerRipple(this, centreX, centreY + 14, colour, 150, 520);
    };

    slamCount(accentInt);

    let count = COUNTDOWN_SECONDS;

    this.countdownEvent =
      this.time.addEvent({
        delay: 740,
        repeat: COUNTDOWN_SECONDS,
        callback: () => {
          count -= 1;

          if (count > 0) {
            countText.setText(
              String(count)
            );
            slamCount(accentInt);
            playCue(SOUND_IDS.countdownTick);

            return;
          }

          if (count === 0) {
            countText
              .setText('GO')
              .setColor(
                this.level.accent
              );
            slamCount(COLOURS.cyan);
            createBurstParticles(this, centreX, centreY + 14, accentInt, 18);

            return;
          }

          overlay.destroy();
          title.destroy();
          countText.destroy();
          this.beginRound();
        }
      });
  }

  beginRound() {
    this.roundState = 'running';
    this.lastUrgentSecond = null;
    playCue(SOUND_IDS.countdownGo);
    triggerGlitch(this, 'soft');
    this.arenaManager?.pulseBorder?.(COLOURS.cyan, 440);
    this.inputManager.setEnabled(true);
    this.chaosEngine.start();

    this.statusText
      .setText('SURVIVE')
      .setColor('#22d3ee');
    this.popText(this.statusText, 1.3, 280);
  }

  update(_time, delta) {
    if (
      this.pauseKeys &&
      (
        Phaser.Input.Keyboard.JustDown(
          this.pauseKeys.escape
        ) ||
        Phaser.Input.Keyboard.JustDown(
          this.pauseKeys.p
        )
      )
    ) {
      this.pauseRound();

      return;
    }

    if (
      this.roundState !== 'running'
    ) {
      return;
    }

    this.elapsedMs += delta;
    this.scoreManager.update(delta);

    const vector =
      this.inputManager
        .getMovementVector(
          this.player.x,
          this.player.y
        );

    const acceleration =
      this.inputManager
        .getAcceleration();

    this.player.update(
      delta,
      vector,
      acceleration
    );

    this.scoreManager
      .recordMovementSample(
        vector,
        this.player.getVelocity()
      );

    this.obstacleManager.update(delta);

    this.tensionTimer -= delta;
    if (this.tensionTimer <= 0) {
      const distance = this.obstacleManager.getClosestHazardDistance();
      const target = Number.isFinite(distance) ? Math.max(0, Math.min(1, 1 - distance / 150)) : 0;
      this.ambienceTension += (target - this.ambienceTension) * 0.35;
      setAmbienceTension(this.ambienceTension);
      this.tensionTimer = 120;
    }

    this.updateIdleWatchdog(delta);

    const avoided =
      this.obstacleManager
        .consumeAvoidedCount?.() ?? 0;

    if (avoided > 0) {
      this.scoreManager
        .recordObstacleAvoided(avoided);
      this.popText(this.scoreText, 1.16, 160);
    }

    if (
      this.mode.id ===
      GAME_MODES.endless
    ) {
      this.updateEndlessMode();

      this.timerText.setText(
        (this.elapsedMs / 1000).toFixed(
          1
        )
      );
    } else {
      const remaining = Math.max(
        0,
        this.roundDurationSeconds -
          this.elapsedMs / 1000
      );

      this.timerText.setText(
        remaining.toFixed(1)
      );

      if (remaining <= 10 && remaining > 0) {
        const whole = Math.ceil(remaining);
        if (whole !== this.lastUrgentSecond) {
          this.lastUrgentSecond = whole;
          this.timerText.setColor(whole <= 5 ? '#ff416c' : '#fbbf24');
          this.popText(this.timerText, whole <= 5 ? 1.28 : 1.16, 220);
        }
      }

      if (remaining <= 0) {
        this.finishRound(true);

        return;
      }
    }

    this.scoreText.setText(
      formatScore(
        this.scoreManager.calculate()
          .finalScore
      )
    );

    this.integrityText.setText(
      `INTEGRITY ${this.player.integrity}`
    );
  }

  updateEndlessMode() {
    const phase =
      getEndlessPhase(this.elapsedMs);

    if (
      phase.phase === this.endlessPhase
    ) {
      return;
    }

    this.endlessPhase = phase.phase;

    this.chaosEngine.difficulty =
      phase.difficulty;

    this.scoreManager.difficulty =
      phase.difficulty;

    this.chaosEngine.maxActive =
      phase.maxActiveMutations;

    this.chaosEngine
      .mutationIntervalMinMs =
      phase.mutationIntervalMinMs;

    this.chaosEngine
      .mutationIntervalMaxMs =
      phase.mutationIntervalMaxMs;

    this.phaseText.setText(
      `PHASE ${String(
        phase.phase
      ).padStart(2, '0')} / DIFFICULTY ${phase.difficulty}`
    );
    this.popText(this.phaseText, 1.32, 260);
    this.arenaManager?.pulseBorder?.(COLOURS.purple, 460);

    this.statusText
      .setText(
        `ESCALATION PHASE ${phase.phase}`
      )
      .setColor('#ff416c');
    this.popText(this.statusText, 1.28, 260);

    if (!prefersReducedMotion()) {
      this.cameras.main.flash(
        140,
        139,
        92,
        246,
        false
      );
    }
  }

  showMutationWarning(mutation) {
    playCue(SOUND_IDS.mutationWarning);

    if (
      this.roundState !== 'running'
    ) {
      return;
    }

    this.destroyWarningPanel();

    const centreX =
      ARENA_BOUNDS.x +
      ARENA_BOUNDS.width / 2;

    const topY = ARENA_BOUNDS.y + 42;

    const panel = this.add
      .rectangle(
        centreX,
        topY,
        560,
        68,
        COLOURS.backgroundSecondary,
        0.94
      )
      .setStrokeStyle(
        2,
        COLOURS.warning,
        0.95
      )
      .setDepth(70);

    const progressBar = this.add
      .rectangle(centreX - 278, topY + 32, 556, 4, COLOURS.warning, 0.95)
      .setOrigin(0, 0.5)
      .setDepth(71);

    const label = this.add
      .text(
        centreX,
        topY - 21,
        'MUTATION INCOMING',
        {
          fontFamily: 'monospace',
          fontSize: '10px',
          color: '#fbbf24',
          letterSpacing: 3
        }
      )
      .setOrigin(0.5)
      .setDepth(71);

    const nameText = this.add
      .text(
        centreX,
        topY - 2,
        mutation.name,
        {
          fontFamily: 'monospace',
          fontSize: '16px',
          fontStyle: 'bold',
          color: '#f5f5f7'
        }
      )
      .setOrigin(0.5)
      .setDepth(71);

    const descText = this.add
      .text(
        centreX,
        topY + 17,
        mutation.description,
        {
          fontFamily: 'Arial',
          fontSize: '11px',
          color: '#85869a',
          wordWrap: { width: 536 }
        }
      )
      .setOrigin(0.5)
      .setDepth(71);

    this.warningPanel = {
      panel,
      progressBar,
      label,
      nameText,
      descText
    };

    if (!prefersReducedMotion() && this.tweens) {
      const items = [panel, progressBar, label, nameText, descText];
      items.forEach((item) => {
        item.y -= 28;
        this.tweens.add({
          targets: item,
          y: item.y + 28,
          duration: 240,
          ease: 'Back.easeOut'
        });
      });

      this.tweens.add({
        targets: progressBar,
        scaleX: 0,
        duration: CHAOS_CONFIG.warningDurationMs,
        ease: 'Linear'
      });

      this.cameras.main.flash(
        80,
        251,
        191,
        36,
        false
      );
    }

    this.warningEvent =
      this.time.delayedCall(
        CHAOS_CONFIG.warningDurationMs,
        () =>
          this.destroyWarningPanel()
      );

    this.chaosEngine?.trackEvent?.(
      this.warningEvent
    );
  }

  destroyWarningPanel() {
    this.warningEvent?.remove(false);
    this.warningEvent = null;

    if (!this.warningPanel) {
      return;
    }

    for (
      const item of
      Object.values(this.warningPanel)
    ) {
      this.tweens?.killTweensOf?.(item);
      item?.destroy?.();
    }

    this.warningPanel = null;
  }

  onMutationActivated(mutation) {
    playCue(SOUND_IDS.mutationActivate);
    triggerGlitch(this, 'normal');
    this.arenaManager?.pulseBorder?.(COLOURS.warning, 420);

    const centreX = ARENA_BOUNDS.x + ARENA_BOUNDS.width / 2;
    const centreY = ARENA_BOUNDS.y + ARENA_BOUNDS.height / 2;
    triggerRipple(this, centreX, centreY, COLOURS.warning, 220, 480);

    if (mutation?.id) {
      this.activatedMutationIds.add(
        mutation.id
      );

      this.activatedMutationLog.push(
        mutation.id
      );
    }

    this.updateMutationHud();
    this.popText(this.mutationHud, 1.24, 240);

    this.statusText
      .setText(
        `${mutation.name} ACTIVE`
      )
      .setColor('#fbbf24');
    this.popText(this.statusText, 1.22, 220);
  }

  onMutationDeactivated(mutation) {
    if (this.roundState === 'shutdown') {
      return;
    }

    playCue(SOUND_IDS.mutationExpire);

    if (
      this.roundState === 'running'
    ) {
      this.mutationsSurvived += 1;

      this.scoreManager
        .recordMutationSurvived(1);
      this.arenaManager?.pulseBorder?.(COLOURS.success, 340);
      this.spawnFloatingLabel(this.player?.x ?? 480, (this.player?.y ?? 360) - 28, '+1 SURVIVED', '#35f2a6');
    }

    this.updateMutationHud();

    if (
      this.roundState === 'running'
    ) {
      this.statusText
        .setText(
          `${mutation.name} ENDED`
        )
        .setColor('#35f2a6');
      this.popText(this.statusText, 1.18, 220);
    }
  }

  updateMutationHud() {
    if (!this.mutationHud?.active) {
      return;
    }

    const activeIds =
      this.chaosEngine?.getActiveIds() ??
      [];

    if (!activeIds.length) {
      this.mutationHud.setText('');

      return;
    }

    this.mutationHud?.setText(
      `ACTIVE: ${activeIds
        .map((id) =>
          id
            .replaceAll('-', ' ')
            .toUpperCase()
        )
        .join('  |  ')}`
    );
  }

  handlePlayerHazardCollision(hazard) {
    if (
      this.roundState !== 'running'
    ) {
      return;
    }

    if (
      !this.player.applyDamage(hazard)
    ) {
      return;
    }

    playCue(SOUND_IDS.collision);
    flashTint(this, COLOURS.danger);
    this.arenaManager?.pulseBorder?.(COLOURS.danger, 360);

    this.collisions += 1;
    this.scoreManager.recordCollision(1);

    this.integrityText
      .setText(
        `INTEGRITY ${this.player.integrity}`
      )
      .setColor('#ff416c');
    this.popText(this.integrityText, 1.32, 240);

    this.statusText
      .setText('COLLISION DETECTED')
      .setColor('#ff416c');
    this.popText(this.statusText, 1.24, 220);

    if (screenShakeAllowed()) {
      this.cameras.main.shake(
        160,
        0.0075
      );
    }

    this.integrityFlashEvent?.remove?.(false);
    this.integrityFlashEvent = this.time.delayedCall(
      300,
      () => {
        if (
          this.integrityText?.active
        ) {
          this.integrityText
            .setColor('#f5f5f7');
        }
      }
    );

    if (
      this.player.integrity <= 0
    ) {
      this.finishRound(false);
    }
  }

  pauseRound() {
    if (
      this.roundState !== 'running'
    ) {
      return;
    }

    this.roundState = 'paused';
    this.inputManager.setEnabled(false);
    this.chaosEngine?.pause();

    this.scene.launch(
      SCENE_KEYS.pause
    );
    this.scene.pause();
  }

  resumeRound() {
    if (
      this.roundState !== 'paused'
    ) {
      return;
    }

    this.roundState = 'running';
    this.inputManager.setEnabled(true);
    this.chaosEngine?.resume();

    this.statusText
      .setText('PROTOCOL RESUMED')
      .setColor('#22d3ee');
  }

  updateIdleWatchdog(delta) {
    const IDLE_WARNING_MS = 4000;
    const IDLE_ABORT_MS = 8000;
    const MOVING_SPEED = 25;

    if (this.idleAborted || !this.inputManager?.enabled || !this.player?.body) {
      return;
    }

    const velocity = this.player.getVelocity();
    const speed = Math.hypot(velocity.x, velocity.y);

    if (speed >= MOVING_SPEED) {
      if (this.idleWarned) {
        this.statusText?.setText('');
        this.statusText?.setColor('#85869a');
        this.idleWarned = false;
      }

      this.idleMs = 0;
      return;
    }

    this.idleMs += delta;

    if (this.idleMs >= IDLE_ABORT_MS) {
      this.idleAborted = true;
      this.statusText?.setText('PROTOCOL ABORTED / NO MOVEMENT DETECTED');
      this.statusText?.setColor('#ff416c');
      this.finishRound(false);
      return;
    }

    if (this.idleMs >= IDLE_WARNING_MS) {
      const remaining = Math.ceil((IDLE_ABORT_MS - this.idleMs) / 1000);
      this.statusText?.setText(`MOVE OR THE PROTOCOL ABORTS IN ${remaining}`);
      this.statusText?.setColor('#fbbf24');

      if (!this.idleWarned) {
        this.idleWarned = true;
        playCue(SOUND_IDS.uiMove);
      }
    }
  }

  finishRound(completed) {
    if (
      this.roundState === 'finished'
    ) {
      return;
    }

    this.roundState = 'finished';
    this.inputManager?.setEnabled(false);
    this.chaosEngine?.stop();
    this.destroyWarningPanel();

    this.scoreManager
      .setSurvivalMs(this.elapsedMs)
      .setCompleted(completed);

    const breakdown =
      this.scoreManager.calculate();

    const runtime =
      window.CHAOS_PROTOCOL?.runtime;

    const previousBest =
      this.mode.id === GAME_MODES.classic
        ? runtime?.getLevelRecord?.(this.level.id) ?? {
            bestScore: 0,
            bestSurvivalMs: 0
          }
        : runtime?.getModeBest?.(this.mode.id) ?? {
            score: 0,
            survivalMs: 0
          };

    const previousBestScore =
      this.mode.id === GAME_MODES.classic
        ? previousBest.bestScore ?? 0
        : previousBest.score ?? 0;

    const previousBestSurvivalMs =
      this.mode.id === GAME_MODES.classic
        ? previousBest.bestSurvivalMs ?? 0
        : previousBest.survivalMs ?? 0;

    const result = {
      modeId: this.mode.id,
      modeName: this.mode.name,
      levelId: this.level.id,
      levelName: this.level.name,
      completed,
      score: breakdown.finalScore,
      grade: breakdown.grade,
      scoreBreakdown: breakdown,
      survivalMs: this.elapsedMs,
      targetDurationSeconds: this.roundDurationSeconds,
      difficulty: this.runConfig.difficulty,
      collisions: this.collisions,
      mutationsSurvived: this.mutationsSurvived,
      activatedMutationIds: [...this.activatedMutationIds],
      activatedMutationLog: [...this.activatedMutationLog],
      mutationPool: this.runConfig.allowedMutationIds,
      customConfig: this.runConfig.customConfig ?? null,
      integrity: this.player?.integrity ?? 0,
      endlessPhase: this.endlessPhase,
      friendChallenge: this.runConfig.friendChallenge ?? null,
      restartData: this.restartData,
      newBest:
        breakdown.finalScore > previousBestScore ||
        (this.mode.id === GAME_MODES.endless && this.elapsedMs > previousBestSurvivalMs)
    };

    playCue(completed ? SOUND_IDS.victory : SOUND_IDS.gameOver);
    triggerGlitch(this, completed ? 'soft' : 'hard');

    runtime?.recordRun(result);

    result.achievementResult = runtime?.lastAchievementResult ?? null;

    if (window.CHAOS_PROTOCOL) {
      window.CHAOS_PROTOCOL.lastRun = result;
    }

    if (result.friendChallenge) {
      window.CHAOS_PROTOCOL?.challengeHistory?.recordAttempt(
        result.friendChallenge.challengeId,
        {
          score: result.score,
          survivalMs: result.survivalMs,
          collisions: result.collisions,
          mutationsSurvived: result.mutationsSurvived,
          grade: result.grade,
          completed: result.completed
        }
      );
    }

    this.finishEvent?.remove?.(false);
    this.finishEvent = this.time.delayedCall(
      220,
      () => {
        this.scene.start(
          SCENE_KEYS.results,
          result
        );
      }
    );
  }

  shutdownScene() {
    this.roundState = 'shutdown';
    this.mutationHud = null;
    this.statusText = null;
    this.timerText = null;
    this.scoreText = null;
    this.integrityText = null;
    this.phaseText = null;

    setAmbienceTension(0);
    stopAmbience();

    this.countdownEvent?.remove(false);
    this.countdownEvent = null;

    this.integrityFlashEvent?.remove?.(false);
    this.integrityFlashEvent = null;

    this.finishEvent?.remove?.(false);
    this.finishEvent = null;

    this.destroyWarningPanel();

    this.collider?.destroy?.();
    this.collider = null;

    this.chaosEngine?.destroy();
    this.chaosEngine = null;

    this.inputManager?.destroy();
    this.inputManager = null;

    this.obstacleManager?.destroy();
    this.obstacleManager = null;

    this.player?.destroy();
    this.player = null;

    this.scoreManager = null;
    this.arenaManager = null;
    this.pauseKeys = null;
    this.activatedMutationIds = null;
    this.activatedMutationLog = null;
  }
}
