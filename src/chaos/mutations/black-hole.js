export const blackHole = {
  id: 'black-hole',
  name: 'BLACK HOLE',
  description: 'A singularity pulls you toward it. Touch it and you take damage.',
  category: 'physics',
  difficulty: 5,
  weight: 0.85,
  durationMs: 10000,
  maxDifficulty: 10,

  activate(context, state) {
    const scene = context.scene;
    const random = context.chaosRandom;
    const bounds = context.arenaManager.bounds;
    const padding = 120;

    let x = random.between(bounds.x + padding, bounds.x + bounds.width - padding);
    let y = random.between(bounds.y + padding, bounds.y + bounds.height - padding);
    if (context.player && typeof context.player.x === 'number') {
      for (let attempt = 0; attempt < 8; attempt += 1) {
        const cx = random.between(bounds.x + padding, bounds.x + bounds.width - padding);
        const cy = random.between(bounds.y + padding, bounds.y + bounds.height - padding);
        x = cx;
        y = cy;
        if (Math.hypot(cx - context.player.x, cy - context.player.y) >= 135) break;
      }
    }

    state.centre = { x, y };
    state.pullStrength = 520;
    state.damageRadius = 34;
    state.lastDamageAt = scene.time.now;

    state.outerRing = scene.add
      .circle(x, y, 92, 0x8b5cf6, 0.06)
      .setStrokeStyle(1, 0x8b5cf6, 0.5)
      .setDepth(5);

    state.core = scene.add
      .circle(x, y, 26, 0x08090d, 1)
      .setStrokeStyle(3, 0xff416c, 0.95)
      .setDepth(6);

    state.ringTween = scene.tweens.add({
      targets: state.outerRing,
      scale: 1.25,
      alpha: 0.35,
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    state.spinTween = scene.tweens.add({
      targets: state.core,
      angle: 360,
      duration: 2400,
      repeat: -1
    });

    state.pullEvent = scene.time.addEvent({
      delay: 16,
      repeat: -1,
      callback: () => {
        const player = context.player;

        if (!player?.body || !player.container?.active) {
          return;
        }

        const dx = state.centre.x - player.x;
        const dy = state.centre.y - player.y;
        const distance = Math.max(1, Math.hypot(dx, dy));

        const falloff = Math.min(1, 220 / distance);
        const pull = state.pullStrength * falloff * (16 / 1000);

        player.body.velocity.x += (dx / distance) * pull;
        player.body.velocity.y += (dy / distance) * pull;

        if (distance <= state.damageRadius && scene.time.now - state.lastDamageAt > 900) {
          state.lastDamageAt = scene.time.now;
          context.onMutationCollision?.();

          const escape = 460;
          player.body.velocity.x -= (dx / distance) * escape;
          player.body.velocity.y -= (dy / distance) * escape;
        }
      }
    });

    context.chaosEngine?.trackEvent?.(state.pullEvent, state);
  },

  deactivate(_context, state) {
    state.pullEvent?.remove(false);
    state.pullEvent = null;

    state.ringTween?.stop();
    state.ringTween = null;

    state.spinTween?.stop();
    state.spinTween = null;

    state.outerRing?.destroy();
    state.outerRing = null;

    state.core?.destroy();
    state.core = null;
  }
};
