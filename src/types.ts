export type CardThemeId = 'obsidian' | 'volt' | 'chalk' | 'copper' | 'cobalt';

export type BadgeCategory = 'race' | 'speed' | 'proof' | 'streak' | 'goals' | 'community';

export type BadgeRarity = 'common' | 'rare' | 'epic' | 'legend';

export type BadgeId =
  | 'first'
  | 'sub75'
  | 'sub65'
  | 'sub60'
  | 'division'
  | 'duo'
  | 'doubleDown'
  | 'city'
  | 'cityHopper'
  | 'streak'
  | 'five'
  | 'ten'
  | 'weekend'
  | 'medalProof'
  | 'certProof'
  | 'tripleProof'
  | 'hotStreak3'
  | 'weekWarrior'
  | 'goalCrusher'
  | 'cardCreator';

export type RaceStatus = 'pending' | 'verified' | 'rejected';

export type ProofType =
  | 'official_certificate'
  | 'finisher_medal'
  | 'fitness_band'
  | 'timing_image'
  | 'watch_screenshot'
  | 'fitness_app'
  | 'official_timing'
  | 'gym_workout'
  | 'unrecognized';

export interface ProofCheckItem {
  label: string;
  status: 'pass' | 'warn' | 'fail';
  detail: string;
}

export interface ProofVerificationResult {
  verdict: 'verified' | 'needs_review' | 'rejected';
  proofType: ProofType;
  confidence: number;
  authenticityScore: number;
  extractedEvent: string;
  extractedTime: string;
  extractedDistanceKm: number;
  extractedCity: string;
  extractedDivision: string;
  extractedDate: string;
  extractedAthleteName: string;
  visualSignals: string[];
  tamperFlags: string[];
  mismatchNotes: string[];
  checks: ProofCheckItem[];
  summary: string;
  verificationId?: string;
  verifiedAt?: string;
  imageSha256?: string;
  duplicateDetected?: boolean;
}

export interface RaceRecord {
  id: string;
  user_id: string;
  race: string;
  city: string;
  division: string;
  date: string;
  time: string;
  status: RaceStatus;
  created_at?: string;
  placement?: string;
  distanceKm?: number;
  proofType?: ProofType;
  proofImage?: string;
  proofConfidence?: number;
  authenticityScore?: number;
  proofSummary?: string;
  proofSignals?: string[];
  proofChecks?: ProofCheckItem[];
  mismatchNotes?: string[];
  verificationId?: string;
  verifiedAt?: string;
  proofHash?: string;
  verifiedByAi?: boolean;
}

export interface CustomProfileStyle {
  handle: string;
  shortSlug?: string;
  instagramHandle?: string;
  tagline: string;
  discipline: string;
  cardTheme: CardThemeId;
  pinnedBadges: BadgeId[];
  customAvatarDataUrl?: string;
  cityOverride?: string;
  crewOverride?: string;
  divisionOverride?: string;
  fullNameOverride?: string;
}

export interface EngagementState {
  currentStreak: number;
  longestStreak: number;
  lastCheckInDate: string;
  checkInHistory: string[];
  bonusXp: number;
  shareCount: number;
  hasPublishedLink: boolean;
  hasCustomizedCard: boolean;
}

export interface LevelTier {
  level: number;
  name: string;
  minXp: number;
  nextXp: number;
  accent: string;
}

export interface EngagementSummary {
  totalXp: number;
  currentStreak: number;
  longestStreak: number;
  checkedInToday: boolean;
  checkInHistory: string[];
  nextCheckInReward: number;
  tier: LevelTier;
  nextTier: LevelTier | null;
  progressPct: number;
  xpToNext: number;
  badgeXp: number;
  raceXp: number;
  goalXp: number;
  activityXp: number;
}

export interface AthleteAccount {
  id: string;
  email: string;
  fullName: string;
  city: string;
  crew: string;
  division: string;
  avatarUrl: string;
  shareToken: string;
  role: 'athlete' | 'admin';
  createdAt: string;
  isGuest?: boolean;
  races: RaceRecord[];
  earnedBadges: BadgeId[];
  style: CustomProfileStyle;
}

export type GoalCategory = 'distance' | 'sessions' | 'race_time' | 'strength' | 'custom';

export interface GoalLogEntry {
  id: string;
  date: string;
  delta: number;
  note: string;
}

export interface FitnessGoal {
  id: string;
  title: string;
  category: GoalCategory;
  current: number;
  target: number;
  unit: string;
  deadline: string;
  quickStep: number;
  logs: GoalLogEntry[];
  createdAt: string;
}

export interface BadgeDef {
  id: BadgeId;
  index: string;
  title: string;
  criterion: string;
  description: string;
  category: BadgeCategory;
  rarity: BadgeRarity;
  xpReward: number;
}

export interface CrewRankRow {
  rank: string;
  initials: string;
  name: string;
  crew: string;
  time: string;
  stationTime: string;
  xp: number;
  streak: number;
  change: string;
  direction: 'up' | 'down' | 'flat';
  isCurrentUser?: boolean;
}

export type DashboardTab = 'overview' | 'goals' | 'studio' | 'badges' | 'races';

export interface SharedProfilePayload {
  full_name: string;
  avatar_url?: string;
  city?: string;
  crew?: string;
  division?: string;
  handle?: string;
  shortSlug?: string;
  instagramHandle?: string;
  tagline?: string;
  discipline?: string;
  cardTheme?: CardThemeId;
  pinnedBadges?: BadgeId[];
  earnedBadges?: BadgeId[];
  xp?: number;
  levelName?: string;
  streak?: number;
  verified_races: Array<{
    race: string;
    city: string;
    division: string;
    date: string;
    time: string;
    status: RaceStatus;
    proofType?: ProofType;
  }>;
}
