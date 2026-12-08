import assert from 'node:assert/strict';
import path from 'node:path';
import test from 'node:test';

const root = process.cwd();

async function loadScoreManager() {
  return import(
    path.join(
      root,
      'src/systems/ScoreManager.js'
    )
  );
}

test('default scoring weights match the specification', async () => {
  const {
    SCORE_WEIGHTS
  } = await loadScoreManager();

  assert.deepEqual(
    SCORE_WEIGHTS,
    {
      survival: 0.4,
      accuracy: 0.25,
      obstacles: 0.2,
      adaptation: 0.15
    }
  );
});

test('ScoreManager begins with a zero score', async () => {
  const {
    ScoreManager
  } = await loadScoreManager();

  const manager =
    new ScoreManager();

  assert.equal(
    manager.score,
    0
  );
});

test('a fresh run awards no accuracy points before any input', async () => {
  const {
    ScoreManager
  } = await loadScoreManager();

  const manager =
    new ScoreManager();

  const result =
    manager.calculate();

  assert.equal(
    manager.getAccuracyPerformance(),
    0
  );

  assert.equal(
    result.raw.accuracy,
    0
  );

  assert.equal(
    result.weighted.accuracy,
    0
  );
});

test('movement control ratio is zero without samples', async () => {
  const {
    ScoreManager
  } = await loadScoreManager();

  const manager =
    new ScoreManager();

  assert.equal(
    manager.getMovementControlRatio(),
    0
  );

  assert.equal(
    manager.hasMovementEvidence(),
    false
  );
});

test('accuracy confidence ramps up with early samples', async () => {
  const {
    ScoreManager
  } = await loadScoreManager();

  const manager =
    new ScoreManager();

  assert.equal(
    manager.getAccuracyConfidence(),
    0
  );

  manager.recordMovementSample(
    { x: 1, y: 0 },
    { x: 200, y: 0 }
  );

  const early =
    manager.getAccuracyConfidence();

  assert.ok(early > 0);
  assert.ok(early < 1);

  for (
    let index = 0;
    index < 30;
    index += 1
  ) {
    manager.recordMovementSample(
      { x: 1, y: 0 },
      { x: 200, y: 0 }
    );
  }

  assert.equal(
    manager.getAccuracyConfidence(),
    1
  );
});

test('a single lucky sample cannot award full accuracy', async () => {
  const {
    ScoreManager
  } = await loadScoreManager();

  const manager =
    new ScoreManager();

  manager.recordMovementSample(
    { x: 1, y: 0 },
    { x: 200, y: 0 }
  );

  assert.ok(
    manager.getAccuracyPerformance() <
      1
  );
});

test('survival time increases the score', async () => {
  const {
    ScoreManager
  } = await loadScoreManager();

  const manager =
    new ScoreManager({
      targetDurationSeconds: 60
    });

  manager.update(30000);

  assert.ok(
    manager.score > 0
  );
});

test('negative update values cannot reduce survival time', async () => {
  const {
    ScoreManager
  } = await loadScoreManager();

  const manager =
    new ScoreManager();

  manager.update(1000);
  manager.update(-5000);

  assert.equal(
    manager.survivalMs,
    1000
  );
});

test('completion adds the survival completion bonus', async () => {
  const {
    ScoreManager
  } = await loadScoreManager();

  const incomplete =
    new ScoreManager({
      targetDurationSeconds: 60
    });

  incomplete.setSurvivalMs(60000);

  const complete =
    new ScoreManager({
      targetDurationSeconds: 60
    });

  complete
    .setSurvivalMs(60000)
    .setCompleted(true);

  assert.ok(
    complete.score >
      incomplete.score
  );
});

test('collisions lower accuracy performance', async () => {
  const {
    ScoreManager
  } = await loadScoreManager();

  const clean =
    new ScoreManager();
  const damaged =
    new ScoreManager();

  for (
    let index = 0;
    index < 20;
    index += 1
  ) {
    clean.recordMovementSample(
      { x: 1, y: 0 },
      { x: 200, y: 0 }
    );

    damaged.recordMovementSample(
      { x: 1, y: 0 },
      { x: 200, y: 0 }
    );
  }

  damaged.recordCollision(2);

  assert.ok(
    clean.getAccuracyPerformance() >
      damaged.getAccuracyPerformance()
  );
});

test('controlled movement samples produce full movement accuracy', async () => {
  const {
    ScoreManager
  } = await loadScoreManager();

  const manager =
    new ScoreManager();

  for (
    let index = 0;
    index < 10;
    index += 1
  ) {
    manager.recordMovementSample(
      { x: 1, y: 0 },
      { x: 150, y: 0 }
    );
  }

  assert.equal(
    manager.getMovementControlRatio(),
    1
  );
});

