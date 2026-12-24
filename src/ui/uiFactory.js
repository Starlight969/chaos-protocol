import Phaser from 'phaser';
import { COLOURS } from '../config/constants.js';
import { playCue, SOUND_IDS } from '../systems/audioBridge.js';
import {
  graphicsQualityLevel,
  particlesAllowed,
  prefersReducedMotion,
  triggerRipple
} from './effects.js';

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

  const glow = scene.add
    .rectangle(x, y, width + 10, height + 10, COLOURS.cyan, 0)
    .setStrokeStyle(1, COLOURS.cyan, 0);

  const background = scene.add
    .rectangle(
      x,
      y,
      width,
      height,
      COLOURS.backgroundSecondary,
      enabled ? 0.94 : 0.45
    )
    .setStrokeStyle(1, accent, enabled ? 0.78 : 0.2);

  const accentBar = scene.add
    .rectangle(
      x - width / 2 + 2,
      y,
      3,
      Math.max(12, height - 10),
      accent,
      enabled ? 0.9 : 0.2
    )
    .setScale(1, enabled ? 0.62 : 0.4);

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
  let isActive = false;
  let isHovered = false;
  const targets = [glow, background, accentBar, labelText];
  if (descriptionText) targets.push(descriptionText);

  const baseRestStroke = () => (isActive ? COLOURS.cyan : accent);
  const baseRestFill = () => (isActive ? COLOURS.panel : COLOURS.backgroundSecondary);
  const baseRestAlpha = () => (isEnabled ? (isActive ? 1 : 0.94) : 0.45);
  const baseRestLabelColor = () => {
    if (!isEnabled) return '#5f6072';
    return isActive ? '#22d3ee' : '#f5f5f7';
  };

  const tweenScale = (scaleValue, duration = 120, ease = 'Cubic.easeOut') => {
    if (prefersReducedMotion() || !scene.tweens) {
      background.setScale(1);
      labelText.setScale(1);
      descriptionText?.setScale(1);
      glow.setScale(1);
      return;
    }
    scene.tweens.killTweensOf([background, labelText, glow, ...(descriptionText ? [descriptionText] : [])]);
    scene.tweens.add({
      targets: [background, labelText, glow, ...(descriptionText ? [descriptionText] : [])],
      scaleX: scaleValue,
      scaleY: scaleValue,
      duration,
      ease
    });
  };

  const tweenBarAndGlow = (barScaleY, barColor, glowAlpha, glowStrokeAlpha) => {
    accentBar.setFillStyle(barColor, isEnabled ? 0.95 : 0.2);
    if (prefersReducedMotion() || !scene.tweens) {
      accentBar.setScale(1, barScaleY);
      glow.setFillStyle(COLOURS.cyan, glowAlpha);
      glow.setStrokeStyle(1, COLOURS.cyan, glowStrokeAlpha);
      return;
    }
    scene.tweens.killTweensOf([accentBar]);
    scene.tweens.add({
      targets: accentBar,
      scaleY: barScaleY,
      duration: 140,
      ease: 'Cubic.easeOut'
    });
    glow.setFillStyle(COLOURS.cyan, glowAlpha);
    glow.setStrokeStyle(1, COLOURS.cyan, glowStrokeAlpha);
  };

  const applyRestState = () => {
    background.setFillStyle(baseRestFill(), baseRestAlpha());
    background.setStrokeStyle(isActive ? 2 : 1, baseRestStroke(), isEnabled ? (isActive ? 1 : 0.78) : 0.2);
    labelText.setColor(baseRestLabelColor());
    descriptionText?.setColor(isEnabled ? '#85869a' : '#4c4d5c');
    tweenBarAndGlow(
      isEnabled ? (isActive ? 1 : 0.62) : 0.4,
      isActive ? COLOURS.cyan : accent,
      isActive ? 0.08 : 0,
      isActive ? 0.35 : 0
    );
    tweenScale(1, 140);
  };

  if (isEnabled) {
    background.setInteractive({
      useHandCursor: true
    });
  }

  background.on('pointerover', () => {
    if (!isEnabled) return;
    isHovered = true;
    background.setFillStyle(COLOURS.panel, 1);
    background.setStrokeStyle(2, COLOURS.cyan, 1);
    labelText.setColor('#22d3ee');
    descriptionText?.setColor('#c7cada');
    tweenBarAndGlow(1, COLOURS.cyan, 0.09, 0.45);
    tweenScale(1.022, 120);
    playCue(SOUND_IDS.uiMove);
  });

  background.on('pointerout', () => {
    if (!isEnabled) return;
    isHovered = false;
    applyRestState();
  });

  background.on('pointerdown', (...args) => {
    if (!isEnabled) return;
    tweenScale(0.975, 70, 'Quad.easeOut');
    triggerRipple(scene, x, y, COLOURS.cyan, Math.min(110, Math.max(width, height) * 0.32), 320);
    playCue(SOUND_IDS.uiSelect);
    onClick(...args);
  });

  background.on('pointerup', () => {
    if (!isEnabled) return;
    tweenScale(isHovered ? 1.022 : 1, 110, 'Back.easeOut');
  });

  return {
    glow,
    background,
    accentBar,
    labelText,
    descriptionText,
    parts: targets,

    setLabel(value) {
      labelText.setText(value);
    },

    setDescription(value) {
      descriptionText?.setText(value);
    },

    setActive(next) {
      isActive = Boolean(next);
      if (!isHovered) applyRestState();
    },

    setDepth(baseDepth) {
      glow.setDepth(baseDepth - 1);
      background.setDepth(baseDepth);
      accentBar.setDepth(baseDepth + 1);
      labelText.setDepth(baseDepth + 1);
      descriptionText?.setDepth(baseDepth + 1);
    },

    setEnabled(next) {
      isEnabled = Boolean(next);
      if (!isEnabled) isHovered = false;
      applyRestState();
      if (isEnabled) {
        background.setInteractive({ useHandCursor: true });
      } else {
        background.disableInteractive?.();
      }
    }
  };
}

