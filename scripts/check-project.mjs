import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const root = process.cwd();
const requiredFiles = [
  'index.html', 'package.json', 'vite.config.js', '.github/workflows/deploy.yml',
  'src/main.js', 'src/gameConfig.js', 'src/config/constants.js', 'src/styles/main.css',
  'src/levels/levelDefinitions.js', 'src/systems/RuntimeState.js', 'src/ui/uiFactory.js',
  'src/gameplay/ArenaManager.js', 'src/gameplay/InputManager.js',
  'src/gameplay/ObstacleManager.js', 'src/gameplay/Player.js',
  'src/scenes/BootScene.js', 'src/scenes/PreloadScene.js', 'src/scenes/MenuScene.js',
  'src/scenes/LevelSelectScene.js', 'src/scenes/GameScene.js',
  'src/scenes/PauseScene.js', 'src/scenes/ResultsScene.js',
  'test/foundation.test.js', 'test/scene-architecture.test.js',
  'test/gameplay-foundation.test.js'
];
const failures = [];
for (const file of requiredFiles) {
  if (!fs.existsSync(path.join(root, file))) failures.push(`Missing required file: ${file}`);
}

const packagePath = path.join(root, 'package.json');
if (fs.existsSync(packagePath)) {
  try {
    const pkg = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
    for (const name of ['dev', 'check', 'test', 'build', 'preview']) {
      if (!pkg.scripts?.[name]) failures.push(`package.json is missing the ${name} script.`);
    }
    if (pkg.type !== 'module') failures.push('package.json must set "type" to "module".');
    if (pkg.dependencies?.phaser !== '3.90.0') failures.push('package.json must pin phaser to 3.90.0.');
    if (pkg.devDependencies?.vite !== '7.2.2') failures.push('package.json must pin vite to 7.2.2.');
  } catch (error) {
    failures.push(`package.json could not be parsed: ${error.message}`);
  }
}

const sceneNames = ['BootScene', 'PreloadScene', 'MenuScene', 'LevelSelectScene', 'GameScene', 'PauseScene', 'ResultsScene'];
const gameConfigPath = path.join(root, 'src/gameConfig.js');
if (fs.existsSync(gameConfigPath)) {
  const source = fs.readFileSync(gameConfigPath, 'utf8');
  for (const name of sceneNames) if (!source.includes(name)) failures.push(`gameConfig.js does not register ${name}.`);
}

const constantsPath = path.join(root, 'src/config/constants.js');
if (fs.existsSync(constantsPath)) {
  const source = fs.readFileSync(constantsPath, 'utf8');
  for (const [key, value] of [
    ['boot', 'BootScene'], ['preload', 'PreloadScene'], ['menu', 'MenuScene'],
    ['levelSelect', 'LevelSelectScene'], ['game', 'GameScene'], ['pause', 'PauseScene'], ['results', 'ResultsScene']
  ]) if (!source.includes(`${key}: '${value}'`)) failures.push(`SCENE_KEYS is missing ${key}: '${value}'.`);
  for (const marker of ['PLAYER_CONFIG', 'maxIntegrity: 3', 'acceleration: 1050', 'maxSpeed: 310', 'invulnerabilityMs: 1050', 'SCORE_CONFIG']) {
    if (!source.includes(marker)) failures.push(`constants.js is missing gameplay marker: ${marker}.`);
  }
}

const levelsPath = path.join(root, 'src/levels/levelDefinitions.js');
if (fs.existsSync(levelsPath)) {
  const source = fs.readFileSync(levelsPath, 'utf8');
  const ids = source.match(/^\s{4}id:\s\d+,$/gm) ?? [];
  if (ids.length !== 10) failures.push(`Expected 10 classic level definitions but found ${ids.length}.`);
}

function collectJs(directory, output = []) {
  if (!fs.existsSync(directory)) return output;
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) collectJs(absolute, output);
    else if (entry.name.endsWith('.js')) output.push(absolute);
  }
  return output;
}
for (const absolute of collectJs(path.join(root, 'src'))) {
  const source = fs.readFileSync(absolute, 'utf8');
  const relative = path.relative(root, absolute);
  if (source.includes('Phaser.') && !source.includes("import Phaser from 'phaser';")) {
    failures.push(`${relative} references Phaser without importing it.`);
  }
  if (source.includes('setTimeout(') || source.includes('setInterval(')) {
    failures.push(`${relative} uses browser timers. Use Phaser timers instead.`);
  }
}

const gameScenePath = path.join(root, 'src/scenes/GameScene.js');
if (fs.existsSync(gameScenePath)) {
  const source = fs.readFileSync(gameScenePath, 'utf8');
  for (const marker of ['new ArenaManager', 'new ObstacleManager', 'new Player', 'new InputManager',
    'this.physics.add.overlap', 'handlePlayerHazardCollision', 'finishRound(false)', 'finishRound(true)']) {
    if (!source.includes(marker)) failures.push(`GameScene is missing gameplay marker: ${marker}.`);
  }
}

for (const file of ['index.html', 'src/main.js']) {
  const absolute = path.join(root, file);
  if (!fs.existsSync(absolute)) continue;
  const source = fs.readFileSync(absolute, 'utf8');
  if (source.match(/(?:src|href)\s*=\s*["']\/(?!\/)/g)) {
    failures.push(`${file} contains a root-relative path that can break on GitHub Pages.`);
  }
}

if (failures.length) {
  console.error('\nCHAOS PROTOCOL Milestone 3 check failed:\n');
  for (const failure of failures) console.error(`- ${failure}`);
  console.error('');
  process.exit(1);
}
console.log('CHAOS PROTOCOL Milestone 3 check passed.');
