import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const root = process.cwd();

async function load(relativePath) {
  return import(path.join(root, relativePath));
}

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

function createFakeStorage() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key)
  };
}

function createParam() {
  return {
    value: 0,
    calls: [],
    setValueAtTime(value, time) { this.value = value; this.calls.push(['set', value, time]); },
    linearRampToValueAtTime(value, time) { this.calls.push(['linear', value, time]); },
    exponentialRampToValueAtTime(value, time) { this.calls.push(['exponential', value, time]); },
    cancelScheduledValues(time) { this.calls.push(['cancel', time]); },
    connect() { return this; }
  };
}

function createFakeContext(state = 'running') {
  const context = {
    state,
    currentTime: 0,
    resumeCount: 0,
    closed: false,
    oscillators: [],
    gains: [],
    destination: { id: 'destination' },
    createOscillator() {
      const oscillator = {
        type: 'sine',
        frequency: createParam(),
        started: false,
        stopped: false,
        connect() { return this; },
        start() { this.started = true; },
        stop() { this.stopped = true; }
      };
      context.oscillators.push(oscillator);
      return oscillator;
    },
    createGain() {
      const gain = {
        gain: createParam(),
        connect() { return this; },
        disconnect() { return this; }
      };
      context.gains.push(gain);
      return gain;
    },
    resume() { context.resumeCount += 1; context.state = 'running'; },
    close() { context.closed = true; }
  };
  return context;
}

test('audio settings use a dedicated versioned storage key', async () => {
  const { AUDIO_SETTINGS_STORAGE_KEY, AUDIO_SETTINGS_VERSION } = await load('src/systems/AudioManager.js');
  assert.equal(AUDIO_SETTINGS_STORAGE_KEY, 'chaos-protocol-audio-settings-v1');
  assert.equal(AUDIO_SETTINGS_VERSION, 1);
});

test('audio manager degrades gracefully with no audio context available', async () => {
  const { AudioManager } = await load('src/systems/AudioManager.js');
  const manager = new AudioManager({ storage: createFakeStorage() });
  assert.equal(manager.isAvailable(), false);
  assert.equal(manager.unlock(), false);
  assert.equal(manager.playSound('collision'), false);
  assert.equal(manager.startAmbience('menu'), false);
  assert.equal(manager.destroy(), true);
});

test('volume clamping keeps values between 0 and 1', async () => {
  const { clampVolume } = await load('src/systems/AudioManager.js');
  assert.equal(clampVolume(1.8, 0.5), 1);
  assert.equal(clampVolume(-3, 0.5), 0);
  assert.equal(clampVolume('not a number', 0.42), 0.42);
  assert.equal(clampVolume(0.33, 0), 0.33);
});

test('settings normalisation coerces every field', async () => {
  const { normaliseAudioSettings } = await load('src/systems/AudioManager.js');
  const settings = normaliseAudioSettings({ musicVolume: 5, sfxVolume: null, muted: 'yes' });
  assert.equal(settings.musicVolume, 1);
  assert.equal(typeof settings.sfxVolume, 'number');
  assert.equal(settings.muted, false);
});

test('audio settings persist across manager instances', async () => {
  const { AudioManager } = await load('src/systems/AudioManager.js');
  const storage = createFakeStorage();
  const first = new AudioManager({ storage, contextFactory: () => createFakeContext() });
  first.setMusicVolume(0.2);
  first.setSfxVolume(0.9);
  first.setMuted(true);
  const second = new AudioManager({ storage, contextFactory: () => createFakeContext() });
  assert.equal(second.getSettings().musicVolume, 0.2);
  assert.equal(second.getSettings().sfxVolume, 0.9);
  assert.equal(second.getSettings().muted, true);
});

test('corrupted audio settings fall back to defaults', async () => {
  const { AUDIO_SETTINGS_STORAGE_KEY, AudioManager } = await load('src/systems/AudioManager.js');
  const storage = createFakeStorage();
  storage.setItem(AUDIO_SETTINGS_STORAGE_KEY, '{broken json');
  const manager = new AudioManager({ storage });
  const settings = manager.getSettings();
  assert.ok(settings.musicVolume > 0);
  assert.ok(settings.sfxVolume > 0);
  assert.equal(settings.muted, false);
});

