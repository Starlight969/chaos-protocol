import Phaser from 'phaser';
import { PLAYER_CONFIG } from '../config/constants.js';

export class InputManager {
  constructor(scene, arenaManager) {
    this.scene = scene;
    this.arenaManager = arenaManager;
    this.keys = null;
    this.pointerTarget = null;
    this.enabled = true;

    this.inverted = false;
    this.mirrorX = false;
    this.mirrorY = false;
    this.accelerationOverride = null;
  }

  create() {
    this.keys = this.scene.input.keyboard.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.W,
      down: Phaser.Input.Keyboard.KeyCodes.S,
      left: Phaser.Input.Keyboard.KeyCodes.A,
      right: Phaser.Input.Keyboard.KeyCodes.D,
      arrowUp: Phaser.Input.Keyboard.KeyCodes.UP,
      arrowDown: Phaser.Input.Keyboard.KeyCodes.DOWN,
      arrowLeft: Phaser.Input.Keyboard.KeyCodes.LEFT,
      arrowRight: Phaser.Input.Keyboard.KeyCodes.RIGHT
    });

    this.scene.input.on('pointerdown', this.handlePointer, this);
    this.scene.input.on('pointermove', this.handlePointerMove, this);
    return this;
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (!this.enabled) this.clearPointerTarget();
  }

  handlePointer(pointer) {
    if (this.enabled) this.setPointerTarget(pointer.worldX, pointer.worldY);
  }

  handlePointerMove(pointer) {
    if (this.enabled && pointer.isDown) this.setPointerTarget(pointer.worldX, pointer.worldY);
  }

  setPointerTarget(x, y) {
    this.pointerTarget = this.arenaManager.clampPoint(x, y, PLAYER_CONFIG.arenaPadding);
  }

  clearPointerTarget() {
    this.pointerTarget = null;
  }

  getMovementVector(playerX, playerY) {
    if (!this.enabled || !this.keys) return { x: 0, y: 0 };

    let x = 0;
    let y = 0;

    if (this.keys.left.isDown || this.keys.arrowLeft.isDown) x -= 1;
    if (this.keys.right.isDown || this.keys.arrowRight.isDown) x += 1;
    if (this.keys.up.isDown || this.keys.arrowUp.isDown) y -= 1;
    if (this.keys.down.isDown || this.keys.arrowDown.isDown) y += 1;

    const magnitude = Math.hypot(x, y);

    if (magnitude > 0) {
      this.clearPointerTarget();
      x = x / magnitude;
      y = y / magnitude;
    } else if (this.pointerTarget) {
      const dx = this.pointerTarget.x - playerX;
      const dy = this.pointerTarget.y - playerY;
      const distance = Math.hypot(dx, dy);

      if (distance <= PLAYER_CONFIG.pointerThreshold) {
        this.clearPointerTarget();
        return { x: 0, y: 0 };
      }

      x = dx / distance;
      y = dy / distance;
    }

    if (this.inverted) { x = -x; y = -y; }
    if (this.mirrorX) x = -x;
    if (this.mirrorY) y = -y;

    return { x, y };
  }

  getAcceleration() {
    return this.accelerationOverride ?? PLAYER_CONFIG.acceleration;
  }

  resetMutationState() {
    this.inverted = false;
    this.mirrorX = false;
    this.mirrorY = false;
    this.accelerationOverride = null;
  }

  destroy() {
    this.scene.input.off('pointerdown', this.handlePointer, this);
    this.scene.input.off('pointermove', this.handlePointerMove, this);
    this.keys = null;
    this.pointerTarget = null;
  }
}
