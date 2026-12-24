export const spotlight = {
  id: 'spotlight',
  name: 'SPOTLIGHT',
  description: 'Only the area around you is visible.',
  category: 'visual',
  difficulty: 4,
  weight: 0.85,
  durationMs: 9000,
  maxDifficulty: 10,

  activate(context, state) {
    const scene = context.scene;

    state.masks = [];

    const graphics = scene.make.graphics({ x: 0, y: 0, add: false });
    graphics.fillStyle(0xffffff, 1);
    graphics.fillCircle(context.player?.x ?? 480, context.player?.y ?? 360, 95);

    state.graphics = graphics;
    state.maskObj = graphics.createGeometryMask();
    if (state.maskObj) {
      state.maskObj.invertAlpha = true;
    }

    const darken = scene.add
      .rectangle(480, 360, 960, 720, 0x000000, 0.9)
      .setDepth(48);

    darken.setMask?.(state.maskObj);
    state.darken = darken;

    state.updateEvent = scene.time.addEvent({
      delay: 16,
      repeat: -1,
      callback: () => {
        if (!context.player?.container?.active) return;
        const px = context.player.x;
        const py = context.player.y;
        graphics.clear();
        graphics.fillStyle(0xffffff, 1);
        graphics.fillCircle(px, py, 95);
      }
    });

    context.chaosEngine?.trackEvent?.(state.updateEvent, state);
  },

  deactivate(_context, state) {
    state.updateEvent?.remove(false);
    state.updateEvent = null;
    state.darken?.clearMask?.();
    state.darken?.destroy();
    state.darken = null;
    state.maskObj?.destroy?.();
    state.maskObj = null;
    state.graphics?.destroy();
    state.graphics = null;
  }
};
