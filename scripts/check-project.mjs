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
  'src/content/howToPlayContent.js',
  'src/levels/levelDefinitions.js',
  'src/modes/GameModeConfig.js',
  'src/modes/ModeRuntime.js',
  'src/systems/RuntimeState.js',
  'src/systems/ScoreManager.js',
  'src/systems/AchievementManager.js',
  'src/systems/ChallengeManager.js',
  'src/systems/ChallengeHistory.js',
  'src/systems/AudioManager.js',
  'src/systems/audioBridge.js',
  'src/ui/effects.js',
  'src/systems/ChallengeFactory.js',
  'src/ui/clipboard.js',
  'src/ui/uiFactory.js',
  'src/ui/textScale.js',
  'test/readability-and-idle.test.js',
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
  'src/scenes/HomeScene.js',
  'src/scenes/CreditsScene.js',
  'src/scenes/MenuScene.js',
  'src/scenes/LevelSelectScene.js',
  'src/scenes/CustomChaosScene.js',
  'src/scenes/AchievementsScene.js',
  'src/scenes/StatsScene.js',
  'src/scenes/HowToPlayScene.js',
  'src/scenes/FriendDuelBriefingScene.js',
  'src/scenes/ShareChallengeScene.js',
  'src/scenes/SettingsScene.js',
  'src/systems/SettingsManager.js',
  'src/scenes/GameScene.js',
  'src/scenes/PauseScene.js',
  'src/scenes/ResultsScene.js',
  'test/foundation.test.js',
  'test/scene-architecture.test.js',
  'test/gameplay-foundation.test.js',
  'test/chaos-engine.test.js',
  'test/game-modes.test.js',
  'test/scoring-system.test.js',
  'test/achievement-system.test.js',
  'test/progression-system.test.js',
  'test/stats-and-guide.test.js',
  'test/challenge-manager.test.js',
  'test/friend-duel-runtime.test.js',
  'test/challenge-sharing.test.js',
  'test/audio-manager.test.js',
  'test/visual-effects-audio.test.js',
  'test/settings-system.test.js',
  'test/mutation-lifecycle.test.js',
  'scripts/check-build-size.mjs',
  'test/performance-and-build.test.js',
  'docs/RELEASE_CHECKLIST.md',
  'test/deployment-readiness.test.js'
];

for (const file of requiredFiles) {
  if (
    !fs.existsSync(
      path.join(root, file)
    )
  ) {
    failures.push(
      `Missing required file: ${file}`
    );
  }
}

