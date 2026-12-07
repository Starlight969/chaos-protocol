import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const root = process.cwd();

const requiredFiles = [
  'index.html', 'package.json', 'vite.config.js', '.github/workflows/deploy.yml',
  'src/main.js', 'src/gameConfig.js', 'src/config/constants.js', 'src/styles/main.css',
  'src/levels/levelDefinitions.js', 'src/systems/RuntimeState.js', 'src/ui/uiFactory.js',
  'src/gameplay/ArenaManager.js', 'src/gameplay/InputManager.js', 'src/gameplay/ObstacleManager.js', 'src/gameplay/Player.js',
  'src/chaos/SeededRandom.js', 'src/chaos/MutationRegistry.js', 'src/chaos/MutationCompatibility.js',
  'src/chaos/MutationScheduler.js', 'src/chaos/ChaosEngine.js', 'src/chaos/mutations/index.js',
  'src/chaos/mutations/inverted-universe.js', 'src/chaos/mutations/mirror-mode.js',
  'src/chaos/mutations/echo-input.js', 'src/chaos/mutations/teleport-cursor.js',
  'src/chaos/mutations/delayed-input.js', 'src/chaos/mutations/sticky-controls.js',
  'src/chaos/mutations/diagonal-only.js', 'src/chaos/mutations/random-sensitivity.js',
  'src/chaos/mutations/movement-momentum.js', 'src/chaos/mutations/alternating-controls.js',
  'src/chaos/mutations/control-swap.js', 'src/chaos/mutations/keyboard-roulette.js',
  'src/chaos/mutations/moon-gravity.js', 'src/chaos/mutations/black-hole.js',
  'src/chaos/mutations/ice-age.js', 'src/chaos/mutations/pinball-physics.js',
  'src/chaos/mutations/reverse-gravity.js', 'src/chaos/mutations/zero-gravity.js',
  'src/chaos/mutations/super-bounce.js', 'src/chaos/mutations/magnetic-attraction.js',
  'src/chaos/mutations/magnetic-repulsion.js', 'src/chaos/mutations/variable-speed.js',
  'src/chaos/mutations/glitch-vision.js', 'src/chaos/mutations/spotlight.js',
  'src/chaos/mutations/dimension-shift.js', 'src/chaos/mutations/phantom-players.js',
  'src/chaos/mutations/screen-inversion.js', 'src/chaos/mutations/pixelation.js',
  'src/chaos/mutations/camera-zoom.js', 'src/chaos/mutations/rgb-distortion.js',
  'src/chaos/mutations/visual-afterimage.js', 'src/chaos/mutations/temporary-blackout.js',
  'src/chaos/mutations/moving-walls.js', 'src/chaos/mutations/moving-obstacles.js',
  'src/chaos/mutations/shrinking-world.js', 'src/chaos/mutations/rotating-arena.js',
  'src/chaos/mutations/portal-storm.js', 'src/chaos/mutations/safe-zone.js',
  'src/chaos/mutations/crumbling-floor.js', 'src/chaos/mutations/magnetic-walls.js',
  'src/chaos/mutations/obstacle-rain.js', 'src/chaos/mutations/shifting-boundaries.js',
  'src/chaos/mutations/fake-countdown.js', 'src/chaos/mutations/false-victory.js',
  'src/chaos/mutations/deja-vu.js', 'src/chaos/mutations/rule-debt.js',
  'src/chaos/mutations/time-warp.js', 'src/chaos/mutations/double-vision.js',
  'src/chaos/mutations/delayed-obstacles.js', 'src/chaos/mutations/sudden-speed-burst.js',
  'src/scenes/BootScene.js', 'src/scenes/PreloadScene.js', 'src/scenes/MenuScene.js',
  'src/scenes/LevelSelectScene.js', 'src/scenes/GameScene.js', 'src/scenes/PauseScene.js',
  'src/scenes/ResultsScene.js', 'test/foundation.test.js', 'test/scene-architecture.test.js',
  'test/gameplay-foundation.test.js', 'test/chaos-engine.test.js'
];

const failures = [];

for (const file of requiredFiles) {
  if (!fs.existsSync(path.join(root, file))) {
    failures.push(`Missing required file: ${file}`);
  }
}

function checkJson(relativePath, checks) {
  const absPath = path.join(root, relativePath);
  if (!fs.existsSync(absPath)) return;
  try {
    const pkg = JSON.parse(fs.readFileSync(absPath, 'utf8'));
    checks(pkg);
  } catch (error) {
    failures.push(`${relativePath} parse error: ${error.message}`);
  }
}

