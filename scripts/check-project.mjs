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
  'src/chaos/SeededRandom.js', 'src/chaos/MutationRegistry.js',
  'src/chaos/MutationCompatibility.js', 'src/chaos/MutationScheduler.js',
  'src/chaos/ChaosEngine.js', 'src/chaos/mutations/index.js',
  'src/scenes/BootScene.js', 'src/scenes/PreloadScene.js', 'src/scenes/MenuScene.js',
  'src/scenes/LevelSelectScene.js', 'src/scenes/GameScene.js',
  'src/scenes/PauseScene.js', 'src/scenes/ResultsScene.js',
  'test/foundation.test.js', 'test/scene-architecture.test.js',
  'test/gameplay-foundation.test.js', 'test/chaos-engine.test.js'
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
      if (!pkg.scripts?.[name]) failures.push(`package.json missing script: ${name}`);
    }
    if (pkg.type !== 'module') failures.push('package.json must set "type" to "module".');
    if (pkg.dependencies?.phaser !== '3.90.0') failures.push('phaser must be pinned to 3.90.0.');
    if (pkg.devDependencies?.vite !== '7.2.2') failures.push('vite must be pinned to 7.2.2.');
  } catch (e) {
    failures.push(`package.json parse error: ${e.message}`);
  }
}

const gameConfigPath = path.join(root, 'src/gameConfig.js');
if (fs.existsSync(gameConfigPath)) {
  const source = fs.readFileSync(gameConfigPath, 'utf8');
  for (const name of ['BootScene','PreloadScene','MenuScene','LevelSelectScene','GameScene','PauseScene','ResultsScene']) {
    if (!source.includes(name)) failures.push(`gameConfig.js missing ${name}`);
  }
}

const constantsPath = path.join(root, 'src/config/constants.js');
if (fs.existsSync(constantsPath)) {
  const source = fs.readFileSync(constantsPath, 'utf8');
  for (const marker of ['PLAYER_CONFIG','SCORE_CONFIG','CHAOS_CONFIG','maxIntegrity: 3','acceleration: 1050','maxActive','warningDurationMs']) {
    if (!source.includes(marker)) failures.push(`constants.js missing: ${marker}`);
  }
}

const chaosIndexPath = path.join(root, 'src/chaos/mutations/index.js');
if (fs.existsSync(chaosIndexPath)) {
  const source = fs.readFileSync(chaosIndexPath, 'utf8');
  if (!source.includes('ALL_MUTATIONS')) failures.push('mutations/index.js must export ALL_MUTATIONS');
}

const gameScenePath = path.join(root, 'src/scenes/GameScene.js');
if (fs.existsSync(gameScenePath)) {
  const source = fs.readFileSync(gameScenePath, 'utf8');
  for (const marker of ['ChaosEngine','chaosEngine.start','chaosEngine.stop','showMutationWarning','onMutationActivated','onMutationDeactivated']) {
    if (!source.includes(marker)) failures.push(`GameScene missing: ${marker}`);
  }
}

function collectJs(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) collectJs(abs, out);
    else if (entry.name.endsWith('.js')) out.push(abs);
  }
  return out;
}

for (const abs of collectJs(path.join(root, 'src'))) {
  const source = fs.readFileSync(abs, 'utf8');
  const rel = path.relative(root, abs);
  if (source.includes('Phaser.') && !source.includes("import Phaser from 'phaser';")) {
    failures.push(`${rel} uses Phaser without importing it.`);
  }
  if (source.includes('setTimeout(') || source.includes('setInterval(')) {
    failures.push(`${rel} uses browser timers.`);
  }
}

for (const file of ['index.html', 'src/main.js']) {
  const abs = path.join(root, file);
  if (!fs.existsSync(abs)) continue;
  const source = fs.readFileSync(abs, 'utf8');
  if (source.match(/(?:src|href)\s*=\s*["']\/(?!\/)/g)) {
    failures.push(`${file} has root-relative path that breaks on GitHub Pages.`);
  }
}

if (failures.length) {
  console.error('\nCHAOS PROTOCOL Milestone 4 check failed:\n');
  for (const f of failures) console.error(`- ${f}`);
  console.error('');
  process.exit(1);
}

console.log('CHAOS PROTOCOL Milestone 4 check passed.');
