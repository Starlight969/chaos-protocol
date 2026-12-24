import Phaser from 'phaser';
import { COLOURS } from '../config/constants.js';
import { playCue, SOUND_IDS } from '../systems/audioBridge.js';

export function createButton(scene, config) {
  const {
    x,
    y,
    width = 320,
    height = 64,
    label,
    description = '',
    accent = COLOURS.purple,
    enabled = true,
    onClick = () => {}
  } = config;

  const background = scene.add
    .rectangle(
      x,
      y,
      width,
      height,
      COLOURS.backgroundSecondary,
      enabled ? 1 : 0.5
    )
    .setStrokeStyle(1, accent, enabled ? 0.8 : 0.22);

  const labelText = scene.add
    .text(x, y + (description ? -12 : 0), label, {
      fontFamily: 'monospace',
      fontSize: '16px',
      fontStyle: 'bold',
      color: enabled ? '#f5f5f7' : '#5f6072',
      letterSpacing: 1
    })
    .setOrigin(0.5);

  let descriptionText = null;

  if (description) {
    descriptionText = scene.add
      .text(x, y + 17, description, {
        fontFamily: 'Arial',
        fontSize: '12px',
        color: enabled ? '#85869a' : '#4c4d5c'
      })
      .setOrigin(0.5);
  }

  let isEnabled = Boolean(enabled);

  if (isEnabled) {
    background.setInteractive({
      useHandCursor: true
    });
  }

  background.on('pointerover', () => {
    if (!isEnabled) return;
    background.setFillStyle(COLOURS.panel, 1);
    background.setStrokeStyle(2, COLOURS.cyan, 1);
    labelText.setColor('#22d3ee');
    playCue(SOUND_IDS.uiMove);
  });

  background.on('pointerout', () => {
    if (!isEnabled) return;
    background.setFillStyle(COLOURS.backgroundSecondary, 1);
    background.setStrokeStyle(1, accent, 0.8);
    labelText.setColor('#f5f5f7');
  });

  background.on('pointerdown', (...args) => {
    if (!isEnabled) return;
    playCue(SOUND_IDS.uiSelect);
    onClick(...args);
  });

  return {
    background,
    labelText,
    descriptionText,

    setLabel(value) {
      labelText.setText(value);
    },

    setDescription(value) {
      descriptionText?.setText(value);
    },

    setEnabled(next) {
      isEnabled = Boolean(next);
      background.setFillStyle(COLOURS.backgroundSecondary, isEnabled ? 1 : 0.5);
      background.setStrokeStyle(1, accent, isEnabled ? 0.8 : 0.22);
      labelText.setColor(isEnabled ? '#f5f5f7' : '#5f6072');
      descriptionText?.setColor(isEnabled ? '#85869a' : '#4c4d5c');
      if (isEnabled) {
        background.setInteractive({ useHandCursor: true });
      } else {
        background.disableInteractive?.();
      }
    }
  };
}

export function createGridBackground(scene, alpha = 0.4) {
  const grid = scene.add.graphics();

  grid.lineStyle(1, COLOURS.grid, alpha);

  for (let x = 0; x <= scene.scale.width; x += 40) {
    grid.lineBetween(x, 0, x, scene.scale.height);
  }

  for (let y = 0; y <= scene.scale.height; y += 40) {
    grid.lineBetween(0, y, scene.scale.width, y);
  }

  return grid;
}

export function createHeading(scene, eyebrow, title, subtitle = '') {
  scene.add.text(48, 28, eyebrow, {
    fontFamily: 'monospace',
    fontSize: '13px',
    color: '#22d3ee',
    letterSpacing: 3
  });

  scene.add.text(48, 54, title, {
    fontFamily: 'monospace',
    fontSize: '34px',
    fontStyle: 'bold',
    color: '#f5f5f7'
  });

  if (subtitle) {
    scene.add.text(48, 114, subtitle, {
      fontFamily: 'Arial',
      fontSize: '14px',
      color: '#85869a'
    });
  }
}

export function formatScore(value) {
  return String(Math.max(0, Math.round(value))).padStart(6, '0');
}

export function formatLevelId(value) {
  return String(value).padStart(2, '0');
}

export function wrapIndex(value, length) {
  return Phaser.Math.Wrap(value, 0, length);
}
