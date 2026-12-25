import Phaser from 'phaser';
import { COLOURS } from '../config/constants.js';
import { playCue, SOUND_IDS } from '../systems/audioBridge.js';
import {
  createBurstParticles,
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
    .rectangle(x, y, width + 14, height + 14, COLOURS.cyan, 0)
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
    .setStrokeStyle(1, accent, enabled ? 0.8 : 0.2);

  const shimmer = scene.add
    .rectangle(x - width / 2 + 12, y, 24, height - 4, 0xffffff, 0)
    .setAngle(14)
    .setBlendMode?.(Phaser.BlendModes?.ADD ?? 1) ?? null;

  const accentBar = scene.add
    .rectangle(
      x - width / 2 + 2.5,
      y,
      4,
      Math.max(14, height - 8),
      accent,
      enabled ? 0.92 : 0.2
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
  if (shimmer) targets.push(shimmer);
  if (descriptionText) targets.push(descriptionText);

  const scaleTargets = [glow, background, labelText, ...(descriptionText ? [descriptionText] : [])];

  const baseRestStroke = () => (isActive ? COLOURS.cyan : accent);
  const baseRestFill = () => (isActive ? COLOURS.panel : COLOURS.backgroundSecondary);
  const baseRestAlpha = () => (isEnabled ? (isActive ? 1 : 0.94) : 0.45);
  const baseRestLabelColor = () => {
    if (!isEnabled) return '#5f6072';
    return isActive ? '#22d3ee' : '#f5f5f7';
  };

  const tweenScale = (scaleValue, duration = 140, ease = 'Back.easeOut') => {
    if (prefersReducedMotion() || !scene.tweens) {
      scaleTargets.forEach((t) => t.setScale(1));
      return;
    }
    scene.tweens.killTweensOf(scaleTargets);
    scene.tweens.add({
      targets: scaleTargets,
      scaleX: scaleValue,
      scaleY: scaleValue,
      duration,
      ease
    });
  };

  const runShimmerSweep = () => {
    if (!shimmer || prefersReducedMotion() || !scene.tweens) return;
    scene.tweens.killTweensOf(shimmer);
    shimmer.x = x - width / 2 + 10;
    shimmer.setAlpha(0.24);
    scene.tweens.add({
      targets: shimmer,
      x: x + width / 2 - 10,
      alpha: 0,
      duration: 380,
      ease: 'Cubic.easeOut'
    });
  };

  const tweenBarAndGlow = (barScaleY, barColor, glowAlpha, glowStrokeAlpha) => {
    accentBar.setFillStyle(barColor, isEnabled ? 0.98 : 0.2);
    if (prefersReducedMotion() || !scene.tweens) {
      accentBar.setScale(1, barScaleY);
      glow.setFillStyle(COLOURS.cyan, glowAlpha);
      glow.setStrokeStyle(1.5, COLOURS.cyan, glowStrokeAlpha);
      return;
    }
    scene.tweens.killTweensOf([accentBar]);
    scene.tweens.add({
      targets: accentBar,
      scaleY: barScaleY,
      duration: 150,
      ease: 'Back.easeOut'
    });
    glow.setFillStyle(COLOURS.cyan, glowAlpha);
    glow.setStrokeStyle(2, COLOURS.cyan, glowStrokeAlpha);
  };

  const applyRestState = () => {
    background.setFillStyle(baseRestFill(), baseRestAlpha());
    background.setStrokeStyle(isActive ? 2 : 1, baseRestStroke(), isEnabled ? (isActive ? 1 : 0.8) : 0.2);
    labelText.setColor(baseRestLabelColor());
    descriptionText?.setColor(isEnabled ? '#85869a' : '#4c4d5c');
    tweenBarAndGlow(
      isEnabled ? (isActive ? 1 : 0.62) : 0.4,
      isActive ? COLOURS.cyan : accent,
      isActive ? 0.1 : 0,
      isActive ? 0.45 : 0
    );
    tweenScale(1, 140, 'Cubic.easeOut');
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
    descriptionText?.setColor('#d8dceb');
    tweenBarAndGlow(1.06, COLOURS.cyan, 0.15, 0.8);
    tweenScale(1.045, 160, 'Back.easeOut');
    runShimmerSweep();
    playCue(SOUND_IDS.uiMove);
  });

  background.on('pointerout', () => {
    if (!isEnabled) return;
    isHovered = false;
    applyRestState();
  });

  background.on('pointerdown', (...args) => {
    if (!isEnabled) return;
    tweenScale(0.955, 70, 'Quad.easeOut');
    triggerRipple(scene, x, y, COLOURS.cyan, Math.min(130, Math.max(width, height) * 0.42), 380);
    createBurstParticles(scene, x, y, accent, 10);
    playCue(SOUND_IDS.uiSelect);
    onClick(...args);
  });

  background.on('pointerup', () => {
    if (!isEnabled) return;
    tweenScale(isHovered ? 1.045 : 1, 140, 'Back.easeOut');
  });

  return {
    glow,
    background,
    shimmer,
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
      shimmer?.setDepth(baseDepth + 1);
      accentBar.setDepth(baseDepth + 2);
      labelText.setDepth(baseDepth + 2);
      descriptionText?.setDepth(baseDepth + 2);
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
  button.glow.setStrokeStyle(2, colour, 0.72);
  button.glow.setFillStyle(colour, 0.06);
  const pulse = scene.tweens.add({
    targets: button.glow,
    alpha: { from: 0.25, to: 1 },
    scaleX: { from: 1, to: 1.035 },
    scaleY: { from: 1, to: 1.07 },
    duration: 1100,
    yoyo: true,
    repeat: -1,
    ease: 'Sine.easeInOut'
  });
  return pulse;
}

export function createGridBackground(scene, alpha = 0.4) {
  const width = scene.scale.width;
  const height = scene.scale.height;

  const orbA = scene.add.circle(width * 0.18, height * 0.22, 260, COLOURS.purple, 0.13);
  const orbB = scene.add.circle(width * 0.82, height * 0.78, 250, COLOURS.cyan, 0.11);
  const orbC = scene.add.circle(width * 0.52, height * 0.92, 180, COLOURS.danger, 0.06);

  const grid = scene.add.graphics();
  grid.lineStyle(1, COLOURS.grid, alpha);

  for (let x = 0; x <= width; x += 40) {
    grid.lineBetween(x, 0, x, height);
  }

  for (let y = 0; y <= height; y += 40) {
    grid.lineBetween(0, y, width, y);
  }

  // Glowing intersection crosshairs for depth.
  grid.lineStyle(1.2, COLOURS.cyan, Math.min(0.42, alpha * 0.95));
  for (let x = 80; x < width; x += 160) {
    for (let y = 80; y < height; y += 160) {
      grid.lineBetween(x - 5, y, x + 5, y);
      grid.lineBetween(x, y - 5, x, y + 5);
    }
  }

  const animate = !prefersReducedMotion() && graphicsQualityLevel() !== 'low' && Boolean(scene.tweens);

  if (animate) {
    // Continuous vertical cyber scan beam sweeping softly across the background.
    const scanBeam = scene.add
      .rectangle(width / 2, -28, width, 44, COLOURS.cyan, 0.06)
      .setBlendMode?.(Phaser.BlendModes?.ADD ?? 1) ?? null;
    const scanCore = scene.add
      .rectangle(width / 2, -8, width, 2, COLOURS.cyan, 0.28);

    scene.tweens.add({
      targets: [scanBeam, scanCore].filter(Boolean),
      y: height + 40,
      duration: 5200,
      repeat: -1,
      ease: 'Linear'
    });

    // Breathing multi-colour energy orbs.
    scene.tweens.add({
      targets: orbA,
      alpha: { from: 0.08, to: 0.18 },
      scale: { from: 0.92, to: 1.16 },
      duration: 3400,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });
    scene.tweens.add({
      targets: orbB,
      alpha: { from: 0.07, to: 0.16 },
      scale: { from: 1.12, to: 0.9 },
      duration: 3900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });
    scene.tweens.add({
      targets: orbC,
      alpha: { from: 0.03, to: 0.1 },
      scale: { from: 0.95, to: 1.18 },
      duration: 4600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    // Drifting rotating geometric diamond shards.
    const shardCount = graphicsQualityLevel() === 'high' ? 8 : 4;
    for (let i = 0; i < shardCount; i += 1) {
      const size = 10 + (i % 4) * 7;
      const sx = 60 + ((i * 127) % Math.max(120, width - 120));
      const sy = Phaser.Math.Between(60, height - 60);
      const colour = i % 3 === 0 ? COLOURS.cyan : i % 3 === 1 ? COLOURS.purple : COLOURS.danger;
      const shard = scene.add
        .rectangle(sx, sy, size, size, colour, 0)
        .setStrokeStyle(1.5, colour, 0.28)
        .setAngle(45);

      scene.tweens.add({
        targets: shard,
        y: -40,
        rotation: shard.rotation + Math.PI * 1.5,
        duration: 7200 + (i % 4) * 2100,
        delay: i * 450,
        repeat: -1,
        ease: 'Linear',
        onRepeat: () => {
          shard.y = height + 40;
          shard.x = Phaser.Math.Between(48, width - 48);
        }
      });
      scene.tweens.add({
        targets: shard,
        alpha: { from: 0.18, to: 0.6 },
        duration: 1900 + i * 220,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
      });
    }

    if (scene.input?.on) {
      const baseAX = orbA.x;
      const baseAY = orbA.y;
      const baseBX = orbB.x;
      const baseBY = orbB.y;
      const baseCX = orbC.x;
      const onMove = (pointer) => {
        const dx = (pointer.x / Math.max(1, width) - 0.5) * 48;
        const dy = (pointer.y / Math.max(1, height) - 0.5) * 34;
        orbA.x = baseAX + dx;
        orbA.y = baseAY + dy;
        orbB.x = baseBX - dx * 0.95;
        orbB.y = baseBY - dy * 0.95;
        orbC.x = baseCX + dx * 0.5;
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
    .circle(scene.scale.width / 2, scene.scale.height / 2, 20, COLOURS.cyan, 0.09)
    .setStrokeStyle(1.5, COLOURS.cyan, 0.45)
    .setDepth(880)
    .setScrollFactor(0)
    .setAlpha(0);

  let sparkCooldown = 0;
  const onMove = (pointer) => {
    halo.setAlpha(1);
    halo.x += (pointer.x - halo.x) * 0.48;
    halo.y += (pointer.y - halo.y) * 0.48;

    const now = scene.time?.now ?? 0;
    if (scene.tweens && now - sparkCooldown > 55) {
      sparkCooldown = now;
      const spark = scene.add
        .circle(pointer.x, pointer.y, Phaser.Math.Between(1.5, 3), now % 2 === 0 ? COLOURS.cyan : COLOURS.purple, 0.65)
        .setDepth(879)
        .setScrollFactor(0);
      scene.tweens.add({
        targets: spark,
        y: spark.y - Phaser.Math.Between(8, 22),
        x: spark.x + Phaser.Math.Between(-10, 10),
        alpha: 0,
        scale: 0.1,
        duration: 420,
        ease: 'Cubic.easeOut',
        onComplete: () => spark.destroy()
      });
    }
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

export function createSweepAccent(scene, x, y, width, colour = COLOURS.cyan) {
  const bar = scene.add.rectangle(x, y, width, 2, colour, 0.35);
  if (prefersReducedMotion() || !scene?.tweens) return bar;
  const runner = scene.add
    .rectangle(x - width / 2 + 24, y, 56, 3, colour, 0.95);
  scene.tweens.add({
    targets: runner,
    x: x + width / 2 - 24,
    duration: 2100,
    yoyo: true,
    repeat: -1,
    ease: 'Sine.easeInOut'
  });
  return runner;
}

export function addTitleGlitchLoop(scene, textObj, delayMs = 2600) {
  if (!textObj || prefersReducedMotion() || !scene?.time?.addEvent || !scene?.tweens) {
    return null;
  }
  const copyStyle = (colour) => ({
    fontFamily: textObj.style?.fontFamily ?? 'monospace',
    fontStyle: textObj.style?.fontStyle ?? 'bold',
    letterSpacing: textObj.style?.letterSpacing ?? 2,
    color: colour
  });
  const ghostCyan = scene.add
    .text(textObj.x, textObj.y, textObj.text, copyStyle('#22d3ee'))
    .setOrigin(textObj.originX ?? 0, textObj.originY ?? 0)
    .setAlpha(0)
    .setDepth((textObj.depth ?? 0) - 0.1);
  const ghostRed = scene.add
    .text(textObj.x, textObj.y, textObj.text, copyStyle('#ff416c'))
    .setOrigin(textObj.originX ?? 0, textObj.originY ?? 0)
    .setAlpha(0)
    .setDepth((textObj.depth ?? 0) - 0.1);
  if (textObj.style?.fontSize) {
    ghostCyan.setFontSize?.(textObj.style.fontSize);
    ghostRed.setFontSize?.(textObj.style.fontSize);
  }

  const event = scene.time.addEvent({
    delay: delayMs,
    loop: true,
    callback: () => {
      if (!textObj.active) return;
      const dx = Phaser.Math.Between(3, 8);
      const dy = Phaser.Math.Between(-1, 2);
      ghostCyan.setPosition(textObj.x - dx, textObj.y - dy).setAlpha(0.72);
      ghostRed.setPosition(textObj.x + dx, textObj.y + dy).setAlpha(0.62);
      scene.tweens.add({
        targets: [ghostCyan, ghostRed],
        x: textObj.x,
        y: textObj.y,
        alpha: 0,
        duration: 210,
        ease: 'Cubic.easeOut'
      });
    }
  });
  scene.events?.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    event?.remove?.(false);
    ghostCyan.destroy();
    ghostRed.destroy();
  });
  return event;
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
