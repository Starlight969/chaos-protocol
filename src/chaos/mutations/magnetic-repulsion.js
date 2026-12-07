export const magneticRepulsion = {
  id: 'magnetic-repulsion',
  name: 'MAGNETIC REPULSION',
  description: 'Hazards push you away. Precision movement becomes impossible.',
  category: 'physics',
  difficulty: 3,
  weight: 1,
  durationMs: 9000,
  maxDifficulty: 10,

  activate(context, state) {
    const scene = context.scene;
    const player = context.player;
    const group = context.obstacleManager?.group;

    state.strength = 360;
    state.range = 200;

    state.aura = scene.add
      .circle(player.x, player.y, 46, 0x22d3ee, 0.08)
      .setStrokeStyle(1, 0x22d3ee, 0.55)
      .setDepth(4);

    state.auraTween = scene.tweens.add({
      targets: state.aura,
      scale: 0.8,
      duration: 700,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    state.pushEvent = scene.time.addEvent({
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

          const dx = player.x - hazard.x;
          const dy = player.y - hazard.y;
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

    context.chaosEngine?.trackEvent?.(state.pushEvent, state);
  },

  deactivate(_context, state) {
    state.pushEvent?.remove(false);
    state.pushEvent = null;

    state.auraTween?.stop();
    state.auraTween = null;

    state.aura?.destroy();
    state.aura = null;
  }
};
