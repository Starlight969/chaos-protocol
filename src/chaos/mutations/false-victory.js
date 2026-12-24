import { prefersReducedMotion } from '../../ui/effects.js';

export const falseVictory = {
  id: 'false-victory',
  name: 'FALSE VICTORY',
  description: 'A fake win screen flashes. Keep moving.',
  category: 'deception',
  difficulty: 4,
  weight: 0.8,
  durationMs: 6000,
  maxDifficulty: 10,

  activate(context, state) {
    const scene = context.scene;

    state.overlay = scene.add
      .rectangle(480, 360, 960, 720, 0x08090d, 0)
      .setDepth(78);

    state.panel = scene.add
      .rectangle(480, 360, 500, 180, 0x151722, 0.72)
      .setStrokeStyle(3, 0x35f2a6, 0.9)
      .setDepth(79);

    state.victoryText = scene.add
      .text(480, 314, 'PROTOCOL COMPLETE', {
        fontFamily: 'monospace',
        fontSize: '26px',
        fontStyle: 'bold',
        color: '#35f2a6',
        letterSpacing: 3
      })
      .setOrigin(0.5)
      .setDepth(80);

    state.subText = scene.add
      .text(480, 356, 'CALCULATING SCORE...', {
        fontFamily: 'monospace',
        fontSize: '13px',
        color: '#85869a',
        letterSpacing: 2
      })
      .setOrigin(0.5)
      .setDepth(80);

    state.warningText = scene.add
      .text(480, 404, '', {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#ff416c',
        letterSpacing: 1
      })
      .setOrigin(0.5)
      .setDepth(80);

    scene.tweens.add({
      targets: state.overlay,
      alpha: 0.25,
      duration: 180,
      ease: 'Sine.easeOut'
    });

    state.revealEvent = scene.time.addEvent({
      delay: 2200,
      callback: () => {
        if (state.warningText?.active) {
          state.warningText.setText('DECEPTION DETECTED — CONTINUE');

          scene.tweens.add({
            targets: [state.victoryText, state.subText],
            alpha: 0.3,
            duration: 300,
            ease: 'Sine.easeOut'
          });

          if (!prefersReducedMotion()) {
            scene.cameras.main.flash(120, 255, 65, 108, false);
          }
        }
      }
    });

    context.chaosEngine?.trackEvent?.(state.revealEvent, state);
  },

  deactivate(context, state) {
    state.revealEvent?.remove(false);
    state.revealEvent = null;

    for (const item of [state.overlay, state.panel, state.victoryText, state.subText, state.warningText]) {
      if (item) {
        context.scene?.tweens?.killTweensOf?.(item);
        item.destroy();
      }
    }

    state.overlay = null;
    state.panel = null;
    state.victoryText = null;
    state.subText = null;
    state.warningText = null;
  }
};
