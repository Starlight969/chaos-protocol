import Phaser from 'phaser';
import { COLOURS, SCENE_KEYS } from '../config/constants.js';
import { GRAPHICS_QUALITY } from '../systems/SettingsManager.js';
import { playCue, SOUND_IDS } from '../systems/audioBridge.js';
import {
  animateEntrance,
  bindClickRipple,
  createButton,
  createCursorHalo,
  createGridBackground,
  createHeading,
  createSceneFadeIn,
  createSweepAccent
} from '../ui/uiFactory.js';
import {
  applySceneAtmosphere,
  createBurstParticles,
  prefersReducedMotion
} from '../ui/effects.js';

export class SettingsScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.settings);

    this.settingsManager = null;
    this.audio = null;
    this.escapeKey = null;
    this.resetArmed = false;
    this.resetButton = null;
  }

  create() {
    this.cameras.main.setBackgroundColor(COLOURS.background);
    createSceneFadeIn(this, 180);
    createGridBackground(this, 0.28);

    const api = window.CHAOS_PROTOCOL ?? {};

    this.settingsManager = api.settingsManager ?? null;
    this.audio = api.audio ?? null;
    this.resetArmed = false;

    createHeading(
      this,
      'CONFIGURATION',
      'SETTINGS',
      'Everything here is saved in this browser and applies right away.'
    );

    this.createAudioPanel();
    this.createDisplayPanel();
    this.createSystemButtons();

    createCursorHalo(this);
    bindClickRipple(this, COLOURS.purple);
    applySceneAtmosphere(this);

    this.escapeKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
  }

  update() {
    if (this.escapeKey && Phaser.Input.Keyboard.JustDown(this.escapeKey)) {
      this.scene.start(SCENE_KEYS.menu);
    }
  }

  getSetting(key, fallback) {
    return this.settingsManager?.values?.[key] ?? fallback;
  }

  createAudioPanel() {
    this.add
      .rectangle(270, 404, 404, 356, COLOURS.backgroundSecondary, 0.96)
      .setStrokeStyle(1, COLOURS.cyan, 0.6);
    createSweepAccent(this, 270, 227, 400, COLOURS.cyan);

    this.add
      .text(94, 250, 'AUDIO', {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#22d3ee',
        letterSpacing: 2
      })
      .setOrigin(0, 0.5);

    const audioSettings = this.audio?.getSettings?.() ?? {
      musicVolume: 0.55,
      sfxVolume: 0.75,
      muted: false
    };

    this.createSlider({
      x: 270,
      y: 306,
      width: 320,
      label: 'MUSIC VOLUME',
      value: audioSettings.musicVolume,
      accent: COLOURS.purple,
      onChange: (ratio) => this.audio?.setMusicVolume?.(ratio)
    });

    this.createSlider({
      x: 270,
      y: 376,
      width: 320,
      label: 'SOUND EFFECTS',
      value: audioSettings.sfxVolume,
      accent: COLOURS.cyan,
      onChange: (ratio) => {
        this.audio?.setSfxVolume?.(ratio);
        playCue(SOUND_IDS.uiMove);
      }
    });

    this.createToggle({
      x: 270,
      y: 452,
      label: 'MUTE ALL AUDIO',
      value: audioSettings.muted,
      onToggle: () => {
        const muted = this.audio?.toggleMute?.() ?? false;
        return muted;
      }
    });

    this.add
      .text(270, 520, 'Tip: click anywhere once to enable sound.', {
        fontFamily: 'Arial',
        fontSize: '11px',
        color: '#85869a'
      })
      .setOrigin(0.5);
  }

  createDisplayPanel() {
    this.add
      .rectangle(690, 404, 404, 356, COLOURS.backgroundSecondary, 0.96)
      .setStrokeStyle(1, COLOURS.purple, 0.6);
    createSweepAccent(this, 690, 227, 400, COLOURS.purple);

    this.add
      .text(514, 250, 'DISPLAY & ACCESSIBILITY', {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#8b5cf6',
        letterSpacing: 2
      })
      .setOrigin(0, 0.5);

    this.createToggle({
      x: 690,
      y: 300,
      label: 'SCREEN SHAKE',
      value: this.getSetting('screenShake', true),
      onToggle: () => this.settingsManager?.toggle('screenShake') ?? false
    });

    this.createToggle({
      x: 690,
      y: 356,
      label: 'REDUCED MOTION',
      value: this.getSetting('reducedMotion', false),
      onToggle: () => this.settingsManager?.toggle('reducedMotion') ?? false
    });

    this.createToggle({
      x: 690,
      y: 412,
      label: 'PARTICLE EFFECTS',
      value: this.getSetting('particles', true),
      onToggle: () => this.settingsManager?.toggle('particles') ?? false
    });

    this.createCycle({
      x: 690,
      y: 468,
      label: 'GRAPHICS QUALITY',
      options: GRAPHICS_QUALITY,
      value: this.getSetting('graphicsQuality', 'high'),
      onChange: (quality) => this.settingsManager?.setGraphicsQuality(quality)
    });

    this.add
      .text(690, 520, 'Display changes apply as you open each screen.', {
        fontFamily: 'Arial',
        fontSize: '11px',
        color: '#85869a'
      })
      .setOrigin(0.5);
  }

  createSlider({ x, y, width, label, value, accent, onChange }) {
    const left = x - width / 2;
    const ratio = Math.min(1, Math.max(0, value));

    this.add
      .text(left, y - 22, label, {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#f5f5f7',
        letterSpacing: 1
      })
      .setOrigin(0, 0.5);

    const valueText = this.add
      .text(left + width, y - 22, `${Math.round(ratio * 100)}%`, {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#85869a'
      })
      .setOrigin(1, 0.5);

    const trackBg = this.add.rectangle(x, y, width, 6, COLOURS.grid, 1);

    const fill = this.add.rectangle(left, y, width * ratio, 6, accent, 1).setOrigin(0, 0.5);

    const track = this.add
      .rectangle(x, y, width, 26, COLOURS.background, 0.01)
      .setInteractive({ useHandCursor: true });

    const knob = this.add
      .circle(left + width * ratio, y, 10, COLOURS.panel, 1)
      .setStrokeStyle(2, accent, 1)
      .setInteractive({ useHandCursor: true, draggable: true });

    const setKnobScale = (scale) => {
      if (prefersReducedMotion() || !this.tweens) return;
      this.tweens.killTweensOf(knob);
      this.tweens.add({ targets: knob, scale, duration: 100, ease: 'Cubic.easeOut' });
    };

    knob.on('pointerover', () => {
      knob.setFillStyle(accent, 0.9);
      setKnobScale(1.22);
    });
    knob.on('pointerout', () => {
      knob.setFillStyle(COLOURS.panel, 1);
      setKnobScale(1);
    });
    track.on('pointerover', () => trackBg.setFillStyle(COLOURS.panel, 1));
    track.on('pointerout', () => trackBg.setFillStyle(COLOURS.grid, 1));

    const apply = (next) => {
      const clamped = Math.min(1, Math.max(0, next));

      fill.width = width * clamped;
      knob.x = left + width * clamped;
      valueText.setText(`${Math.round(clamped * 100)}%`);
      onChange(clamped);
    };

    knob.on('drag', (pointer, dragX) => apply((dragX - left) / width));
    track.on('pointerdown', (pointer) => apply((pointer.x - left) / width));

    return { apply };
  }

  createToggle({ x, y, label, value, onToggle }) {
    let current = value === true;

    const row = this.add
      .rectangle(x, y, 360, 44, COLOURS.panel, 0.9)
      .setStrokeStyle(1, COLOURS.grid, 1)
      .setInteractive({ useHandCursor: true });

    this.add
      .text(x - 168, y, label, {
        fontFamily: 'monospace',
        fontSize: '13px',
        color: '#f5f5f7',
        letterSpacing: 1
      })
      .setOrigin(0, 0.5);

    const trackX = x + 128;
    const pill = this.add
      .rectangle(trackX, y, 64, 26, current ? COLOURS.success : COLOURS.grid, 0.92)
      .setStrokeStyle(1, current ? COLOURS.success : COLOURS.muted, 1);

    const knob = this.add
      .circle(current ? trackX + 18 : trackX - 18, y, 9, current ? 0x08090d : 0xc7cada, 1);

    const state = this.add
      .text(current ? trackX - 12 : trackX + 12, y, current ? 'ON' : 'OFF', {
        fontFamily: 'monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: current ? '#08090d' : '#85869a'
      })
      .setOrigin(0.5);

    const render = () => {
      pill.setFillStyle(current ? COLOURS.success : COLOURS.grid, 0.92);
      pill.setStrokeStyle(1, current ? COLOURS.success : COLOURS.muted, 1);
      state.setText(current ? 'ON' : 'OFF');
      state.setColor(current ? '#08090d' : '#85869a');
      const targetKnobX = current ? trackX + 18 : trackX - 18;
      const targetStateX = current ? trackX - 12 : trackX + 12;
      knob.setFillStyle(current ? 0x08090d : 0xc7cada, 1);
      if (prefersReducedMotion() || !this.tweens) {
        knob.x = targetKnobX;
        state.x = targetStateX;
      } else {
        this.tweens.killTweensOf([knob, state]);
        this.tweens.add({ targets: knob, x: targetKnobX, duration: 150, ease: 'Cubic.easeOut' });
        this.tweens.add({ targets: state, x: targetStateX, duration: 150, ease: 'Cubic.easeOut' });
      }
    };

    row.on('pointerover', () => {
      row.setStrokeStyle(1.5, COLOURS.cyan, 0.9);
      playCue(SOUND_IDS.uiMove);
    });
    row.on('pointerout', () => {
      row.setStrokeStyle(1, COLOURS.grid, 1);
    });

    row.on('pointerup', () => {
      const result = onToggle();

      current = typeof result === 'boolean' ? result : !current;
      render();
      createBurstParticles(this, trackX + (current ? 18 : -18), y, current ? COLOURS.success : COLOURS.muted, 8);
      playCue(SOUND_IDS.uiSelect);
    });

    return { render };
  }

  createCycle({ x, y, label, options, value, onChange }) {
    let index = Math.max(0, options.indexOf(value));

    const row = this.add
      .rectangle(x, y, 360, 44, COLOURS.panel, 0.9)
      .setStrokeStyle(1, COLOURS.grid, 1)
      .setInteractive({ useHandCursor: true });

    this.add
      .text(x - 168, y, label, {
        fontFamily: 'monospace',
        fontSize: '13px',
        color: '#f5f5f7',
        letterSpacing: 1
      })
      .setOrigin(0, 0.5);

    const valueText = this.add
      .text(x + 128, y, String(options[index]).toUpperCase(), {
        fontFamily: 'monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#22d3ee'
      })
      .setOrigin(0.5);

    row.on('pointerover', () => {
      row.setStrokeStyle(1.5, COLOURS.cyan, 0.9);
      playCue(SOUND_IDS.uiMove);
    });
    row.on('pointerout', () => {
      row.setStrokeStyle(1, COLOURS.grid, 1);
    });

    row.on('pointerup', () => {
      index = (index + 1) % options.length;
      valueText.setText(String(options[index]).toUpperCase());
      if (!prefersReducedMotion() && this.tweens) {
        valueText.setScale(1.18);
        this.tweens.add({ targets: valueText, scale: 1, duration: 150, ease: 'Back.easeOut' });
      }
      onChange(options[index]);
      playCue(SOUND_IDS.uiSelect);
    });

    return { valueText };
  }

  createSystemButtons() {
    createButton(this, {
      x: 820,
      y: 64,
      width: 200,
      height: 44,
      label: 'BACK TO MENU',
      accent: COLOURS.cyan,
      onClick: () => this.scene.start(SCENE_KEYS.menu)
    });

    createButton(this, {
      x: 270,
      y: 616,
      width: 360,
      height: 48,
      label: 'TOGGLE FULLSCREEN',
      accent: COLOURS.purple,
      onClick: () => this.toggleFullscreen()
    });

    this.resetButton = createButton(this, {
      x: 690,
      y: 616,
      width: 360,
      height: 48,
      label: 'RESET ALL PROGRESS',
      accent: COLOURS.danger,
      onClick: () => this.handleReset()
    });

    this.resetState = 'idle';
    this.resetButton.background.on('pointerout', () => {
      if (this.resetState === 'armed') {
        this.resetButton.labelText.setColor('#ff416c');
      } else if (this.resetState === 'done') {
        this.resetButton.labelText.setColor('#35f2a6');
      }
    });

    this.add
      .text(480, 672, 'Reset clears levels, achievements and saved challenge attempts.', {
        fontFamily: 'Arial',
        fontSize: '11px',
        color: '#85869a'
      })
      .setOrigin(0.5);
  }

  toggleFullscreen() {
    try {
      this.scale.toggleFullscreen();
    } catch {
      // Some browsers block fullscreen without a direct gesture; ignore silently.
    }
  }

  handleReset() {
    if (!this.resetButton) {
      return;
    }

    if (!this.resetArmed) {
      this.resetArmed = true;
      this.resetState = 'armed';
      this.resetButton.labelText.setText('CONFIRM? CLICK AGAIN');
      this.resetButton.labelText.setColor('#ff416c');

      return;
    }

    window.CHAOS_PROTOCOL?.runtime?.resetProgress?.();
    window.CHAOS_PROTOCOL?.challengeHistory?.clearAll?.();

    this.resetArmed = false;
    this.resetState = 'done';
    this.resetButton.labelText.setText('PROGRESS RESET');
    this.resetButton.labelText.setColor('#35f2a6');
    playCue(SOUND_IDS.uiBack);
  }
}