function readJson(relativePath) {
  const absolutePath =
    path.join(root, relativePath);

  if (
    !fs.existsSync(absolutePath)
  ) {
    failures.push(
      `Missing JSON file: ${relativePath}`
    );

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
  markers
) {
  const absolutePath =
    path.join(root, relativePath);

  if (
    !fs.existsSync(absolutePath)
  ) {
    return;
  }

  const source =
    fs.readFileSync(
      absolutePath,
      'utf8'
    );

  for (const marker of markers) {
    if (!source.includes(marker)) {
      failures.push(
        `${relativePath} missing: ${marker}`
      );
    }
  }
}

const packageJson =
  readJson('package.json');

const packageLock =
  readJson('package-lock.json');

if (packageJson) {
  if (
    packageJson.version !== '0.8.2'
  ) {
    failures.push(
      'package.json version must be 0.8.2.'
    );
  }

  if (
    packageJson.type !== 'module'
  ) {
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

  for (
    const script of [
      'dev',
      'check',
      'test',
      'build',
      'preview'
    ]
  ) {
    if (
      !packageJson.scripts?.[script]
    ) {
      failures.push(
        `Missing package script: ${script}`
      );
    }
  }
}

if (
  packageJson &&
  packageLock
) {
  if (
    packageLock.version !==
      packageJson.version ||
    packageLock.packages?.['']
      ?.version !==
      packageJson.version
  ) {
    failures.push(
      'package-lock.json root versions must match package.json.'
    );
  }
}

checkFile('src/main.js', [
  "version: '0.8.2'",
  'SettingsManager',
  'settingsManager',
  'settings: settingsManager.values',
  'ChallengeManager',
  'ChallengeHistory',
  'AudioManager',
  'challengeManager',
  'challengeHistory',
  'challengeLoadResult',
  'audio,',
  'loadFromLocation',
  'lastRun: null',
  'game: null',
  'installTextScaling',
  'textScale.js'
 ]);

checkFile('package.json', [
  '"size-check": "node scripts/check-build-size.mjs"'
]);

checkFile('.github/workflows/deploy.yml', [
  'npm run size-check',
  'upload-pages-artifact'
]);

checkFile('src/gameplay/Player.js', [
  'TRAIL_POOL_SIZE',
  'createTrailPool',
  'spawnTrailParticle',
  'this.trailPool.push'
]);

checkFile('scripts/check-build-size.mjs', [
  'totalBytes',
  'largestJsBytes',
  'largestCssBytes'
]);

checkFile(
  'src/config/constants.js',
  [
    "achievements: 'AchievementsScene'",
    "stats: 'StatsScene'",
    "howToPlay: 'HowToPlayScene'",
    "friendDuelBriefing: 'FriendDuelBriefingScene'",
    "share: 'ShareChallengeScene'",
    "settings: 'SettingsScene'"
  ]
);

checkFile(
  'src/gameConfig.js',
  [
    'AchievementsScene',
    'StatsScene',
    'HowToPlayScene',
    'FriendDuelBriefingScene',
    'ShareChallengeScene',
    'SettingsScene'
  ]
);

checkFile(
  'src/systems/ScoreManager.js',
  [
    'export class ScoreManager',
    'getPerformanceGrade',
    'recordMovementSample',
    'recordObstacleAvoided',
    'recordMutationSurvived',
    'getAccuracyConfidence',
    'calculate'
  ]
);

checkFile(
  'src/systems/AchievementManager.js',
  [
    'ACHIEVEMENT_DEFINITIONS',
    'export class AchievementManager',
    'evaluateRun',
    'recordDiscoveredMutations',
    'getProgress',
    'serialize'
  ]
);

checkFile(
  'src/systems/ChallengeManager.js',
  [
    'CHALLENGE_SCHEMA_VERSION',
    'CHALLENGE_QUERY_PARAMETER',
    'CHALLENGE_SEQUENCE_TYPE',
    'MAX_CHALLENGE_TOKEN_LENGTH',
    'export function createChallenge',
    'export function encodeChallenge',
    'export function decodeChallenge',
    'export function parseChallengeSearch',
    'export function createChallengeUrl',
    'export function removeChallengeFromUrl',
    'export class ChallengeManager',
    'getLaunchData',
    'getSummary',
    'seeded-scheduler-v1'
  ]
);

checkFile(
  'src/systems/RuntimeState.js',
  [
    'AchievementManager',
    'chaos-protocol-achievements-v1',
    'chaos-protocol-progression-v1',
    'PROGRESSION_STATE_VERSION',
    'loadProgression',
    'saveProgression',
    'updateLevelRecord',
    'updateTotals',
    'getLevelRecord',
    'getLevelRecords',
    'getModeBests',
    'getCareerTotals',
    'getProgressionSummary',
    'lastAchievementResult',
    'resetProgress'
  ]
);

checkFile(
  'src/content/howToPlayContent.js',
  [
    'MUTATION_CATEGORY_GUIDE',
    'CONTROL_GUIDE',
    'GAME_LOOP_STEPS',
    'getMutationCountByCategory',
    'getScoringGuide',
    'getPlayerGuide',
    'SCORE_WEIGHTS'
  ]
);

checkFile(
  'src/gameplay/ObstacleManager.js',
  [
    'NEAR_MISS_RADIUS',
    'CLEAR_RADIUS',
    'trackNearMiss',
    'getDistanceToHazard',
    'chaosArmed',
    'chaosContact',
    'consumeAvoidedCount',
    'getTotalAvoided',
    'hazard.halfWidth = config.width / 2',
    'hazard.halfHeight = config.height / 2'
  ]
);

checkFile(
  'src/scenes/GameScene.js',
  [
    'import { ScoreManager }',
    'new ScoreManager(',
    'this.scoreManager.update(',
    'recordMovementSample',
    'recordCollision',
    'recordMutationSurvived',
    'consumeAvoidedCount',
    'recordObstacleAvoided',
    'scoreBreakdown',
    'MODE_SCORE_MULTIPLIERS',
    'GAME_MODES.friendDuel',
    'resolveFriendChallenge',
    'canLaunchFriendDuel',
    'friendDuelAllowed',
    'friendChallenge',
    'mutationSequence.pool',
    'challenge.challengeId',
    'challenge.scoringRules',
    'weights:',
    'this.runConfig.scoringWeights',
    'activatedMutationIds',
    'activatedMutationLog',
    'achievementResult',
    'CHAOS_PROTOCOL.lastRun',
    'challengeHistory?.recordAttempt',
    'mutationPool:',
    'customConfig:',
    'difficulty: this.runConfig.difficulty',
    'AMBIENCE_TRACKS.gameplay',
    'SOUND_IDS.mutationActivate',
    'SOUND_IDS.collision',
    'SOUND_IDS.countdownGo',
    'triggerGlitch(this',
    'flashTint(this',
    'stopAmbience()',
    'applySceneAtmosphere(this'
  ]
);

checkFile(
  'src/scenes/ResultsScene.js',
  [
    'createGradeBadge',
    'createScoreBars',
    'createAchievementStrip',
    'scoreBreakdown',
    'SCORE COMPOSITION',
    'ACHIEVEMENT UNLOCKED',
    'gradeColours',
    'SOUND_IDS.achievement',
    'applySceneAtmosphere(this)'
  ]
);

checkFile(
  'src/scenes/AchievementsScene.js',
  [
    'SCENE_KEYS.achievements',
    'getAchievements',
    'hasDiscoveredMutation',
    'MUTATION COLLECTION',
    'createProgressBar',
    'RESET ALL PROGRESS'
  ]
);

checkFile(
  'src/scenes/StatsScene.js',
  [
    'SCENE_KEYS.stats',
    'getCareerTotals',
    'getLevelRecords',
    'getAchievementSummary',
    'CLASSIC LEVEL RECORDS',
    'MODE BESTS',
    'createLevelTable'
  ]
);

checkFile(
  'src/scenes/HowToPlayScene.js',
  [
    'SCENE_KEYS.howToPlay',
    'howToPlayContent.js',
    'createControlsPanel',
    'createLoopPanel',
    'createMutationPanel',
    'createScoringPanel'
  ]
);

checkFile(
  'src/scenes/FriendDuelBriefingScene.js',
  [
    'SCENE_KEYS.friendDuelBriefing',
    'FRIEND DUEL',
    'CHALLENGE VERIFIED',
    'INVALID CHALLENGE LINK',
    'NO DUEL LOADED',
    'manager.getLaunchData()',
    'START FRIEND DUEL',
    'KeyCodes.ESC'
  ]
);

checkFile('src/systems/ChallengeHistory.js', [
  'CHALLENGE_HISTORY_STORAGE_KEY',
  'chaos-protocol-challenge-attempts-v1',
  'MAX_ATTEMPTS_PER_CHALLENGE',
  'export class ChallengeHistory',
  'recordAttempt',
  'getRankedAttempts',
  'getComparison',
  "scope: 'local-device'"
]);

checkFile('src/systems/ChallengeFactory.js', [
  'challengeFromCustomConfig',
  'challengeFromRunResult',
  'describeChallenge',
  'normaliseCustomConfig',
  'createChallenge'
]);

checkFile('src/ui/clipboard.js', [
  'CLIPBOARD_METHODS',
  'export async function copyTextToClipboard',
  'navigator?.clipboard',
  'execCommand',
  'manual'
]);

checkFile('src/scenes/ShareChallengeScene.js', [
  'SCENE_KEYS.share',
  'createChallengeUrl',
  'copyTextToClipboard',
  'challengeFromRunResult',
  'challengeFromCustomConfig',
  'LOCAL ATTEMPTS ON THIS DEVICE',
  'COPY LINK',
  'PLAY THIS DUEL',
  'KeyCodes.ESC'
]);

checkFile('src/systems/audioBridge.js', [
  'export function getAudio',
  'export function playCue',
  'export function playAmbience',
  'export function stopAmbience',
  'export function unlockAudio',
  'export function attachAudioUnlock',
  'AMBIENCE_TRACKS',
  'SOUND_IDS'
]);

checkFile('src/ui/effects.js', [
  'function randomBetween(min, max)',
  'export function prefersReducedMotion',
  'export function screenShakeAllowed',
  'export function particlesAllowed',
  'export function graphicsQualityLevel',
  'export function createScanlines',
  'export function createVignette',
  'export function triggerGlitch',
  'export function flashTint',
  'export function applySceneAtmosphere',
  'GLITCH_INTENSITY',
  'SCANLINE_DEPTH'
]);

checkFile('src/ui/uiFactory.js', [
  'audioBridge.js',
  'SOUND_IDS.uiMove',
  'SOUND_IDS.uiSelect',
  'height = 64',
  'description ? -12 : 0',
  'y + 17, description',
  'scene.add.text(48, 28, eyebrow, {',
  'scene.add.text(48, 54, title, {',
  'scene.add.text(48, 114, subtitle, {'
]);

checkFile('src/ui/textScale.js', [
  'TEXT_SCALE = 1.3',
  'scaleTextStyle(style)',
  'installTextScaling()',
  'Phaser.GameObjects.GameObjectFactory.prototype',
  'originalText.call(this, x, y, content, scaleTextStyle(style))'
]);

checkFile('test/readability-and-idle.test.js', [
  'shared text scaler installs before Phaser creates its first scene',
  'shared UI factory provides extra room for enlarged text',
  'home screen separates campaign continuation, new runs and utility screens',
  'gameplay idle watchdog warns, resets on movement and ends prolonged inactivity'
]);

checkFile('src/scenes/GameScene.js', [
  'updateIdleWatchdog(delta)',
  'const IDLE_WARNING_MS = 4000',
  'const IDLE_ABORT_MS = 8000',
  'const MOVING_SPEED = 25',
  'PROTOCOL ABORTED / NO MOVEMENT DETECTED',
  'this.updateIdleWatchdog(delta);'
]);

checkFile('src/scenes/HomeScene.js', [
  'super(SCENE_KEYS.menu)',
  'CONTINUE CAMPAIGN',
  'NEW RUN',
  'SCENE_KEYS.play',
  'SCENE_KEYS.settings',
  'SCENE_KEYS.stats',
  'SCENE_KEYS.achievements',
  'SCENE_KEYS.howToPlay',
  'SCENE_KEYS.share',
  'VIBECODED BY SHUBHAM'
]);

checkFile('src/scenes/MenuScene.js', [
  'super(SCENE_KEYS.play)',
  'SCENE_KEYS.levelSelect',
  'SCENE_KEYS.customChaos',
  'QUICK START / LEVEL'
]);

checkFile('src/scenes/BootScene.js', [
  'attachAudioUnlock(this)'
]);

checkFile('src/systems/AudioManager.js', [
  'AUDIO_SETTINGS_STORAGE_KEY',
  'chaos-protocol-audio-settings-v1',
  'AMBIENCE_TRACKS',
  'SOUND_DEFINITIONS',
  'AMBIENCE_DEFINITIONS',
  'export class AudioManager',
  'ensureContext',
  'unlock',
  'playSound',
  'startAmbience',
  'stopAmbience',
  'setMusicVolume',
  'setSfxVolume',
  'toggleMute',
  'destroy'
]);

checkFile(
  'src/scenes/LevelSelectScene.js',
  [
    'getLevelRecord',
    'formatRecordLine',
    'formatAttemptLine',
    'getProgressionSummary'
  ]
);

checkFile(
  'src/scenes/HomeScene.js',
  [
    'SCENE_KEYS.menu',
    'SCENE_KEYS.play',
    'SCENE_KEYS.settings',
    'SCENE_KEYS.stats',
    'SCENE_KEYS.achievements',
    'SCENE_KEYS.howToPlay',
    'SCENE_KEYS.share',
    'CONTINUE CAMPAIGN',
    'NEW RUN',
    'SCENE_KEYS.credits',
    'attachAudioUnlock(this)',
    'AMBIENCE_TRACKS.menu',
    'applySceneAtmosphere',
    'particlesAllowed()'
  ]
);

checkFile(
  'src/scenes/MenuScene.js',
  [
    'SCENE_KEYS.play',
    'SCENE_KEYS.levelSelect',
    'SCENE_KEYS.customChaos',
    'SCENE_KEYS.friendDuelBriefing',
    'getFriendDuelEntry',
    'challengeSummary.status',
    'FRIEND DUEL / READY',
    'FRIEND DUEL / INVALID LINK',
    'QUICK START / LEVEL',
    'createModeGrid'
  ]
);


checkFile('src/systems/SettingsManager.js', [
  'SETTINGS_STORAGE_KEY', 'chaos-protocol-settings-v1', 'SETTINGS_VERSION',
  'GRAPHICS_QUALITY', 'export function normaliseSettings', 'export class SettingsManager',
  'screenShake', 'reducedMotion', 'particles', 'graphicsQuality', 'toggle', 'reset'
]);

checkFile('src/scenes/SettingsScene.js', [
  'SCENE_KEYS.settings', 'MUSIC VOLUME', 'SOUND EFFECTS', 'SCREEN SHAKE',
  'REDUCED MOTION', 'PARTICLE EFFECTS', 'GRAPHICS QUALITY', 'TOGGLE FULLSCREEN',
  'RESET ALL PROGRESS', 'this.settingsManager', 'toggleFullscreen', 'KeyCodes.ESC'
]);

checkFile('test/mutation-lifecycle.test.js', [
  'all 50 mutation definitions expose a real lifecycle contract',
  'representative high-risk mutations activate and deactivate without leaking core state',
  'movement and physics mutation cleanup restores player and input defaults',
  'ChaosEngine.stop removes pending events, active mutation events and scheduler history',
  'pause and resume propagate to pending and active mutation events',
  'failed mutation activation cleans events and never enters the active set',
  'allowed mutation id validation catches bad custom pools before gameplay starts',
  'destroy delegates to stop so scene shutdown has one cleanup path',
  'GameScene shutdown keeps explicit cleanup calls',
  'mutation source files do not use forbidden browser timers'
]);

checkFile('src/chaos/ChaosEngine.js', [
  'clearPendingEvents()',
  'deactivateAll()',
  'cleanupStateEvents(state)',
  'destroy()',
  'this.stop()',
  'trackEvent(event, state = null)',
  'validateAllowedMutationIds'
]);

const mutationDirectory =
  path.join(
    root,
    'src/chaos/mutations'
  );

if (
  fs.existsSync(
    mutationDirectory
  )
) {
  const mutationCount =
    fs.readdirSync(
      mutationDirectory
    ).filter(
      (file) =>
        file.endsWith('.js') &&
        file !== 'index.js'
    ).length;

  if (mutationCount !== 50) {
    failures.push(
      `Expected 50 mutation modules, found ${mutationCount}.`
    );
  }
}

function collectJavaScriptFiles(
  directory,
  output = []
) {
  if (
    !fs.existsSync(directory)
  ) {
    return output;
  }

  for (
    const entry of
    fs.readdirSync(
      directory,
      {
        withFileTypes: true
      }
    )
  ) {
    const absolutePath =
      path.join(
        directory,
        entry.name
      );

    if (entry.isDirectory()) {
      collectJavaScriptFiles(
        absolutePath,
        output
      );
    } else if (
      entry.name.endsWith('.js')
    ) {
      output.push(
        absolutePath
      );
    }
  }

  return output;
}

for (
  const absolutePath of
  collectJavaScriptFiles(
    path.join(root, 'src')
  )
) {
  const source =
    fs.readFileSync(
      absolutePath,
      'utf8'
    );

  const relativePath =
    path
      .relative(
        root,
        absolutePath
      )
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

for (
  const file of [
    'index.html',
    'src/main.js'
  ]
) {
  const absolutePath =
    path.join(root, file);

  if (
    !fs.existsSync(absolutePath)
  ) {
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

checkFile('docs/RELEASE_CHECKLIST.md', [
  'GO / NO-GO', 'npm run check', 'npm test', 'npm run build',
  'npm run size-check', 'Desktop smoke pass', 'No console errors',
  'Hard-refresh', 'Friend Duel and Sharing Gate', 'Settings Gate',
  'Deployment Gate', 'Rollback', 'Do not publish the `1.0.0` tag'
]);

checkFile('test/deployment-readiness.test.js', [
  'release checklist exists and defines hard go no-go gates',
  'package scripts expose every release validation command',
  'vite and the deploy workflow are safe for GitHub Pages subpaths',
  'grade thresholds stay aligned with ScoreManager',
  'How to Play derives grades from ScoreManager',
  'static mode configuration keeps unfinished modes unavailable',
  'release checklist covers all ten classic levels'
]);

if (failures.length > 0) {
  console.error(
    '\nCHAOS PROTOCOL Milestone 10C check failed:\n'
  );

  for (
    const failure of failures
  ) {
    console.error(
      `- ${failure}`
    );
  }

  console.error('');
  process.exit(1);
}

console.log(
  'CHAOS PROTOCOL Milestone 10C check passed. Deployment documentation, release checklist and desktop release-candidate gates are ready.'
);
