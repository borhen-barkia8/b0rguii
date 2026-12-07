import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_MOODS,
  MOOD_STATUS_LABELS,
  formatChannelNumber,
  wrapChannelIndex,
  calculateEfficiency,
  calculateAdReward,
  clampBetAmount,
  formatCountdown,
  computeGazeOffset,
  resolveHeroMood,
  buildSortedRankings,
  resolveSpeechMoodVariant,
} from './discipline';
import { SOUND_EFFECTS, shouldThrottleSound, isSoundMuted, setSoundMuted, playSound } from './sound';

test('all 8 P03 facial expression moods have non-empty status labels', () => {
  assert.equal(ALL_MOODS.length, 8);
  for (const mood of ALL_MOODS) {
    assert.ok(MOOD_STATUS_LABELS[mood] && MOOD_STATUS_LABELS[mood].length > 0);
  }
});

test('formatChannelNumber pads single digits to two characters', () => {
  assert.equal(formatChannelNumber(0), '01');
  assert.equal(formatChannelNumber(8), '09');
  assert.equal(formatChannelNumber(9), '10');
});

test('wrapChannelIndex cycles cleanly in both positive and negative directions', () => {
  assert.equal(wrapChannelIndex(-1, 9), 8);
  assert.equal(wrapChannelIndex(9, 9), 0);
  assert.equal(wrapChannelIndex(11, 9), 2);
  assert.equal(wrapChannelIndex(0, 0), 0);
});

test('calculateEfficiency scales linearly from baseline 100', () => {
  assert.equal(calculateEfficiency(0), 100);
  assert.equal(calculateEfficiency(4), 140);
  assert.equal(calculateEfficiency(-2), 100);
});

test('calculateAdReward returns 10 when double-ad perk is owned, else 5', () => {
  assert.equal(calculateAdReward([]), 5);
  assert.equal(calculateAdReward(['red-theme']), 5);
  assert.equal(calculateAdReward(['double-ad']), 10);
});

test('clampBetAmount respects min 10, max 100, and available credits', () => {
  assert.equal(clampBetAmount(50, 100), 50);
  assert.equal(clampBetAmount(80, 45), 40);
  assert.equal(clampBetAmount(150, 500), 100);
  assert.equal(clampBetAmount(5, 0), 10);
});

test('formatCountdown formats mm:ss and clamps negative durations to 00:00', () => {
  assert.equal(formatCountdown(90_000), '01:30');
  assert.equal(formatCountdown(5_000), '00:05');
  assert.equal(formatCountdown(-500), '00:00');
});

test('computeGazeOffset clamps distance and applies vertical damping', () => {
  const zero = computeGazeOffset(0, 0);
  assert.deepEqual(zero, { x: 0, y: 0 });

  const farRight = computeGazeOffset(1000, 0, 28, 0.55);
  assert.equal(Math.round(farRight.x), 28);
  assert.equal(farRight.y, 0);

  const farDown = computeGazeOffset(0, 1000, 28, 0.5);
  assert.equal(farDown.x, 0);
  assert.equal(Math.round(farDown.y), 14);
});

test('resolveHeroMood prioritizes explicit reaction, verification, and active state', () => {
  assert.equal(
    resolveHeroMood({
      reaction: 'fail',
      isVerifying: true,
      selectedTask: 'Study',
      verificationSuccess: true,
      zap: true,
      hasActiveChallenge: true,
    }),
    'fail'
  );
  assert.equal(
    resolveHeroMood({
      reaction: null,
      isVerifying: false,
      selectedTask: 'Study',
      verificationSuccess: true,
      zap: false,
      hasActiveChallenge: false,
    }),
    'pass'
  );
  assert.equal(
    resolveHeroMood({
      reaction: null,
      isVerifying: false,
      selectedTask: null,
      verificationSuccess: null,
      zap: false,
      hasActiveChallenge: true,
    }),
    'watch'
  );
  assert.equal(
    resolveHeroMood({
      reaction: null,
      isVerifying: false,
      selectedTask: null,
      verificationSuccess: null,
      zap: false,
      hasActiveChallenge: false,
    }),
    'idle'
  );
});

test('buildSortedRankings merges current user and sorts by credits descending', () => {
  const ranked = buildSortedRankings(
    [
      { name: 'Unit_A', credits: 200, streak: 2 },
      { name: 'Unit_B', credits: 50, streak: 1 },
    ],
    { name: 'b0rguii', credits: 120, streak: 3 }
  );
  assert.equal(ranked.length, 3);
  assert.equal(ranked[0].name, 'Unit_A');
  assert.equal(ranked[1].isCurrentUser, true);
  assert.equal(ranked[2].name, 'Unit_B');
});

test('sound engine exposes all effects, throttles rapid triggers, and safely no-ops without browser AudioContext', () => {
  assert.ok(SOUND_EFFECTS.includes('channelSwitch'));
  assert.ok(SOUND_EFFECTS.includes('lockInAlert'));
  assert.ok(SOUND_EFFECTS.includes('verifyPass'));
  assert.ok(SOUND_EFFECTS.includes('verifyFail'));

  assert.equal(shouldThrottleSound(1000, 1020, 45), true);
  assert.equal(shouldThrottleSound(1000, 1045, 45), false);

  setSoundMuted(true);
  assert.equal(isSoundMuted(), true);
  assert.doesNotThrow(() => playSound('lockInAlert'));

  setSoundMuted(false);
  assert.equal(isSoundMuted(), false);
  assert.doesNotThrow(() => playSound('channelSwitch'));
});

test('resolveSpeechMoodVariant maps moods accurately and prioritizes lockdown or hostile alert state', () => {
  assert.equal(resolveSpeechMoodVariant('idle', false, false), 'idle');
  assert.equal(resolveSpeechMoodVariant('annoyed', false, false), 'annoyed');
  assert.equal(resolveSpeechMoodVariant('pass', false, false), 'pass');
  assert.equal(resolveSpeechMoodVariant('judge', false, false), 'judge');
  assert.equal(resolveSpeechMoodVariant('surprised', false, false), 'surprised');
  assert.equal(resolveSpeechMoodVariant('fail', false, false), 'alert');
  assert.equal(resolveSpeechMoodVariant('idle', true, false), 'alert');
  assert.equal(resolveSpeechMoodVariant('watch', false, true), 'alert');
});