test('opposing movement lowers movement control ratio', async () => {
  const {
    ScoreManager
  } = await loadScoreManager();

  const manager =
    new ScoreManager();

  manager.recordMovementSample(
    { x: 1, y: 0 },
    { x: 150, y: 0 }
  );

  manager.recordMovementSample(
    { x: 1, y: 0 },
    { x: -150, y: 0 }
  );

  assert.equal(
    manager.getMovementControlRatio(),
    0.5
  );
});

test('idle input does not count as a movement sample', async () => {
  const {
    ScoreManager
  } = await loadScoreManager();

  const manager =
    new ScoreManager();

  manager.recordMovementSample(
    { x: 0, y: 0 },
    { x: 200, y: 0 }
  );

  assert.equal(
    manager.movementSamples,
    0
  );
});

test('a run without any input earns no accuracy even when survived', async () => {
  const {
    ScoreManager
  } = await loadScoreManager();

  const manager =
    new ScoreManager({
      targetDurationSeconds: 60
    });

  manager
    .setSurvivalMs(60000)
    .setCompleted(true);

  const result =
    manager.calculate();

  assert.equal(
    result.performance.accuracy,
    0
  );

  assert.ok(
    result.finalScore > 0
  );
});

test('obstacles avoided increase obstacle performance', async () => {
  const {
    ScoreManager
  } = await loadScoreManager();

  const manager =
    new ScoreManager({
      targetDurationSeconds: 60,
      difficulty: 5
    });

  const before =
    manager.getObstaclePerformance();

  manager.recordObstacleAvoided(5);

  const after =
    manager.getObstaclePerformance();

  assert.ok(after > before);
});

test('obstacle performance is capped at one', async () => {
  const {
    ScoreManager
  } = await loadScoreManager();

  const manager =
    new ScoreManager();

  manager.recordObstacleAvoided(1000);

  assert.equal(
    manager.getObstaclePerformance(),
    1
  );
});

test('survived mutations increase adaptation performance', async () => {
  const {
    ScoreManager
  } = await loadScoreManager();

  const manager =
    new ScoreManager({
      targetDurationSeconds: 60,
      difficulty: 5
    });

  const before =
    manager.getAdaptationPerformance();

  manager.recordMutationSurvived(3);

  const after =
    manager.getAdaptationPerformance();

  assert.ok(after > before);
});

test('adaptation performance is capped at one', async () => {
  const {
    ScoreManager
  } = await loadScoreManager();

  const manager =
    new ScoreManager();

  manager.recordMutationSurvived(
    1000
  );

  assert.equal(
    manager.getAdaptationPerformance(),
    1
  );
});

test('higher difficulty increases the final score multiplier', async () => {
  const {
    ScoreManager
  } = await loadScoreManager();

  const easy =
    new ScoreManager({
      difficulty: 1,
      targetDurationSeconds: 60
    });

  const hard =
    new ScoreManager({
      difficulty: 10,
      targetDurationSeconds: 60
    });

  for (const manager of [
    easy,
    hard
  ]) {
    manager
      .setSurvivalMs(60000)
      .setCompleted(true)
      .recordObstacleAvoided(20)
      .recordMutationSurvived(10);
  }

  assert.ok(
    hard.score > easy.score
  );
});

test('mode multiplier changes the final score', async () => {
  const {
    ScoreManager
  } = await loadScoreManager();

  const normal =
    new ScoreManager({
      modeMultiplier: 1,
      targetDurationSeconds: 60
    });

  const boosted =
    new ScoreManager({
      modeMultiplier: 1.5,
      targetDurationSeconds: 60
    });

  normal.setSurvivalMs(30000);
  boosted.setSurvivalMs(30000);

  assert.ok(
    boosted.score > normal.score
  );
});

test('custom weights are normalised to total one', async () => {
  const {
    ScoreManager
  } = await loadScoreManager();

  const manager =
    new ScoreManager({
      weights: {
        survival: 4,
        accuracy: 3,
        obstacles: 2,
        adaptation: 1
      }
    });

  const total =
    manager.weights.survival +
    manager.weights.accuracy +
    manager.weights.obstacles +
    manager.weights.adaptation;

  assert.ok(
    Math.abs(total - 1) <
      Number.EPSILON * 10
  );
});

test('null custom weights fall back to specification weights', async () => {
  const {
    ScoreManager,
    SCORE_WEIGHTS
  } = await loadScoreManager();

  const manager =
    new ScoreManager({
      weights: null
    });

  assert.deepEqual(
    manager.weights,
    SCORE_WEIGHTS
  );
});

test('zero custom weights fall back to specification weights', async () => {
  const {
    ScoreManager,
    SCORE_WEIGHTS
  } = await loadScoreManager();

  const manager =
    new ScoreManager({
      weights: {
        survival: 0,
        accuracy: 0,
        obstacles: 0,
        adaptation: 0
      }
    });

  assert.deepEqual(
    manager.weights,
    SCORE_WEIGHTS
  );
});

