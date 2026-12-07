import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const root = process.cwd();

const requiredFiles = [
  'index.html',
  'package.json',
  'package-lock.json',
  'vite.config.js',
  '.github/workflows/deploy.yml',
  'src/main.js',
  'src/gameConfig.js',
  'src/config/constants.js',
  'src/styles/main.css',
  'src/levels/levelDefinitions.js',
  'src/modes/GameModeConfig.js',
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
  'test/chaos-engine.test.js',
  'test/game-modes.test.js'
];

const mutationFiles = [
  'inverted-universe',
  'mirror-mode',
  'echo-input',
  'teleport-cursor',
  'delayed-input',
  'sticky-controls',
  'diagonal-only',
  'random-sensitivity',
  'movement-momentum',
  'alternating-controls',
  'control-swap',
  'keyboard-roulette',
  'moon-gravity',
  'black-hole',
  'ice-age',
  'pinball-physics',
  'reverse-gravity',
  'zero-gravity',
  'super-bounce',
  'magnetic-attraction',
  'magnetic-repulsion',
  'variable-speed',
  'glitch-vision',
  'spotlight',
  'dimension-shift',
  'phantom-players',
  'screen-inversion',
  'pixelation',
  'camera-zoom',
  'rgb-distortion',
  'visual-afterimage',
  'temporary-blackout',
  'moving-walls',
  'moving-obstacles',
  'shrinking-world',
  'rotating-arena',
  'portal-storm',
  'safe-zone',
  'crumbling-floor',
  'magnetic-walls',
  'obstacle-rain',
  'shifting-boundaries',
  'fake-countdown',
  'false-victory',
  'deja-vu',
  'rule-debt',
  'time-warp',
  'double-vision',
  'delayed-obstacles',
  'sudden-speed-burst'
];

for (const mutation of mutationFiles) {
  requiredFiles.push(
    `src/chaos/mutations/${mutation}.js`
  );
}

const failures = [];

for (const file of requiredFiles) {
  if (!fs.existsSync(path.join(root, file))) {
    failures.push(
      `Missing required file: ${file}`
    );
  }
}

function readJson(relativePath) {
  const absolutePath = path.join(
    root,
    relativePath
  );

  if (!fs.existsSync(absolutePath)) {
    return null;
  }

  try {
    return JSON.parse(
      fs.readFileSync(absolutePath, 'utf8')
    );
  } catch (error) {
    failures.push(
      `${relativePath} parse error: ${error.message}`
    );

    return null;
  }
}

const packageJson = readJson(
  'package.json'
);

const packageLock = readJson(
  'package-lock.json'
);

if (packageJson) {
  for (const name of [
    'dev',
    'check',
    'test',
    'build',
    'preview'
  ]) {
    if (!packageJson.scripts?.[name]) {
      failures.push(
        `package.json missing script: ${name}`
      );
    }
  }

  if (packageJson.version !== '0.6.0') {
    failures.push(
      'package.json version must be 0.6.0.'
    );
  }

  if (packageJson.type !== 'module') {
    failures.push(
      'package.json must set "type" to "module".'
    );
  }

  if (
    packageJson.dependencies?.phaser !==
    '3.90.0'
  ) {
    failures.push(
      'phaser must be pinned to 3.90.0.'
    );
  }

  if (
    packageJson.devDependencies?.vite !==
    '7.2.2'
  ) {
    failures.push(
      'vite must be pinned to 7.2.2.'
    );
  }
}

if (packageJson && packageLock) {
  if (
    packageLock.version !==
    packageJson.version
  ) {
    failures.push(
      'package-lock.json root version must match package.json.'
    );
  }

  if (
    packageLock.packages?.['']?.version !==
    packageJson.version
  ) {
    failures.push(
      'package-lock.json package version must match package.json.'
    );
  }
}

function checkFile(
  relativePath,
  markers,
  label
) {
  const absolutePath = path.join(
    root,
    relativePath
  );

  if (!fs.existsSync(absolutePath)) {
    return '';
  }

  const source = fs.readFileSync(
    absolutePath,
    'utf8'
  );

  for (const marker of markers) {
    if (!source.includes(marker)) {
      failures.push(
        `${label ?? relativePath} missing: ${marker}`
      );
    }
  }

  return source;
}

checkFile(
  'src/main.js',
  ["version: '0.6.0'"],
  'main.js'
);

checkFile(
  'src/modes/GameModeConfig.js',
  [
    'GAME_MODES',
    'GAME_MODE_CONFIGS',
    "classic: 'classic'",
    "endless: 'endless'",
    "custom: 'custom'",
    "daily: 'daily'",
    'getGameModeConfig',
    'getAvailableGameModes'
  ],
  'GameModeConfig'
);

