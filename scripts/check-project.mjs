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
  'src/scenes/BootScene.js',
  'src/scenes/PreloadScene.js',
  'src/scenes/MenuScene.js',
  'src/scenes/LevelSelectScene.js',
  'src/scenes/GameScene.js',
  'src/scenes/PauseScene.js',
  'src/scenes/ResultsScene.js',
  'test/foundation.test.js',
  'test/scene-architecture.test.js'
];

const failures = [];

for (const relativePath of requiredFiles) {
  if (!fs.existsSync(path.join(root, relativePath))) {
    failures.push(`Missing required file: ${relativePath}`);
  }
}

const packagePath = path.join(root, 'package.json');

if (fs.existsSync(packagePath)) {
  try {
    const packageJson = JSON.parse(
      fs.readFileSync(packagePath, 'utf8')
    );

    const scripts = packageJson.scripts ?? {};

    for (const scriptName of [
      'dev',
      'check',
      'test',
      'build',
      'preview'
    ]) {
      if (!scripts[scriptName]) {
        failures.push(
          `package.json is missing the ${scriptName} script.`
        );
      }
    }

    if (packageJson.type !== 'module') {
      failures.push(
        'package.json must set "type" to "module".'
      );
    }

    if (packageJson.dependencies?.phaser !== '3.90.0') {
      failures.push(
        'package.json must pin phaser to 3.90.0.'
      );
    }

    if (packageJson.devDependencies?.vite !== '7.2.2') {
      failures.push(
        'package.json must pin vite to 7.2.2.'
      );
    }
  } catch (error) {
    failures.push(
      `package.json could not be parsed: ${error.message}`
    );
  }
}

const sceneNames = [
  'BootScene',
  'PreloadScene',
  'MenuScene',
  'LevelSelectScene',
  'GameScene',
  'PauseScene',
  'ResultsScene'
];

const gameConfigPath = path.join(root, 'src/gameConfig.js');

if (fs.existsSync(gameConfigPath)) {
  const source = fs.readFileSync(gameConfigPath, 'utf8');

  for (const sceneName of sceneNames) {
    if (!source.includes(sceneName)) {
      failures.push(
        `gameConfig.js does not register ${sceneName}.`
      );
    }
  }
}

const constantsPath = path.join(root, 'src/config/constants.js');

if (fs.existsSync(constantsPath)) {
  const source = fs.readFileSync(constantsPath, 'utf8');

  for (const [key, value] of [
    ['boot', 'BootScene'],
    ['preload', 'PreloadScene'],
    ['menu', 'MenuScene'],
    ['levelSelect', 'LevelSelectScene'],
    ['game', 'GameScene'],
    ['pause', 'PauseScene'],
    ['results', 'ResultsScene']
  ]) {
    if (!source.includes(`${key}: '${value}'`)) {
      failures.push(
        `SCENE_KEYS is missing ${key}: '${value}'.`
      );
    }
  }
}

const levelsPath = path.join(root, 'src/levels/levelDefinitions.js');

if (fs.existsSync(levelsPath)) {
  const source = fs.readFileSync(levelsPath, 'utf8');
  const levelIdMatches = source.match(/^\s{4}id:\s\d+,$/gm) ?? [];

  if (levelIdMatches.length !== 10) {
    failures.push(
      `Expected 10 classic level definitions but found ${levelIdMatches.length}.`
    );
  }
}

function collectSourceFiles(directory, output = []) {
  if (!fs.existsSync(directory)) {
    return output;
  }

  for (const entry of fs.readdirSync(directory, {
    withFileTypes: true
  })) {
    const absolutePath = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      collectSourceFiles(absolutePath, output);
    } else if (entry.name.endsWith('.js')) {
      output.push(absolutePath);
    }
  }

  return output;
}

for (const absolutePath of collectSourceFiles(
  path.join(root, 'src')
)) {
  const source = fs.readFileSync(absolutePath, 'utf8');
  const relativePath = path.relative(root, absolutePath);

  if (
    source.includes('Phaser.') &&
    !source.includes("import Phaser from 'phaser';")
  ) {
    failures.push(
      `${relativePath} references Phaser without importing it.`
    );
  }

  if (
    source.includes('setTimeout(') ||
    source.includes('setInterval(')
  ) {
    failures.push(
      `${relativePath} uses browser timers. Use Phaser timers instead.`
    );
  }
}

for (const relativePath of ['index.html', 'src/main.js']) {
  const absolutePath = path.join(root, relativePath);

  if (!fs.existsSync(absolutePath)) {
    continue;
  }

  const source = fs.readFileSync(absolutePath, 'utf8');

  if (source.match(/(?:src|href)\s*=\s*["']\/(?!\/)/g)) {
    failures.push(
      `${relativePath} contains a root-relative path that can break on GitHub Pages.`
    );
  }
}

if (failures.length > 0) {
  console.error('\nCHAOS PROTOCOL Milestone 2 check failed:\n');

  for (const failure of failures) {
    console.error(`- ${failure}`);
  }

  console.error('');
  process.exit(1);
}

console.log('CHAOS PROTOCOL Milestone 2 check passed.');
