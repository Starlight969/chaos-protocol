const DEFAULT_WEIGHTS = Object.freeze({
  survival: 0.4,
  accuracy: 0.25,
  obstacles: 0.2,
  adaptation: 0.15
});

const DEFAULT_LIMITS = Object.freeze({
  survivalPointsPerSecond: 100,
  completionSurvivalBonus: 1000,
  accuracyMaximumPoints: 3000,
  accuracyConfidenceSamples: 12,
  obstacleMaximumPoints: 2400,
  adaptationPointsPerMutation: 350,
  adaptationMaximumPoints: 2800,
  collisionAccuracyPenalty: 0.18,
  minimumAccuracy: 0,
  maximumAccuracy: 1
});

const GRADE_THRESHOLDS = Object.freeze([
  Object.freeze({
    grade: 'S',
    minimumPerformance: 0.92
  }),
  Object.freeze({
    grade: 'A',
    minimumPerformance: 0.8
  }),
  Object.freeze({
    grade: 'B',
    minimumPerformance: 0.65
  }),
  Object.freeze({
    grade: 'C',
    minimumPerformance: 0.5
  }),
  Object.freeze({
    grade: 'D',
    minimumPerformance: 0.35
  }),
  Object.freeze({
    grade: 'F',
    minimumPerformance: 0
  })
]);

function clamp(value, minimum, maximum) {
  return Math.min(
    maximum,
    Math.max(minimum, value)
  );
}

function normaliseFinite(
  value,
  fallback = 0
) {
  const numeric = Number(value);

  return Number.isFinite(numeric)
    ? numeric
    : fallback;
}

function normalisePositive(
  value,
  fallback = 0
) {
  return Math.max(
    0,
    normaliseFinite(value, fallback)
  );
}

function normaliseInteger(
  value,
  fallback = 0
) {
  return Math.max(
    0,
    Math.floor(
      normaliseFinite(value, fallback)
    )
  );
}

function normaliseWeights(weights = {}) {
  const safeWeights = weights ?? {};
  const requested = {
    survival: normalisePositive(
      safeWeights.survival,
      DEFAULT_WEIGHTS.survival
    ),
    accuracy: normalisePositive(
      safeWeights.accuracy,
      DEFAULT_WEIGHTS.accuracy
    ),
    obstacles: normalisePositive(
      safeWeights.obstacles,
      DEFAULT_WEIGHTS.obstacles
    ),
    adaptation: normalisePositive(
      safeWeights.adaptation,
      DEFAULT_WEIGHTS.adaptation
    )
  };

  const total = Object.values(
    requested
  ).reduce(
    (sum, value) => sum + value,
    0
  );

  if (total <= 0) {
    return {
      ...DEFAULT_WEIGHTS
    };
  }

  return {
    survival:
      requested.survival / total,
    accuracy:
      requested.accuracy / total,
    obstacles:
      requested.obstacles / total,
    adaptation:
      requested.adaptation / total
  };
}

