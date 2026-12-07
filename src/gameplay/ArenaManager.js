import Phaser from 'phaser';
import { ARENA_BOUNDS, COLOURS } from '../config/constants.js';

export class ArenaManager {
  constructor(scene, level) {
    this.scene = scene;
    this.level = level;
    this.bounds = { ...ARENA_BOUNDS };
  }

  create() {
    const { x, y, width, height } = this.bounds;
    const centreX = x + width / 2;
    const centreY = y + height / 2;
    const accent = Phaser.Display.Color.HexStringToColor(this.level.accent).color;

    this.scene.add.rectangle(centreX, centreY, width, height, COLOURS.backgroundSecondary, 0.78)
      .setStrokeStyle(2, accent, 0.9);
    this.scene.add.rectangle(centreX, centreY, width - 16, height - 16)
      .setStrokeStyle(1, COLOURS.cyan, 0.22);

    const corners = this.scene.add.graphics();
    const inset = 12;
    const length = 32;
    const left = x + inset;
    const right = x + width - inset;
    const top = y + inset;
    const bottom = y + height - inset;
    corners.lineStyle(2, accent, 0.75);
    corners.lineBetween(left, top, left + length, top);
    corners.lineBetween(left, top, left, top + length);
    corners.lineBetween(right, top, right - length, top);
    corners.lineBetween(right, top, right, top + length);
    corners.lineBetween(left, bottom, left + length, bottom);
    corners.lineBetween(left, bottom, left, bottom - length);
    corners.lineBetween(right, bottom, right - length, bottom);
    corners.lineBetween(right, bottom, right, bottom - length);
    return this;
  }

  clampPoint(x, y, padding = 0) {
    return {
      x: Phaser.Math.Clamp(x, this.bounds.x + padding, this.bounds.x + this.bounds.width - padding),
      y: Phaser.Math.Clamp(y, this.bounds.y + padding, this.bounds.y + this.bounds.height - padding)
    };
  }

  enforceBodyBounds(body, radius, bounce = 0.18) {
    const minX = this.bounds.x + radius;
    const maxX = this.bounds.x + this.bounds.width - radius;
    const minY = this.bounds.y + radius;
    const maxY = this.bounds.y + this.bounds.height - radius;
    if (body.x < minX) { body.x = minX; body.velocity.x = Math.abs(body.velocity.x) * bounce; }
    if (body.x > maxX) { body.x = maxX; body.velocity.x = -Math.abs(body.velocity.x) * bounce; }
    if (body.y < minY) { body.y = minY; body.velocity.y = Math.abs(body.velocity.y) * bounce; }
    if (body.y > maxY) { body.y = maxY; body.velocity.y = -Math.abs(body.velocity.y) * bounce; }
  }
}
