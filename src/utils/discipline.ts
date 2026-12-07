import { TaskType } from '../store';

export type Mood =
  | 'sleep'
  | 'idle'
  | 'watch'
  | 'judge'
  | 'pass'
  | 'fail'
  | 'annoyed'
  | 'surprised';

export const ALL_MOODS: readonly Mood[] = [
  'sleep',
  'idle',
  'watch',
  'judge',
  'pass',
  'fail',
  'annoyed',
  'surprised',
] as const;

export const MOOD_STATUS_LABELS: Record<Mood, string> = {
  sleep: 'STANDBY',
  idle: 'IDLE',
  watch: 'TRACKING',
  judge: 'JUDGING',
  pass: 'AMUSED',
  fail: 'HOSTILE',
  annoyed: 'ANNOYED',
  surprised: 'ALERT',
};

export interface LeaderboardEntry {
  name: string;
  credits: number;
  streak: number;
  isCurrentUser?: boolean;
}

export function formatChannelNumber(index: number): string {
  return String(index + 1).padStart(2, '0');
}

export function wrapChannelIndex(targetIndex: number, totalChannels: number): number {
  if (totalChannels <= 0) return 0;
  return ((targetIndex % totalChannels) + totalChannels) % totalChannels;
}

export function calculateEfficiency(streak: number): number {
  return Math.max(0, streak) * 10 + 100;
}

export function calculateAdReward(purchasedItems: string[]): number {
  return purchasedItems.includes('double-ad') ? 10 : 5;
}

export function clampBetAmount(betAmount: number, credits: number): number {
  const maxBet = Math.max(10, Math.min(Math.floor(credits / 10) * 10, 100));
  const snapped = Math.round(betAmount / 10) * 10;
  return Math.max(10, Math.min(snapped, maxBet));
}

export function formatCountdown(remainingMs: number): string {
  const clamped = Math.max(0, remainingMs);
  const totalSeconds = Math.floor(clamped / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function computeGazeOffset(
  dx: number,
  dy: number,
  maxRadius = 28,
  verticalScale = 0.55
): { x: number; y: number } {
  const dist = Math.hypot(dx, dy);
  if (dist < 0.001) return { x: 0, y: 0 };
  const mag = Math.min(dist / 6.5, maxRadius);
  return {
    x: (dx / dist) * mag,
    y: (dy / dist) * mag * verticalScale,
  };
}

export function resolveHeroMood(params: {
  reaction: Mood | null;
  isVerifying: boolean;
  selectedTask: TaskType | null;
  verificationSuccess: boolean | null;
  zap: boolean;
  hasActiveChallenge: boolean;
}): Mood {
  if (params.reaction) return params.reaction;
  if (params.isVerifying) return 'judge';
  if (params.selectedTask && params.verificationSuccess !== null) {
    return params.verificationSuccess ? 'pass' : 'fail';
  }
  if (params.zap) return 'watch';
  if (params.selectedTask) return 'judge';
  if (params.hasActiveChallenge) return 'watch';
  return 'idle';
}

export function buildSortedRankings(
  leaderboard: { name: string; credits: number; streak: number }[],
  currentUser: { name: string; credits: number; streak: number } | null
): LeaderboardEntry[] {
  const entries: LeaderboardEntry[] = leaderboard.map((u) => ({
    ...u,
    isCurrentUser: false,
  }));

  if (currentUser) {
    entries.push({
      name: `${currentUser.name} (You)`,
      credits: currentUser.credits,
      streak: currentUser.streak,
      isCurrentUser: true,
    });
  }

  return entries.sort((a, b) => {
    if (b.credits !== a.credits) return b.credits - a.credits;
    return b.streak - a.streak;
  });
}

export type SpeechMoodVariant =
  | 'alert'
  | 'pass'
  | 'annoyed'
  | 'surprised'
  | 'judge'
  | 'watch'
  | 'sleep'
  | 'idle';

export function resolveSpeechMoodVariant(
  mood: Mood,
  alertActive: boolean,
  accentToast = false
): SpeechMoodVariant {
  if (alertActive || accentToast || mood === 'fail') return 'alert';
  return mood;
}

