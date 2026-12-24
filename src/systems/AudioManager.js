export const AUDIO_SETTINGS_STORAGE_KEY = 'chaos-protocol-audio-settings-v1';
export const AUDIO_SETTINGS_VERSION = 1;

export const AMBIENCE_TRACKS = Object.freeze({
  menu: 'menu',
  gameplay: 'gameplay'
});

export const SOUND_IDS = Object.freeze({
  uiMove: 'ui-move',
  uiSelect: 'ui-select',
  uiBack: 'ui-back',
  countdownTick: 'countdown-tick',
  countdownGo: 'countdown-go',
  mutationWarning: 'mutation-warning',
  mutationActivate: 'mutation-activate',
  mutationExpire: 'mutation-expire',
  collision: 'collision',
  achievement: 'achievement',
  victory: 'victory',
  gameOver: 'game-over'
});

export const SOUND_DEFINITIONS = Object.freeze({
  'ui-move': { channel: 'sfx', layers: [{ type: 'sine', frequency: 520, delay: 0, duration: 0.07, peak: 0.16 }] },
  'ui-select': { channel: 'sfx', layers: [
    { type: 'triangle', frequency: 440, endFrequency: 880, sweep: 'exponential', delay: 0, duration: 0.14, peak: 0.24 },
    { type: 'sine', frequency: 1320, delay: 0.04, duration: 0.1, peak: 0.1 }
  ] },
  'ui-back': { channel: 'sfx', layers: [{ type: 'triangle', frequency: 520, endFrequency: 260, sweep: 'exponential', delay: 0, duration: 0.16, peak: 0.2 }] },
  'countdown-tick': { channel: 'sfx', layers: [{ type: 'square', frequency: 660, delay: 0, duration: 0.09, peak: 0.18 }] },
  'countdown-go': { channel: 'sfx', layers: [
    { type: 'sawtooth', frequency: 330, endFrequency: 990, sweep: 'exponential', delay: 0, duration: 0.3, peak: 0.26 },
    { type: 'sine', frequency: 1760, delay: 0.08, duration: 0.24, peak: 0.12 }
  ] },
  'mutation-warning': { channel: 'sfx', layers: [
    { type: 'square', frequency: 880, delay: 0, duration: 0.11, peak: 0.2 },
    { type: 'square', frequency: 880, delay: 0.17, duration: 0.11, peak: 0.2 },
    { type: 'sine', frequency: 220, delay: 0, duration: 0.34, peak: 0.14 }
  ] },
  'mutation-activate': { channel: 'sfx', layers: [
    { type: 'sawtooth', frequency: 160, endFrequency: 760, sweep: 'exponential', delay: 0, duration: 0.42, peak: 0.28 },
    { type: 'square', frequency: 1200, endFrequency: 300, sweep: 'exponential', delay: 0.06, duration: 0.3, peak: 0.14 },
    { type: 'sine', frequency: 90, delay: 0, duration: 0.5, peak: 0.2 }
  ] },
  'mutation-expire': { channel: 'sfx', layers: [
    { type: 'triangle', frequency: 700, endFrequency: 350, sweep: 'exponential', delay: 0, duration: 0.26, peak: 0.18 },
    { type: 'sine', frequency: 1400, delay: 0.05, duration: 0.18, peak: 0.08 }
  ] },
  collision: { channel: 'sfx', layers: [
    { type: 'sawtooth', frequency: 190, endFrequency: 48, sweep: 'exponential', delay: 0, duration: 0.3, peak: 0.34 },
    { type: 'square', frequency: 92, delay: 0, duration: 0.2, peak: 0.22 }
  ] },
  achievement: { channel: 'sfx', layers: [
    { type: 'triangle', frequency: 523.25, delay: 0, duration: 0.16, peak: 0.22 },
    { type: 'triangle', frequency: 659.25, delay: 0.12, duration: 0.16, peak: 0.22 },
    { type: 'triangle', frequency: 783.99, delay: 0.24, duration: 0.26, peak: 0.24 },
    { type: 'sine', frequency: 1567.98, delay: 0.3, duration: 0.3, peak: 0.1 }
  ] },
  victory: { channel: 'sfx', layers: [
    { type: 'triangle', frequency: 440, delay: 0, duration: 0.18, peak: 0.24 },
    { type: 'triangle', frequency: 554.37, delay: 0.14, duration: 0.18, peak: 0.24 },
    { type: 'triangle', frequency: 659.25, delay: 0.28, duration: 0.18, peak: 0.24 },
    { type: 'triangle', frequency: 880, delay: 0.42, duration: 0.42, peak: 0.26 },
    { type: 'sine', frequency: 220, delay: 0, duration: 0.84, peak: 0.16 }
  ] },
  'game-over': { channel: 'sfx', layers: [
    { type: 'sawtooth', frequency: 330, endFrequency: 110, sweep: 'exponential', delay: 0, duration: 0.6, peak: 0.26 },
    { type: 'square', frequency: 165, endFrequency: 55, sweep: 'exponential', delay: 0.1, duration: 0.6, peak: 0.18 },
    { type: 'sine', frequency: 70, delay: 0.2, duration: 0.7, peak: 0.2 }
  ] }
});