function normaliseLimits(limits = {}) {
  return {
    survivalPointsPerSecond:
      normalisePositive(
        limits.survivalPointsPerSecond,
        DEFAULT_LIMITS
          .survivalPointsPerSecond
      ),

    completionSurvivalBonus:
      normalisePositive(
        limits.completionSurvivalBonus,
        DEFAULT_LIMITS
          .completionSurvivalBonus
      ),

    accuracyMaximumPoints:
      normalisePositive(
        limits.accuracyMaximumPoints,
        DEFAULT_LIMITS
          .accuracyMaximumPoints
      ),

    accuracyConfidenceSamples:
      Math.max(
        1,
        normaliseInteger(
          limits.accuracyConfidenceSamples,
          DEFAULT_LIMITS
            .accuracyConfidenceSamples
        ) ||
          DEFAULT_LIMITS
            .accuracyConfidenceSamples
      ),

    obstacleMaximumPoints:
      normalisePositive(
        limits.obstacleMaximumPoints,
        DEFAULT_LIMITS
          .obstacleMaximumPoints
      ),

    adaptationPointsPerMutation:
      normalisePositive(
        limits.adaptationPointsPerMutation,
        DEFAULT_LIMITS
          .adaptationPointsPerMutation
      ),

    adaptationMaximumPoints:
      normalisePositive(
        limits.adaptationMaximumPoints,
        DEFAULT_LIMITS
          .adaptationMaximumPoints
      ),

    collisionAccuracyPenalty:
      clamp(
        normalisePositive(
          limits.collisionAccuracyPenalty,
          DEFAULT_LIMITS
            .collisionAccuracyPenalty
        ),
        0,
        1
      ),

    minimumAccuracy: Math.min(
      clamp(
        normaliseFinite(
          limits.minimumAccuracy,
          DEFAULT_LIMITS
            .minimumAccuracy
        ),
        0,
        1
      ),
      clamp(
        normaliseFinite(
          limits.maximumAccuracy,
          DEFAULT_LIMITS
            .maximumAccuracy
        ),
        0,
        1
      )
    ),

    maximumAccuracy: Math.max(
      clamp(
        normaliseFinite(
          limits.minimumAccuracy,
          DEFAULT_LIMITS
            .minimumAccuracy
        ),
        0,
        1
      ),
      clamp(
        normaliseFinite(
          limits.maximumAccuracy,
          DEFAULT_LIMITS
            .maximumAccuracy
        ),
        0,
        1
      )
    )
  };
}

export function getPerformanceGrade(
  performance
) {
  const normalised = clamp(
    normaliseFinite(performance),
    0,
    1
  );

  return (
    GRADE_THRESHOLDS.find(
      (threshold) =>
        normalised >=
        threshold.minimumPerformance
    )?.grade ?? 'F'
  );
}

export class ScoreManager {
  constructor(options = {}) {
    this.weights = normaliseWeights(
      options.weights
    );

    this.limits = normaliseLimits(
      options.limits
    );

    this.modeMultiplier = Math.max(
      0.1,
      normaliseFinite(
        options.modeMultiplier,
        1
      )
    );

    this.difficulty = clamp(
      normaliseFinite(
        options.difficulty,
        1
      ),
      1,
      10
    );

    this.targetDurationSeconds =
      options.targetDurationSeconds === null
        ? null
        : normalisePositive(
            options.targetDurationSeconds,
            60
          );

    this.reset();
  }

  reset() {
    this.survivalMs = 0;
    this.completed = false;
    this.collisions = 0;
    this.effectiveCollisionPenalties = 0;
    this.collisionPenaltyMultiplier = 1;
    this.obstaclesAvoided = 0;
    this.mutationsSurvived = 0;
    this.movementSamples = 0;
    this.controlledMovementSamples = 0;

    return this;
  }

  update(deltaMs) {
    this.survivalMs +=
      normalisePositive(deltaMs);

    return this;
  }

  setSurvivalMs(survivalMs) {
    this.survivalMs =
      normalisePositive(survivalMs);

    return this;
  }

  setCompleted(completed) {
    this.completed =
      Boolean(completed);

    return this;
  }

  recordCollision(count = 1) {
    const hits = normaliseInteger(count);
    this.collisions += hits;
    this.effectiveCollisionPenalties +=
      hits * Math.max(0, normaliseFinite(this.collisionPenaltyMultiplier, 1));

    return this;
  }

  recordObstacleAvoided(count = 1) {
    this.obstaclesAvoided +=
      normaliseInteger(count);

    return this;
  }

  recordMutationSurvived(count = 1) {
    this.mutationsSurvived +=
      normaliseInteger(count);

    return this;
  }

