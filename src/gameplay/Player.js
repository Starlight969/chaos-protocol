import Phaser from 'phaser';
import { COLOURS, PLAYER_CONFIG } from '../config/constants.js';
import { createBurstParticles, particlesAllowed, triggerRipple } from '../ui/effects.js';

const TRAIL_POOL_SIZE = 12;
const SHADOW_OFFSET_X = 7;
const SHADOW_OFFSET_Y = 11;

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
    this.shadow = null;
    this.glow = null;
    this.innerRing = null;
    this.idleTween = null;
    this.glowTween = null;
    this.damageFlashActive = false;
    this.trailTimer = 0;
    this.trailPool = [];
    this.trailCursor = 0;
    this.dragModifiers = new Map();
    this.maxSpeedModifiers = new Map();
    this.bounceModifiers = new Map();
  }

  create() {
    const bounds = this.arenaManager.bounds;
    const start = this.arenaManager.clampPoint(
      bounds.x + bounds.width / 2,
      bounds.y + bounds.height / 2,
      PLAYER_CONFIG.arenaPadding
    );

    this.shadow = this.scene.add.ellipse(start.x + SHADOW_OFFSET_X, start.y + SHADOW_OFFSET_Y, PLAYER_CONFIG.radius * 2.5, PLAYER_CONFIG.radius * 1.5, 0x000000, 0.42).setDepth(3);
    this.glow = this.scene.add.circle(start.x, start.y, PLAYER_CONFIG.radius + 15, COLOURS.cyan, 0.17).setDepth(7).setBlendMode(Phaser.BlendModes.ADD);
    this.container = this.scene.add.container(start.x, start.y).setDepth(9);
    this.ring = this.scene.add.circle(0, 0, PLAYER_CONFIG.radius + 7).setStrokeStyle(2, COLOURS.text, 0.88);
    this.innerRing = this.scene.add.circle(0, 0, PLAYER_CONFIG.radius + 3).setStrokeStyle(1, COLOURS.cyan, 0.45);
    this.core = this.scene.add.circle(0, 0, PLAYER_CONFIG.radius, COLOURS.cyan, 1);
    const highlight = this.scene.add.circle(-PLAYER_CONFIG.radius * 0.3, -PLAYER_CONFIG.radius * 0.35, PLAYER_CONFIG.radius * 0.42, 0xffffff, 0.35);
    this.eye = this.scene.add.circle(6, 5, 5, COLOURS.background, 1);
    this.container.add([this.ring, this.innerRing, this.core, highlight, this.eye]);

    this.scene.physics.add.existing(this.container);
    this.body = this.container.body;
    this.body.setCircle(PLAYER_CONFIG.radius, -PLAYER_CONFIG.radius, -PLAYER_CONFIG.radius);
    this.body.setCollideWorldBounds(false);
    this.body.setAllowGravity(false);
    this.body.setDamping(false);
    this.body.setDrag(PLAYER_CONFIG.drag);
    this.body.setMaxVelocity(PLAYER_CONFIG.maxSpeed);

    this.createTrailPool();
    this.createIdleMotion();

    return this;
  }

  setDragModifier(id, value) {
    this.dragModifiers.set(id, value);
    this.recomputeDrag();
  }

  clearDragModifier(id) {
    this.dragModifiers.delete(id);
    this.recomputeDrag();
  }

  recomputeDrag() {
    if (!this.body) return;
    let next = PLAYER_CONFIG.drag;
    for (const value of this.dragModifiers.values()) {
      next = value;
    }
    this.body.setDrag(next);
  }

  setMaxSpeedModifier(id, value) {
    this.maxSpeedModifiers.set(id, value);
    this.recomputeMaxSpeed();
  }

  clearMaxSpeedModifier(id) {
    this.maxSpeedModifiers.delete(id);
    this.recomputeMaxSpeed();
  }

  recomputeMaxSpeed() {
    if (!this.body) return;
    let next = PLAYER_CONFIG.maxSpeed;
    for (const value of this.maxSpeedModifiers.values()) {
      next = value;
    }
    this.body.setMaxVelocity(next);
  }

  setBounceModifier(id, value) {
    this.bounceModifiers.set(id, value);
    this.recomputeBounce();
  }

  clearBounceModifier(id) {
    this.bounceModifiers.delete(id);
    this.recomputeBounce();
  }

  recomputeBounce() {
    if (!this.body) return;
    let next = 0;
    for (const value of this.bounceModifiers.values()) {
      next = Math.max(next, value);
    }
    this.body.setBounce(next, next);
  }

  createIdleMotion() {
    if (globalThis.CHAOS_PROTOCOL?.settings?.reducedMotion === true) return;
    this.idleTween = this.scene.tweens.add({
      targets: this.ring, scale: 1.07, duration: 1150,
      yoyo: true, repeat: -1, ease: 'Sine.easeInOut'
    });
    this.glowTween = this.scene.tweens.add({
      targets: this.glow, alpha: 0.3, scale: 1.12, duration: 900,
      yoyo: true, repeat: -1, ease: 'Sine.easeInOut'
    });
  }

  createGlowPulse() {
    if (globalThis.CHAOS_PROTOCOL?.settings?.reducedMotion === true || !this.glow) return;
    this.glowTween = this.scene.tweens.add({
      targets: this.glow, alpha: 0.3, scale: 1.12, duration: 900,
      yoyo: true, repeat: -1, ease: 'Sine.easeInOut'
    });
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
    if (!particlesAllowed()) return;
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
    const speedRatio = Math.min(1, speed / PLAYER_CONFIG.maxSpeed);

    this.ring.rotation += seconds * 1.8;
    this.innerRing.rotation -= seconds * 2.6;
    this.shadow?.setPosition(this.container.x + SHADOW_OFFSET_X, this.container.y + SHADOW_OFFSET_Y);
    this.shadow?.setAlpha(0.42 - speedRatio * 0.14);
    this.glow?.setPosition(this.container.x, this.container.y);
    if (!this.damageFlashActive && !this.glowTween) {
      this.glow?.setAlpha(0.17 + speedRatio * 0.15);
    }

    if (speed > 30) {
      const angle = Math.atan2(this.body.velocity.y, this.body.velocity.x);
      this.eye.setPosition(Math.cos(angle) * 7, Math.sin(angle) * 7);
      this.core.setScale(1 + speedRatio * 0.16, 1 - speedRatio * 0.1);
      this.core.setRotation(angle);
    } else if (inputVector.x === 0 && inputVector.y === 0) {
      this.eye.setPosition(6, 5);
      this.core.setScale(1, 1);
      this.core.setRotation(0);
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
    this.scene.tweens.killTweensOf(this.core);
    this.scene.tweens.add({ targets: this.core, scale: 1.45, duration: 80, yoyo: true, ease: 'Sine.easeOut' });
    if (this.glow) {
      this.damageFlashActive = true;
      this.glowTween?.stop();
      this.glowTween = null;
      this.scene.tweens.killTweensOf(this.glow);
      this.glow.setFillStyle(COLOURS.danger, 0.55).setAlpha(0.55);
      this.scene.tweens.add({
        targets: this.glow, alpha: 0.17, scale: 1, duration: 420,
        ease: 'Quad.easeOut',
        onComplete: () => {
          this.damageFlashActive = false;
          this.glow?.setFillStyle(COLOURS.cyan, 0.17);
          this.createGlowPulse();
        }
      });
    }
    triggerRipple(this.scene, this.container.x, this.container.y, COLOURS.danger, 92, 420);
    createBurstParticles(this.scene, this.container.x, this.container.y, COLOURS.danger, 14);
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
    this.idleTween?.stop();
    this.idleTween = null;
    this.glowTween?.stop();
    this.glowTween = null;
    this.damageFlashActive = false;
    if (this.core) this.scene.tweens.killTweensOf(this.core);
    if (this.glow) this.scene.tweens.killTweensOf(this.glow);
    this.shadow?.destroy();
    this.glow?.destroy();
    this.container?.destroy();
    this.shadow = null;
    this.glow = null;
    this.container = null;
    this.body = null;
    this.core = null;
    this.ring = null;
    this.innerRing = null;
    this.eye = null;
    this.dragModifiers.clear();
    this.maxSpeedModifiers.clear();
    this.bounceModifiers.clear();
  }
}