checkJson('package.json', (pkg) => {
  for (const name of ['dev', 'check', 'test', 'build', 'preview']) {
    if (!pkg.scripts?.[name]) failures.push(`package.json missing script: ${name}`);
  }
  if (pkg.type !== 'module') failures.push('package.json must set "type" to "module".');
  if (pkg.dependencies?.phaser !== '3.90.0') failures.push('phaser must be pinned to 3.90.0.');
  if (pkg.devDependencies?.vite !== '7.2.2') failures.push('vite must be pinned to 7.2.2.');
});

function checkFile(relativePath, markers, label) {
  const absPath = path.join(root, relativePath);
  if (!fs.existsSync(absPath)) return;
  const source = fs.readFileSync(absPath, 'utf8');
  for (const marker of markers) {
    if (!source.includes(marker)) failures.push(`${label ?? relativePath} missing: ${marker}`);
  }
  return source;
}

checkFile('src/config/constants.js', ['PLAYER_CONFIG', 'SCORE_CONFIG', 'CHAOS_CONFIG', 'maxIntegrity: 3', 'acceleration: 1050', 'maxActiveMutations', 'warningDurationMs'], 'constants.js');
checkFile('src/gameplay/InputManager.js', ['delayedInputMs', 'echoInput', 'stickyControls', 'diagonalOnly', 'controlSwap', 'getHistoricVector', 'teleportPointerTarget'], 'InputManager');
checkFile('src/chaos/ChaosEngine.js', ['pendingEvents', 'trackEvent', 'cleanupStateEvents', 'chaosRandom', 'paused = true', 'paused = false'], 'ChaosEngine');
checkFile('src/scenes/GameScene.js', ['ChaosEngine', 'chaosEngine.start', 'chaosEngine.stop', 'chaosEngine?.pause', 'chaosEngine?.resume', 'showMutationWarning', 'destroyWarningPanel', 'onMutationActivated', 'onMutationDeactivated', 'onMutationCollision'], 'GameScene');

checkFile('src/chaos/mutations/index.js', [
  'ALL_MUTATIONS', 'keyboardRoulette', 'movingObstacles', 'fakeCountdown', 'falseVictory',
  'dejaVu', 'ruleDebt', 'timeWarp', 'doubleVision', 'delayedObstacles', 'suddenSpeedBurst'
], 'mutations/index.js');

checkFile('src/chaos/MutationCompatibility.js', [
  "['keyboard-roulette', 'control-swap']",
  "['time-warp', 'sudden-speed-burst']",
  "['fake-countdown', 'false-victory']",
  "['delayed-obstacles', 'moving-obstacles']",
  "['double-vision', 'screen-inversion']"
], 'MutationCompatibility');

function collectJs(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) collectJs(abs, out);
    else if (entry.name.endsWith('.js')) out.push(abs);
  }
  return out;
}

for (const absPath of collectJs(path.join(root, 'src'))) {
  const source = fs.readFileSync(absPath, 'utf8');
  const rel = path.relative(root, absPath).split(path.sep).join('/');

  if (source.includes('Phaser.') && !source.includes("import Phaser from 'phaser';")) {
    failures.push(`${rel} uses Phaser without importing it.`);
  }
  if (source.includes('setTimeout(') || source.includes('setInterval(')) {
    failures.push(`${rel} uses browser timers.`);
  }
  if (rel.includes('src/chaos/mutations/') && source.includes('Math.random(')) {
    failures.push(`${rel} uses Math.random. Use context.chaosRandom instead.`);
  }
  if (
    rel.includes('src/chaos/mutations/') &&
    rel !== 'src/chaos/mutations/index.js' &&
    source.includes('addEvent(') &&
    !source.includes('trackEvent')
  ) {
    failures.push(`${rel} creates a timer event without trackEvent.`);
  }
}

for (const file of ['index.html', 'src/main.js']) {
  const absPath = path.join(root, file);
  if (!fs.existsSync(absPath)) continue;
  const source = fs.readFileSync(absPath, 'utf8');
  if (source.match(/(?:src|href)\s*=\s*["']\/(?!\/)/g)) {
    failures.push(`${file} has root-relative path that breaks on GitHub Pages.`);
  }
}

if (failures.length > 0) {
  console.error('\nCHAOS PROTOCOL Milestone 5D check failed:\n');
  for (const failure of failures) console.error(`- ${failure}`);
  console.error('');
  process.exit(1);
}

console.log('CHAOS PROTOCOL Milestone 5D check passed. 50 mutations registered.');
