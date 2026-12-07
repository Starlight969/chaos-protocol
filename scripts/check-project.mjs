import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const root = process.cwd();

const requiredFiles = [
  'index.html',
  'package.json',
  'vite.config.js',
  '.github/workflows/deploy.yml',
  'src/main.js',
  'src/gameConfig.js',
  'src/config/constants.js',
  'src/styles/main.css',
  'src/levels/levelDefinitions.js',
  'src/systems/RuntimeState.js',
  'src/ui/uiFactory.js',
  'src/gameplay/ArenaManager.js',
  'src/gameplay/InputManager.js',
  'src/gameplay/ObstacleManager.js',
  'src/gameplay/Player.js',
  'src/chaos/SeededRandom.js',
  'src/chaos/MutationRegistry.js',
  'src/chaos/MutationCompatibility.js',
  'src/chaos/MutationScheduler.js',
  'src/chaos/ChaosEngine.js',
  'src/chaos/mutations/index.js',
  'src/chaos/mutations/inverted-universe.js',
  'src/chaos/mutations/mirror-mode.js',
  'src/chaos/mutations/echo-input.js',
  'src/chaos/mutations/teleport-cursor.js',
  'src/chaos/mutations/delayed-input.js',
  'src/chaos/mutations/sticky-controls.js',
  'src/chaos/mutations/diagonal-only.js',
  'src/chaos/mutations/random-sensitivity.js',
  'src/chaos/mutations/movement-momentum.js',
  'src/chaos/mutations/alternating-controls.js',
  'src/chaos/mutations/control-swap.js',
  'src/chaos/mutations/moon-gravity.js',
  'src/chaos/mutations/black-hole.js',
  'src/chaos/mutations/ice-age.js',
  'src/chaos/mutations/pinball-physics.js',
  'src/chaos/mutations/reverse-gravity.js',
  'src/chaos/mutations/zero-gravity.js',
  'src/chaos/mutations/super-bounce.js',
  'src/chaos/mutations/magnetic-attraction.js',
  'src/chaos/mutations/magnetic-repulsion.js',
  'src/chaos/mutations/variable-speed.js',
  'src/chaos/mutations/glitch-vision.js',
  'src/chaos/mutations/spotlight.js',
  'src/chaos/mutations/moving-walls.js',
  'src/scenes/BootScene.js',
  'src/scenes/PreloadScene.js',
  'src/scenes/MenuScene.js',
  'src/scenes/LevelSelectScene.js',
  'src/scenes/GameScene.js',
  'src/scenes/PauseScene.js',
  'src/scenes/ResultsScene.js',
  'test/foundation.test.js',
  'test/scene-architecture.test.js',
  'test/gameplay-foundation.test.js',
  'test/chaos-engine.test.js'
];

const failures = [];

for (const file of requiredFiles) {
  if (!fs.existsSync(path.join(root, file))) {
    failures.push(`Missing required file: ${file}`);
  }
}

const packagePath = path.join(root, 'package.json');

if (fs.existsSync(packagePath)) {
  try {
    const pkg = JSON.parse(fs.readFileSync(packagePath, 'utf8'));

    for (const name of ['dev', 'check', 'test', 'build', 'preview']) {
      if (!pkg.scripts?.[name]) {
        failures.push(`package.json missing script: ${name}`);
      }
    }

    if (pkg.type !== 'module') {
      failures.push('package.json must set "type" to "module".');
    }

    if (pkg.dependencies?.phaser !== '3.90.0') {
      failures.push('phaser must be pinned to 3.90.0.');
    }

    if (pkg.devDependencies?.vite !== '7.2.2') {
      failures.push('vite must be pinned to 7.2.2.');
    }
  } catch (error) {
    failures.push(`package.json parse error: ${error.message}`);
  }
}

const constantsPath = path.join(root, 'src/config/constants.js');

if (fs.existsSync(constantsPath)) {
  const source = fs.readFileSync(constantsPath, 'utf8');

  for (const marker of [
    'PLAYER_CONFIG',
    'SCORE_CONFIG',
    'CHAOS_CONFIG',
    'maxIntegrity: 3',
    'acceleration: 1050',
    'maxActiveMutations',
    'warningDurationMs'
  ]) {
    if (!source.includes(marker)) {
      failures.push(`constants.js missing: ${marker}`);
    }
  }
}

const inputManagerPath = path.join(root, 'src/gameplay/InputManager.js');

if (fs.existsSync(inputManagerPath)) {
  const source = fs.readFileSync(inputManagerPath, 'utf8');

  for (const marker of [
    'delayedInputMs',
    'echoInput',
    'stickyControls',
    'diagonalOnly',
    'controlSwap',
    'getHistoricVector',
    'teleportPointerTarget'
  ]) {
    if (!source.includes(marker)) {
      failures.push(`InputManager missing: ${marker}`);
    }
  }
}

