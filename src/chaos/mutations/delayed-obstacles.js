export const delayedObstacles = {
  id: 'delayed-obstacles',
  name: 'DELAYED OBSTACLES',
  description: 'Hazard positions lag behind their real locations by half a second.',
  category: 'deception',
  difficulty: 4,
  weight: 0.85,
  durationMs: 9000,
  maxDifficulty: 10,

  activate(context, state) {
    const scene = context.scene;
    const group = context.obstacleManager?.group;

    state.ghosts = [];

    if (!group) {
      return;
    }

    for (const hazard of group.getChildren()) {
      if (!hazard?.active) {
        continue;
      }

      const ghost = scene.add
        .rectangle(hazard.x, hazard.y, hazard.width, hazard.height, 0xff416c, 0.28)
        .setStrokeStyle(1, 0xff416c, 0.6)
        .setDepth(3);

      state.ghosts.push({
        ghost,
        hazard,
        history: [{ x: hazard.x, y: hazard.y, t: scene.time.now }]
      });
    }

    state.updateEvent = scene.time.addEvent({
      delay: 32,
      repeat: -1,
      callback: () => {
        const now = scene.time.now;
        const lag = 500;

        for (const entry of state.ghosts) {
          if (!entry.hazard?.active || !entry.ghost?.active) {
            continue;
          }

          entry.history.push({ x: entry.hazard.x, y: entry.hazard.y, t: now });

          while (entry.history.length > 1 && entry.history[0].t < now - lag - 100) {
            entry.history.shift();
          }

          const target = entry.history[0];
          entry.ghost.setPosition(target.x, target.y);
        }
      }
    });

    context.chaosEngine?.trackEvent?.(state.updateEvent, state);
  },

  deactivate(_context, state) {
    state.updateEvent?.remove(false);
    state.updateEvent = null;

    for (const { ghost } of state.ghosts ?? []) {
      ghost?.destroy();
    }

    state.ghosts = [];
  }
};
