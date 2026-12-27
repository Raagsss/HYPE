import type {
  BadgeId,
  EngagementState,
  EngagementSummary,
  FitnessGoal,
  LevelTier,
  RaceRecord,
} from '../types';
import { BADGE_MAP } from './badges';

const ENGAGEMENT_PREFIX = 'hype_engagement_v1_';

export const LEVEL_TIERS: LevelTier[] = [
  { level: 1, name: 'Rookie', minXp: 0, nextXp: 400, accent: '#A3A3A3' },
  { level: 2, name: 'Contender', minXp: 400, nextXp: 900, accent: '#60A5FA' },
  { level: 3, name: 'Challenger', minXp: 900, nextXp: 1500, accent: '#34D399' },
  { level: 4, name: 'Pro', minXp: 1500, nextXp: 2300, accent: '#FFE100' },
  { level: 5, name: 'Elite', minXp: 2300, nextXp: 3400, accent: '#F59E0B' },
  { level: 6, name: 'Icon', minXp: 3400, nextXp: 5000, accent: '#FFFFFF' },
];

export function todayIsoDate(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function yesterdayIsoDate(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function defaultEngagementState(): EngagementState {
  return {
    currentStreak: 0,
    longestStreak: 0,
    lastCheckInDate: '',
    checkInHistory: [],
    bonusXp: 0,
    shareCount: 0,
    hasPublishedLink: false,
    hasCustomizedCard: false,
  };
}

export function loadEngagementState(userId: string): EngagementState {
  try {
    const raw = localStorage.getItem(`${ENGAGEMENT_PREFIX}${userId}`);
    if (!raw) return defaultEngagementState();
    const parsed = JSON.parse(raw) as Partial<EngagementState>;
    const today = todayIsoDate();
    const yesterday = yesterdayIsoDate();
    const last = typeof parsed.lastCheckInDate === 'string' ? parsed.lastCheckInDate : '';
    const rawStreak = Number.isFinite(Number(parsed.currentStreak))
      ? Math.max(0, Math.floor(Number(parsed.currentStreak)))
      : 0;
    // Reset active streak if user skipped yesterday
    const activeStreak = last === today || last === yesterday ? rawStreak : 0;
    return {
      currentStreak: activeStreak,
      longestStreak: Math.max(activeStreak, Math.floor(Number(parsed.longestStreak) || 0)),
      lastCheckInDate: last,
      checkInHistory: Array.isArray(parsed.checkInHistory)
        ? parsed.checkInHistory.filter((d): d is string => typeof d === 'string').slice(-60)
        : [],
      bonusXp: Math.max(0, Math.floor(Number(parsed.bonusXp) || 0)),
      shareCount: Math.max(0, Math.floor(Number(parsed.shareCount) || 0)),
      hasPublishedLink: Boolean(parsed.hasPublishedLink),
      hasCustomizedCard: Boolean(parsed.hasCustomizedCard),
    };
  } catch {
    return defaultEngagementState();
  }
}

export function saveEngagementState(userId: string, state: EngagementState): void {
  try {
    localStorage.setItem(`${ENGAGEMENT_PREFIX}${userId}`, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function getCheckInReward(nextStreakDay: number): number {
  const streakBonus = Math.min(50, Math.max(0, (nextStreakDay - 1) * 5));
  const milestoneBonus =
    nextStreakDay === 30
      ? 300
      : nextStreakDay === 14
      ? 150
      : nextStreakDay === 7
      ? 75
      : nextStreakDay === 3
      ? 40
      : 0;
  return 25 + streakBonus + milestoneBonus;
}

export function performDailyCheckIn(prev: EngagementState): {
  next: EngagementState;
  rewardXp: number;
  alreadyDone: boolean;
  milestoneHit?: string;
} {
  const today = todayIsoDate();
  if (prev.lastCheckInDate === today) {
    return { next: prev, rewardXp: 0, alreadyDone: true };
  }

  const yesterday = yesterdayIsoDate();
  const nextStreak = prev.lastCheckInDate === yesterday ? prev.currentStreak + 1 : 1;
  const rewardXp = getCheckInReward(nextStreak);
  const milestoneHit =
    nextStreak === 30
      ? '30-Day Streak Milestone!'
      : nextStreak === 14
      ? '14-Day Streak Milestone!'
      : nextStreak === 7
      ? '7-Day Streak Milestone!'
      : nextStreak === 3
      ? '3-Day Flame Unlocked!'
      : undefined;

  const history = prev.checkInHistory.includes(today)
    ? prev.checkInHistory
    : [...prev.checkInHistory, today].slice(-60);

  return {
    alreadyDone: false,
    rewardXp,
    milestoneHit,
    next: {
      ...prev,
      currentStreak: nextStreak,
      longestStreak: Math.max(prev.longestStreak, nextStreak),
      lastCheckInDate: today,
      checkInHistory: history,
      bonusXp: prev.bonusXp + rewardXp,
    },
  };
}

export function getTierForXp(totalXp: number): {
  tier: LevelTier;
  nextTier: LevelTier | null;
  progressPct: number;
  xpToNext: number;
} {
  let idx = 0;
  for (let i = LEVEL_TIERS.length - 1; i >= 0; i -= 1) {
    if (totalXp >= LEVEL_TIERS[i].minXp) {
      idx = i;
      break;
    }
  }
  const tier = LEVEL_TIERS[idx];
  const nextTier = idx < LEVEL_TIERS.length - 1 ? LEVEL_TIERS[idx + 1] : null;
  if (!nextTier) {
    return { tier, nextTier: null, progressPct: 100, xpToNext: 0 };
  }
  const span = Math.max(1, nextTier.minXp - tier.minXp);
  const earnedInTier = Math.max(0, totalXp - tier.minXp);
  return {
    tier,
    nextTier,
    progressPct: Math.min(100, Math.round((earnedInTier / span) * 100)),
    xpToNext: Math.max(0, nextTier.minXp - totalXp),
  };
}

export function computeEngagementSummary(
  races: RaceRecord[],
  goals: FitnessGoal[],
  earnedBadges: BadgeId[],
  state: EngagementState
): EngagementSummary {
  const verifiedCount = races.filter((r) => r.status === 'verified').length;
  const aiVerifiedCount = races.filter((r) => r.status === 'verified' && r.verifiedByAi).length;
  const pendingCount = races.filter((r) => r.status === 'pending').length;

  const raceXp = verifiedCount * 150 + aiVerifiedCount * 50 + pendingCount * 25;
  const badgeXp = earnedBadges.reduce((sum, id) => sum + (BADGE_MAP[id]?.xpReward || 100), 0);
  const completedGoals = goals.filter((g) => g.target > 0 && g.current >= g.target).length;
  const logCount = goals.reduce((sum, g) => sum + g.logs.length, 0);
  const goalXp = completedGoals * 120 + logCount * 15;

  const activityXp =
    state.bonusXp +
    (state.hasPublishedLink ? 75 : 0) +
    (state.hasCustomizedCard ? 50 : 0);

  const totalXp = raceXp + badgeXp + goalXp + activityXp;
  const { tier, nextTier, progressPct, xpToNext } = getTierForXp(totalXp);
  const today = todayIsoDate();
  const checkedInToday = state.lastCheckInDate === today;
  const nextStreakDay = checkedInToday ? state.currentStreak : state.currentStreak + 1;

  return {
    totalXp,
    currentStreak: state.currentStreak,
    longestStreak: state.longestStreak,
    checkedInToday,
    checkInHistory: state.checkInHistory,
    nextCheckInReward: getCheckInReward(nextStreakDay),
    tier,
    nextTier,
    progressPct,
    xpToNext,
    badgeXp,
    raceXp,
    goalXp,
    activityXp,
  };
}
