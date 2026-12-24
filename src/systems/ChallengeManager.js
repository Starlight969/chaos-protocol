import {
  ALL_MUTATIONS
} from '../chaos/mutations/index.js';
import {
  MAX_CLASSIC_LEVEL
} from '../config/constants.js';
import {
  GAME_MODES
} from '../modes/GameModeConfig.js';
import {
  hasCompatibleStack,
  hashSeed
} from '../modes/ModeRuntime.js';
import {
  SCORE_WEIGHTS
} from './ScoreManager.js';

export const CHALLENGE_SCHEMA_VERSION = 1;
export const CHALLENGE_QUERY_PARAMETER =
  'challenge';

export const CHALLENGE_SEQUENCE_TYPE =
  'seeded-scheduler-v1';

export const MAX_CHALLENGE_TOKEN_LENGTH =
  8192;

const UINT32_MAX = 0xffffffff;

const BASE64_ALPHABET =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

const MUTATION_IDS = new Set(
  ALL_MUTATIONS.map(
    (mutation) => mutation.id
  )
);

const DEFAULT_MUTATION_IDS =
  Object.freeze(
    ALL_MUTATIONS.map(
      (mutation) => mutation.id
    )
  );

const DEFAULT_SCORING_RULES =
  Object.freeze({
    survival: SCORE_WEIGHTS.survival,
    accuracy: SCORE_WEIGHTS.accuracy,
    obstacles: SCORE_WEIGHTS.obstacles,
    adaptation: SCORE_WEIGHTS.adaptation
  });

function requireInteger(
  name,
  value,
  fallback,
  minimum,
  maximum
) {
  const candidate =
    value === undefined ||
    value === null
      ? fallback
      : Number(value);

  if (
    !Number.isInteger(candidate) ||
    candidate < minimum ||
    candidate > maximum
  ) {
    throw new Error(
      `${name} must be an integer between ${minimum} and ${maximum}.`
    );
  }

  return candidate;
}

function requireSeed(value) {
  const candidate =
    value === undefined ||
    value === null
      ? hashSeed(
          'CHAOS-PROTOCOL:FRIEND-DUEL:DEFAULT'
        )
      : Number(value);

  if (
    !Number.isInteger(candidate) ||
    candidate < 1 ||
    candidate > UINT32_MAX
  ) {
    throw new Error(
      'seed must be a non-zero unsigned 32-bit integer.'
    );
  }

  return candidate >>> 0;
}

function roundRatio(value) {
  return Math.round(value * 1000000) /
    1000000;
}

function normaliseScoringRules(
  scoringRules = {}
) {
  const requested = {
    survival: Number(
      scoringRules.survival ??
        DEFAULT_SCORING_RULES.survival
    ),

    accuracy: Number(
      scoringRules.accuracy ??
        DEFAULT_SCORING_RULES.accuracy
    ),

    obstacles: Number(
      scoringRules.obstacles ??
        DEFAULT_SCORING_RULES.obstacles
    ),

    adaptation: Number(
      scoringRules.adaptation ??
        DEFAULT_SCORING_RULES.adaptation
    )
  };

  for (
    const [name, value] of
    Object.entries(requested)
  ) {
    if (
      !Number.isFinite(value) ||
      value < 0
    ) {
      throw new Error(
        `Scoring weight ${name} must be a non-negative number.`
      );
    }
  }

  const total = Object.values(
    requested
  ).reduce(
    (sum, value) => sum + value,
    0
  );

  if (total <= 0) {
    throw new Error(
      'At least one scoring weight must be greater than zero.'
    );
  }

  return {
    survival: roundRatio(
      requested.survival / total
    ),

    accuracy: roundRatio(
      requested.accuracy / total
    ),

    obstacles: roundRatio(
      requested.obstacles / total
    ),

    adaptation: roundRatio(
      requested.adaptation / total
    )
  };
}

function readMutationIds(options) {
  if (
    Array.isArray(
      options?.mutationSequence?.pool
    )
  ) {
    return options.mutationSequence.pool;
  }

  if (
    Array.isArray(
      options?.selectedMutationIds
    )
  ) {
    return options.selectedMutationIds;
  }

  if (
    Array.isArray(options?.mutationIds)
  ) {
    return options.mutationIds;
  }

  return DEFAULT_MUTATION_IDS;
}