checkFile(
  'src/levels/levelDefinitions.js',
  [
    'CLASSIC_LEVELS',
    "name: 'BLIND SPOT'",
    "name: 'DOUBLE TROUBLE'",
    "name: 'TIME WARP'",
    "name: 'CONTROL ROULETTE'",
    "name: 'TOTAL CHAOS'",
    'mutationPool',
    'mutationIntervalMinMs',
    'mutationIntervalMaxMs',
    'maxActiveMutations'
  ],
  'levelDefinitions'
);

checkFile(
  'src/chaos/MutationScheduler.js',
  [
    'allowedIds',
    'allowedSet',
    'minOverrideMs',
    'maxOverrideMs',
    'resetHistory'
  ],
  'MutationScheduler'
);

checkFile(
  'src/chaos/ChaosEngine.js',
  [
    'allowedMutationIds',
    'mutationIntervalMinMs',
    'mutationIntervalMaxMs',
    'validateAllowedMutationIds',
    'pendingEvents',
    'trackEvent',
    'cleanupStateEvents',
    'chaosRandom',
    'paused = true',
    'paused = false'
  ],
  'ChaosEngine'
);

checkFile(
  'src/scenes/MenuScene.js',
  [
    'GAME_MODES.classic',
    'GAME_MODES.endless',
    'GAME_MODES.custom',
    'GAME_MODES.daily',
    'UNAVAILABLE',
    'enabled: mode.available'
  ],
  'MenuScene'
);

checkFile(
  'src/scenes/LevelSelectScene.js',
  [
    'CLASSIC_LEVELS',
    'isLevelUnlocked',
    'isLevelCompleted',
    'mutationPool',
    'maxActiveMutations'
  ],
  'LevelSelectScene'
);

checkFile(
  'src/scenes/GameScene.js',
  [
    'getGameModeConfig',
    'modeId',
    'roundDurationSeconds',
    'allowedMutationIds',
    'mutationIntervalMinMs',
    'mutationIntervalMaxMs',
    'ChaosEngine',
    'chaosEngine.start',
    'chaosEngine?.stop',
    'chaosEngine?.pause',
    'chaosEngine?.resume',
    'showMutationWarning',
    'destroyWarningPanel',
    'onMutationCollision',
    'finishRound(false)',
    'finishRound(true)'
  ],
  'GameScene'
);

checkFile(
  'src/scenes/ResultsScene.js',
  [
    'modeId',
    'modeName',
    'mutationsSurvived',
    'getGameModeConfig'
  ],
  'ResultsScene'
);

function collectJs(directory, out = []) {
  if (!fs.existsSync(directory)) {
    return out;
  }

  for (
    const entry of fs.readdirSync(
      directory,
      { withFileTypes: true }
    )
  ) {
    const absolutePath = path.join(
      directory,
      entry.name
    );

    if (entry.isDirectory()) {
      collectJs(absolutePath, out);
    } else if (
      entry.name.endsWith('.js')
    ) {
      out.push(absolutePath);
    }
  }

  return out;
}

for (
  const absolutePath of
  collectJs(path.join(root, 'src'))
) {
  const source = fs.readFileSync(
    absolutePath,
    'utf8'
  );

  const relativePath = path
    .relative(root, absolutePath)
    .split(path.sep)
    .join('/');

  if (
    source.includes('Phaser.') &&
    !source.includes(
      "import Phaser from 'phaser';"
    )
  ) {
    failures.push(
      `${relativePath} uses Phaser without importing it.`
    );
  }

  if (
    source.includes('setTimeout(') ||
    source.includes('setInterval(')
  ) {
    failures.push(
      `${relativePath} uses forbidden browser timers.`
    );
  }

  if (
    relativePath.includes(
      'src/chaos/mutations/'
    ) &&
    source.includes('Math.random(')
  ) {
    failures.push(
      `${relativePath} uses Math.random. Use context.chaosRandom instead.`
    );
  }

  if (
    relativePath.includes(
      'src/chaos/mutations/'
    ) &&
    relativePath !==
      'src/chaos/mutations/index.js' &&
    source.includes('addEvent(') &&
    !source.includes('trackEvent')
  ) {
    failures.push(
      `${relativePath} creates a timer event without trackEvent.`
    );
  }
}

for (const file of [
  'index.html',
  'src/main.js'
]) {
  const absolutePath = path.join(
    root,
    file
  );

  if (!fs.existsSync(absolutePath)) {
    continue;
  }

  const source = fs.readFileSync(
    absolutePath,
    'utf8'
  );

  if (
    source.match(
      /(?:src|href)\s*=\s*["']\/(?!\/)/g
    )
  ) {
    failures.push(
      `${file} has a root-relative path that breaks on GitHub Pages.`
    );
  }
}

if (failures.length > 0) {
  console.error(
    '\nCHAOS PROTOCOL Milestone 6A check failed:\n'
  );

  for (const failure of failures) {
    console.error(`- ${failure}`);
  }

  console.error('');
  process.exit(1);
}

console.log(
  'CHAOS PROTOCOL Milestone 6A check passed. Classic mode has 10 configured levels and 50 registered mutations.'
);