test('unlock resumes a suspended context once', async () => {
  const { AudioManager } = await load('src/systems/AudioManager.js');
  const context = createFakeContext('suspended');
  const manager = new AudioManager({ storage: createFakeStorage(), contextFactory: () => context });
  assert.equal(manager.unlock(), true);
  assert.equal(context.resumeCount, 1);
  assert.equal(manager.unlocked, true);
  assert.equal(manager.isAvailable(), true);
});

test('playing a sound creates one oscillator per defined layer', async () => {
  const { AudioManager, SOUND_DEFINITIONS } = await load('src/systems/AudioManager.js');
  const context = createFakeContext();
  const manager = new AudioManager({ storage: createFakeStorage(), contextFactory: () => context });
  manager.unlock();
  assert.equal(manager.playSound('mutation-activate'), true);
  assert.equal(context.oscillators.length, SOUND_DEFINITIONS['mutation-activate'].layers.length);
  assert.ok(context.oscillators.every((oscillator) => oscillator.started === true));
});

test('an unknown sound id is rejected without throwing', async () => {
  const { AudioManager } = await load('src/systems/AudioManager.js');
  const manager = new AudioManager({ storage: createFakeStorage(), contextFactory: () => createFakeContext() });
  manager.unlock();
  assert.equal(manager.playSound('does-not-exist'), false);
});

test('muting blocks sound playback', async () => {
  const { AudioManager } = await load('src/systems/AudioManager.js');
  const context = createFakeContext();
  const manager = new AudioManager({ storage: createFakeStorage(), contextFactory: () => context });
  manager.unlock();
  manager.setMuted(true);
  const before = context.oscillators.length;
  assert.equal(manager.playSound('collision'), false);
  assert.equal(context.oscillators.length, before);
});

test('toggleMute flips and persists the mute state', async () => {
  const { AudioManager } = await load('src/systems/AudioManager.js');
  const storage = createFakeStorage();
  const manager = new AudioManager({ storage, contextFactory: () => createFakeContext() });
  assert.equal(manager.toggleMute(), true);
  assert.equal(manager.toggleMute(), false);
  const restored = new AudioManager({ storage });
  assert.equal(restored.getSettings().muted, false);
});

test('ambience starts, is idempotent per track and stops cleanly', async () => {
  const { AMBIENCE_DEFINITIONS, AudioManager } = await load('src/systems/AudioManager.js');
  const context = createFakeContext();
  const manager = new AudioManager({ storage: createFakeStorage(), contextFactory: () => context });
  manager.unlock();
  assert.equal(manager.startAmbience('menu'), true);
  const expectedNodes = AMBIENCE_DEFINITIONS.menu.drones.length + 1;
  assert.equal(manager.ambienceNodes.length, expectedNodes);
  assert.equal(manager.startAmbience('menu'), true);
  assert.equal(manager.ambienceNodes.length, expectedNodes);
  assert.equal(manager.stopAmbience(), true);
  assert.equal(manager.ambienceNodes.length, 0);
  assert.equal(manager.ambienceTrack, null);
});

test('switching ambience tracks replaces the running graph', async () => {
  const { AudioManager } = await load('src/systems/AudioManager.js');
  const manager = new AudioManager({ storage: createFakeStorage(), contextFactory: () => createFakeContext() });
  manager.unlock();
  manager.startAmbience('menu');
  manager.startAmbience('gameplay');
  assert.equal(manager.ambienceTrack, 'gameplay');
});

test('an unknown ambience track is rejected', async () => {
  const { AudioManager } = await load('src/systems/AudioManager.js');
  const manager = new AudioManager({ storage: createFakeStorage(), contextFactory: () => createFakeContext() });
  manager.unlock();
  assert.equal(manager.startAmbience('nope'), false);
});

