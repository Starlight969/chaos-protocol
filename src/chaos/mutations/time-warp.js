export const timeWarp = {
  id: 'time-warp',
  name: 'TIME WARP',
  description: 'Time itself lurches — the game briefly fast-forwards then slow-crawls.',
  category: 'deception',
  difficulty: 4,
  weight: 0.85,
  durationMs: 10000,
  maxDifficulty: 10,

  activate(context, state) {
    const scene = context.scene;
    const random = context.chaosRandom;

    state.phases = [];
    state.phaseIndex = 0;

    for (let i = 0; i < 5; i += 1) {
      state.phases.push(random.next() > 0.5 ? random.between(1.8, 2.6) : random.between(0.25, 0.55));
    }

    state.previousTimeScale = scene.time.timeScale ?? 1;
    state.previousPhysicsTimeScale = scene.physics?.world?.timeScale ?? 1;

    state.label = scene.add
      .text(480, 112, '', {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#fbbf24',
        letterSpacing: 2
      })
      .setOrigin(0.5)
      .setDepth(10);

    const applyPhase = () => {
      const factor = state.phases[state.phaseIndex % state.phases.length];
      state.phaseIndex += 1;
      scene.time.timeScale = factor;
      scene.physics.world.timeScale = 1 / factor;

      if (state.warpEvent) {
        state.warpEvent.timeScale = factor > 0 ? 1 / factor : 1;
      }

      if (state.label?.active) {
        const isFast = factor > 1;
        state.label.setText(isFast ? `TIME x${factor.toFixed(1)} FAST` : `TIME x${factor.toFixed(2)} SLOW`);
        state.label.setColor(isFast ? '#ff416c' : '#22d3ee');
      }
    };

    applyPhase();

    state.warpEvent = scene.time.addEvent({
      delay: 1800,
      repeat: -1,
      callback: applyPhase
    });

    const initialFactor = state.phases[0] ?? 1;
    if (state.warpEvent && initialFactor > 0) {
      state.warpEvent.timeScale = 1 / initialFactor;
    }

    context.chaosEngine?.trackEvent?.(state.warpEvent, state);
  },

  deactivate(context, state) {
    state.warpEvent?.remove(false);
    state.warpEvent = null;

    state.label?.destroy();
    state.label = null;

    context.scene.time.timeScale = state.previousTimeScale ?? 1;
    context.scene.physics.world.timeScale = state.previousPhysicsTimeScale ?? 1;
  }
};