function normaliseMutationIds(options) {
  const requested = readMutationIds(
    options
  );

  const mutationIds = [
    ...new Set(requested)
  ];

  if (mutationIds.length < 3) {
    throw new Error(
      'A challenge requires at least three unique mutations.'
    );
  }

  for (const mutationId of mutationIds) {
    if (
      typeof mutationId !== 'string' ||
      !MUTATION_IDS.has(mutationId)
    ) {
      throw new Error(
        `Unknown mutation ID: ${String(
          mutationId
        )}`
      );
    }
  }

  return mutationIds;
}

function createChallengeCore(
  options = {}
) {
  const mutationIds =
    normaliseMutationIds(options);

  const mutationIntervalMinMs =
    requireInteger(
      'mutationIntervalMinMs',
      options.mutationIntervalMinMs,
      5000,
      2500,
      30000
    );

  const mutationIntervalMaxMs =
    requireInteger(
      'mutationIntervalMaxMs',
      options.mutationIntervalMaxMs,
      10000,
      3000,
      45000
    );

  if (
    mutationIntervalMaxMs <
    mutationIntervalMinMs + 500
  ) {
    throw new Error(
      'mutationIntervalMaxMs must be at least 500ms greater than mutationIntervalMinMs.'
    );
  }

  const maxActiveMutations =
    requireInteger(
      'maxActiveMutations',
      options.maxActiveMutations,
      3,
      1,
      3
    );

  if (
    maxActiveMutations >
    mutationIds.length
  ) {
    throw new Error(
      'maxActiveMutations cannot exceed the mutation pool size.'
    );
  }

  if (
    !hasCompatibleStack(
      mutationIds,
      maxActiveMutations
    )
  ) {
    throw new Error(
      `The selected mutation pool cannot form a compatible stack of ${maxActiveMutations}.`
    );
  }

  const sequenceType =
    options?.mutationSequence?.type ??
    options.sequenceType ??
    CHALLENGE_SEQUENCE_TYPE;

  if (
    sequenceType !==
    CHALLENGE_SEQUENCE_TYPE
  ) {
    throw new Error(
      `Unsupported mutation sequence type: ${String(
        sequenceType
      )}`
    );
  }

  return {
    version: CHALLENGE_SCHEMA_VERSION,

    seed: requireSeed(options.seed),

    levelId: requireInteger(
      'levelId',
      options.levelId,
      1,
      1,
      MAX_CLASSIC_LEVEL
    ),

    durationSeconds: requireInteger(
      'durationSeconds',
      options.durationSeconds,
      90,
      30,
      300
    ),

    difficulty: requireInteger(
      'difficulty',
      options.difficulty,
      8,
      1,
      10
    ),

    mutationSequence: {
      type:
        CHALLENGE_SEQUENCE_TYPE,
      pool: [...mutationIds]
    },

    mutationIntervalMinMs,
    mutationIntervalMaxMs,
    maxActiveMutations,

    scoringRules:
      normaliseScoringRules(
        options.scoringRules
      )
  };
}

function createChallengeId(core) {
  const hash = hashSeed(
    JSON.stringify(core)
  );

  return `CP1-${hash
    .toString(16)
    .toUpperCase()
    .padStart(8, '0')}`;
}

function freezeChallenge(challenge) {
  Object.freeze(
    challenge.mutationSequence.pool
  );

  Object.freeze(
    challenge.mutationSequence
  );

  Object.freeze(
    challenge.scoringRules
  );

  return Object.freeze(challenge);
}

function bytesToBase64(bytes) {
  let output = '';

  for (
    let index = 0;
    index < bytes.length;
    index += 3
  ) {
    const first = bytes[index];
    const second =
      index + 1 < bytes.length
        ? bytes[index + 1]
        : 0;

    const third =
      index + 2 < bytes.length
        ? bytes[index + 2]
        : 0;

    const combined =
      (first << 16) |
      (second << 8) |
      third;

    output +=
      BASE64_ALPHABET[
        (combined >>> 18) & 63
      ];

    output +=
      BASE64_ALPHABET[
        (combined >>> 12) & 63
      ];

    output +=
      index + 1 < bytes.length
        ? BASE64_ALPHABET[
            (combined >>> 6) & 63
          ]
        : '=';

    output +=
      index + 2 < bytes.length
        ? BASE64_ALPHABET[
            combined & 63
          ]
        : '=';
  }

  return output;
}

