export const fakeCountdown = {
  id: 'fake-countdown',
  name: 'FAKE COUNTDOWN',
  description: 'A false timer appears. Trust nothing.',
  category: 'deception',
  difficulty: 3,
  weight: 0.95,
  durationMs: 8000,
  maxDifficulty: 10,

  activate(context, state) {
    const scene = context.scene;
    const random = context.chaosRandom;

    const fakeStart = random.between(8, 28);
    state.fakeTime = fakeStart;
    state.goingDown = random.next() > 0.3;

    state.panel = scene.add
      .rectangle(480, 54, 220, 48, 0x151722, 0.95)
      .setStrokeStyle(2, 0xff416c, 0.85)
      .setDepth(72);

    state.label = scene.add
      .text(392, 54, 'TIME', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#ff416c',
        letterSpacing: 2
      })
      .setOrigin(0, 0.5)
      .setDepth(73);

    state.counter = scene.add
      .text(566, 54, fakeStart.toFixed(1), {
        fontFamily: 'monospace',
        fontSize: '22px',
        fontStyle: 'bold',
        color: '#f5f5f7'
      })
      .setOrigin(1, 0.5)
      .setDepth(73);

    state.tickEvent = scene.time.addEvent({
      delay: 100,
      repeat: -1,
      callback: () => {
        if (state.goingDown) {
          state.fakeTime = Math.max(0, state.fakeTime - 0.1);

          if (state.fakeTime <= 0) {
            state.goingDown = false;
            state.fakeTime = random.between(5, 20);
          }
        } else {
          state.fakeTime += 0.1;

          if (state.fakeTime > 30) {
            state.goingDown = true;
          }
        }

        if (state.counter?.active) {
          state.counter.setText(state.fakeTime.toFixed(1));
          state.counter.setColor(state.fakeTime < 5 ? '#ff416c' : '#f5f5f7');
        }
      }
    });

    context.chaosEngine?.trackEvent?.(state.tickEvent, state);
  },

  deactivate(_context, state) {
    state.tickEvent?.remove(false);
    state.tickEvent = null;

    state.panel?.destroy();
    state.panel = null;

    state.label?.destroy();
    state.label = null;

    state.counter?.destroy();
    state.counter = null;
  }
};
