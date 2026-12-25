import Phaser from 'phaser';
import {
  ARENA_BOUNDS,
  COLOURS,
  PLAYER_CONFIG
} from '../config/constants.js';

const NEAR_MISS_RADIUS = 34;
const CLEAR_RADIUS = 112;
const CX = ARENA_BOUNDS.x + ARENA_BOUNDS.width / 2; // 480
const CY = ARENA_BOUNDS.y + ARENA_BOUNDS.height / 2; // 375

const MOTION_COLOURS = Object.freeze({
  linear: COLOURS.danger,
  static: COLOURS.warning,
  orbit: 0xec4899,
  pendulum: 0xf97316
});

// Handcrafted hazard blueprints for Classic Levels 1-10.
// Every layout keeps a generous clear spawn zone around (480, 375).
export const LEVEL_HAZARD_PATTERNS = Object.freeze({
  // Level 1: THE BEGINNING — Easy warm-up, wide open center, slow patrol bars + 2 anchored beacons
  1: Object.freeze([
    { x: 200, y: 190, width: 88, height: 24, vx: 68, vy: 0, motion: 'linear' },
    { x: 760, y: 560, width: 88, height: 24, vx: -68, vy: 0, motion: 'linear' },
    { x: 185, y: 540, width: 34, height: 34, vx: 0, vy: 0, motion: 'static' },
    { x: 775, y: 210, width: 34, height: 34, vx: 0, vy: 0, motion: 'static' }
  ]),

  // Level 2: MIRROR WORLD — Twin mirrored gates + vertical sentries + 1 static side divider
  2: Object.freeze([
    { x: 210, y: 195, width: 108, height: 24, vx: 92, vy: 0, motion: 'linear' },
    { x: 750, y: 555, width: 108, height: 24, vx: -92, vy: 0, motion: 'linear' },
    { x: 145, y: 375, width: 24, height: 92, vx: 0, vy: 76, motion: 'linear' },
    { x: 815, y: 375, width: 24, height: 92, vx: 0, vy: -76, motion: 'linear' },
    { x: 480, y: 175, width: 42, height: 42, vx: 0, vy: 0, motion: 'static' }
  ]),

  // Level 3: KEYBOARD CHAOS — Readable crosshair grid lanes + diagonal rover
  3: Object.freeze([
    { x: 200, y: 225, width: 120, height: 22, vx: 106, vy: 0, motion: 'linear' },
    { x: 760, y: 525, width: 120, height: 22, vx: -106, vy: 0, motion: 'linear' },
    { x: 255, y: 195, width: 22, height: 104, vx: 0, vy: 94, motion: 'linear' },
    { x: 705, y: 555, width: 22, height: 104, vx: 0, vy: -94, motion: 'linear' },
    { x: 150, y: 540, width: 32, height: 32, vx: 82, vy: -70, motion: 'linear' }
  ]),

  // Level 4: GRAVITY SHIFT — 4 orbiting drones around center + 2 anchored corner bumpers
  4: Object.freeze([
    { x: CX + 195, y: CY, width: 34, height: 34, vx: 0, vy: 0, motion: 'orbit', radiusX: 210, radiusY: 145, angularSpeed: 0.72, phase: 0 },
    { x: CX - 195, y: CY, width: 34, height: 34, vx: 0, vy: 0, motion: 'orbit', radiusX: 210, radiusY: 145, angularSpeed: 0.72, phase: Math.PI },
    { x: CX, y: CY - 145, width: 30, height: 30, vx: 0, vy: 0, motion: 'orbit', radiusX: 280, radiusY: 185, angularSpeed: -0.58, phase: Math.PI / 2 },
    { x: CX, y: CY + 145, width: 30, height: 30, vx: 0, vy: 0, motion: 'orbit', radiusX: 280, radiusY: 185, angularSpeed: -0.58, phase: (Math.PI * 3) / 2 },
    { x: 150, y: 175, width: 36, height: 36, vx: 0, vy: 0, motion: 'static' },
    { x: 810, y: 575, width: 36, height: 36, vx: 0, vy: 0, motion: 'static' }
  ]),

  // Level 5: SPIN CYCLE — Kinetic diagonal ricochet strikers + sweeping edge turbine arms
  5: Object.freeze([
    { x: 165, y: 175, width: 34, height: 34, vx: 118, vy: 102, motion: 'linear' },
    { x: 795, y: 175, width: 34, height: 34, vx: -112, vy: 108, motion: 'linear' },
    { x: 165, y: 575, width: 34, height: 34, vx: 108, vy: -114, motion: 'linear' },
    { x: 795, y: 575, width: 34, height: 34, vx: -116, vy: -96, motion: 'linear' },
    { x: 480, y: 165, width: 146, height: 22, vx: 132, vy: 0, motion: 'linear' },
    { x: 480, y: 585, width: 146, height: 22, vx: -132, vy: 0, motion: 'linear' }
  ]),

  // Level 6: BLIND SPOT — Wide stealth sweeping bars + darting drones + 2 ambush pillars
  6: Object.freeze([
    { x: 240, y: 205, width: 154, height: 24, vx: 120, vy: 0, motion: 'linear' },
    { x: 720, y: 545, width: 154, height: 24, vx: -120, vy: 0, motion: 'linear' },
    { x: 145, y: 375, width: 30, height: 30, vx: 128, vy: 92, motion: 'linear' },
    { x: 815, y: 375, width: 30, height: 30, vx: -128, vy: -92, motion: 'linear' },
    { x: CX, y: CY - 165, width: 34, height: 34, vx: 0, vy: 0, motion: 'orbit', radiusX: 255, radiusY: 165, angularSpeed: 0.9, phase: -Math.PI / 2 },
    { x: 220, y: 515, width: 38, height: 38, vx: 0, vy: 0, motion: 'static' },
    { x: 740, y: 235, width: 38, height: 38, vx: 0, vy: 0, motion: 'static' }
  ]),

  // Level 7: DOUBLE TROUBLE — Counter-rotating twin orbital rings + vertical curtains
  7: Object.freeze([
    { x: CX + 170, y: CY, width: 32, height: 32, vx: 0, vy: 0, motion: 'orbit', radiusX: 175, radiusY: 135, angularSpeed: 1.05, phase: 0 },
    { x: CX - 170, y: CY, width: 32, height: 32, vx: 0, vy: 0, motion: 'orbit', radiusX: 175, radiusY: 135, angularSpeed: 1.05, phase: Math.PI },
    { x: CX, y: CY - 190, width: 34, height: 34, vx: 0, vy: 0, motion: 'orbit', radiusX: 305, radiusY: 205, angularSpeed: -0.78, phase: 0.6 },
    { x: CX, y: CY + 190, width: 34, height: 34, vx: 0, vy: 0, motion: 'orbit', radiusX: 305, radiusY: 205, angularSpeed: -0.78, phase: Math.PI + 0.6 },
    { x: 130, y: 220, width: 24, height: 118, vx: 0, vy: 128, motion: 'linear' },
    { x: 830, y: 530, width: 24, height: 118, vx: 0, vy: -128, motion: 'linear' },
    { x: 480, y: 150, width: 92, height: 22, vx: 138, vy: 0, motion: 'linear' }
  ]),

  // Level 8: TIME WARP — Rhythm pendulum clock bars + diagonal bounce cores + express bar
  8: Object.freeze([
    { x: 220, y: CY, width: 26, height: 124, vx: 0, vy: 0, motion: 'pendulum', axis: 'y', anchorX: 195, anchorY: CY, amplitude: 165, freq: 1.35, phase: 0 },
    { x: 350, y: CY, width: 26, height: 110, vx: 0, vy: 0, motion: 'pendulum', axis: 'y', anchorX: 335, anchorY: CY, amplitude: 155, freq: 1.6, phase: Math.PI / 2 },
    { x: 610, y: CY, width: 26, height: 110, vx: 0, vy: 0, motion: 'pendulum', axis: 'y', anchorX: 625, anchorY: CY, amplitude: 155, freq: 1.6, phase: (Math.PI * 3) / 2 },
    { x: 740, y: CY, width: 26, height: 124, vx: 0, vy: 0, motion: 'pendulum', axis: 'y', anchorX: 765, anchorY: CY, amplitude: 165, freq: 1.35, phase: Math.PI },
    { x: 160, y: 165, width: 32, height: 32, vx: 140, vy: 118, motion: 'linear' },
    { x: 800, y: 585, width: 32, height: 32, vx: -140, vy: -118, motion: 'linear' },
    { x: CX, y: 160, width: 130, height: 22, vx: 156, vy: 0, motion: 'linear' }
  ]),

  // Level 9: CONTROL ROULETTE — Fortress pillars + diagonal strikers + orbiting shields + sweepers
  9: Object.freeze([
    { x: 255, y: 240, width: 42, height: 42, vx: 0, vy: 0, motion: 'static' },
    { x: 705, y: 510, width: 42, height: 42, vx: 0, vy: 0, motion: 'static' },
    { x: 150, y: 575, width: 30, height: 30, vx: 148, vy: -124, motion: 'linear' },
    { x: 810, y: 175, width: 30, height: 30, vx: -148, vy: 124, motion: 'linear' },
    { x: CX, y: 155, width: 134, height: 22, vx: 162, vy: 0, motion: 'linear' },
    { x: CX, y: 595, width: 134, height: 22, vx: -162, vy: 0, motion: 'linear' },
    { x: CX + 220, y: CY, width: 30, height: 30, vx: 0, vy: 0, motion: 'orbit', radiusX: 250, radiusY: 165, angularSpeed: 1.15, phase: 0 },
    { x: CX - 220, y: CY, width: 30, height: 30, vx: 0, vy: 0, motion: 'orbit', radiusX: 250, radiusY: 165, angularSpeed: 1.15, phase: Math.PI }
  ]),

  // Level 10: TOTAL CHAOS — Full gauntlet: dual orbits + strikers + pendulums + sweeping gates
  10: Object.freeze([
    { x: CX + 170, y: CY, width: 30, height: 30, vx: 0, vy: 0, motion: 'orbit', radiusX: 185, radiusY: 140, angularSpeed: 1.25, phase: 0 },
    { x: CX - 170, y: CY, width: 30, height: 30, vx: 0, vy: 0, motion: 'orbit', radiusX: 185, radiusY: 140, angularSpeed: 1.25, phase: Math.PI },
    { x: CX, y: CY - 190, width: 32, height: 32, vx: 0, vy: 0, motion: 'orbit', radiusX: 315, radiusY: 208, angularSpeed: -0.95, phase: Math.PI / 2 },
    { x: CX, y: CY + 190, width: 32, height: 32, vx: 0, vy: 0, motion: 'orbit', radiusX: 315, radiusY: 208, angularSpeed: -0.95, phase: (Math.PI * 3) / 2 },
    { x: 145, y: 170, width: 32, height: 32, vx: 158, vy: 132, motion: 'linear' },
    { x: 815, y: 580, width: 32, height: 32, vx: -158, vy: -132, motion: 'linear' },
    { x: CX, y: 148, width: 148, height: 22, vx: 176, vy: 0, motion: 'linear' },
    { x: CX, y: 602, width: 148, height: 22, vx: -176, vy: 0, motion: 'linear' },
    { x: 155, y: CY, width: 24, height: 112, vx: 0, vy: 0, motion: 'pendulum', axis: 'y', anchorX: 145, anchorY: CY, amplitude: 175, freq: 1.85, phase: 0 },
    { x: 805, y: CY, width: 24, height: 112, vx: 0, vy: 0, motion: 'pendulum', axis: 'y', anchorX: 815, anchorY: CY, amplitude: 175, freq: 1.85, phase: Math.PI }
  ])
});