  recordMovementSample(
    inputVector,
    velocity
  ) {
    const inputX =
      normaliseFinite(inputVector?.x);

    const inputY =
      normaliseFinite(inputVector?.y);

    const velocityX =
      normaliseFinite(velocity?.x);

    const velocityY =
      normaliseFinite(velocity?.y);

    const inputMagnitude = Math.hypot(
      inputX,
      inputY
    );

    if (inputMagnitude < 0.05) {
      return this;
    }

    this.movementSamples += 1;

    const velocityMagnitude =
      Math.hypot(
        velocityX,
        velocityY
      );

    if (velocityMagnitude < 8) {
      return this;
    }

    const alignment =
      (
        inputX * velocityX +
        inputY * velocityY
      ) /
      (
        inputMagnitude *
        velocityMagnitude
      );

    if (alignment >= -0.15) {
      this.controlledMovementSamples += 1;
    }

    return this;
  }

  getSurvivalSeconds() {
    return this.survivalMs / 1000;
  }

  getTargetDurationSeconds() {
    if (
      this.targetDurationSeconds === null
    ) {
      return Math.max(
        60,
        this.getSurvivalSeconds()
      );
    }

    return Math.max(
      1,
      this.targetDurationSeconds
    );
  }

  getSurvivalPerformance() {
    if (
      this.targetDurationSeconds === null
    ) {
      return clamp(
        this.getSurvivalSeconds() / 120,
        0,
        1
      );
    }

    return clamp(
      this.getSurvivalSeconds() /
        this.getTargetDurationSeconds(),
      0,
      1
    );
  }

  hasMovementEvidence() {
    return this.movementSamples > 0;
  }

  getAccuracyConfidence() {
    if (!this.hasMovementEvidence()) {
      return 0;
    }

    return clamp(
      this.movementSamples /
        this.limits
          .accuracyConfidenceSamples,
      0,
      1
    );
  }

  getMovementControlRatio() {
    if (!this.hasMovementEvidence()) {
      return 0;
    }

    return clamp(
      this.controlledMovementSamples /
        this.movementSamples,
      0,
      1
    );
  }

  getCollisionFactor() {
    const penalties = this.effectiveCollisionPenalties ?? this.collisions;
    return clamp(
      1 -
        penalties *
          this.limits
            .collisionAccuracyPenalty,
      this.limits.minimumAccuracy,
      this.limits.maximumAccuracy
    );
  }

  getAccuracyPerformance() {
    if (!this.hasMovementEvidence()) {
      return 0;
    }

    return clamp(
      this.getMovementControlRatio() *
        this.getCollisionFactor() *
        this.getAccuracyConfidence(),
      0,
      1
    );
  }

  getObstacleTarget() {
    const durationTarget =
      Math.ceil(
        this.getTargetDurationSeconds() /
          8
      );

    const difficultyTarget =
      Math.ceil(
        this.difficulty * 0.75
      );

    return Math.max(
      3,
      durationTarget +
        difficultyTarget
    );
  }

  getObstaclePerformance() {
    return clamp(
      this.obstaclesAvoided /
        this.getObstacleTarget(),
      0,
      1
    );
  }

  getMutationTarget() {
    const durationTarget =
      Math.ceil(
        this.getTargetDurationSeconds() /
          18
      );

    const difficultyTarget =
      Math.ceil(
        this.difficulty / 3
      );

    return Math.max(
      1,
      durationTarget +
        difficultyTarget -
        1
    );
  }

  getAdaptationPerformance() {
    return clamp(
      this.mutationsSurvived /
        this.getMutationTarget(),
      0,
      1
    );
  }

  getDifficultyMultiplier() {
    return (
      1 +
      (this.difficulty - 1) * 0.06
    );
  }

