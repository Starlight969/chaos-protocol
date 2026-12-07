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
      .rectangle(480, 375, 960, 720, 0x08090d, 0)
      .setDepth(78);

    state.panel = scene.add
      .rectangle(480, 375, 520, 220, 0x151722, 0.97)
      .setStrokeStyle(3, 0x35f2a6, 0.9)
      .setDepth(79);

    state.victoryText = scene.add
      .text(480, 318, 'PROTOCOL COMPLETE', {
        fontFamily: 'monospace',
        fontSize: '28px',
        fontStyle: 'bold',
        color: '#35f2a6',
        letterSpacing: 3
      })
      .setOrigin(0.5)
      .setDepth(80);

    state.subText = scene.add
      .text(480, 362, 'CALCULATING SCORE...', {
        fontFamily: 'monospace',
        fontSize: '14px',
        color: '#85869a',
        letterSpacing: 2
      })
      .setOrigin(0.5)
      .setDepth(80);

    state.warningText = scene.add
      .text(480, 418, '', {
        fontFamily: 'monospace',
        fontSize: '13px',
        color: '#ff416c',
        letterSpacing: 1
      })
      .setOrigin(0.5)
      .setDepth(80);

    scene.tweens.add({
      targets: state.overlay,
      alpha: 0.55,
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

          scene.cameras.main.flash(120, 255, 65, 108, false);
        }
      }
    });

    context.chaosEngine?.trackEvent?.(state.revealEvent, state);
  },

  deactivate(_context, state) {
    state.revealEvent?.remove(false);
    state.revealEvent = null;

    state.overlay?.destroy();
    state.overlay = null;

    state.panel?.destroy();
    state.panel = null;

    state.victoryText?.destroy();
    state.victoryText = null;

    state.subText?.destroy();
    state.subText = null;

    state.warningText?.destroy();
    state.warningText = null;
  }
};
