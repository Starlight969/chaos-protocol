import Phaser from 'phaser';
import { ARENA_BOUNDS, COLOURS } from '../config/constants.js';

export class ArenaManager {
  constructor(scene, level) {
    this.scene = scene;
    this.level = level;
    this.originalBounds = { ...ARENA_BOUNDS };
    this.bounds = { ...ARENA_BOUNDS };
  }

  create() {
    const { x, y, width, height } = this.bounds;
    const centreX = x + width / 2;
    const centreY = y + height / 2;
    const accent = Phaser.Display.Color.HexStringToColor(this.level.accent).color;

    this.scene.add.rectangle(centreX + 5, centreY + 9, width, height, 0x000000, 0.5).setDepth(-3);
    this.scene.add.rectangle(centreX, centreY, width, height, COLOURS.backgroundSecondary, 0.82)
      .setStrokeStyle(2, accent, 0.9).setDepth(-2);

    const floor = this.scene.add.graphics().setDepth(-1);
    const cell = 52;
    floor.lineStyle(1, accent, 0.08);
    for (let gx = x + cell; gx < x + width; gx += cell) floor.lineBetween(gx, y + 4, gx, y + height - 4);
    for (let gy = y + cell; gy < y + height; gy += cell) floor.lineBetween(x + 4, gy, x + width - 4, gy);
    floor.lineStyle(1, COLOURS.cyan, 0.05);
    floor.strokeRect(x + 46, y + 34, width - 92, height - 68);
    floor.strokeRect(x + 92, y + 68, width - 184, height - 136);
    floor.lineStyle(1, accent, 0.12);
    floor.strokeCircle(centreX, centreY, Math.min(width, height) * 0.3);

    this.scene.add.rectangle(centreX, centreY, width - 16, height - 16)
      .setStrokeStyle(1, COLOURS.cyan, 0.22).setDepth(-1);

    const corners = this.scene.add.graphics().setDepth(1);
    const inset = 12, length = 32;
    const left = x + inset, right = x + width - inset;
    const top = y + inset, bottom = y + height - inset;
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
    const bounceX = Math.max(bounce, body.bounce?.x ?? 0);
    const bounceY = Math.max(bounce, body.bounce?.y ?? 0);
    const minX = this.bounds.x + radius;
    const maxX = this.bounds.x + this.bounds.width - radius;
    const minY = this.bounds.y + radius;
    const maxY = this.bounds.y + this.bounds.height - radius;
    if (body.x < minX) { body.x = minX; body.velocity.x = Math.abs(body.velocity.x) * bounceX; }
    if (body.x > maxX) { body.x = maxX; body.velocity.x = -Math.abs(body.velocity.x) * bounceX; }
    if (body.y < minY) { body.y = minY; body.velocity.y = Math.abs(body.velocity.y) * bounceY; }
    if (body.y > maxY) { body.y = maxY; body.velocity.y = -Math.abs(body.velocity.y) * bounceY; }
  }
}
