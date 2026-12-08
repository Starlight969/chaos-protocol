import { buildDeterminismFingerprint, compareSequences, planChallengeTimeline, REPLAY_SCHEMA_VERSION } from '../chaos/DeterminismReplay.js';

export function verifyChallengeDeterminism(challenge) {
  if (!challenge || typeof challenge !== 'object') return { schemaVersion: REPLAY_SCHEMA_VERSION, deterministic: false, reason: 'No valid challenge supplied.' };
  const first = planChallengeTimeline(challenge);
  const second = planChallengeTimeline(challenge);
  const comparison = compareSequences(first, second);
  return { schemaVersion: REPLAY_SCHEMA_VERSION, challengeId: challenge.challengeId ?? null, fingerprint: buildDeterminismFingerprint(challenge), deterministic: comparison.match, plannedMutationCount: first.length, firstDivergenceIndex: comparison.firstDivergenceIndex, sample: first.slice(0, 8) };
}

export function compareReplayAgainstLiveLog(challenge, liveLog = []) {
  const planned = planChallengeTimeline(challenge);
  const actual = Array.isArray(liveLog) ? liveLog : [];
  return { schemaVersion: REPLAY_SCHEMA_VERSION, challengeId: challenge?.challengeId ?? null, fingerprint: buildDeterminismFingerprint(challenge ?? {}), plannedCount: planned.length, liveCount: actual.length, comparison: compareSequences(planned, actual), note: 'This is a deterministic scheduler simulation, not a frame-exact replay. Live scheduling also consumes random values for interval timing and depends on mutation durations and activation timing.' };
}