export const AMBIENCE_DEFINITIONS = Object.freeze({
  menu: {
    drones: [
      { type: 'sine', frequency: 55, gain: 0.14 },
      { type: 'sine', frequency: 82.41, gain: 0.08 },
      { type: 'triangle', frequency: 164.81, gain: 0.03 }
    ],
    modulation: { frequency: 0.07, depth: 0.05 }
  },
  gameplay: {
    drones: [
      { type: 'sawtooth', frequency: 48, gain: 0.085 },
      { type: 'sine', frequency: 73.42, gain: 0.11 },
      { type: 'triangle', frequency: 146.83, gain: 0.035 }
    ],
    modulation: { frequency: 0.19, depth: 0.07 }
  }
});

const DEFAULT_SETTINGS = Object.freeze({ musicVolume: 0.55, sfxVolume: 0.75, muted: false });
const MINIMUM_GAIN = 0.0001;
const TENSION_MIN_SCALE = 0.4;
const TENSION_MAX_SCALE = 2.2;

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem(key) { return map.has(key) ? map.get(key) : null; },
    setItem(key, value) { map.set(key, String(value)); },
    removeItem(key) { map.delete(key); }
  };
}

function resolveStorage(storage) {
  if (storage) return storage;
  try {
    const probe = 'chaos-protocol-audio-probe';
    globalThis.localStorage.setItem(probe, '1');
    globalThis.localStorage.removeItem(probe);
    return globalThis.localStorage;
  } catch {
    return createMemoryStorage();
  }
}

function resolveContextFactory(factory) {
  if (typeof factory === 'function') return factory;
  const Constructor = globalThis.AudioContext ?? globalThis.webkitAudioContext ?? null;
  if (!Constructor) return null;
  return () => new Constructor();
}

export function clampVolume(value, fallback = 0) {
  const candidate = Number(value);
  if (!Number.isFinite(candidate)) return fallback;
  return Math.min(1, Math.max(0, candidate));
}

export function normaliseAudioSettings(settings = {}) {
  return {
    musicVolume: clampVolume(settings.musicVolume, DEFAULT_SETTINGS.musicVolume),
    sfxVolume: clampVolume(settings.sfxVolume, DEFAULT_SETTINGS.sfxVolume),
    muted: settings.muted === true
  };
}

export class AudioManager {
  constructor(options = {}) {
    this.storage = resolveStorage(options.storage);
    this.contextFactory = resolveContextFactory(options.contextFactory);
    this.context = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.ambienceTrack = null;
    this.ambienceNodes = [];
    this.ambienceTension = 0;
    this.ambienceDroneGains = [];
    this.unlocked = false;
    this.failed = false;
    this.settings = this.load();
  }

