import Phaser from 'phaser';
import { ARENA_BOUNDS, COLOURS } from '../config/constants.js';

export class ObstacleManager {
  constructor(scene, level) {
    this.scene = scene;
    this.level = level;
    this.group = null;
    this.hazards = [];
  }

  create() {
    this.group = this.scene.physics.add.group({ allowGravity: false, immovable: true });
    this.createHazardsForLevel();
    return this;
  }

  createHazardsForLevel() {
    const speed = 0.75 + this.level.difficulty * 0.09;
    const layouts = [
      { x: 172, y: 200, width: 86, height: 26, vx: 90, vy: 0 },
      { x: 662, y: 218, width: 30, height: 106, vx: -76, vy: 0 },
      { x: 282, y: 552, width: 122, height: 24, vx: 118, vy: 0 },
      { x: 706, y: 530, width: 28, height: 102, vx: -92, vy: 0 },
      { x: 458, y: 356, width: 38, height: 38, vx: 70, vy: 82 },
      { x: 510, y: 178, width: 98, height: 22, vx: 0, vy: 76 }
    ];
    const count = Phaser.Math.Clamp(3 + Math.floor(this.level.difficulty / 2), 3, layouts.length);
    for (const layout of layouts.slice(0, count)) {
      this.createHazard({ ...layout, vx: layout.vx * speed, vy: layout.vy * speed });
    }
  }

  createHazard(config) {
    const hazard = this.scene.add.rectangle(config.x, config.y, config.width, config.height, COLOURS.danger, 0.86);
    hazard.setStrokeStyle(1, COLOURS.text, 0.24).setDepth(5);
    this.scene.physics.add.existing(hazard);
    hazard.body.setAllowGravity(false);
    hazard.body.setImmovable(true);
    hazard.body.setVelocity(config.vx, config.vy);
    this.group.add(hazard);
    this.hazards.push(hazard);
    return hazard;
  }

  update() {
    for (const hazard of this.hazards) {
      if (!hazard.active || !hazard.body) continue;
      const halfWidth = hazard.width / 2;
      const halfHeight = hazard.height / 2;
      const minX = ARENA_BOUNDS.x + halfWidth + 10;
      const maxX = ARENA_BOUNDS.x + ARENA_BOUNDS.width - halfWidth - 10;
      const minY = ARENA_BOUNDS.y + halfHeight + 10;
      const maxY = ARENA_BOUNDS.y + ARENA_BOUNDS.height - halfHeight - 10;
      if (hazard.x <= minX && hazard.body.velocity.x < 0) { hazard.x = minX; hazard.body.setVelocityX(Math.abs(hazard.body.velocity.x)); }
      if (hazard.x >= maxX && hazard.body.velocity.x > 0) { hazard.x = maxX; hazard.body.setVelocityX(-Math.abs(hazard.body.velocity.x)); }
      if (hazard.y <= minY && hazard.body.velocity.y < 0) { hazard.y = minY; hazard.body.setVelocityY(Math.abs(hazard.body.velocity.y)); }
      if (hazard.y >= maxY && hazard.body.velocity.y > 0) { hazard.y = maxY; hazard.body.setVelocityY(-Math.abs(hazard.body.velocity.y)); }
    }
  }

  consumeAvoidedCount() {
    const avoided=this.avoidedSinceLastRead??0;
    this.avoidedSinceLastRead=0;
    return avoided;
  }

  destroy() {
    // Arcade Physics Group.clear(..., true) destroys each child itself.
    // Do not destroy hazards individually first, or Phaser can attempt
    // to clean up already-destroyed Game Objects during scene shutdown.
    if (this.group) {
      this.group.clear(true, true);
    }

    this.hazards = [];
    this.group = null;
  }
}
