export const cameraZoom = {
  id: 'camera-zoom',
  name: 'CAMERA ZOOM',
  description: 'The camera pulses in and out, distorting your sense of distance.',
  category: 'visual',
  difficulty: 3,
  weight: 0.9,
  durationMs: 9000,
  maxDifficulty: 10,

  activate(context, state) {
    const scene = context.scene;
    const random = context.chaosRandom;

    state.previousZoom = scene.cameras.main.zoom;
    state.phase = 0;

    const zooms = [1.14, 0.88, 1.08, 0.94, 1.18, 0.86];

    for (let index = 0; index < zooms.length - 1; index += 1) {
      const jitter = random.between(-0.04, 0.04);
      zooms[index] += jitter;
    }

    state.zooms = zooms;

    const applyZoom = () => {
      const target = state.zooms[state.phase % state.zooms.length];
      state.phase += 1;

      scene.tweens.add({
        targets: scene.cameras.main,
        zoom: target,
        duration: 580,
        ease: 'Sine.easeInOut'
      });
    };

    applyZoom();

    state.zoomEvent = scene.time.addEvent({
      delay: 820,
      repeat: -1,
      callback: applyZoom
    });

    context.chaosEngine?.trackEvent?.(state.zoomEvent, state);
  },

  deactivate(context, state) {
    state.zoomEvent?.remove(false);
    state.zoomEvent = null;

    context.scene.tweens?.killTweensOf?.(context.scene.cameras.main);
    context.scene.tweens.add({
      targets: context.scene.cameras.main,
      zoom: state.previousZoom ?? 1,
      duration: 320,
      ease: 'Sine.easeOut'
    });
  }
};