const chaosEnginePath = path.join(root, 'src/chaos/ChaosEngine.js');

if (fs.existsSync(chaosEnginePath)) {
  const source = fs.readFileSync(chaosEnginePath, 'utf8');

  for (const marker of [
    'pendingEvents',
    'trackEvent',
    'cleanupStateEvents',
    'chaosRandom',
    'paused = true',
    'paused = false'
  ]) {
    if (!source.includes(marker)) {
      failures.push(`ChaosEngine missing: ${marker}`);
    }
  }
}

const chaosIndexPath = path.join(root, 'src/chaos/mutations/index.js');

if (fs.existsSync(chaosIndexPath)) {
  const source = fs.readFileSync(chaosIndexPath, 'utf8');

  for (const marker of [
    'ALL_MUTATIONS',
    'echoInput',
    'teleportCursor',
    'delayedInput',
    'stickyControls',
    'diagonalOnly',
    'movementMomentum',
    'alternatingControls',
    'controlSwap',
    'blackHole',
    'pinballPhysics',
    'superBounce',
    'magneticAttraction',
    'magneticRepulsion',
    'variableSpeed'
  ]) {
    if (!source.includes(marker)) {
      failures.push(`mutations/index.js missing: ${marker}`);
    }
  }
}

const compatibilityPath = path.join(root, 'src/chaos/MutationCompatibility.js');

if (fs.existsSync(compatibilityPath)) {
  const source = fs.readFileSync(compatibilityPath, 'utf8');

  for (const marker of [
    "['black-hole', 'magnetic-attraction']",
    "['magnetic-attraction', 'magnetic-repulsion']",
    "['pinball-physics', 'super-bounce']",
    "['variable-speed', 'random-sensitivity']"
  ]) {
    if (!source.includes(marker)) {
      failures.push(`MutationCompatibility missing pair: ${marker}`);
    }
  }
}

const gameScenePath = path.join(root, 'src/scenes/GameScene.js');

if (fs.existsSync(gameScenePath)) {
  const source = fs.readFileSync(gameScenePath, 'utf8');

  for (const marker of [
    'ChaosEngine',
    'chaosEngine.start',
    'chaosEngine.stop',
    'chaosEngine?.pause',
    'chaosEngine?.resume',
    'showMutationWarning',
    'destroyWarningPanel',
    'onMutationActivated',
    'onMutationDeactivated',
    'onMutationCollision'
  ]) {
    if (!source.includes(marker)) {
      failures.push(`GameScene missing: ${marker}`);
    }
  }
}

function collectJs(directory, output = []) {
  if (!fs.existsSync(directory)) {
    return output;
  }

  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const absolutePath = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      collectJs(absolutePath, output);
    } else if (entry.name.endsWith('.js')) {
      output.push(absolutePath);
    }
  }

  return output;
}

for (const absolutePath of collectJs(path.join(root, 'src'))) {
  const source = fs.readFileSync(absolutePath, 'utf8');
  const relativePath = path.relative(root, absolutePath).split(path.sep).join('/');

  if (source.includes('Phaser.') && !source.includes("import Phaser from 'phaser';")) {
    failures.push(`${relativePath} uses Phaser without importing it.`);
  }

  if (source.includes('setTimeout(') || source.includes('setInterval(')) {
    failures.push(`${relativePath} uses browser timers.`);
  }

  if (relativePath.includes('src/chaos/mutations/') && source.includes('Math.random(')) {
    failures.push(`${relativePath} uses Math.random. Use context.chaosRandom instead.`);
  }

  if (
    relativePath.includes('src/chaos/mutations/') &&
    relativePath !== 'src/chaos/mutations/index.js' &&
    source.includes('addEvent(') &&
    !source.includes('trackEvent')
  ) {
    failures.push(`${relativePath} creates a timer event without tracking it via chaosEngine.trackEvent.`);
  }
}

for (const file of ['index.html', 'src/main.js']) {
  const absolutePath = path.join(root, file);

  if (!fs.existsSync(absolutePath)) {
    continue;
  }

  const source = fs.readFileSync(absolutePath, 'utf8');

  if (source.match(/(?:src|href)\s*=\s*["']\/(?!\/)/g)) {
    failures.push(`${file} has root-relative path that breaks on GitHub Pages.`);
  }
}

if (failures.length > 0) {
  console.error('\nCHAOS PROTOCOL Milestone 5B check failed:\n');

  for (const failure of failures) {
    console.error(`- ${failure}`);
  }

  console.error('');
  process.exit(1);
}

console.log('CHAOS PROTOCOL Milestone 5B check passed.');
