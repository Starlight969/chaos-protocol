import Phaser from 'phaser';
import { COLOURS, SCENE_KEYS } from '../config/constants.js';
import { createButton } from '../ui/uiFactory.js';

export class PauseScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.pause);

    this.keys = null;
  }

  create() {
    this.add
      .rectangle(
        this.scale.width / 2,
        this.scale.height / 2,
        this.scale.width,
        this.scale.height,
        COLOURS.background,
        0.8
      )
      .setDepth(100);

    this.add
      .rectangle(
        this.scale.width / 2,
        this.scale.height / 2,
        430,
        348,
        COLOURS.backgroundSecondary,
        0.98
      )
      .setStrokeStyle(2, COLOURS.purple, 0.85)
      .setDepth(101);

    this.add
      .text(
        this.scale.width / 2,
        246,
        'PROTOCOL PAUSED',
        {
          fontFamily: 'monospace',
          fontSize: '28px',
          fontStyle: 'bold',
          color: '#f5f5f7',
          letterSpacing: 2
        }
      )
      .setOrigin(0.5)
      .setDepth(102);

    this.add
      .text(
        this.scale.width / 2,
        288,
        'The round timer is frozen.',
        {
          fontFamily: 'Arial',
          fontSize: '14px',
          color: '#85869a'
        }
      )
      .setOrigin(0.5)
      .setDepth(102);

    const resume = createButton(this, {
      x: this.scale.width / 2,
      y: 348,
      width: 260,
      height: 46,
      label: 'RESUME',
      accent: COLOURS.cyan,
      onClick: () => this.resumeGame()
    });

    const restart = createButton(this, {
      x: this.scale.width / 2,
      y: 406,
      width: 260,
      height: 46,
      label: 'RESTART',
      accent: COLOURS.purple,
      onClick: () => this.restartGame()
    });

    const exit = createButton(this, {
      x: this.scale.width / 2,
      y: 464,
      width: 260,
      height: 46,
      label: 'EXIT TO MENU',
      accent: COLOURS.danger,
      onClick: () => this.exitToMenu()
    });

    for (const button of [resume, restart, exit]) {
      button.background.setDepth(102);
      button.labelText.setDepth(103);
    }

    this.keys = this.input.keyboard.addKeys({
      escape: Phaser.Input.Keyboard.KeyCodes.ESC,
      p: Phaser.Input.Keyboard.KeyCodes.P
    });
  }

  update() {
    if (!this.keys) {
      return;
    }

    if (
      Phaser.Input.Keyboard.JustDown(
        this.keys.escape
      ) ||
      Phaser.Input.Keyboard.JustDown(
        this.keys.p
      )
    ) {
      this.resumeGame();
    }
  }

  resumeGame() {
    const gameScene =
      this.scene.get(SCENE_KEYS.game);

    this.scene.stop();
    this.scene.resume(SCENE_KEYS.game);

    gameScene?.resumeRound?.();
  }

  restartGame() {
    const gameScene = this.scene.get(SCENE_KEYS.game);
    const restartData = gameScene?.restartData ?? {};

    this.scene.stop();
    this.scene.stop(SCENE_KEYS.game);
    this.scene.start(SCENE_KEYS.game, restartData);
  }

  exitToMenu() {
    this.scene.stop(SCENE_KEYS.game);
    this.scene.start(SCENE_KEYS.menu);
  }
}