  load() {
    try {
      const raw = this.storage.getItem(AUDIO_SETTINGS_STORAGE_KEY);
      if (!raw) return { ...DEFAULT_SETTINGS };
      const parsed = JSON.parse(raw);
      if (!parsed || parsed.version !== AUDIO_SETTINGS_VERSION) return { ...DEFAULT_SETTINGS };
      return normaliseAudioSettings(parsed.settings);
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  save() {
    try {
      this.storage.setItem(AUDIO_SETTINGS_STORAGE_KEY, JSON.stringify({
        version: AUDIO_SETTINGS_VERSION,
        settings: this.settings
      }));
      return true;
    } catch {
      return false;
    }
  }

  isAvailable() {
    return this.context !== null && this.failed === false;
  }

  ensureContext() {
    if (this.context) return true;
    if (this.failed || !this.contextFactory) {
      this.failed = true;
      return false;
    }
    try {
      const context = this.contextFactory();
      if (!context || typeof context.createGain !== 'function') {
        this.failed = true;
        return false;
      }
      this.context = context;
      this.masterGain = context.createGain();
      this.musicGain = context.createGain();
      this.sfxGain = context.createGain();
      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(context.destination);
      this.applyVolumes();
      return true;
    } catch {
      this.failed = true;
      this.context = null;
      return false;
    }
  }

  unlock() {
    if (!this.ensureContext()) return false;
    try {
      if (this.context.state === 'suspended' && typeof this.context.resume === 'function') {
        this.context.resume();
      }
    } catch {
      return false;
    }
    this.unlocked = true;
    return true;
  }

  applyVolumes() {
    if (!this.context) return false;
    const now = this.context.currentTime ?? 0;
    const master = this.settings.muted ? 0 : 1;
    this.masterGain.gain.setValueAtTime(master, now);
    this.musicGain.gain.setValueAtTime(this.settings.musicVolume, now);
    this.sfxGain.gain.setValueAtTime(this.settings.sfxVolume, now);
    return true;
  }

  setMusicVolume(value) {
    this.settings.musicVolume = clampVolume(value, this.settings.musicVolume);
    this.applyVolumes();
    this.save();
    return this.settings.musicVolume;
  }

  setSfxVolume(value) {
    this.settings.sfxVolume = clampVolume(value, this.settings.sfxVolume);
    this.applyVolumes();
    this.save();
    return this.settings.sfxVolume;
  }

  setMuted(muted) {
    this.settings.muted = muted === true;
    this.applyVolumes();
    this.save();
    return this.settings.muted;
  }

  toggleMute() {
    return this.setMuted(!this.settings.muted);
  }

  getSettings() {
    return { ...this.settings };
  }

  playSound(soundId) {
    const definition = SOUND_DEFINITIONS[soundId];
    if (!definition) return false;
    if (this.settings.muted || !this.ensureContext()) return false;
    const context = this.context;
    if (context.state === 'suspended') return false;
    const now = context.currentTime ?? 0;
    const target = definition.channel === 'music' ? this.musicGain : this.sfxGain;

    for (const layer of definition.layers) {
      try {
        const oscillator = context.createOscillator();
        const envelope = context.createGain();
        const start = now + (layer.delay ?? 0);
        const stop = start + layer.duration;
        const attack = Math.min(0.015, layer.duration / 4);
        oscillator.type = layer.type;
        oscillator.frequency.setValueAtTime(layer.frequency, start);
        if (layer.endFrequency) {
          if (layer.sweep === 'exponential') {
            oscillator.frequency.exponentialRampToValueAtTime(Math.max(layer.endFrequency, 1), stop);
          } else {
            oscillator.frequency.linearRampToValueAtTime(layer.endFrequency, stop);
          }
        }
        envelope.gain.setValueAtTime(MINIMUM_GAIN, start);
        envelope.gain.linearRampToValueAtTime(layer.peak, start + attack);
        envelope.gain.exponentialRampToValueAtTime(MINIMUM_GAIN, stop);
        oscillator.connect(envelope);
        envelope.connect(target);
        oscillator.onended = () => {
          try {
            oscillator.disconnect();
            envelope.disconnect();
          } catch {
            // Already disconnected.
          }
        };
        oscillator.start(start);
        oscillator.stop(stop + 0.02);
      } catch {
        return false;
      }
    }
    return true;
  }

  startAmbience(trackId) {
    const definition = AMBIENCE_DEFINITIONS[trackId];
    if (!definition) return false;
    if (this.ambienceTrack === trackId) return true;
    if (!this.ensureContext()) return false;
    this.stopAmbience();
    const context = this.context;
    const now = context.currentTime ?? 0;
    const nodes = [];
    try {
      for (const drone of definition.drones) {
        const oscillator = context.createOscillator();
        const envelope = context.createGain();
        oscillator.type = drone.type;
        oscillator.frequency.setValueAtTime(drone.frequency, now);
        envelope.gain.setValueAtTime(MINIMUM_GAIN, now);
        envelope.gain.linearRampToValueAtTime(drone.gain, now + 1.6);
        oscillator.connect(envelope);
        envelope.connect(this.musicGain);
        oscillator.start(now);
        nodes.push({ oscillator, envelope });
      }
      const lfo = context.createOscillator();
      const lfoDepth = context.createGain();
      const maxSafeDepth = nodes.length > 0
        ? Math.min(definition.modulation.depth, definition.drones[0].gain * TENSION_MIN_SCALE * 0.9)
        : definition.modulation.depth;
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(definition.modulation.frequency, now);
      lfoDepth.gain.setValueAtTime(maxSafeDepth, now);
      lfo.connect(lfoDepth);
      if (nodes.length > 0) lfoDepth.connect(nodes[0].envelope.gain);
      lfo.start(now);
      nodes.push({ oscillator: lfo, envelope: lfoDepth });
    } catch {
      return false;
    }
    this.ambienceNodes = nodes;
    this.ambienceDroneGains = definition.drones.map((drone) => drone.gain);
    this.ambienceTension = 0;
    this.ambienceTrack = trackId;
    return true;
  }

  setAmbienceTension(ratio) {
    const target = clampVolume(ratio, 0);
    this.ambienceTension = target;
    if (!this.context || this.ambienceNodes.length === 0) return false;

    const now = this.context.currentTime ?? 0;
    const scale = TENSION_MIN_SCALE + (TENSION_MAX_SCALE - TENSION_MIN_SCALE) * target;
    for (let index = 0; index < this.ambienceDroneGains.length; index += 1) {
      const node = this.ambienceNodes[index];
      const baseGain = this.ambienceDroneGains[index];
      if (!node?.envelope?.gain) continue;
      try {
        const gainParam = node.envelope.gain;
        const currentValue = Number.isFinite(gainParam.value) ? Math.max(MINIMUM_GAIN, gainParam.value) : Math.max(MINIMUM_GAIN, baseGain);
        if (typeof gainParam.cancelScheduledValues === 'function') {
          gainParam.cancelScheduledValues(now);
        }
        if (typeof gainParam.setValueAtTime === 'function') {
          gainParam.setValueAtTime(currentValue, now);
        }
        gainParam.linearRampToValueAtTime(
          Math.max(MINIMUM_GAIN, baseGain * scale),
          now + 0.25
        );
      } catch {
        return false;
      }
    }
    return true;
  }

  stopAmbience() {
    if (this.ambienceNodes.length === 0) {
      this.ambienceTrack = null;
      this.ambienceDroneGains = [];
      this.ambienceTension = 0;
      return false;
    }
    const now = this.context?.currentTime ?? 0;
    for (const node of this.ambienceNodes) {
      try {
        node.envelope.gain.cancelScheduledValues(now);
        node.envelope.gain.setValueAtTime(MINIMUM_GAIN, now);
        node.oscillator.stop(now + 0.1);
        node.envelope.disconnect();
      } catch {
        // A node already stopped by the browser is not an error worth surfacing.
      }
    }
    this.ambienceNodes = [];
    this.ambienceDroneGains = [];
    this.ambienceTension = 0;
    this.ambienceTrack = null;
    return true;
  }

  destroy() {
    this.stopAmbience();
    try {
      this.masterGain?.disconnect();
      this.musicGain?.disconnect();
      this.sfxGain?.disconnect();
      if (typeof this.context?.close === 'function') this.context.close();
    } catch {
      // Closing an already-closed context is harmless.
    }
    this.context = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.unlocked = false;
    return true;
  }
}