export function pulseButton(scene, button, colour = COLOURS.cyan) {
  if (!button?.glow || prefersReducedMotion() || !scene?.tweens) return null;
  button.glow.setStrokeStyle(2, colour, 0.5);
  return scene.tweens.add({
    targets: button.glow,
    alpha: { from: 0.2, to: 0.9 },
    duration: 1400,
    yoyo: true,
    repeat: -1,
    ease: 'Sine.easeInOut'
  });
}

export function createGridBackground(scene, alpha = 0.4) {
  const width = scene.scale.width;
  const height = scene.scale.height;

  const orbA = scene.add.circle(width * 0.2, height * 0.2, 240, COLOURS.purple, 0.08);
  const orbB = scene.add.circle(width * 0.82, height * 0.78, 220, COLOURS.cyan, 0.07);

  const grid = scene.add.graphics();
  grid.lineStyle(1, COLOURS.grid, alpha);

  for (let x = 0; x <= width; x += 40) {
    grid.lineBetween(x, 0, x, height);
  }

  for (let y = 0; y <= height; y += 40) {
    grid.lineBetween(0, y, width, y);
  }

  // Subtle glowing intersection crosshairs to give the grid tactile depth.
  grid.lineStyle(1, COLOURS.cyan, Math.min(0.28, alpha * 0.65));
  for (let x = 80; x < width; x += 160) {
    for (let y = 80; y < height; y += 160) {
      grid.lineBetween(x - 4, y, x + 4, y);
      grid.lineBetween(x, y - 4, x, y + 4);
    }
  }

  if (!prefersReducedMotion() && graphicsQualityLevel() !== 'low' && scene.tweens) {
    scene.tweens.add({
      targets: orbA,
      alpha: { from: 0.05, to: 0.12 },
      scale: { from: 0.95, to: 1.08 },
      duration: 4200,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });
    scene.tweens.add({
      targets: orbB,
      alpha: { from: 0.04, to: 0.1 },
      scale: { from: 1.05, to: 0.94 },
      duration: 5000,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    if (scene.input?.on) {
      const baseAX = orbA.x;
      const baseAY = orbA.y;
      const baseBX = orbB.x;
      const baseBY = orbB.y;
      const onMove = (pointer) => {
        const dx = (pointer.x / Math.max(1, width) - 0.5) * 32;
        const dy = (pointer.y / Math.max(1, height) - 0.5) * 24;
        orbA.x = baseAX + dx;
        orbA.y = baseAY + dy;
        orbB.x = baseBX - dx * 0.9;
        orbB.y = baseBY - dy * 0.9;
      };
      scene.input.on('pointermove', onMove);
      scene.events?.once(Phaser.Scenes.Events.SHUTDOWN, () => {
        scene.input?.off?.('pointermove', onMove);
      });
    }
  }

  return grid;
}

export function createCursorHalo(scene) {
  if (!particlesAllowed() || prefersReducedMotion() || graphicsQualityLevel() === 'low') {
    return null;
  }
  if (!scene?.add || !scene?.input?.on) return null;

  const halo = scene.add
    .circle(scene.scale.width / 2, scene.scale.height / 2, 18, COLOURS.cyan, 0.07)
    .setStrokeStyle(1, COLOURS.cyan, 0.25)
    .setDepth(880)
    .setScrollFactor(0)
    .setAlpha(0);

  const onMove = (pointer) => {
    halo.setAlpha(1);
    halo.x += (pointer.x - halo.x) * 0.45;
    halo.y += (pointer.y - halo.y) * 0.45;
  };
  const onOut = () => halo.setAlpha(0);

  scene.input.on('pointermove', onMove);
  scene.input.on('pointerout', onOut);
  scene.events?.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    scene.input?.off?.('pointermove', onMove);
    scene.input?.off?.('pointerout', onOut);
  });

  return halo;
}