test('destroy closes the context and clears the node graph', async () => {
  const { AudioManager } = await load('src/systems/AudioManager.js');
  const context = createFakeContext();
  const manager = new AudioManager({ storage: createFakeStorage(), contextFactory: () => context });
  manager.unlock();
  manager.startAmbience('gameplay');
  manager.destroy();
  assert.equal(context.closed, true);
  assert.equal(manager.context, null);
  assert.equal(manager.ambienceNodes.length, 0);
});

test('a throwing context factory is handled without crashing', async () => {
  const { AudioManager } = await load('src/systems/AudioManager.js');
  const manager = new AudioManager({
    storage: createFakeStorage(),
    contextFactory: () => { throw new Error('blocked by browser policy'); }
  });
  assert.equal(manager.unlock(), false);
  assert.equal(manager.isAvailable(), false);
  assert.equal(manager.failed, true);
});

test('every sound definition is structurally valid', async () => {
  const { SOUND_DEFINITIONS, SOUND_IDS } = await load('src/systems/AudioManager.js');
  const allowedTypes = new Set(['sine', 'square', 'sawtooth', 'triangle']);
  for (const id of Object.values(SOUND_IDS)) {
    const definition = SOUND_DEFINITIONS[id];
    assert.ok(definition, `Missing definition for ${id}`);
    assert.ok(definition.layers.length > 0, `${id} has no layers`);
    for (const layer of definition.layers) {
      assert.ok(allowedTypes.has(layer.type), `${id} uses an invalid oscillator type`);
      assert.ok(layer.frequency > 0, `${id} has a non-positive frequency`);
      assert.ok(layer.duration > 0, `${id} has a non-positive duration`);
      assert.ok(layer.peak > 0 && layer.peak <= 1, `${id} has an out-of-range peak gain`);
    }
  }
});

test('the spec required sound cues all exist', async () => {
  const { SOUND_DEFINITIONS } = await load('src/systems/AudioManager.js');
  for (const id of ['mutation-activate', 'collision', 'achievement', 'victory', 'game-over']) {
    assert.ok(SOUND_DEFINITIONS[id], `Missing required cue ${id}`);
  }
});

test('the audio manager uses no forbidden browser timers', () => {
  const source = read('src/systems/AudioManager.js');
  assert.equal(source.includes('setTimeout('), false);
  assert.equal(source.includes('setInterval('), false);
});

test('main registers the audio manager at version 0.7.7', () => {
  const source = read('src/main.js');
  assert.ok(source.includes('AudioManager'));
  assert.ok(source.includes('audio,'));
  assert.ok(source.includes("version: '0.8.2'"));
});


test('ambience tension modulates existing drone gains without adding audio nodes', async () => {
  const { AMBIENCE_DEFINITIONS, AudioManager } = await load('src/systems/AudioManager.js');
  const context = createFakeContext();
  const manager = new AudioManager({ storage: createFakeStorage(), contextFactory: () => context });
  manager.unlock();
  manager.startAmbience('gameplay');
  const oscillatorCount = context.oscillators.length;
  assert.equal(manager.setAmbienceTension(0), true);
  const clearGain = context.gains[3].gain.calls.at(-1)[1];
  assert.ok(Math.abs(clearGain - AMBIENCE_DEFINITIONS.gameplay.drones[0].gain * 0.4) < 1e-9);
  assert.equal(manager.setAmbienceTension(1), true);
  const dangerGain = context.gains[3].gain.calls.at(-1)[1];
  assert.ok(Math.abs(dangerGain - AMBIENCE_DEFINITIONS.gameplay.drones[0].gain * 2.2) < 1e-9);
  assert.equal(context.oscillators.length, oscillatorCount);
  assert.equal(manager.ambienceNodes.length, AMBIENCE_DEFINITIONS.gameplay.drones.length + 1);
  manager.stopAmbience();
  assert.deepEqual(manager.ambienceDroneGains, []);
  assert.equal(manager.ambienceTension, 0);
});