function base64ToBytes(base64) {
  if (
    typeof base64 !== 'string' ||
    !/^[A-Za-z0-9+/]*={0,2}$/.test(
      base64
    ) ||
    base64.length % 4 !== 0
  ) {
    throw new Error(
      'Challenge token contains invalid base64 data.'
    );
  }

  const bytes = [];

  for (
    let index = 0;
    index < base64.length;
    index += 4
  ) {
    const first =
      BASE64_ALPHABET.indexOf(
        base64[index]
      );

    const second =
      BASE64_ALPHABET.indexOf(
        base64[index + 1]
      );

    const third =
      base64[index + 2] === '='
        ? 0
        : BASE64_ALPHABET.indexOf(
            base64[index + 2]
          );

    const fourth =
      base64[index + 3] === '='
        ? 0
        : BASE64_ALPHABET.indexOf(
            base64[index + 3]
          );

    if (
      first < 0 ||
      second < 0 ||
      third < 0 ||
      fourth < 0
    ) {
      throw new Error(
        'Challenge token contains invalid base64 characters.'
      );
    }

    const combined =
      (first << 18) |
      (second << 12) |
      (third << 6) |
      fourth;

    bytes.push(
      (combined >>> 16) & 255
    );

    if (base64[index + 2] !== '=') {
      bytes.push(
        (combined >>> 8) & 255
      );
    }

    if (base64[index + 3] !== '=') {
      bytes.push(combined & 255);
    }
  }

  return new Uint8Array(bytes);
}

function encodeBase64Url(text) {
  const bytes =
    new TextEncoder().encode(text);

  return bytesToBase64(bytes)
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/u, '');
}

function decodeBase64Url(token) {
  if (
    typeof token !== 'string' ||
    token.length === 0
  ) {
    throw new Error(
      'Challenge token is empty.'
    );
  }

  if (
    token.length >
    MAX_CHALLENGE_TOKEN_LENGTH
  ) {
    throw new Error(
      'Challenge token is too long.'
    );
  }

  if (
    !/^[A-Za-z0-9_-]+$/u.test(token)
  ) {
    throw new Error(
      'Challenge token contains invalid characters.'
    );
  }

  let base64 = token
    .replaceAll('-', '+')
    .replaceAll('_', '/');

  const remainder =
    base64.length % 4;

  if (remainder === 1) {
    throw new Error(
      'Challenge token has invalid padding.'
    );
  }

  if (remainder > 0) {
    base64 += '='.repeat(
      4 - remainder
    );
  }

  const bytes =
    base64ToBytes(base64);

  return new TextDecoder(
    'utf-8',
    {
      fatal: true
    }
  ).decode(bytes);
}

function getLocationHref(
  locationLike
) {
  if (
    typeof locationLike === 'string'
  ) {
    return locationLike;
  }

  if (
    locationLike &&
    typeof locationLike.href ===
      'string'
  ) {
    return locationLike.href;
  }

  return null;
}

export function createChallenge(
  options = {}
) {
  if (
    options.version !== undefined &&
    Number(options.version) !==
      CHALLENGE_SCHEMA_VERSION
  ) {
    throw new Error(
      `Unsupported challenge version: ${String(
        options.version
      )}`
    );
  }

  const core =
    createChallengeCore(options);

  return freezeChallenge({
    ...core,
    challengeId:
      createChallengeId(core)
  });
}

export function encodeChallenge(
  challengeOrOptions
) {
  const challenge =
    createChallenge(
      challengeOrOptions
    );

  return encodeBase64Url(
    JSON.stringify(challenge)
  );
}

export function decodeChallenge(
  token
) {
  let parsed;

  try {
    parsed = JSON.parse(
      decodeBase64Url(token)
    );
  } catch (error) {
    if (
      error instanceof SyntaxError
    ) {
      throw new Error(
        'Challenge token does not contain valid JSON.'
      );
    }

    throw error;
  }

  if (
    !parsed ||
    typeof parsed !== 'object' ||
    Array.isArray(parsed)
  ) {
    throw new Error(
      'Challenge payload must be an object.'
    );
  }

  if (
    parsed.version !==
    CHALLENGE_SCHEMA_VERSION
  ) {
    throw new Error(
      `Unsupported challenge version: ${String(
        parsed.version
      )}`
    );
  }

  if (
    typeof parsed.challengeId !==
    'string'
  ) {
    throw new Error(
      'Challenge payload has no challenge ID.'
    );
  }

  const challenge =
    createChallenge(parsed);

  if (
    challenge.challengeId !==
    parsed.challengeId
  ) {
    throw new Error(
      'Challenge integrity check failed.'
    );
  }

  return challenge;
}

