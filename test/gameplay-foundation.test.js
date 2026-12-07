import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const root = process.cwd();
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const exists = (file) => fs.existsSync(path.join(root, file));

test('gameplay foundation files exist', () => {
  for (const file of ['src/gameplay/ArenaManager.js', 'src/gameplay/InputManager.js', 'src/gameplay/ObstacleManager.js', 'src/gameplay/Player.js']) {
    assert.equal(exists(file), true, 'Missing ' + file);
  }
});

test('player config exposes required movement and damage values', () => {
  const source = read('src/config/constants.js');
  for (const marker of ['maxIntegrity: 3', 'acceleration: 1050', 'maxSpeed: 310', 'drag: 820', 'knockback: 420', 'invulnerabilityMs: 1050']) {
    assert.ok(source.includes(marker), 'Missing ' + marker);
  }
});

test('input manager supports keyboard and pointer targeting', () => {
  const source = read('src/gameplay/InputManager.js');
  for (const marker of ['KeyCodes.W', 'KeyCodes.S', 'KeyCodes.A', 'KeyCodes.D', 'KeyCodes.UP', 'KeyCodes.DOWN', 'KeyCodes.LEFT', 'KeyCodes.RIGHT', 'pointerdown', 'pointermove', 'getMovementVector']) {
    assert.ok(source.includes(marker), 'Missing ' + marker);
  }
});

test('game scene wires player obstacles input and collision handling', () => {
  const source = read('src/scenes/GameScene.js');
  for (const marker of ['new ArenaManager', 'new ObstacleManager', 'new Player', 'new InputManager', 'this.physics.add.overlap', 'handlePlayerHazardCollision', 'finishRound(false)', 'finishRound(true)']) {
    assert.ok(source.includes(marker), 'Missing ' + marker);
  }
});

test('source does not use forbidden browser timers', () => {
  const offenders = [];
  function inspect(directory) {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const absolute = path.join(directory, entry.name);
      if (entry.isDirectory()) inspect(absolute);
      else if (entry.name.endsWith('.js')) {
        const source = fs.readFileSync(absolute, 'utf8');
        if (source.includes('setTimeout(') || source.includes('setInterval(')) offenders.push(path.relative(root, absolute));
      }
    }
  }
  inspect(path.join(root, 'src'));
  assert.deepEqual(offenders, []);
});
