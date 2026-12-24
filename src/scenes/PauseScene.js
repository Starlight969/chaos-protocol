import Phaser from 'phaser';
import { COLOURS, SCENE_KEYS } from '../config/constants.js';
import { animateEntrance, createButton } from '../ui/uiFactory.js';
import { prefersReducedMotion } from '../ui/effects.js';

export class PauseScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.pause);

    this.keys = null;
  }

  create() {
    const cx = this.scale.width / 2;
    const cy = this.scale.height / 2;

    const backdrop = this.add
      .rectangle(cx, cy, this.scale.width, this.scale.height, COLOURS.background, 0.82)
      .setDepth(100);

    const card = this.add
      .rectangle(cx, cy, 430, 354, COLOURS.backgroundSecondary, 0.98)
      .setStrokeStyle(2, COLOURS.purple, 0.85)
      .setDepth(101);

    const topAccent = this.add
      .rectangle(cx, cy - 176, 430, 3, COLOURS.cyan, 0.95)
      .setDepth(102);

    const title = this.add
      .text(cx, 244, 'PROTOCOL PAUSED', {
        fontFamily: 'monospace',
        fontSize: '28px',
        fontStyle: 'bold',
        color: '#f5f5f7',
        letterSpacing: 2
      })
      .setOrigin(0.5)
      .setDepth(102);

    const subtitle = this.add
      .text(cx, 286, 'The round timer is frozen.  [ESC / P]', {
        fontFamily: 'Arial',
        fontSize: '13px',
        color: '#85869a'
      })
      .setOrigin(0.5)
      .setDepth(102);

    const resume = createButton(this, {
      x: cx,
      y: 348,
      width: 268,
      height: 46,
      label: 'RESUME',
      accent: COLOURS.cyan,
      onClick: () => this.resumeGame()
    });

    const restart = createButton(this, {
      x: cx,
      y: 406,
      width: 268,
      height: 46,
      label: 'RESTART',
      accent: COLOURS.purple,
      onClick: () => this.restartGame()
    });

    const exit = createButton(this, {
      x: cx,
      y: 464,
      width: 268,
      height: 46,
      label: 'EXIT TO MENU',
      accent: COLOURS.danger,
      onClick: () => this.exitToMenu()
    });

    for (const button of [resume, restart, exit]) {
      button.setDepth(104);
    }

    if (!prefersReducedMotion() && this.tweens) {
      backdrop.setAlpha(0);
      this.tweens.add({
        targets: backdrop,
        alpha: 0.82,
        duration: 180,
        ease: 'Quad.easeOut'
      });

      card.setScale(0.92);
      topAccent.setScale(0.1, 1);
      this.tweens.add({
        targets: card,
        scale: 1,
        duration: 210,
        ease: 'Back.easeOut'
      });
      this.tweens.add({
        targets: topAccent,
        scaleX: 1,
        duration: 280,
        ease: 'Cubic.easeOut'
      });

      animateEntrance(this, [title, subtitle, resume, restart, exit], {
        offsetY: 10,
        duration: 210,
        stagger: 28,
        delay: 30
      });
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
