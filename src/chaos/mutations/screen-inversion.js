export const screenInversion = {
  id: 'screen-inversion',
  name: 'SCREEN INVERSION',
  description: 'The display colours invert periodically.',
  category: 'visual',
  difficulty: 3,
  weight: 0.9,
  durationMs: 8000,
  maxDifficulty: 10,

  activate(context, state) {
    const scene = context.scene;
    const camera = scene.cameras?.main;
    state.inverted = false;
    state.fx = null;
    state.overlay = null;

    const hasPostFx = typeof camera?.postFX?.addColorMatrix === 'function';
    const isCanvasRenderer = scene.renderer?.type === 1;

    if (hasPostFx) {
      const fx = camera.postFX.addColorMatrix();
      fx.reset?.();
      state.fx = fx;
    } else {
      state.overlay = scene.add
        .rectangle(480, 360, 960, 720, isCanvasRenderer ? 0xffffff : 0x22d3ee, 0)
        .setDepth(60)
        .setBlendMode(isCanvasRenderer ? 11 : 1);
    }

    state.cycleEvent = scene.time.addEvent({
      delay: 1100,
      repeat: -1,
      callback: () => {
        state.inverted = !state.inverted;

        if (state.fx) {
          if (state.inverted) {
            state.fx.negative?.();
          } else {
            state.fx.reset?.();
          }
        } else if (state.overlay) {
          state.overlay.setAlpha(state.inverted ? (isCanvasRenderer ? 1 : 0.28) : 0);
        }
      }
    });

    context.chaosEngine?.trackEvent?.(state.cycleEvent, state);
  },

  deactivate(context, state) {
    state.cycleEvent?.remove(false);
    state.cycleEvent = null;

    if (state.fx) {
      context.scene?.cameras?.main?.postFX?.remove?.(state.fx);
      state.fx = null;
    }

    state.overlay?.destroy();
    state.overlay = null;
  }
};