export class ObstacleManager {
  constructor(scene, level) {
    this.scene = scene;
    this.level = level;
    this.group = null;
    this.hazards = [];
    this.avoidedSinceLastRead = 0;
    this.totalAvoided = 0;
    this.patternTime = 0;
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

  getLayoutsForLevel() {
    const levelId = Number(this.level?.id) || 0;
    if (LEVEL_HAZARD_PATTERNS[levelId]) {
      return LEVEL_HAZARD_PATTERNS[levelId];
    }

    // Dynamic escalating layouts for Endless, Daily, Custom, and Friend Duel.
    const difficulty = Phaser.Math.Clamp(Number(this.level?.difficulty) || 3, 1, 10);
    const speed = 0.8 + difficulty * 0.085;
    const pool = [
      { x: 190, y: 190, width: 104, height: 24, vx: 104 * speed, vy: 0, motion: 'linear' },
      { x: 770, y: 560, width: 104, height: 24, vx: -104 * speed, vy: 0, motion: 'linear' },
      { x: 150, y: CY, width: 24, height: 104, vx: 0, vy: 94 * speed, motion: 'linear' },
      { x: 810, y: CY, width: 24, height: 104, vx: 0, vy: -94 * speed, motion: 'linear' },
      { x: CX + 205, y: CY, width: 32, height: 32, vx: 0, vy: 0, motion: 'orbit', radiusX: 215, radiusY: 150, angularSpeed: 0.65 + difficulty * 0.05, phase: 0 },
      { x: CX - 205, y: CY, width: 32, height: 32, vx: 0, vy: 0, motion: 'orbit', radiusX: 215, radiusY: 150, angularSpeed: 0.65 + difficulty * 0.05, phase: Math.PI },
      { x: 170, y: 540, width: 32, height: 32, vx: 112 * speed, vy: -98 * speed, motion: 'linear' },
      { x: 790, y: 210, width: 36, height: 36, vx: 0, vy: 0, motion: 'static' }
    ];

    const count = Phaser.Math.Clamp(3 + Math.floor(difficulty / 2), 4, pool.length);
    return pool.slice(0, count);
  }

  createHazardsForLevel() {
    for (const layout of this.getLayoutsForLevel()) {
      this.createHazard(layout);
    }
  }

  createHazard(config) {
    const motion = config.motion ?? 'linear';
    const baseColour = MOTION_COLOURS[motion] ?? COLOURS.danger;

    const shadow = this.scene.add.rectangle(config.x + 4, config.y + 7, config.width, config.height, 0x000000, 0.45).setDepth(3);
    const glow = this.scene.add.rectangle(config.x, config.y, config.width + 14, config.height + 14, baseColour, 0.16)
      .setDepth(4).setBlendMode(Phaser.BlendModes.ADD);
    const hazard = this.scene.add.rectangle(config.x, config.y, config.width, config.height, baseColour, 0.88);
    hazard.setStrokeStyle(motion === 'static' ? 2 : 1, motion === 'static' ? COLOURS.cyan : COLOURS.text, motion === 'static' ? 0.72 : 0.32).setDepth(5);
    const highlight = this.scene.add.rectangle(config.x, config.y - config.height / 2 + 2, config.width, 2, 0xffffff, 0.34).setDepth(6);

    const coreDot = motion === 'static' || motion === 'orbit'
      ? this.scene.add.circle(config.x, config.y, 5, motion === 'static' ? COLOURS.cyan : COLOURS.text, 0.9).setDepth(6)
      : null;

    this.scene.physics.add.existing(hazard);
    this.group.add(hazard);

    // Apply body settings AFTER group.add so group defaults never overwrite velocity.
    hazard.body.setAllowGravity(false);
    hazard.body.setImmovable(true);
    const usesParametricMotion = motion === 'orbit' || motion === 'pendulum';
    if (typeof hazard.body.setMoves === 'function') {
      hazard.body.setMoves(!usesParametricMotion);
    } else {
      hazard.body.moves = !usesParametricMotion;
    }
    hazard.body.setVelocity(config.vx ?? 0, config.vy ?? 0);

    hazard.chaosArmed = false;
    hazard.chaosContact = false;
    hazard.chaosMotion = motion;
    hazard.chaosBaseColour = baseColour;
    hazard.chaosConfig = { ...config };
    hazard.chaosSpeedMultiplier = 1;
    hazard.halfWidth = config.width / 2;
    hazard.halfHeight = config.height / 2;
    hazard.chaosShadow = shadow;
    hazard.chaosGlow = glow;
    hazard.chaosHighlight = highlight;
    hazard.chaosCore = coreDot;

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

  update(delta = 16.67) {
    const dtSeconds = Math.min(0.05, Math.max(0.001, (Number(delta) || 16.67) / 1000));
    const physicsScale = this.scene?.physics?.world?.timeScale ? 1 / this.scene.physics.world.timeScale : 1;
    this.patternTime += dtSeconds * physicsScale;

    const point = this.getPlayerPoint();
    const bounds = this.scene?.arenaManager?.bounds ?? ARENA_BOUNDS;
    const liveCx = bounds.x + bounds.width / 2;
    const liveCy = bounds.y + bounds.height / 2;

    for (const hazard of this.hazards) {
      if (!hazard.active || !hazard.body) {
        continue;
      }

      const speedMult = hazard.chaosSpeedMultiplier ?? 1;
      const motion = hazard.chaosMotion ?? 'linear';
      const cfg = hazard.chaosConfig ?? {};

      // Parametric motions still keep body.velocity in sync and only switch to bouncing
      // linear motion when moving-obstacles launches a stationary hazard.
      if (motion === 'orbit' && !hazard.chaosOverrideLinear) {
        hazard.chaosPhase = (hazard.chaosPhase ?? cfg.phase ?? 0) + (cfg.angularSpeed ?? 0.8) * speedMult * dtSeconds * physicsScale;
        const maxRx = Math.max(40, bounds.width / 2 - hazard.halfWidth - 20);
        const maxRy = Math.max(40, bounds.height / 2 - hazard.halfHeight - 20);
        const rx = Math.min(cfg.radiusX ?? 190, maxRx);
        const ry = Math.min(cfg.radiusY ?? 140, maxRy);
        const nextX = liveCx + Math.cos(hazard.chaosPhase) * rx;
        const nextY = liveCy + Math.sin(hazard.chaosPhase) * ry;
        hazard.setPosition(nextX, nextY);
        hazard.body.updateFromGameObject?.();
        hazard.body.velocity.x = (nextX - (hazard.chaosPrevX ?? nextX)) / dtSeconds;
        hazard.body.velocity.y = (nextY - (hazard.chaosPrevY ?? nextY)) / dtSeconds;
        hazard.chaosPrevX = nextX;
        hazard.chaosPrevY = nextY;
      } else if (motion === 'pendulum' && !hazard.chaosOverrideLinear) {
        hazard.chaosPhase = (hazard.chaosPhase ?? cfg.phase ?? 0) + (cfg.freq ?? 1.4) * speedMult * dtSeconds * physicsScale;
        const axis = cfg.axis ?? 'y';
        const anchorX = Phaser.Math.Clamp(cfg.anchorX ?? hazard.x, bounds.x + hazard.halfWidth + 16, bounds.x + bounds.width - hazard.halfWidth - 16);
        const anchorY = Phaser.Math.Clamp(cfg.anchorY ?? hazard.y, bounds.y + hazard.halfHeight + 16, bounds.y + bounds.height - hazard.halfHeight - 16);
        let nextX = anchorX;
        let nextY = anchorY;
        if (axis === 'x') {
          const maxAmp = Math.max(20, Math.min(anchorX - (bounds.x + hazard.halfWidth + 12), bounds.x + bounds.width - hazard.halfWidth - 12 - anchorX));
          nextX = anchorX + Math.sin(hazard.chaosPhase) * Math.min(cfg.amplitude ?? 120, maxAmp);
        } else {
          const maxAmp = Math.max(20, Math.min(anchorY - (bounds.y + hazard.halfHeight + 12), bounds.y + bounds.height - hazard.halfHeight - 12 - anchorY));
          nextY = anchorY + Math.sin(hazard.chaosPhase) * Math.min(cfg.amplitude ?? 140, maxAmp);
        }
        hazard.setPosition(nextX, nextY);
        hazard.body.updateFromGameObject?.();
        hazard.body.velocity.x = (nextX - (hazard.chaosPrevX ?? nextX)) / dtSeconds;
        hazard.body.velocity.y = (nextY - (hazard.chaosPrevY ?? nextY)) / dtSeconds;
        hazard.chaosPrevX = nextX;
        hazard.chaosPrevY = nextY;
      }

      if (point) this.trackNearMiss(hazard, point);

      hazard.chaosShadow?.setPosition(hazard.x + 4, hazard.y + 7);
      hazard.chaosHighlight?.setPosition(hazard.x, hazard.y - hazard.halfHeight + 2);
      hazard.chaosCore?.setPosition(hazard.x, hazard.y);
      if (hazard.chaosGlow) {
        hazard.chaosGlow.setPosition(hazard.x, hazard.y);
        if (point) {
          const proximity = this.getDistanceToHazard(hazard, point);
          const closeness = Math.max(0, 1 - proximity / CLEAR_RADIUS);
          const surgeBoost = speedMult > 1 ? 0.14 : 0;
          hazard.chaosGlow.setAlpha(0.16 + closeness * 0.42 + surgeBoost);
        }
      }

      const halfWidth = hazard.halfWidth;
      const halfHeight = hazard.halfHeight;

      if ((motion === 'orbit' || motion === 'pendulum') && !hazard.chaosOverrideLinear) {
        continue;
      }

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
