export const SETTINGS_STORAGE_KEY = 'chaos-protocol-settings-v1';
export const SETTINGS_VERSION = 1;
export const GRAPHICS_QUALITY = Object.freeze(['low', 'medium', 'high']);

export const DEFAULT_SETTINGS = Object.freeze({
  screenShake: true,
  reducedMotion: false,
  particles: true,
  graphicsQuality: 'high'
});

function createMemoryStorage() {
  const map = new Map();

  return {
    getItem(key) {
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, value) {
      map.set(key, String(value));
    },
    removeItem(key) {
      map.delete(key);
    }
  };
}

function resolveStorage(storage) {
  if (storage) {
    return storage;
  }

  try {
    const probe = 'chaos-protocol-settings-probe';

    globalThis.localStorage.setItem(probe, '1');
    globalThis.localStorage.removeItem(probe);

    return globalThis.localStorage;
  } catch {
    return createMemoryStorage();
  }
}

export function normaliseSettings(settings = {}) {
  return {
    screenShake: settings.screenShake !== false,
    reducedMotion: settings.reducedMotion === true,
    particles: settings.particles !== false,
    graphicsQuality: GRAPHICS_QUALITY.includes(settings.graphicsQuality)
      ? settings.graphicsQuality
      : DEFAULT_SETTINGS.graphicsQuality
  };
}

export class SettingsManager {
  constructor(storage = null) {
    this.storage = resolveStorage(storage);
    this.hasExplicitReducedMotion = false;
    this.values = this.load();
  }

  load() {
    this.hasExplicitReducedMotion = false;

    try {
      const raw = this.storage.getItem(SETTINGS_STORAGE_KEY);

      if (!raw) {
        return normaliseSettings();
      }

      const parsed = JSON.parse(raw);

      if (!parsed || parsed.version !== SETTINGS_VERSION) {
        return normaliseSettings();
      }

      if (parsed.settings && typeof parsed.settings.reducedMotion === 'boolean') {
        this.hasExplicitReducedMotion = true;
      }

      return normaliseSettings(parsed.settings);
    } catch {
      return normaliseSettings();
    }
  }

  save() {
    try {
      this.storage.setItem(
        SETTINGS_STORAGE_KEY,
        JSON.stringify({ version: SETTINGS_VERSION, settings: this.values })
      );

      return true;
    } catch {
      return false;
    }
  }

  get() {
    return { ...this.values };
  }

  set(key, value) {
    if (!(key in this.values)) {
      return undefined;
    }

    if (key === 'graphicsQuality') {
      if (GRAPHICS_QUALITY.includes(value)) {
        this.values.graphicsQuality = value;
      }
    } else {
      this.values[key] = value === true;

      if (key === 'reducedMotion') {
        this.hasExplicitReducedMotion = true;
      }
    }

    this.save();

    return this.values[key];
  }

  toggle(key) {
    if (typeof this.values[key] !== 'boolean') {
      return this.values[key];
    }

    this.values[key] = !this.values[key];

    if (key === 'reducedMotion') {
      this.hasExplicitReducedMotion = true;
    }

    this.save();

    return this.values[key];
  }

  setGraphicsQuality(value) {
    return this.set('graphicsQuality', value);
  }

  reset() {
    const defaults = normaliseSettings();

    for (const key of Object.keys(defaults)) {
      this.values[key] = defaults[key];
    }

    this.hasExplicitReducedMotion = false;
    this.save();

    return this.get();
  }
}
