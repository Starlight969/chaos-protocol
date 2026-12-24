import Phaser from 'phaser';
import {
  ARENA_BOUNDS,
  COLOURS,
  PLAYER_CONFIG
} from '../config/constants.js';

const NEAR_MISS_RADIUS = 34;
const CLEAR_RADIUS = 112;

export class ObstacleManager {
  constructor(scene, level) {
    this.scene = scene;
    this.level = level;
    this.group = null;
    this.hazards = [];
    this.avoidedSinceLastRead = 0;
    this.totalAvoided = 0;
  }

  create() {
    this.group =
      this.scene.physics.add.group({
        allowGravity: false,
        immovable: true
      });

    this.createHazardsForLevel();

    return this;
  }

  createHazardsForLevel() {
    const speed =
      0.75 + this.level.difficulty * 0.09;

    const layouts = [
      { x: 172, y: 200, width: 86, height: 26, vx: 90, vy: 0 },
      { x: 662, y: 218, width: 30, height: 106, vx: -76, vy: 0 },
      { x: 282, y: 552, width: 122, height: 24, vx: 118, vy: 0 },
      { x: 706, y: 530, width: 28, height: 102, vx: -92, vy: 0 },
      { x: 458, y: 356, width: 38, height: 38, vx: 70, vy: 82 },
      { x: 510, y: 178, width: 98, height: 22, vx: 0, vy: 76 }
    ];

    const count = Phaser.Math.Clamp(
      3 + Math.floor(this.level.difficulty / 2),
      3,
      layouts.length
    );

    for (const layout of layouts.slice(0, count)) {
      this.createHazard({
        ...layout,
        vx: layout.vx * speed,
        vy: layout.vy * speed
      });
    }
  }

  createHazard(config) {
    const shadow = this.scene.add.rectangle(config.x + 4, config.y + 7, config.width, config.height, 0x000000, 0.45).setDepth(3);
    const glow = this.scene.add.rectangle(config.x, config.y, config.width + 14, config.height + 14, COLOURS.danger, 0.14)
      .setDepth(4).setBlendMode(Phaser.BlendModes.ADD);
    const hazard = this.scene.add.rectangle(config.x, config.y, config.width, config.height, COLOURS.danger, 0.86);
    hazard.setStrokeStyle(1, COLOURS.text, 0.3).setDepth(5);
    const highlight = this.scene.add.rectangle(config.x, config.y - config.height / 2 + 2, config.width, 2, 0xffffff, 0.3).setDepth(6);

    this.scene.physics.add.existing(hazard);
    hazard.body.setAllowGravity(false);
    hazard.body.setImmovable(true);
    hazard.body.setVelocity(config.vx, config.vy);
    hazard.chaosArmed = false;
    hazard.chaosContact = false;
    hazard.halfWidth = config.width / 2;
    hazard.halfHeight = config.height / 2;
    hazard.chaosShadow = shadow;
    hazard.chaosGlow = glow;
    hazard.chaosHighlight = highlight;
    this.group.add(hazard);
    this.hazards.push(hazard);
    return hazard;
  }

  getPlayerPoint() {
    const player = this.scene?.player;

    if (!player || typeof player.x !== 'number' || typeof player.y !== 'number') {
      return null;
    }

    return { x: player.x, y: player.y };
  }

  getDistanceToHazard(hazard, point) {
    const halfWidth = hazard.halfWidth;
    const halfHeight = hazard.halfHeight;

    const dx = Math.max(
      hazard.x - halfWidth - point.x,
      0,
      point.x - (hazard.x + halfWidth)
    );

    const dy = Math.max(
      hazard.y - halfHeight - point.y,
      0,
      point.y - (hazard.y + halfHeight)
    );

    return Math.hypot(dx, dy);
  }

  getClosestHazardDistance() {
    const point = this.getPlayerPoint();
    if (!point) return Number.POSITIVE_INFINITY;
    let closest = Number.POSITIVE_INFINITY;
    for (const hazard of this.hazards) {
      if (!hazard.active) continue;
      const distance = this.getDistanceToHazard(hazard, point);
      if (distance < closest) closest = distance;
    }
    return closest;
  }

  trackNearMiss(hazard, point) {
    const distance = this.getDistanceToHazard(hazard, point);

    if (distance <= PLAYER_CONFIG.radius) {
      hazard.chaosContact = true;
    }

    if (distance <= NEAR_MISS_RADIUS) {
      hazard.chaosArmed = true;
      return;
    }

    if (!hazard.chaosArmed || distance < CLEAR_RADIUS) {
      return;
    }

    if (!hazard.chaosContact) {
      this.avoidedSinceLastRead += 1;
      this.totalAvoided += 1;
    }

    hazard.chaosArmed = false;
    hazard.chaosContact = false;
  }

  update() {
    const point = this.getPlayerPoint();

    for (const hazard of this.hazards) {
      if (!hazard.active || !hazard.body) {
        continue;
      }

      if (point) this.trackNearMiss(hazard, point);

      hazard.chaosShadow?.setPosition(hazard.x + 4, hazard.y + 7);
      hazard.chaosHighlight?.setPosition(hazard.x, hazard.y - hazard.halfHeight + 2);
      if (hazard.chaosGlow) {
        hazard.chaosGlow.setPosition(hazard.x, hazard.y);
        if (point) {
          const proximity = this.getDistanceToHazard(hazard, point);
          const closeness = Math.max(0, 1 - proximity / CLEAR_RADIUS);
          hazard.chaosGlow.setAlpha(0.14 + closeness * 0.42);
        }
      }

      const halfWidth = hazard.halfWidth;
      const halfHeight = hazard.halfHeight;
      const bounds = this.scene?.arenaManager?.bounds ?? ARENA_BOUNDS;

      const minX = bounds.x + halfWidth + 10;
      const maxX = bounds.x + bounds.width - halfWidth - 10;
      const minY = bounds.y + halfHeight + 10;
      const maxY = bounds.y + bounds.height - halfHeight - 10;

      if (hazard.x <= minX && hazard.body.velocity.x < 0) {
        hazard.x = minX;
        hazard.body.setVelocityX(Math.abs(hazard.body.velocity.x));
      }

      if (hazard.x >= maxX && hazard.body.velocity.x > 0) {
        hazard.x = maxX;
        hazard.body.setVelocityX(-Math.abs(hazard.body.velocity.x));
      }

      if (hazard.y <= minY && hazard.body.velocity.y < 0) {
        hazard.y = minY;
        hazard.body.setVelocityY(Math.abs(hazard.body.velocity.y));
      }

      if (hazard.y >= maxY && hazard.body.velocity.y > 0) {
        hazard.y = maxY;
        hazard.body.setVelocityY(-Math.abs(hazard.body.velocity.y));
      }
    }
  }

  consumeAvoidedCount() {
    const avoided = this.avoidedSinceLastRead ?? 0;
    this.avoidedSinceLastRead = 0;
    return avoided;
  }

  getTotalAvoided() {
    return this.totalAvoided;
  }

  destroy() {
    // The Arcade Physics world and Scene display list own these hazards.
    // During Scene shutdown Phaser is already tearing those systems down,
    // so clearing the Group here can destroy children while their display
    // objects are being removed, causing a second cleanup pass.
    // Release manager references and let Phaser complete scene teardown.
    this.hazards = [];
    this.group = null;
    this.avoidedSinceLastRead = 0;
  }
}