test('calculate returns the full scoring breakdown', async () => {
  const {
    ScoreManager
  } = await loadScoreManager();

  const manager =
    new ScoreManager({
      difficulty: 6,
      targetDurationSeconds: 60
    });

  manager
    .setSurvivalMs(60000)
    .setCompleted(true)
    .recordObstacleAvoided(12)
    .recordMutationSurvived(5);

  const result =
    manager.calculate();

  assert.equal(
    typeof result.finalScore,
    'number'
  );

  assert.equal(
    typeof result.grade,
    'string'
  );

  assert.equal(
    typeof result.weighted.survival,
    'number'
  );

  assert.equal(
    typeof result.weighted.accuracy,
    'number'
  );

  assert.equal(
    typeof result.weighted.obstacles,
    'number'
  );

  assert.equal(
    typeof result.weighted.adaptation,
    'number'
  );

  assert.equal(
    typeof result.statistics
      .accuracyConfidence,
    'number'
  );

  assert.equal(
    result.statistics.completed,
    true
  );
});

test('perfect performance earns an S grade', async () => {
  const {
    ScoreManager
  } = await loadScoreManager();

  const manager =
    new ScoreManager({
      difficulty: 10,
      targetDurationSeconds: 60
    });

  manager
    .setSurvivalMs(60000)
    .setCompleted(true)
    .recordObstacleAvoided(100)
    .recordMutationSurvived(100);

  for (
    let index = 0;
    index < 30;
    index += 1
  ) {
    manager.recordMovementSample(
      { x: 1, y: 0 },
      { x: 200, y: 0 }
    );
  }

  assert.equal(
    manager.calculate().grade,
    'S'
  );
});

test('zero performance earns an F grade', async () => {
  const {
    ScoreManager
  } = await loadScoreManager();

  const manager =
    new ScoreManager({
      targetDurationSeconds: 60
    });

  manager.recordCollision(3);

  assert.equal(
    manager.calculate().grade,
    'F'
  );

  assert.equal(
    manager.calculate().finalScore,
    0
  );
});

test('grade thresholds are deterministic', async () => {
  const {
    getPerformanceGrade
  } = await loadScoreManager();

  assert.equal(
    getPerformanceGrade(1),
    'S'
  );

  assert.equal(
    getPerformanceGrade(0.92),
    'S'
  );

  assert.equal(
    getPerformanceGrade(0.8),
    'A'
  );

  assert.equal(
    getPerformanceGrade(0.65),
    'B'
  );

  assert.equal(
    getPerformanceGrade(0.5),
    'C'
  );

  assert.equal(
    getPerformanceGrade(0.35),
    'D'
  );

  assert.equal(
    getPerformanceGrade(0),
    'F'
  );
});

test('reset clears every run statistic', async () => {
  const {
    ScoreManager
  } = await loadScoreManager();

  const manager =
    new ScoreManager();

  manager
    .update(20000)
    .setCompleted(true)
    .recordCollision(2)
    .recordObstacleAvoided(8)
    .recordMutationSurvived(4)
    .recordMovementSample(
      { x: 1, y: 0 },
      { x: 100, y: 0 }
    )
    .reset();

  assert.equal(
    manager.survivalMs,
    0
  );

  assert.equal(
    manager.completed,
    false
  );

  assert.equal(
    manager.collisions,
    0
  );

  assert.equal(
    manager.obstaclesAvoided,
    0
  );

  assert.equal(
    manager.mutationsSurvived,
    0
  );

  assert.equal(
    manager.movementSamples,
    0
  );

  assert.equal(
    manager.controlledMovementSamples,
    0
  );

  assert.equal(
    manager.score,
    0
  );
});

test('endless survival performance scales toward two minutes', async () => {
  const {
    ScoreManager
  } = await loadScoreManager();

  const oneMinute =
    new ScoreManager({
      targetDurationSeconds: null
    });

  const twoMinutes =
    new ScoreManager({
      targetDurationSeconds: null
    });

  oneMinute.setSurvivalMs(60000);
  twoMinutes.setSurvivalMs(120000);

  assert.equal(
    oneMinute.getSurvivalPerformance(),
    0.5
  );

  assert.equal(
    twoMinutes.getSurvivalPerformance(),
    1
  );
});

test('invalid numeric inputs cannot produce NaN score values', async () => {
  const {
    ScoreManager
  } = await loadScoreManager();

  const manager =
    new ScoreManager({
      difficulty: Number.NaN,
      modeMultiplier: Number.NaN,
      targetDurationSeconds:
        Number.NaN
    });

  manager
    .setSurvivalMs(Number.NaN)
    .recordCollision(Number.NaN)
    .recordObstacleAvoided(
      Number.NaN
    )
    .recordMutationSurvived(
      Number.NaN
    );

  const result =
    manager.calculate();

  assert.equal(
    Number.isFinite(
      result.finalScore
    ),
    true
  );

  assert.equal(
    Number.isNaN(
      result.overallPerformance
    ),
    false
  );
});
