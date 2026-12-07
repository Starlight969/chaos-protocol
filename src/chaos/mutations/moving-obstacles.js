export const movingObstacles = {
  id: 'moving-obstacles',
  name: 'MOVING OBSTACLES',
  description: 'All hazards suddenly accelerate to twice their normal speed.',
  category: 'environmental',
  difficulty: 3,
  weight: 1,
  durationMs: 9000,
  maxDifficulty: 10,

  activate(context, state) {
    const group = context.obstacleManager?.group;
    state.originalVelocities = [];

    if (!group) {
      return;
    }

    for (const hazard of group.getChildren()) {
      if (!hazard?.body) {
        continue;
      }

      state.originalVelocities.push({
        hazard,
        vx: hazard.body.velocity.x,
        vy: hazard.body.velocity.y
      });

      hazard.body.setVelocity(
        hazard.body.velocity.x * 2.2,
        hazard.body.velocity.y * 2.2
      );
    }

    state.flashEvent = context.scene.time.addEvent({
      delay: 160,
      repeat: 5,
      callback: () => {
        for (const { hazard } of state.originalVelocities) {
          if (hazard?.active) {
            hazard.setAlpha(hazard.alpha > 0.6 ? 0.3 : 1);
          }
        }
      }
    });

    context.chaosEngine?.trackEvent?.(state.flashEvent, state);
  },

  deactivate(_context, state) {
    state.flashEvent?.remove(false);
    state.flashEvent = null;

    for (const { hazard, vx, vy } of state.originalVelocities ?? []) {
      if (hazard?.body && hazard.active) {
        hazard.body.setVelocity(vx, vy);
        hazard.setAlpha(0.86);
      }
    }

    state.originalVelocities = [];
  }
};