export function bindClickRipple(scene, colour = COLOURS.cyan) {
  if (prefersReducedMotion() || !scene?.input?.on) return null;
  const onDown = (pointer) => {
    triggerRipple(scene, pointer.x, pointer.y, colour, 46, 300);
  };
  scene.input.on('pointerdown', onDown);
  scene.events?.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    scene.input?.off?.('pointerdown', onDown);
  });
  return onDown;
}

export function animateEntrance(scene, items, options = {}) {
  if (!Array.isArray(items) || !items.length || prefersReducedMotion() || !scene?.tweens) {
    return;
  }
  const { offsetY = 14, offsetX = 0, duration = 300, stagger = 42, delay = 0 } = options;

  items.forEach((item, index) => {
    if (!item) return;
    const objects = Array.isArray(item)
      ? item
      : Array.isArray(item.parts)
        ? item.parts
        : [item];

    objects.forEach((obj) => {
      if (!obj || typeof obj.alpha !== 'number') return;
      const targetAlpha = obj.alpha;
      const targetX = obj.x;
      const targetY = obj.y;
      obj.setAlpha?.(0);
      if (offsetX) obj.x = targetX + offsetX;
      if (offsetY) obj.y = targetY + offsetY;
      scene.tweens.add({
        targets: obj,
        alpha: targetAlpha,
        x: targetX,
        y: targetY,
        duration,
        delay: delay + index * stagger,
        ease: 'Cubic.easeOut'
      });
    });
  });
}

export function createAnimatedBar(scene, config) {
  const {
    x,
    y,
    width,
    height = 8,
    ratio = 0,
    fillColour = COLOURS.cyan,
    trackColour = COLOURS.panel,
    delay = 80,
    duration = 560
  } = config;

  const clamped = Phaser.Math.Clamp(Number(ratio) || 0, 0, 1);
  const track = scene.add.rectangle(x, y, width, height, trackColour, 1).setOrigin(0, 0.5);
  const fillWidth = Math.max(clamped > 0 ? 3 : 0, width * clamped);
  const fill = scene.add.rectangle(x, y, fillWidth, height, fillColour, 1).setOrigin(0, 0.5);

  if (!prefersReducedMotion() && scene.tweens && fillWidth > 0) {
    fill.setScale(0, 1);
    scene.tweens.add({
      targets: fill,
      scaleX: 1,
      duration,
      delay,
      ease: 'Cubic.easeOut'
    });
  }

  return {
    track,
    fill,
    setRatio(nextRatio) {
      const next = Phaser.Math.Clamp(Number(nextRatio) || 0, 0, 1);
      fill.width = Math.max(next > 0 ? 3 : 0, width * next);
      fill.setScale(1, 1);
    }
  };
}

export function animateCounter(scene, textObj, targetValue, options = {}) {
  const {
    duration = 680,
    delay = 60,
    format = (v) => String(Math.round(v))
  } = options;
  if (!textObj) return null;
  if (prefersReducedMotion() || !scene?.tweens) {
    textObj.setText(format(targetValue));
    return null;
  }
  const state = { value: 0 };
  textObj.setText(format(0));
  return scene.tweens.add({
    targets: state,
    value: targetValue,
    duration,
    delay,
    ease: 'Cubic.easeOut',
    onUpdate: () => {
      if (textObj.active !== false) textObj.setText(format(state.value));
    },
    onComplete: () => {
      if (textObj.active !== false) textObj.setText(format(targetValue));
    }
  });
}

export function createSceneFadeIn(scene, duration = 220) {
  if (prefersReducedMotion() || !scene?.cameras?.main?.fadeIn) return;
  scene.cameras.main.fadeIn(duration, 8, 9, 13);
}

export function createHeading(scene, eyebrow, title, subtitle = '') {
  const eyebrowText = scene.add.text(48, 28, eyebrow, {
    fontFamily: 'monospace',
    fontSize: '13px',
    color: '#22d3ee',
    letterSpacing: 3
  });

  const titleText = scene.add.text(48, 54, title, {
    fontFamily: 'monospace',
    fontSize: '34px',
    fontStyle: 'bold',
    color: '#f5f5f7'
  });

  const accentLine = scene.add
    .rectangle(48, 102, 132, 3, COLOURS.cyan, 0.92)
    .setOrigin(0, 0.5);

  const items = [eyebrowText, titleText];

  if (subtitle) {
    const subtitleText = scene.add.text(48, 114, subtitle, {
      fontFamily: 'Arial',
      fontSize: '14px',
      color: '#85869a'
    });
    items.push(subtitleText);
  }

  if (!prefersReducedMotion() && scene.tweens) {
    accentLine.setScale(0, 1);
    scene.tweens.add({
      targets: accentLine,
      scaleX: 1,
      duration: 420,
      ease: 'Cubic.easeOut'
    });
    animateEntrance(scene, items, { offsetX: -12, offsetY: 0, duration: 280, stagger: 45 });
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
