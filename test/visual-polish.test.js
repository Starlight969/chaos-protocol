import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
const read = (file) => fs.readFileSync(path.join(process.cwd(), file), 'utf8');

test('game shell fills the viewport and exposes browser fullscreen controls', () => {
  const html = read('index.html'), css = read('src/styles/main.css'), config = read('src/gameConfig.js'), home = read('src/scenes/HomeScene.js');
  assert.ok(html.includes('id="fullscreen-toggle"'));
  assert.ok(html.includes('requestFullscreen') && html.includes('exitFullscreen'));
  assert.ok(home.includes('VIBECODED BY SHUBHAM'));
  assert.ok(home.includes('this.add.text(480, 684'));
  assert.equal(html.includes('brand-footer'), false);
  assert.equal(css.includes('.brand-footer'), false);
  assert.ok(html.includes('src="./src/main.js"'));
  assert.ok(css.includes('position: fixed;') && css.includes('inset: 0;'));
  assert.equal(css.includes('max-height: calc(100vh - 150px)'), false);
  assert.ok(config.includes("fullscreenTarget: 'app'") && config.includes('expandParent: true'));
});

test('player gains depth, idle animation and collision feedback while retaining its particle pool', () => {
  const source = read('src/gameplay/Player.js');
  for (const marker of ['this.shadow = this.scene.add', 'this.glow = this.scene.add', 'this.innerRing = this.scene.add', 'createIdleMotion()', 'createGlowPulse()', 'this.core.setScale(1 + speedRatio', 'this.glow.setFillStyle(COLOURS.danger', 'const TRAIL_POOL_SIZE = 12', 'this.trailPool.push(particle)', 'particle.destroy()']) assert.ok(source.includes(marker), marker);
  assert.ok(source.includes('reducedMotion'));
});

test('arena and hazards include layered depth and proximity glow', () => {
  const arena = read('src/gameplay/ArenaManager.js'), hazards = read('src/gameplay/ObstacleManager.js');
  assert.ok(arena.includes('floor.strokeCircle') && arena.includes('floor.strokeRect'));
  assert.ok(hazards.includes('chaosShadow') && hazards.includes('chaosGlow') && hazards.includes('chaosHighlight'));
  assert.ok(hazards.includes('getClosestHazardDistance()'));
  assert.ok(hazards.includes('const halfWidth = hazard.halfWidth;') && hazards.includes('const halfHeight = hazard.halfHeight;'));
});

test('gameplay audio responds smoothly to hazard proximity using existing ambience nodes', () => {
  const audio = read('src/systems/AudioManager.js'), bridge = read('src/systems/audioBridge.js'), game = read('src/scenes/GameScene.js');
  assert.ok(audio.includes('TENSION_MIN_SCALE = 0.4') && audio.includes('TENSION_MAX_SCALE = 2.2'));
  assert.ok(audio.includes('setAmbienceTension(ratio)') && audio.includes('ambienceDroneGains'));
  assert.ok(bridge.includes('export function setAmbienceTension(ratio)'));
  assert.ok(game.includes('getClosestHazardDistance()') && game.includes('this.tensionTimer = 120') && game.includes('setAmbienceTension(0)'));
});
