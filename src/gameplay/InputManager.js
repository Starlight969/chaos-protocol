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
    this.diagonalOnly = false;
    this.controlSwap = false;
    this.stickyControls = false;
    this.accelerationOverride = null;

    this.delayedInputMs = 0;
    this.echoInput = false;
    this.echoDelayMs = 220;
    this.inputHistory = [];
    this.lastRawVector = { x: 0, y: 0 };
    this.stickyVector = { x: 0, y: 0 };
    this.accelerationModifiers = new Map();
    this.invertedModifiers = new Map();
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

    if (!this.enabled) {
      this.clearPointerTarget();
      this.lastRawVector = { x: 0, y: 0 };
      this.stickyVector = { x: 0, y: 0 };
    }
  }

  handlePointer(pointer) {
    if (this.enabled) {
      this.setPointerTarget(pointer.worldX, pointer.worldY);
    }
  }

  handlePointerMove(pointer) {
    if (this.enabled && pointer.isDown) {
      this.setPointerTarget(pointer.worldX, pointer.worldY);
    }
  }

  setPointerTarget(x, y) {
    this.pointerTarget = this.arenaManager.clampPoint(
      x,
      y,
      PLAYER_CONFIG.arenaPadding
    );
  }

  teleportPointerTarget(x, y) {
    this.pointerTarget = this.arenaManager.clampPoint(
      x,
      y,
      PLAYER_CONFIG.arenaPadding
    );
  }

  clearPointerTarget() {
    this.pointerTarget = null;
  }

  getMovementVector(playerX, playerY) {
    if (!this.enabled || !this.keys) {
      return { x: 0, y: 0 };
    }

    const now = this.scene.time.now;
    const rawVector = this.readRawVector(playerX, playerY);

    this.lastRawVector = rawVector;
    this.inputHistory.push({
      time: now,
      vector: rawVector
    });

    const maxHistoryMs = Math.max(
      1500,
      this.delayedInputMs + 500,
      this.echoDelayMs + 500
    );
    while (
      this.inputHistory.length > 0 &&
      now - this.inputHistory[0].time > maxHistoryMs
    ) {
      this.inputHistory.shift();
    }
    while (this.inputHistory.length > 600) {
      this.inputHistory.shift();
    }

    let vector = rawVector;

    if (this.delayedInputMs > 0) {
      vector = this.getHistoricVector(now - this.delayedInputMs);
    }

    if (this.echoInput) {
      const echo = this.getHistoricVector(now - this.echoDelayMs);
      vector = this.normaliseVector({
        x: vector.x * 0.68 + echo.x * 0.52,
        y: vector.y * 0.68 + echo.y * 0.52
      });
    }

    if (this.stickyControls) {
      vector = this.applyStickyControls(vector);
    }

    if (this.controlSwap) {
      vector = {
        x: vector.y,
        y: vector.x
      };
    }

    if (this.diagonalOnly) {
      vector = this.applyDiagonalOnly(vector);
    }

    if (this.inverted) {
      vector = {
        x: -vector.x,
        y: -vector.y
      };
    }

    if (this.mirrorX) {
      vector = {
        ...vector,
        x: -vector.x
      };
    }

    if (this.mirrorY) {
      vector = {
        ...vector,
        y: -vector.y
      };
    }

    return this.normaliseVector(vector);
  }

  readRawVector(playerX, playerY) {
    let x = 0;
    let y = 0;

    if (this.keys.left.isDown || this.keys.arrowLeft.isDown) {
      x -= 1;
    }

    if (this.keys.right.isDown || this.keys.arrowRight.isDown) {
      x += 1;
    }

    if (this.keys.up.isDown || this.keys.arrowUp.isDown) {
      y -= 1;
    }

    if (this.keys.down.isDown || this.keys.arrowDown.isDown) {
      y += 1;
    }

    const magnitude = Math.hypot(x, y);

    if (magnitude > 0) {
      this.clearPointerTarget();

      return {
        x: x / magnitude,
        y: y / magnitude
      };
    }

    if (!this.pointerTarget) {
      return {
        x: 0,
        y: 0
      };
    }

    const dx = this.pointerTarget.x - playerX;
    const dy = this.pointerTarget.y - playerY;
    const distance = Math.hypot(dx, dy);

    if (distance <= PLAYER_CONFIG.pointerThreshold) {
      this.clearPointerTarget();

      return {
        x: 0,
        y: 0
      };
    }

    return {
      x: dx / distance,
      y: dy / distance
    };
  }

  getHistoricVector(targetTime) {
    if (!this.inputHistory.length) {
      return { x: 0, y: 0 };
    }

    for (let index = this.inputHistory.length - 1; index >= 0; index -= 1) {
      if (this.inputHistory[index].time <= targetTime) {
        return this.inputHistory[index].vector;
      }
    }

    return this.inputHistory[0].vector;
  }

  applyStickyControls(vector) {
    const magnitude = Math.hypot(vector.x, vector.y);

    if (magnitude > 0.2) {
      this.stickyVector = vector;
      return vector;
    }

    const next = {
      x: this.stickyVector.x * 0.94,
      y: this.stickyVector.y * 0.94
    };

    if (Math.hypot(next.x, next.y) < 0.01) {
      this.stickyVector = { x: 0, y: 0 };
      return this.stickyVector;
    }

    this.stickyVector = next;
    return next;
  }

  applyDiagonalOnly(vector) {
    const magnitude = Math.hypot(vector.x, vector.y);

    if (magnitude <= 0.05) {
      return { x: 0, y: 0 };
    }

    const xSign = vector.x >= 0 ? 1 : -1;
    const ySign = vector.y >= 0 ? 1 : -1;
    const diagonal = Math.SQRT1_2;

    return {
      x: xSign * diagonal,
      y: ySign * diagonal
    };
  }

  normaliseVector(vector) {
    const magnitude = Math.hypot(vector.x, vector.y);

    if (magnitude <= 1) {
      return vector;
    }

    return {
      x: vector.x / magnitude,
      y: vector.y / magnitude
    };
  }

  setAccelerationModifier(id, value) {
    this.accelerationModifiers.set(id, value);
    this.recomputeAcceleration();
  }

  clearAccelerationModifier(id) {
    this.accelerationModifiers.delete(id);
    this.recomputeAcceleration();
  }

  recomputeAcceleration() {
    let next = null;
    for (const value of this.accelerationModifiers.values()) {
      next = value;
    }
    this.accelerationOverride = next;
  }

  setInvertedModifier(id, value) {
    this.invertedModifiers.set(id, Boolean(value));
    this.recomputeInverted();
  }

  clearInvertedModifier(id) {
    this.invertedModifiers.delete(id);
    this.recomputeInverted();
  }

  recomputeInverted() {
    let inverted = false;
    for (const value of this.invertedModifiers.values()) {
      if (value) {
        inverted = true;
        break;
      }
    }
    this.inverted = inverted;
  }

  getAcceleration() {
    return this.accelerationOverride ?? PLAYER_CONFIG.acceleration;
  }

  resetMutationState() {
    this.inverted = false;
    this.mirrorX = false;
    this.mirrorY = false;
    this.diagonalOnly = false;
    this.controlSwap = false;
    this.stickyControls = false;
    this.accelerationOverride = null;
    this.delayedInputMs = 0;
    this.echoInput = false;
    this.echoDelayMs = 220;
    this.inputHistory = [];
    this.lastRawVector = { x: 0, y: 0 };
    this.stickyVector = { x: 0, y: 0 };
    this.accelerationModifiers.clear();
    this.invertedModifiers.clear();
  }

  destroy() {
    this.scene.input.off('pointerdown', this.handlePointer, this);
    this.scene.input.off('pointermove', this.handlePointerMove, this);
    this.keys = null;
    this.pointerTarget = null;
    this.inputHistory = [];
  }
}