  calculate() {
    const survivalPerformance =
      this.getSurvivalPerformance();

    const accuracyPerformance =
      this.getAccuracyPerformance();

    const obstaclePerformance =
      this.getObstaclePerformance();

    const adaptationPerformance =
      this.getAdaptationPerformance();

    const survivalRaw =
      this.getSurvivalSeconds() *
        this.limits
          .survivalPointsPerSecond +
      (
        this.completed
          ? this.limits
              .completionSurvivalBonus
          : 0
      );

    const accuracyRaw =
      accuracyPerformance *
      this.limits
        .accuracyMaximumPoints;

    const obstacleRaw =
      obstaclePerformance *
      this.limits
        .obstacleMaximumPoints;

    const adaptationRaw =
      Math.min(
        this.limits
          .adaptationMaximumPoints,
        this.mutationsSurvived *
          this.limits
            .adaptationPointsPerMutation
      );

    const weightedSurvival =
      survivalRaw *
      this.weights.survival;

    const weightedAccuracy =
      accuracyRaw *
      this.weights.accuracy;

    const weightedObstacles =
      obstacleRaw *
      this.weights.obstacles;

    const weightedAdaptation =
      adaptationRaw *
      this.weights.adaptation;

    const subtotal =
      weightedSurvival +
      weightedAccuracy +
      weightedObstacles +
      weightedAdaptation;

    const difficultyMultiplier =
      this.getDifficultyMultiplier();

    const finalScore = Math.max(
      0,
      Math.round(
        subtotal *
          difficultyMultiplier *
          this.modeMultiplier
      )
    );

    const overallPerformance =
      survivalPerformance *
        this.weights.survival +
      accuracyPerformance *
        this.weights.accuracy +
      obstaclePerformance *
        this.weights.obstacles +
      adaptationPerformance *
        this.weights.adaptation;

    return {
      finalScore,

      grade: getPerformanceGrade(
        overallPerformance
      ),

      overallPerformance:
        Number(
          overallPerformance.toFixed(4)
        ),

      difficultyMultiplier:
        Number(
          difficultyMultiplier.toFixed(2)
        ),

      modeMultiplier:
        Number(
          this.modeMultiplier.toFixed(2)
        ),

      weights: {
        ...this.weights
      },

      raw: {
        survival:
          Math.round(survivalRaw),
        accuracy:
          Math.round(accuracyRaw),
        obstacles:
          Math.round(obstacleRaw),
        adaptation:
          Math.round(adaptationRaw)
      },

      weighted: {
        survival:
          Math.round(weightedSurvival),
        accuracy:
          Math.round(weightedAccuracy),
        obstacles:
          Math.round(weightedObstacles),
        adaptation:
          Math.round(weightedAdaptation)
      },

      performance: {
        survival:
          Number(
            survivalPerformance.toFixed(
              4
            )
          ),

        accuracy:
          Number(
            accuracyPerformance.toFixed(
              4
            )
          ),

        obstacles:
          Number(
            obstaclePerformance.toFixed(
              4
            )
          ),

        adaptation:
          Number(
            adaptationPerformance.toFixed(
              4
            )
          )
      },

      statistics: {
        survivalMs:
          Math.round(this.survivalMs),

        completed:
          this.completed,

        collisions:
          this.collisions,

        obstaclesAvoided:
          this.obstaclesAvoided,

        mutationsSurvived:
          this.mutationsSurvived,

        movementSamples:
          this.movementSamples,

        controlledMovementSamples:
          this.controlledMovementSamples,

        accuracyConfidence:
          Number(
            this.getAccuracyConfidence().toFixed(
              4
            )
          ),

        collisionFactor:
          Number(
            this.getCollisionFactor().toFixed(
              4
            )
          ),

        obstacleTarget:
          this.getObstacleTarget(),

        mutationTarget:
          this.getMutationTarget()
      }
    };
  }

  get score() {
    return this.calculate().finalScore;
  }
}

export {
  DEFAULT_LIMITS as SCORE_LIMITS,
  DEFAULT_WEIGHTS as SCORE_WEIGHTS,
  GRADE_THRESHOLDS
};
