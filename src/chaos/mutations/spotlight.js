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
    graphics.fillStyle(0x000000, 1);
    graphics.fillRect(0, 0, 960, 720);

    state.graphics = graphics;
    state.maskObj = graphics.createGeometryMask();

    const darken = scene.add
      .rectangle(480, 375, 960, 720, 0x000000, 0.92)
      .setDepth(48);

    state.darken = darken;

    state.updateEvent = scene.time.addEvent({
      delay: 16,
      repeat: -1,
      callback: () => {
        if (!context.player?.container?.active) return;
        const px = context.player.x;
        const py = context.player.y;
        graphics.clear();
        graphics.fillStyle(0x000000, 1);
        graphics.fillRect(0, 0, 960, 720);
        graphics.fillStyle(0xffffff, 1);
        graphics.fillCircle(px, py, 90);
      }
    });

    context.chaosEngine?.trackEvent?.(state.updateEvent, state);
  },

  deactivate(context, state) {
    state.updateEvent?.remove(false);
    state.updateEvent = null;
    state.darken?.destroy();
    state.darken = null;
    state.graphics?.destroy();
    state.graphics = null;
  }
};
