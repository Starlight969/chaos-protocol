export const magneticAttraction = {
  id: 'magnetic-attraction',
  name: 'MAGNETIC ATTRACTION',
  description: 'Hazards pull you toward them.',
  category: 'physics',
  difficulty: 4,
  weight: 0.9,
  durationMs: 9000,
  maxDifficulty: 10,

  activate(context, state) {
    const scene = context.scene;
    const player = context.player;
    const group = context.obstacleManager?.group;

    state.strength = 300;
    state.range = 240;

    state.aura = scene.add
      .circle(player.x, player.y, 46, 0x8b5cf6, 0.08)
      .setStrokeStyle(1, 0x8b5cf6, 0.55)
      .setDepth(4);

    state.auraTween = scene.tweens.add({
      targets: state.aura,
      scale: 1.2,
      duration: 700,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    state.pullEvent = scene.time.addEvent({
      delay: 16,
      repeat: -1,
      callback: () => {
        if (!player?.body || !player.container?.active) {
          return;
        }

        state.aura.setPosition(player.x, player.y);

        const hazards = group?.getChildren?.() ?? [];
        let forceX = 0;
        let forceY = 0;

        for (const hazard of hazards) {
          if (!hazard?.active) {
            continue;
          }

          const dx = hazard.x - player.x;
          const dy = hazard.y - player.y;
          const distance = Math.hypot(dx, dy);

          if (distance < 1 || distance > state.range) {
            continue;
          }

          const falloff = 1 - distance / state.range;
          forceX += (dx / distance) * falloff;
          forceY += (dy / distance) * falloff;
        }

        const magnitude = Math.hypot(forceX, forceY);

        if (magnitude > 0) {
          const step = state.strength * (16 / 1000);
          player.body.velocity.x += (forceX / magnitude) * step * Math.min(1, magnitude);
          player.body.velocity.y += (forceY / magnitude) * step * Math.min(1, magnitude);
        }
      }
    });

    context.chaosEngine?.trackEvent?.(state.pullEvent, state);
  },

  deactivate(_context, state) {
    state.pullEvent?.remove(false);
    state.pullEvent = null;

    state.auraTween?.stop();
    state.auraTween = null;

    state.aura?.destroy();
    state.aura = null;
  }
};
