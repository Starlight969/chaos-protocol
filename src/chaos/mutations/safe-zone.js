export const safeZone = {
  id: 'safe-zone',
  name: 'SAFE ZONE',
  description: 'Only the marked circle protects you. Leave it and take damage.',
  category: 'environmental',
  difficulty: 4,
  weight: 0.85,
  durationMs: 9000,
  maxDifficulty: 10,

  activate(context, state) {
    const scene = context.scene;
    const random = context.chaosRandom;
    const bounds = context.arenaManager.bounds;
    const padding = 90;

    const zx = random.between(bounds.x + padding, bounds.x + bounds.width - padding);
    const zy = random.between(bounds.y + padding, bounds.y + bounds.height - padding);
    const radius = random.between(80, 130);

    state.centre = { x: zx, y: zy };
    state.radius = radius;
    state.lastDamageAt = scene.time.now;
    state.graceUntil = scene.time.now + 1600;

    state.ring = scene.add
      .circle(zx, zy, radius, 0x35f2a6, 0.08)
      .setStrokeStyle(3, 0xfbbf24, 0.85)
      .setDepth(5);

    state.ringTween = scene.tweens.add({
      targets: state.ring,
      alpha: 0.55,
      duration: 600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    state.checkEvent = scene.time.addEvent({
      delay: 80,
      repeat: -1,
      callback: () => {
        if (!context.player?.container?.active) {
          return;
        }

        const dx = context.player.x - state.centre.x;
        const dy = context.player.y - state.centre.y;
        const outside = Math.hypot(dx, dy) > state.radius;
        const now = scene.time.now;
        const inGrace = now < state.graceUntil;

        if (!inGrace && outside && now - state.lastDamageAt > 1000) {
          state.lastDamageAt = now;
          context.onMutationCollision?.();
        }

        const colour = inGrace ? 0xfbbf24 : outside ? 0xff416c : 0x35f2a6;
        state.ring.setStrokeStyle(3, colour, 0.85);
        state.ring.setFillStyle(colour, outside ? 0.14 : 0.08);
      }
    });

    context.chaosEngine?.trackEvent?.(state.checkEvent, state);
  },

  deactivate(_context, state) {
    state.checkEvent?.remove(false);
    state.checkEvent = null;

    state.ringTween?.stop();
    state.ringTween = null;

    state.ring?.destroy();
    state.ring = null;
  }
};
