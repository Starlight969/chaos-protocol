import Phaser from 'phaser';
import { COLOURS, PLAYER_CONFIG } from '../config/constants.js';

const TRAIL_POOL_SIZE = 12;

export class Player {
  constructor(scene, arenaManager) {
    this.scene = scene;
    this.arenaManager = arenaManager;
    this.integrity = PLAYER_CONFIG.maxIntegrity;
    this.invulnerableUntil = 0;
    this.container = null;
    this.body = null;
    this.core = null;
    this.ring = null;
    this.eye = null;
    this.trailTimer = 0;
    this.trailPool = [];
    this.trailCursor = 0;
  }

  create() {
    const bounds = this.arenaManager.bounds;
    const start = this.arenaManager.clampPoint(
      bounds.x + bounds.width / 2,
      bounds.y + bounds.height / 2,
      PLAYER_CONFIG.arenaPadding
    );

    this.container = this.scene.add.container(start.x, start.y);
    this.ring = this.scene.add.circle(0, 0, PLAYER_CONFIG.radius + 7).setStrokeStyle(2, COLOURS.text, 0.88);
    this.core = this.scene.add.circle(0, 0, PLAYER_CONFIG.radius, COLOURS.cyan, 1);
    this.eye = this.scene.add.circle(6, 5, 5, COLOURS.background, 1);
    this.container.add([this.ring, this.core, this.eye]);

    this.scene.physics.add.existing(this.container);
    this.body = this.container.body;
    this.body.setCircle(PLAYER_CONFIG.radius, -PLAYER_CONFIG.radius, -PLAYER_CONFIG.radius);
    this.body.setCollideWorldBounds(false);
    this.body.setAllowGravity(false);
    this.body.setDamping(true);
    this.body.setDrag(PLAYER_CONFIG.drag);
    this.body.setMaxVelocity(PLAYER_CONFIG.maxSpeed);

    this.createTrailPool();

    return this;
  }

  createTrailPool() {
    for (let index = 0; index < TRAIL_POOL_SIZE; index += 1) {
      const particle = this.scene.add
        .circle(0, 0, 3, COLOURS.cyan, 0)
        .setDepth(2)
        .setVisible(false);

      this.trailPool.push(particle);
    }
  }

  spawnTrailParticle(radius) {
    const particle = this.trailPool[this.trailCursor];

    this.trailCursor = (this.trailCursor + 1) % this.trailPool.length;

    this.scene.tweens.killTweensOf(particle);

    particle.setPosition(this.container.x, this.container.y);
    particle.setScale(radius / 3);
    particle.setAlpha(0.28);
    particle.setVisible(true);

    this.scene.tweens.add({
      targets: particle,
      alpha: 0,
      scale: 0.25,
      duration: 320,
      ease: 'Sine.easeOut',
      onComplete: () => particle.setVisible(false)
    });
  }

  update(delta, inputVector, acceleration = PLAYER_CONFIG.acceleration) {
    this.body.setAcceleration(inputVector.x * acceleration, inputVector.y * acceleration);
    this.arenaManager.enforceBodyBounds(this.body, PLAYER_CONFIG.radius + 6, PLAYER_CONFIG.bounce);

    const seconds = delta / 1000;
    const speed = Math.hypot(this.body.velocity.x, this.body.velocity.y);

    this.ring.rotation += seconds * 1.8;

    if (speed > 30) {
      const angle = Math.atan2(this.body.velocity.y, this.body.velocity.x);
      this.eye.setPosition(Math.cos(angle) * 7, Math.sin(angle) * 7);
    } else if (inputVector.x === 0 && inputVector.y === 0) {
      this.eye.setPosition(6, 5);
    }

    this.container.setAlpha(
      this.isInvulnerable()
        ? (Math.floor(this.scene.time.now / 90) % 2 === 0 ? 0.45 : 1)
        : 1
    );

    this.trailTimer -= delta;

    if (speed > 80 && this.trailTimer <= 0) {
      this.spawnTrailParticle(Phaser.Math.Between(2, 5));
      this.trailTimer = 42;
    }
  }

  isInvulnerable() {
    return this.scene.time.now < this.invulnerableUntil;
  }

  applyDamage(sourceObject) {
    if (this.isInvulnerable()) return false;
    this.integrity = Math.max(0, this.integrity - 1);
    this.invulnerableUntil = this.scene.time.now + PLAYER_CONFIG.invulnerabilityMs;
    const dx = this.container.x - (sourceObject?.x ?? this.container.x);
    const dy = this.container.y - (sourceObject?.y ?? this.container.y);
    const dist = Math.max(1, Math.hypot(dx, dy));
    this.body.velocity.x += (dx / dist) * PLAYER_CONFIG.knockback;
    this.body.velocity.y += (dy / dist) * PLAYER_CONFIG.knockback;
    this.scene.tweens.add({ targets: this.core, scale: 1.4, duration: 80, yoyo: true, ease: 'Sine.easeOut' });
    return true;
  }

  getVelocity() {
    const body=this.container?.body??null;
    return {x:body?.velocity?.x??0,y:body?.velocity?.y??0};
  }

  get x() { return this.container.x; }
  get y() { return this.container.y; }

  destroy() {
    for (const particle of this.trailPool) {
      this.scene.tweens.killTweensOf(particle);
      particle.destroy();
    }

    this.trailPool = [];
    this.container?.destroy();
    this.container = null;
    this.body = null;
    this.core = null;
    this.ring = null;
    this.eye = null;
  }
}
