export const keyboardRoulette = {
  id: 'keyboard-roulette',
  name: 'KEYBOARD ROULETTE',
  description: 'Your movement keys are remapped to random directions every two seconds.',
  category: 'control',
  difficulty: 4,
  weight: 0.9,
  durationMs: 10000,
  maxDifficulty: 10,

  activate(context, state) {
    const scene = context.scene;
    const random = context.chaosRandom;

    const directions = [
      { x: 0, y: -1 },
      { x: 0, y: 1 },
      { x: -1, y: 0 },
      { x: 1, y: 0 }
    ];

    state.remap = { up: 0, down: 1, left: 2, right: 3 };
    state.originalGetMovementVector = null;

    const shuffle = () => {
      const indices = [0, 1, 2, 3];

      for (let i = indices.length - 1; i > 0; i -= 1) {
        const j = random.intBetween(0, i);
        const temp = indices[i];
        indices[i] = indices[j];
        indices[j] = temp;
      }

      state.remap = {
        up: indices[0],
        down: indices[1],
        left: indices[2],
        right: indices[3]
      };

      const labels = ['UP', 'DOWN', 'LEFT', 'RIGHT'];

      if (state.label?.active) {
        state.label.setText(
          `W=${labels[indices[0]]}  S=${labels[indices[1]]}  A=${labels[indices[2]]}  D=${labels[indices[3]]}`
        );
      }
    };

    state.label = scene.add
      .text(480, 128, '', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#fbbf24',
        letterSpacing: 1
      })
      .setOrigin(0.5)
      .setDepth(10);

    shuffle();

    state.originalGetMovementVector = context.inputManager.getMovementVector;
    state.boundGetMovementVector = state.originalGetMovementVector.bind(context.inputManager);

    context.inputManager.getMovementVector = (px, py) => {
      const raw = state.boundGetMovementVector(px, py);

      if (raw.x === 0 && raw.y === 0) {
        return raw;
      }

      const remapped = directions[state.remap.up];
      const mx = raw.x !== 0 ? raw.x : 0;
      const my = raw.y !== 0 ? raw.y : 0;

      let rx = 0;
      let ry = 0;

      if (my < 0) {
        const d = directions[state.remap.up];
        rx += d.x;
        ry += d.y;
      }

      if (my > 0) {
        const d = directions[state.remap.down];
        rx += d.x;
        ry += d.y;
      }

      if (mx < 0) {
        const d = directions[state.remap.left];
        rx += d.x;
        ry += d.y;
      }

      if (mx > 0) {
        const d = directions[state.remap.right];
        rx += d.x;
        ry += d.y;
      }

      const mag = Math.hypot(rx, ry);

      return mag > 0 ? { x: rx / mag, y: ry / mag } : { x: 0, y: 0 };
    };

    state.shuffleEvent = scene.time.addEvent({
      delay: 2000,
      repeat: -1,
      callback: shuffle
    });

    context.chaosEngine?.trackEvent?.(state.shuffleEvent, state);
  },

  deactivate(context, state) {
    state.shuffleEvent?.remove(false);
    state.shuffleEvent = null;

    if (state.originalGetMovementVector) {
      context.inputManager.getMovementVector = state.originalGetMovementVector;
      state.originalGetMovementVector = null;
      state.boundGetMovementVector = null;
    }

    state.label?.destroy();
    state.label = null;
  }
};
