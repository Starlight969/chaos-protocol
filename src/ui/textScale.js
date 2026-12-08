import Phaser from 'phaser';

// Scale text at the shared factory boundary so every scene gets the same
// readability improvement without editing each individual text call.
export const TEXT_SCALE = 1.3;

const DEFAULT_FONT_SIZE = 16;
let installed = false;

function scaleFontSize(value) {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return `${Math.round(value * TEXT_SCALE)}px`;
  }

  if (typeof value === 'string') {
    const match = value.trim().match(/^([0-9.]+)px$/i);
    if (match) return `${Math.round(Number(match[1]) * TEXT_SCALE)}px`;
  }

  return null;
}

export function scaleTextStyle(style) {
  const next = { ...(style ?? {}) };
  const scaled = scaleFontSize(next.fontSize ?? DEFAULT_FONT_SIZE);
  if (scaled) next.fontSize = scaled;
  return next;
}

export function installTextScaling() {
  if (installed) return false;

  const factory = Phaser.GameObjects.GameObjectFactory.prototype;
  const originalText = factory.text;
  if (typeof originalText !== 'function') return false;

  factory.text = function scaledText(x, y, content, style) {
    return originalText.call(this, x, y, content, scaleTextStyle(style));
  };

  installed = true;
  return true;
}
