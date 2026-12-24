export const variableSpeed = {
  id: 'variable-speed',
  name: 'VARIABLE SPEED',
  description: 'Your top speed surges and crawls on a rolling cycle.',
  category: 'physics',
  difficulty: 3,
  weight: 1,
  durationMs: 10000,
  maxDifficulty: 10,

  activate(context, state) {
    const scene = context.scene;
    const body = context.player.body;
    const random = context.chaosRandom;

    state.previousMaxVelocity = { x: body.maxVelocity.x, y: body.maxVelocity.y };
    state.previousAcceleration = context.inputManager.accelerationOverride ?? null;
    state.baseMaxSpeed = state.previousMaxVelocity.x || 310;
    state.baseAcceleration = 1050;

    state.phases = [];

    for (let index = 0; index < 6; index += 1) {
      state.phases.push(random.between(0.4, 1.9));
    }

    state.phaseIndex = 0;

    const applyPhase = () => {
      const factor = state.phases[state.phaseIndex % state.phases.length];
      state.phaseIndex += 1;
      const nextSpeed = Math.round(state.baseMaxSpeed * factor);
      const nextAccel = Math.round(state.baseAcceleration * factor);

      if (typeof context.player.setMaxSpeedModifier === 'function') {
        context.player.setMaxSpeedModifier('variable-speed', nextSpeed);
      } else {
        body.setMaxVelocity(nextSpeed);
      }

      if (typeof context.inputManager.setAccelerationModifier === 'function') {
        context.inputManager.setAccelerationModifier('variable-speed', nextAccel);
      } else {
        context.inputManager.accelerationOverride = nextAccel;
      }

      if (state.label?.active) {
        state.label.setText(factor >= 1 ? `SPEED x${factor.toFixed(1)}` : `SLOW x${factor.toFixed(1)}`);
        state.label.setColor(factor >= 1 ? '#35f2a6' : '#ff416c');
      }
    };

    state.label = scene.add
      .text(480, 112, '', {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#35f2a6',
        letterSpacing: 2
      })
      .setOrigin(0.5)
      .setDepth(10);

    applyPhase();

    state.cycleEvent = scene.time.addEvent({
      delay: 1500,
      repeat: -1,
      callback: applyPhase
    });

    context.chaosEngine?.trackEvent?.(state.cycleEvent, state);
  },

  deactivate(context, state) {
    const player = context.player;
    const body = player.body;

    state.cycleEvent?.remove(false);
    state.cycleEvent = null;

    state.label?.destroy();
    state.label = null;

    if (typeof player.clearMaxSpeedModifier === 'function') {
      player.clearMaxSpeedModifier('variable-speed');
    } else {
      body.setMaxVelocity(state.previousMaxVelocity?.x ?? 310);
    }

    if (typeof context.inputManager.clearAccelerationModifier === 'function') {
      context.inputManager.clearAccelerationModifier('variable-speed');
    } else {
      context.inputManager.accelerationOverride = state.previousAcceleration ?? null;
    }
  }
};
