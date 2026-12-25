export const superBounce = {
  id: 'super-bounce',
  name: 'SUPER BOUNCE',
  description: 'Every hazard hit throws you far across the arena.',
  category: 'physics',
  difficulty: 3,
  weight: 1,
  durationMs: 10000,
  maxDifficulty: 10,

  activate(context, state) {
    const scene = context.scene;
    const player = context.player;

    state.previousBounce = { x: player.body.bounce.x, y: player.body.bounce.y };
    state.previousMaxVelocity = { x: player.body.maxVelocity.x, y: player.body.maxVelocity.y };
    state.lastIntegrity = player.integrity;

    if (typeof player.setBounceModifier === 'function') {
      player.setBounceModifier('super-bounce', 0.9);
    } else {
      player.body.setBounce(0.9, 0.9);
    }

    if (typeof player.setMaxSpeedModifier === 'function') {
      player.setMaxSpeedModifier('super-bounce', 520);
    } else {
      player.body.setMaxVelocity(520);
    }

    state.ring = scene.add
      .circle(player.x, player.y, 32)
      .setStrokeStyle(2, 0x35f2a6, 0.7)
      .setDepth(4);

    state.followEvent = scene.time.addEvent({
      delay: 16,
      repeat: -1,
      callback: () => {
        if (!player?.body || !player.container?.active) {
          return;
        }

        state.ring.setPosition(player.x, player.y);

        if (player.integrity < state.lastIntegrity) {
          state.lastIntegrity = player.integrity;

          const vx = player.body.velocity.x;
          const vy = player.body.velocity.y;
          const speed = Math.max(1, Math.hypot(vx, vy));
          const boost = 2.4;

          player.body.velocity.x = (vx / speed) * Math.max(380, speed * boost);
          player.body.velocity.y = (vy / speed) * Math.max(380, speed * boost);

          scene.tweens?.killTweensOf?.(state.ring);
          state.ring.setScale(1).setAlpha(1);
          scene.tweens.add({
            targets: state.ring,
            scale: 2.6,
            alpha: 0,
            duration: 300,
            ease: 'Sine.easeOut',
            onComplete: () => {
              if (state.ring?.active) {
                state.ring.setScale(1).setAlpha(1);
              }
            }
          });
        }

        state.lastIntegrity = player.integrity;
      }
    });

    context.chaosEngine?.trackEvent?.(state.followEvent, state);
  },

  deactivate(context, state) {
    const body = context.player.body;

    state.followEvent?.remove(false);
    state.followEvent = null;

    if (state.ring) {
      context.scene?.tweens?.killTweensOf?.(state.ring);
      state.ring.destroy();
      state.ring = null;
    }

    if (typeof context.player.clearBounceModifier === 'function') {
      context.player.clearBounceModifier('super-bounce');
    } else {
      body.setBounce(state.previousBounce?.x ?? 0, state.previousBounce?.y ?? 0);
    }

    if (typeof context.player.clearMaxSpeedModifier === 'function') {
      context.player.clearMaxSpeedModifier('super-bounce');
    } else {
      body.setMaxVelocity(state.previousMaxVelocity?.x ?? 310);
    }
  }
};
