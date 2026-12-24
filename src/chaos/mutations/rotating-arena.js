export const rotatingArena = {
  id: 'rotating-arena',
  name: 'ROTATING ARENA',
  description: 'The camera spins slowly. Your sense of direction breaks.',
  category: 'environmental',
  difficulty: 5,
  weight: 0.8,
  durationMs: 10000,
  maxDifficulty: 10,

  activate(context, state) {
    const scene = context.scene;
    const random = context.chaosRandom;

    state.previousRotation = scene.cameras.main.rotation;
    state.speed = random.between(0.00018, 0.00032);
    state.direction = random.next() > 0.5 ? 1 : -1;
    state.accumulated = 0;

    state.rotateEvent = scene.time.addEvent({
      delay: 16,
      repeat: -1,
      callback: () => {
        state.accumulated += state.speed * state.direction * 16;
        scene.cameras.main.setRotation(state.accumulated);
      }
    });

    context.chaosEngine?.trackEvent?.(state.rotateEvent, state);
  },

  deactivate(context, state) {
    state.rotateEvent?.remove(false);
    state.rotateEvent = null;

    context.scene.tweens?.killTweensOf?.(context.scene.cameras.main);
    context.scene.tweens.add({
      targets: context.scene.cameras.main,
      rotation: state.previousRotation ?? 0,
      duration: 480,
      ease: 'Sine.easeOut'
    });
  }
};