export function parseChallengeSearch(
  search = ''
) {
  const parameters =
    new URLSearchParams(
      String(search).startsWith('?')
        ? String(search).slice(1)
        : String(search)
    );

  const token =
    parameters.get(
      CHALLENGE_QUERY_PARAMETER
    );

  if (!token) {
    return {
      status: 'none',
      challenge: null,
      token: null,
      error: null
    };
  }

  try {
    return {
      status: 'loaded',
      challenge:
        decodeChallenge(token),
      token,
      error: null
    };
  } catch (error) {
    return {
      status: 'invalid',
      challenge: null,
      token,
      error:
        error instanceof Error
          ? error.message
          : 'Unknown challenge error.'
    };
  }
}

export function createChallengeUrl(
  challengeOrOptions,
  locationLike =
    globalThis.location
) {
  const href =
    getLocationHref(locationLike);

  if (!href) {
    throw new Error(
      'A page URL is required to create a challenge link.'
    );
  }

  const url = new URL(href);

  url.searchParams.set(
    CHALLENGE_QUERY_PARAMETER,
    encodeChallenge(
      challengeOrOptions
    )
  );

  url.hash = '';

  return url.toString();
}

export function removeChallengeFromUrl(
  locationLike =
    globalThis.location
) {
  const href =
    getLocationHref(locationLike);

  if (!href) {
    throw new Error(
      'A page URL is required.'
    );
  }

  const url = new URL(href);

  url.searchParams.delete(
    CHALLENGE_QUERY_PARAMETER
  );

  url.hash = '';

  return url.toString();
}

export class ChallengeManager {
  constructor() {
    this.currentChallenge = null;
    this.currentToken = null;
    this.lastError = null;
    this.status = 'none';
  }

  create(options = {}) {
    return createChallenge(options);
  }

  encode(challengeOrOptions) {
    return encodeChallenge(
      challengeOrOptions
    );
  }

  decode(token) {
    return decodeChallenge(token);
  }

  loadFromSearch(search = '') {
    const result =
      parseChallengeSearch(search);

    this.status = result.status;
    this.currentChallenge =
      result.challenge;

    this.currentToken =
      result.token;

    this.lastError = result.error;

    return result;
  }

  loadFromLocation(
    locationLike =
      globalThis.location
  ) {
    const search =
      locationLike &&
      typeof locationLike.search ===
        'string'
        ? locationLike.search
        : '';

    return this.loadFromSearch(search);
  }

  setCurrentChallenge(
    challengeOrOptions
  ) {
    const challenge =
      createChallenge(
        challengeOrOptions
      );

    this.currentChallenge =
      challenge;

    this.currentToken =
      encodeChallenge(challenge);

    this.lastError = null;
    this.status = 'loaded';

    return challenge;
  }

  clear() {
    this.currentChallenge = null;
    this.currentToken = null;
    this.lastError = null;
    this.status = 'none';

    return this;
  }

  hasLoadedChallenge() {
    return Boolean(
      this.currentChallenge
    );
  }

  createShareUrl(
    challengeOrOptions =
      this.currentChallenge,
    locationLike =
      globalThis.location
  ) {
    if (!challengeOrOptions) {
      throw new Error(
        'No challenge is available to share.'
      );
    }

    return createChallengeUrl(
      challengeOrOptions,
      locationLike
    );
  }

  getLaunchData() {
    if (!this.currentChallenge) {
      return null;
    }

    return {
      modeId:
        GAME_MODES.friendDuel,

      friendChallenge:
        this.currentChallenge
    };
  }

  getSummary() {
    const challenge =
      this.currentChallenge;

    if (!challenge) {
      return {
        status: this.status,
        challengeId: null,
        durationSeconds: 0,
        difficulty: 0,
        mutationCount: 0,
        error: this.lastError
      };
    }

    return {
      status: this.status,

      challengeId:
        challenge.challengeId,

      durationSeconds:
        challenge.durationSeconds,

      difficulty:
        challenge.difficulty,

      mutationCount:
        challenge.mutationSequence
          .pool.length,

      error: null
    };
  }
}
