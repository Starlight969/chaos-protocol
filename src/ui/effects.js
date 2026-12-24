import { COLOURS } from '../config/constants.js';

export const SCANLINE_SPACING = 4;
export const SCANLINE_DEPTH = 900;
export const GLITCH_DEPTH = 950;

function randomBetween(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export const GLITCH_INTENSITY = Object.freeze({
  soft: { bars: 3, shake: 0.0015, duration: 180, alpha: 0.3 },
  normal: { bars: 5, shake: 0.004, duration: 240, alpha: 0.42 },
  hard: { bars: 8, shake: 0.008, duration: 320, alpha: 0.55 }
});

export function prefersReducedMotion(scope = globalThis) {
  const manager = scope?.CHAOS_PROTOCOL?.settingsManager;
  const override = scope?.CHAOS_PROTOCOL?.settings?.reducedMotion;
  if (typeof override === 'boolean' && (!manager || manager.hasExplicitReducedMotion !== false)) {
    return override;
  }
  if (typeof scope?.matchMedia !== 'function') return false;
  try {
    return scope.matchMedia('(prefers-reduced-motion: reduce)').matches === true;
  } catch {
    return false;
  }
}

export function screenShakeAllowed(scope = globalThis) {
  const override = scope?.CHAOS_PROTOCOL?.settings?.screenShake;
  if (typeof override === 'boolean') return override && !prefersReducedMotion(scope);
  return !prefersReducedMotion(scope);
}

export function particlesAllowed(scope = globalThis) {
  const override = scope?.CHAOS_PROTOCOL?.settings?.particles;
  if (typeof override === 'boolean') return override;
  return !prefersReducedMotion(scope);
}

export function graphicsQualityLevel(scope = globalThis) {
  const value = scope?.CHAOS_PROTOCOL?.settings?.graphicsQuality;
  return value === 'low' || value === 'medium' || value === 'high' ? value : 'high';
}

export function createScanlines(scene, alpha = 0.055) {
  const graphics = scene.add.graphics();
  graphics.fillStyle(0x000000, alpha);
  for (let y = 0; y <= scene.scale.height + SCANLINE_SPACING; y += SCANLINE_SPACING) {
    graphics.fillRect(0, y, scene.scale.width, 1);
  }
  graphics.setDepth(SCANLINE_DEPTH).setScrollFactor(0);
  if (!prefersReducedMotion()) {
    scene.tweens.add({
      targets: graphics,
      y: SCANLINE_SPACING,
      duration: 2600,
      repeat: -1,
      ease: 'Linear'
    });
  }
  return graphics;
}

export function createVignette(scene, alpha = 0.32) {
  const graphics = scene.add.graphics();
  const bandCount = 7;
  const bandWidth = 34;
  for (let band = 0; band < bandCount; band += 1) {
    const bandAlpha = (alpha / bandCount) * (band + 1);
    const inset = (bandCount - band - 1) * (bandWidth / bandCount);
    graphics.lineStyle(bandWidth / bandCount + 1, 0x000000, bandAlpha);
    graphics.strokeRect(inset, inset, scene.scale.width - inset * 2, scene.scale.height - inset * 2);
  }
  graphics.setDepth(SCANLINE_DEPTH - 1).setScrollFactor(0);
  return graphics;
}

export function triggerGlitch(scene, intensityKey = 'normal') {
  const intensity = GLITCH_INTENSITY[intensityKey] ?? GLITCH_INTENSITY.normal;
  if (prefersReducedMotion() || !scene?.add) return [];
  const bars = [];
  for (let index = 0; index < intensity.bars; index += 1) {
    const height = randomBetween(2, 9);
    const y = randomBetween(0, Math.max(0, scene.scale.height - height));
    const offset = randomBetween(-26, 26);
    const colour = index % 2 === 0 ? COLOURS.cyan : COLOURS.danger;
    const bar = scene.add
      .rectangle(scene.scale.width / 2 + offset, y, scene.scale.width, height, colour, intensity.alpha)
      .setDepth(GLITCH_DEPTH)
      .setScrollFactor(0);
    scene.tweens.add({
      targets: bar,
      alpha: 0,
      x: bar.x - offset,
      duration: intensity.duration,
      ease: 'Cubic.easeOut',
      onComplete: () => bar.destroy()
    });
    bars.push(bar);
  }
  if (screenShakeAllowed()) scene.cameras.main.shake(intensity.duration, intensity.shake);
  return bars;
}

export function flashTint(scene, colour = COLOURS.danger, duration = 220, alpha = 0.3) {
  if (!scene?.add) return null;
  const overlay = scene.add
    .rectangle(
      scene.scale.width / 2,
      scene.scale.height / 2,
      scene.scale.width,
      scene.scale.height,
      colour,
      prefersReducedMotion() ? alpha * 0.4 : alpha
    )
    .setDepth(GLITCH_DEPTH - 1)
    .setScrollFactor(0);
  scene.tweens.add({
    targets: overlay,
    alpha: 0,
    duration,
    ease: 'Quad.easeOut',
    onComplete: () => overlay.destroy()
  });
  return overlay;
}

export function applySceneAtmosphere(scene, options = {}) {
  const quality = graphicsQualityLevel();
  const allowVignette = options.vignette !== false && quality !== 'low';
  const allowScanlines = options.scanlines !== false && quality === 'high';
  const vignette = allowVignette ? createVignette(scene, options.vignetteAlpha) : null;
  const scanlines = allowScanlines ? createScanlines(scene, options.scanlineAlpha) : null;
  return { vignette, scanlines };
}
