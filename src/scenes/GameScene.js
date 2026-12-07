import Phaser from 'phaser';
import {
  ARENA_BOUNDS,
  CHAOS_CONFIG,
  COLOURS,
  COUNTDOWN_SECONDS,
  PLAYER_CONFIG,
  SCENE_KEYS,
  SCORE_CONFIG
} from '../config/constants.js';
import { ChaosEngine } from '../chaos/ChaosEngine.js';
import { ArenaManager } from '../gameplay/ArenaManager.js';
import { InputManager } from '../gameplay/InputManager.js';
import { ObstacleManager } from '../gameplay/ObstacleManager.js';
import { Player } from '../gameplay/Player.js';
import { getClassicLevel } from '../levels/levelDefinitions.js';
import {
  GAME_MODES,
  getGameModeConfig
} from '../modes/GameModeConfig.js';
import {
  createGridBackground,
  formatLevelId,
  formatScore
} from '../ui/uiFactory.js';

export class GameScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.game);

    this.mode = null;
    this.level = null;
    this.roundDurationSeconds = 0;
    this.roundState = 'idle';
    this.elapsedMs = 0;
    this.score = 0;
    this.collisions = 0;
    this.mutationsSurvived = 0;

    this.arenaManager = null;
    this.inputManager = null;
    this.obstacleManager = null;
    this.player = null;
    this.chaosEngine = null;

    this.timerText = null;
    this.scoreText = null;
    this.integrityText = null;
    this.statusText = null;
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

    this.mode = requestedMode.available
      ? requestedMode
      : getGameModeConfig(GAME_MODES.classic);

    this.level = getClassicLevel(
      data.levelId ?? 1
    );

    this.roundDurationSeconds =
      this.mode.durationType === 'level'
        ? this.level.durationSeconds
        : this.mode.durationSeconds ??
          this.level.durationSeconds;

    this.roundState = 'countdown';
    this.elapsedMs = 0;
    this.score = 0;
    this.collisions = 0;
    this.mutationsSurvived = 0;
  }

  create() {
    this.cameras.main.setBackgroundColor(
      COLOURS.background
    );

    createGridBackground(this, 0.3);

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

    this.events.once(
      Phaser.Scenes.Events.SHUTDOWN,
      this.shutdownScene,
      this
    );
  }

  createChaosEngine() {
    const seed =
      this.mode.id === GAME_MODES.classic
        ? this.level.id * 7919 + 505
        : Date.now();

    const maxActive = Math.min(
      CHAOS_CONFIG.maxActiveMutations,
      this.level.maxActiveMutations ??
        this.mode.maxActiveMutations
    );

    this.chaosEngine = new ChaosEngine(
      this,
      {
        seed,
        difficulty: this.level.difficulty,
        maxActive,
        allowedMutationIds:
          this.level.mutationPool,
        mutationIntervalMinMs:
          this.level
            .mutationIntervalMinMs ??
          this.mode
            .mutationIntervalMinMs,
        mutationIntervalMaxMs:
          this.level
            .mutationIntervalMaxMs ??
          this.mode
            .mutationIntervalMaxMs,
        context: {
          scene: this,
          player: this.player,
          inputManager: this.inputManager,
          arenaManager: this.arenaManager,
          obstacleManager:
            this.obstacleManager,
          onMutationCollision: () =>
            this.handlePlayerHazardCollision(
              null
            )
        },
        onWarning: (mutation) =>
          this.showMutationWarning(mutation),
        onActivate: (mutation) =>
          this.onMutationActivated(mutation),
        onDeactivate: (mutation) =>
          this.onMutationDeactivated(
            mutation
          )
      }
    );
  }

  createHud() {
    this.add.text(
      58,
      24,
      `${this.mode.name} / LEVEL ${formatLevelId(
        this.level.id
      )}`,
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

    this.timerText = this.add
      .text(
        902,
        24,
        this.roundDurationSeconds.toFixed(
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
          Phaser.Input.Keyboard.KeyCodes.ESC,
        p: Phaser.Input.Keyboard.KeyCodes.P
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

  runCountdown() {
    const centreX =
      ARENA_BOUNDS.x +
      ARENA_BOUNDS.width / 2;

    const centreY =
      ARENA_BOUNDS.y +
      ARENA_BOUNDS.height / 2;

    const overlay = this.add
      .rectangle(
        centreX,
        centreY,
        ARENA_BOUNDS.width,
        ARENA_BOUNDS.height,
        COLOURS.background,
        0.72
      )
      .setDepth(80);

    const title = this.add
      .text(
        centreX,
        centreY - 62,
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
          fontSize: '78px',
          fontStyle: 'bold',
          color: '#f5f5f7'
        }
      )
      .setOrigin(0.5)
      .setDepth(81);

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
            return;
          }

          if (count === 0) {
            countText
              .setText('GO')
              .setColor(
                this.level.accent
              );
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
    this.inputManager.setEnabled(true);
    this.chaosEngine.start();

    this.statusText
      .setText('SURVIVE')
      .setColor('#22d3ee');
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

    if (this.roundState !== 'running') {
      return;
    }

    this.elapsedMs += delta;

    this.score +=
      (delta / 1000) *
      SCORE_CONFIG.survivalPerSecond;

    const vector =
      this.inputManager.getMovementVector(
        this.player.x,
        this.player.y
      );

    const acceleration =
      this.inputManager.getAcceleration();

    this.player.update(
      delta,
      vector,
      acceleration
    );

    this.obstacleManager.update();

    const remaining = Math.max(
      0,
      this.roundDurationSeconds -
        this.elapsedMs / 1000
    );

    this.timerText.setText(
      remaining.toFixed(1)
    );

    this.scoreText.setText(
      formatScore(this.score)
    );

    this.integrityText.setText(
      `INTEGRITY ${this.player.integrity}`
    );

    if (remaining <= 0) {
      this.finishRound(true);
    }
  }

  showMutationWarning(mutation) {
    if (this.roundState !== 'running') {
      return;
    }

    this.destroyWarningPanel();

    const centreX =
      ARENA_BOUNDS.x +
      ARENA_BOUNDS.width / 2;

    const centreY =
      ARENA_BOUNDS.y +
      ARENA_BOUNDS.height / 2;

    const panel = this.add
      .rectangle(
        centreX,
        centreY - 60,
        500,
        110,
        COLOURS.backgroundSecondary,
        0.96
      )
      .setStrokeStyle(
        2,
        COLOURS.warning,
        0.9
      )
      .setDepth(70);

    const label = this.add
      .text(
        centreX,
        centreY - 88,
        'MUTATION INCOMING',
        {
          fontFamily: 'monospace',
          fontSize: '12px',
          color: '#fbbf24',
          letterSpacing: 3
        }
      )
      .setOrigin(0.5)
      .setDepth(71);

    const nameText = this.add
      .text(
        centreX,
        centreY - 60,
        mutation.name,
        {
          fontFamily: 'monospace',
          fontSize: '22px',
          fontStyle: 'bold',
          color: '#f5f5f7'
        }
      )
      .setOrigin(0.5)
      .setDepth(71);

    const descText = this.add
      .text(
        centreX,
        centreY - 32,
        mutation.description,
        {
          fontFamily: 'Arial',
          fontSize: '13px',
          color: '#85869a'
        }
      )
      .setOrigin(0.5)
      .setDepth(71);

    this.warningPanel = {
      panel,
      label,
      nameText,
      descText
    };

    this.cameras.main.flash(
      80,
      251,
      191,
      36,
      false
    );

    this.warningEvent =
      this.time.delayedCall(
        CHAOS_CONFIG.warningDurationMs,
        () => {
          this.destroyWarningPanel();
        }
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
      item?.destroy?.();
    }

    this.warningPanel = null;
  }

  onMutationActivated(mutation) {
    this.updateMutationHud();

    this.statusText
      .setText(
        `${mutation.name} ACTIVE`
      )
      .setColor('#fbbf24');
  }

  onMutationDeactivated(mutation) {
    if (this.roundState === 'running') {
      this.mutationsSurvived += 1;

      this.score +=
        SCORE_CONFIG.mutationSurvivedBonus;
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
    }
  }

  updateMutationHud() {
    const activeIds =
      this.chaosEngine?.getActiveIds() ??
      [];

    if (!activeIds.length) {
      this.mutationHud?.setText('');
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
    if (this.roundState !== 'running') {
      return;
    }

    if (!this.player.applyDamage(hazard)) {
      return;
    }

    this.collisions += 1;

    this.score = Math.max(
      0,
      this.score -
        SCORE_CONFIG.collisionPenalty
    );

    this.integrityText
      .setText(
        `INTEGRITY ${this.player.integrity}`
      )
      .setColor('#ff416c');

    this.statusText
      .setText('COLLISION DETECTED')
      .setColor('#ff416c');

    this.cameras.main.shake(
      150,
      0.006
    );

    this.cameras.main.flash(
      100,
      255,
      65,
      108,
      false
    );

    this.time.delayedCall(300, () => {
      if (this.integrityText?.active) {
        this.integrityText.setColor(
          '#f5f5f7'
        );
      }
    });

    if (this.player.integrity <= 0) {
      this.finishRound(false);
    }
  }

  pauseRound() {
    if (this.roundState !== 'running') {
      return;
    }

    this.roundState = 'paused';
    this.inputManager.setEnabled(false);
    this.chaosEngine?.pause();

    this.scene.launch(SCENE_KEYS.pause);
    this.scene.pause();
  }

  resumeRound() {
    if (this.roundState !== 'paused') {
      return;
    }

    this.roundState = 'running';
    this.inputManager.setEnabled(true);
    this.chaosEngine?.resume();

    this.statusText
      .setText('PROTOCOL RESUMED')
      .setColor('#22d3ee');
  }

  finishRound(completed) {
    if (this.roundState === 'finished') {
      return;
    }

    this.roundState = 'finished';
    this.inputManager?.setEnabled(false);
    this.chaosEngine?.stop();
    this.destroyWarningPanel();

    const bonus = completed
      ? SCORE_CONFIG.completionBaseBonus +
        this.level.difficulty *
          SCORE_CONFIG
            .completionDifficultyBonus
      : 0;

    const result = {
      modeId: this.mode.id,
      modeName: this.mode.name,
      levelId: this.level.id,
      completed,
      score: Math.round(
        this.score + bonus
      ),
      survivalMs: this.elapsedMs,
      targetDurationSeconds:
        this.roundDurationSeconds,
      bonus,
      collisions: this.collisions,
      mutationsSurvived:
        this.mutationsSurvived,
      integrity:
        this.player?.integrity ?? 0
    };

    window.CHAOS_PROTOCOL?.runtime?.recordRun(
      result
    );

    this.time.delayedCall(220, () => {
      this.scene.start(
        SCENE_KEYS.results,
        result
      );
    });
  }

  shutdownScene() {
    // Phaser owns teardown of Scene Game Objects, Arcade Physics bodies,
    // colliders, input listeners, and Time events during SHUTDOWN.
    // Manually destroying them here can call into systems that Phaser
    // has already cleared (notably Arcade Physics World.clear()).
    // finishRound() stops the Chaos Engine while the scene is still active;
    // for other shutdown paths, Phaser clears the scene-owned resources.
    this.countdownEvent = null;
    this.warningEvent = null;
    this.warningPanel = null;
    this.collider = null;

    this.chaosEngine = null;
    this.inputManager = null;
    this.obstacleManager = null;
    this.player = null;
    this.arenaManager = null;
    this.pauseKeys = null;
  }
}
