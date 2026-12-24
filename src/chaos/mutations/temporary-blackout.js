export const temporaryBlackout = {
  id: 'temporary-blackout',
  name: 'TEMPORARY BLACKOUT',
  description: 'The arena goes dark for one second. Navigate by memory.',
  category: 'visual',
  difficulty: 5,
  weight: 0.75,
  durationMs: 7000,
  maxDifficulty: 10,

  activate(context, state) {
    const scene = context.scene;
    state.panels = [];

    const triggerBlackout = () => {
      const panel = scene.add
        .rectangle(480, 360, 960, 720, 0x08090d, 0)
        .setDepth(65);

      state.panels.push(panel);

      scene.tweens.add({
        targets: panel,
        alpha: 0.97,
        duration: 160,
        ease: 'Sine.easeIn',
        onComplete: () => {
          if (!panel.active) return;
          scene.tweens.add({
            targets: panel,
            alpha: 0,
            duration: 220,
            delay: 920,
            ease: 'Sine.easeOut',
            onComplete: () => {
              panel.destroy();
              const index = state.panels.indexOf(panel);

              if (index !== -1) {
                state.panels.splice(index, 1);
              }
            }
          });
        }
      });
    };

    triggerBlackout();

    state.blackoutEvent = scene.time.addEvent({
      delay: 2600,
      repeat: -1,
      callback: triggerBlackout
    });

    context.chaosEngine?.trackEvent?.(state.blackoutEvent, state);
  },

  deactivate(context, state) {
    state.blackoutEvent?.remove(false);
    state.blackoutEvent = null;

    for (const panel of state.panels ?? []) {
      context.scene?.tweens?.killTweensOf?.(panel);
      panel.destroy();
    }

    state.panels = [];
  }
};
