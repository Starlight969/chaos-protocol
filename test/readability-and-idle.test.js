import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const read = (file) => fs.readFileSync(path.join(process.cwd(), file), 'utf8');

test('shared text scaler installs before Phaser creates its first scene', () => {
  const main = read('src/main.js');
  const scaler = read('src/ui/textScale.js');
  assert.ok(main.includes("import { installTextScaling } from './ui/textScale.js';"));
  assert.ok(main.indexOf('installTextScaling();') < main.indexOf('new Phaser.Game(gameConfig)'));
  assert.ok(scaler.includes('TEXT_SCALE = 1.3'));
  assert.ok(scaler.includes('Phaser.GameObjects.GameObjectFactory.prototype'));
  assert.ok(scaler.includes('originalText.call(this, x, y, content, scaleTextStyle(style))'));
  assert.ok(scaler.includes('if (installed) return false'));
});

test('shared UI factory provides extra room for enlarged text', () => {
  const source = read('src/ui/uiFactory.js');
  for (const marker of ['height = 64', 'description ? -12 : 0', 'y + 17, description', 'scene.add.text(48, 28, eyebrow', 'scene.add.text(48, 54, title', 'scene.add.text(48, 114, subtitle']) {
    assert.ok(source.includes(marker), marker);
  }
});

test('home screen separates campaign continuation, new runs and utility screens', () => {
  const home = read('src/scenes/HomeScene.js');
  const modes = read('src/scenes/MenuScene.js');
  for (const marker of ['CONTINUE CAMPAIGN', 'NEW RUN', 'RESUME AT LEVEL', 'SCENE_KEYS.settings', 'SCENE_KEYS.stats', 'SCENE_KEYS.achievements', 'SCENE_KEYS.howToPlay', 'SCENE_KEYS.share', 'VIBECODED BY SHUBHAM']) {
    assert.ok(home.includes(marker), marker);
  }
  assert.ok(home.includes('SCENE_KEYS.play'));
  assert.ok(modes.includes('QUICK START / LEVEL'));
  assert.ok(modes.includes('getFriendDuelEntry'));
});

test('gameplay idle watchdog warns, resets on movement and ends prolonged inactivity', () => {
  const source = read('src/scenes/GameScene.js');
  for (const marker of ['this.idleMs = 0', 'updateIdleWatchdog(delta)', 'const IDLE_WARNING_MS = 4000', 'const IDLE_ABORT_MS = 8000', 'const MOVING_SPEED = 25', 'PROTOCOL ABORTED / NO MOVEMENT DETECTED', 'this.finishRound(false)', 'this.updateIdleWatchdog(delta);', 'SOUND_IDS.gameOver']) {
    assert.ok(source.includes(marker), marker);
  }
});
