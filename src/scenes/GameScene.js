import Phaser from 'phaser';
import {
  ARENA_BOUNDS,
  COLOURS,
  COUNTDOWN_SECONDS,
  SCENE_KEYS
} from '../config/constants.js';
import { getClassicLevel } from '../levels/levelDefinitions.js';
import {
  createGridBackground,
  formatLevelId,
  formatScore
} from '../ui/uiFactory.js';

export class GameScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.game);

    this.level = null;
    this.roundState = 'idle';
    this.elapsedMs = 0;
    this.score = 0;

    this.timerText = null;
    this.scoreText = null;
    this.statusText = null;
    this.pauseKeys = null;
    this.countdownEvent = null;
  }

  init(data = {}) {
    this.level = getClassicLevel(data.levelId ?? 1);
    this.roundState = 'countdown';
    this.elapsedMs = 0;
    this.score = 0;
  }

  create() {
    this.cameras.main.setBackgroundColor(COLOURS.background);

    createGridBackground(this, 0.3);

    this.createArena();
    this.createHud();
    this.createPauseInput();
    this.runCountdown();

    this.events.once(
      Phaser.Scenes.Events.SHUTDOWN,
      () => {
        this.shutdownScene();
      }
    );
  }

  createArena() {
    const accent =
      Phaser.Display.Color.HexStringToColor(
        this.level.accent
      ).color;

    const centreX =
      ARENA_BOUNDS.x +
      ARENA_BOUNDS.width / 2;

    const centreY =
      ARENA_BOUNDS.y +
      ARENA_BOUNDS.height / 2;

    this.add
      .rectangle(
        centreX,
        centreY,
        ARENA_BOUNDS.width,
        ARENA_BOUNDS.height,
        COLOURS.backgroundSecondary,
        0.78
      )
      .setStrokeStyle(2, accent, 0.9);

    this.add
      .rectangle(
        centreX,
        centreY,
        ARENA_BOUNDS.width - 16,
        ARENA_BOUNDS.height - 16
      )
      .setStrokeStyle(1, COLOURS.cyan, 0.22);

    this.add
      .text(
        centreX,
        centreY,
        'ARENA READY\nPLAYER AND OBSTACLES ARRIVE IN MILESTONE 3',
        {
          fontFamily: 'monospace',
          fontSize: '13px',
          color: '#4c4d5c',
          align: 'center',
          lineSpacing: 8
        }
      )
      .setOrigin(0.5);
  }

  createHud() {
    this.add.text(
      58,
      28,
      `LEVEL ${formatLevelId(this.level.id)}`,
      {
        fontFamily: 'monospace',
        fontSize: '13px',
        color: this.level.accent,
        letterSpacing: 2
      }
    );

    this.add.text(58, 48, this.level.name, {
      fontFamily: 'monospace',
      fontSize: '22px',
      fontStyle: 'bold',
      color: '#f5f5f7'
    });

    this.timerText = this.add
      .text(
        ARENA_BOUNDS.x + ARENA_BOUNDS.width,
        30,
        this.level.durationSeconds.toFixed(1),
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
        ARENA_BOUNDS.x + ARENA_BOUNDS.width,
        68,
        formatScore(0),
        {
          fontFamily: 'monospace',
          fontSize: '16px',
          color: '#f5f5f7'
        }
      )
      .setOrigin(1, 0);

    this.statusText = this.add
      .text(
        ARENA_BOUNDS.x + ARENA_BOUNDS.width / 2,
        ARENA_BOUNDS.y + ARENA_BOUNDS.height + 22,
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
        ARENA_BOUNDS.x,
        ARENA_BOUNDS.y + ARENA_BOUNDS.height + 44,
        'PAUSE: P OR ESCAPE',
        {
          fontFamily: 'monospace',
          fontSize: '11px',
          color: '#4c4d5c'
        }
      )
      .setOrigin(0, 0.5);
  }

  createPauseInput() {
    this.pauseKeys = this.input.keyboard.addKeys({
      escape: Phaser.Input.Keyboard.KeyCodes.ESC,
      p: Phaser.Input.Keyboard.KeyCodes.P
    });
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
        'PROTOCOL START',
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

    this.countdownEvent = this.time.addEvent({
      delay: 740,
      repeat: COUNTDOWN_SECONDS,

      callback: () => {
        count -= 1;

        if (count > 0) {
          countText.setText(String(count));
          return;
        }

        if (count === 0) {
          countText
            .setText('GO')
            .setColor(this.level.accent);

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

    this.statusText
      .setText(this.level.objective)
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
    this.score += (delta / 1000) * 100;

    const remainingSeconds = Math.max(
      0,
      this.level.durationSeconds -
        this.elapsedMs / 1000
    );

    this.timerText.setText(
      remainingSeconds.toFixed(1)
    );

    this.scoreText.setText(
      formatScore(this.score)
    );

    if (remainingSeconds <= 0) {
      this.finishRound(true);
    }
  }

  pauseRound() {
    if (this.roundState !== 'running') {
      return;
    }

    this.roundState = 'paused';

    this.scene.launch(SCENE_KEYS.pause);
    this.scene.pause();
  }

  resumeRound() {
    if (this.roundState !== 'paused') {
      return;
    }

    this.roundState = 'running';

    this.statusText
      .setText('PROTOCOL RESUMED')
      .setColor('#22d3ee');
  }

  finishRound(completed) {
    if (this.roundState === 'finished') {
      return;
    }

    this.roundState = 'finished';

    const bonus = completed
      ? 1000 + this.level.difficulty * 150
      : 0;

    const result = {
      levelId: this.level.id,
      completed,
      score: Math.round(this.score + bonus),
      survivalMs: this.elapsedMs,
      bonus
    };

    window.CHAOS_PROTOCOL?.runtime?.recordRun(result);

    this.time.delayedCall(220, () => {
      this.scene.start(
        SCENE_KEYS.results,
        result
      );
    });
  }

  shutdownScene() {
    this.countdownEvent?.remove(false);

    this.countdownEvent = null;
    this.pauseKeys = null;
    this.timerText = null;
    this.scoreText = null;
    this.statusText = null;
  }
}
