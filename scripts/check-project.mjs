import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const root = process.cwd();
const failures = [];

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
  'src/modes/ModeRuntime.js',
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
  'src/scenes/CustomChaosScene.js',
  'src/scenes/GameScene.js',
  'src/scenes/PauseScene.js',
  'src/scenes/ResultsScene.js',
  'test/foundation.test.js',
  'test/scene-architecture.test.js',
  'test/gameplay-foundation.test.js',
  'test/chaos-engine.test.js',
  'test/game-modes.test.js'
];

for (const file of requiredFiles) {
  if (
    !fs.existsSync(path.join(root, file))
  ) {
    failures.push(
      `Missing required file: ${file}`
    );
  }
}

function readJson(relativePath) {
  const absolutePath =
    path.join(root, relativePath);

  if (!fs.existsSync(absolutePath)) {
    return null;
  }

  try {
    return JSON.parse(
      fs.readFileSync(
        absolutePath,
        'utf8'
      )
    );
  } catch (error) {
    failures.push(
      `${relativePath} parse error: ${error.message}`
    );

    return null;
  }
}

function checkFile(
  relativePath,
  markers,
  label = relativePath
) {
  const absolutePath =
    path.join(root, relativePath);

  if (!fs.existsSync(absolutePath)) {
    return '';
  }

  const source =
    fs.readFileSync(
      absolutePath,
      'utf8'
    );

  for (const marker of markers) {
    if (!source.includes(marker)) {
      failures.push(
        `${label} missing: ${marker}`
      );
    }
  }

  return source;
}

const packageJson =
  readJson('package.json');

const packageLock =
  readJson('package-lock.json');

if (packageJson) {
  if (
    packageJson.version !== '0.6.1'
  ) {
    failures.push(
      'package.json version must be 0.6.1.'
    );
  }

  if (packageJson.type !== 'module') {
    failures.push(
      'package.json must use ES modules.'
    );
  }

  if (
    packageJson.dependencies?.phaser !==
    '3.90.0'
  ) {
    failures.push(
      'Phaser must be pinned to 3.90.0.'
    );
  }

  if (
    packageJson.devDependencies?.vite !==
    '7.2.2'
  ) {
    failures.push(
      'Vite must be pinned to 7.2.2.'
    );
  }

  for (const script of [
    'dev',
    'check',
    'test',
    'build',
    'preview'
  ]) {
    if (
      !packageJson.scripts?.[script]
    ) {
      failures.push(
        `Missing package script: ${script}`
      );
    }
  }
}

if (packageJson && packageLock) {
  if (
    packageLock.version !==
    packageJson.version
  ) {
    failures.push(
      'package-lock.json root version does not match package.json.'
    );
  }

  if (
    packageLock.packages?.['']
      ?.version !== packageJson.version
  ) {
    failures.push(
      'package-lock.json package version does not match package.json.'
    );
  }
}

checkFile(
  'src/main.js',
  ["version: '0.6.1'"],
  'main.js'
);

checkFile(
  'src/config/constants.js',
  [
    "customChaos: 'CustomChaosScene'",
    'maxIntegrity: 3',
    'acceleration: 1050',
    'maxActiveMutations'
  ],
  'constants.js'
);

checkFile(
  'src/gameConfig.js',
  [
    'CustomChaosScene',
    'LevelSelectScene',
    'GameScene',
    'ResultsScene'
  ],
  'gameConfig.js'
);

checkFile(
  'src/modes/GameModeConfig.js',
  [
    "classic: 'classic'",
    "endless: 'endless'",
    "custom: 'custom'",
    "daily: 'daily'",
    'available: true',
    'getAvailableGameModes'
  ],
  'GameModeConfig.js'
);

checkFile(
  'src/modes/ModeRuntime.js',
  [
    'createDailyChallenge',
    'getUtcDateKey',
    'hashSeed',
    'normaliseCustomConfig',
    'validateCustomConfig',
    'hasCompatibleStack',
    'getEndlessPhase'
  ],
  'ModeRuntime.js'
);

checkFile(
  'src/scenes/CustomChaosScene.js',
  [
    'ALL_MUTATIONS',
    'validateCustomConfig',
    'selectedMutationIds',
    'maxActiveMutations',
    'cadenceId',
    'startCustomRun'
  ],
  'CustomChaosScene.js'
);

checkFile(
  'src/scenes/MenuScene.js',
  [
    'GAME_MODES.endless',
    'GAME_MODES.custom',
    'GAME_MODES.daily',
    'createDailyChallenge',
    'SCENE_KEYS.customChaos'
  ],
  'MenuScene.js'
);

checkFile(
  'src/scenes/GameScene.js',
  [
    'configureRun',
    'createDailyChallenge',
    'normaliseCustomConfig',
    'getEndlessPhase',
    'updateEndlessMode',
    'allowedMutationIds',
    'restartData',
    'newBest'
  ],
  'GameScene.js'
);

checkFile(
  'src/scenes/ResultsScene.js',
  [
    'ENDLESS RUN TERMINATED',
    'NEW LOCAL BEST',
    'CUSTOM SETUP',
    'restartData'
  ],
  'ResultsScene.js'
);

checkFile(
  'src/systems/RuntimeState.js',
  [
    'modeBests',
    'getModeBest',
    'loadModeBests',
    'saveModeBests',
    'localStorage'
  ],
  'RuntimeState.js'
);

const mutationDirectory = path.join(
  root,
  'src/chaos/mutations'
);

if (
  fs.existsSync(mutationDirectory)
) {
  const mutationFiles =
    fs.readdirSync(
      mutationDirectory
    ).filter(
      (file) =>
        file.endsWith('.js') &&
        file !== 'index.js'
    );

  if (mutationFiles.length !== 50) {
    failures.push(
      `Expected 50 mutation modules, found ${mutationFiles.length}.`
    );
  }
}

function collectJs(
  directory,
  output = []
) {
  if (!fs.existsSync(directory)) {
    return output;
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
      collectJs(
        absolutePath,
        output
      );
    } else if (
      entry.name.endsWith('.js')
    ) {
      output.push(absolutePath);
    }
  }

  return output;
}

for (
  const absolutePath of
  collectJs(path.join(root, 'src'))
) {
  const source =
    fs.readFileSync(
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
      `${relativePath} uses Math.random.`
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
      `${relativePath} creates an untracked timer event.`
    );
  }
}

for (const file of [
  'index.html',
  'src/main.js'
]) {
  const absolutePath =
    path.join(root, file);

  if (!fs.existsSync(absolutePath)) {
    continue;
  }

  const source =
    fs.readFileSync(
      absolutePath,
      'utf8'
    );

  if (
    source.match(
      /(?:src|href)\s*=\s*["']\/(?!\/)/g
    )
  ) {
    failures.push(
      `${file} contains a root-relative path.`
    );
  }
}

if (failures.length > 0) {
  console.error(
    '\nCHAOS PROTOCOL Milestone 6B check failed:\n'
  );

  for (const failure of failures) {
    console.error(`- ${failure}`);
  }

  console.error('');
  process.exit(1);
}

console.log(
  'CHAOS PROTOCOL Milestone 6B check passed. Classic, Endless, Custom and Daily modes are configured.'
);
