import type {
  BadgeDef,
  BadgeId,
  CardThemeId,
  CrewRankRow,
  EngagementState,
  FitnessGoal,
  RaceRecord,
} from '../types';

export const BADGE_DEFINITIONS: BadgeDef[] = [
  {
    id: 'first',
    index: '01',
    title: 'First Finish',
    criterion: '1 verified finish',
    description: 'Submit your first official race or verified proof to unlock your wall.',
    category: 'race',
    rarity: 'common',
    xpReward: 100,
  },
  {
    id: 'sub75',
    index: '02',
    title: 'Sub-75',
    criterion: 'Under 1:15:00',
    description: 'Complete a verified race finish in under 75 minutes.',
    category: 'speed',
    rarity: 'rare',
    xpReward: 180,
  },
  {
    id: 'sub65',
    index: '03',
    title: 'Sub-65',
    criterion: 'Under 1:05:00',
    description: 'Break the elite 65-minute barrier with a verified race finish.',
    category: 'speed',
    rarity: 'epic',
    xpReward: 300,
  },
  {
    id: 'sub60',
    index: '04',
    title: 'Sub-60 Legend',
    criterion: 'Under 1:00:00',
    description: 'Clock an extraordinary verified finish under the one-hour mark.',
    category: 'speed',
    rarity: 'legend',
    xpReward: 500,
  },
  {
    id: 'division',
    index: '05',
    title: 'Division Explorer',
    criterion: '2 divisions',
    description: 'Log verified finishes across two different race divisions.',
    category: 'race',
    rarity: 'rare',
    xpReward: 160,
  },
  {
    id: 'duo',
    index: '06',
    title: 'Doubles Duo',
    criterion: '1 doubles finish',
    description: 'Complete a verified doubles race alongside a partner.',
    category: 'community',
    rarity: 'common',
    xpReward: 120,
  },
  {
    id: 'doubleDown',
    index: '07',
    title: 'Doubles Regular',
    criterion: '2 doubles finishes',
    description: 'Record two verified finishes in any doubles category.',
    category: 'community',
    rarity: 'rare',
    xpReward: 180,
  },
  {
    id: 'city',
    index: '08',
    title: 'City Tour',
    criterion: '2 race cities',
    description: 'Earn verified finishes in two different host cities.',
    category: 'race',
    rarity: 'common',
    xpReward: 140,
  },
  {
    id: 'cityHopper',
    index: '09',
    title: 'City Hopper',
    criterion: '3 race cities',
    description: 'Take your hybrid record on the road across three cities.',
    category: 'race',
    rarity: 'epic',
    xpReward: 260,
  },
  {
    id: 'streak',
    index: '10',
    title: 'Three-Race Run',
    criterion: '3 verified finishes',
    description: 'Stack three verified finishes to prove lasting consistency.',
    category: 'race',
    rarity: 'rare',
    xpReward: 180,
  },
  {
    id: 'five',
    index: '11',
    title: 'Five-Race Club',
    criterion: '5 verified finishes',
    description: 'Reach five verified finishes on your permanent HYPE record.',
    category: 'race',
    rarity: 'epic',
    xpReward: 280,
  },
  {
    id: 'ten',
    index: '12',
    title: 'Ten-Race Club',
    criterion: '10 verified finishes',
    description: 'Join the ten-finish club with verified race proof.',
    category: 'race',
    rarity: 'legend',
    xpReward: 480,
  },
  {
    id: 'weekend',
    index: '13',
    title: 'Weekend Warrior',
    criterion: 'Sat or Sun finish',
    description: 'Complete a verified race or workout on a Saturday or Sunday.',
    category: 'streak',
    rarity: 'common',
    xpReward: 110,
  },
  {
    id: 'medalProof',
    index: '14',
    title: 'Medal Collector',
    criterion: 'Verify medal photo',
    description: 'Authenticate a physical finisher medal using AI proof verification.',
    category: 'proof',
    rarity: 'common',
    xpReward: 120,
  },
  {
    id: 'certProof',
    index: '15',
    title: 'Paper Trail',
    criterion: 'Verify certificate',
    description: 'Authenticate an official race certificate or diploma image.',
    category: 'proof',
    rarity: 'rare',
    xpReward: 160,
  },
  {
    id: 'tripleProof',
    index: '16',
    title: 'Proof Master',
    criterion: '3 proof types',
    description: 'Verify finishes using three distinct proof sources (medal, watch, band, certificate).',
    category: 'proof',
    rarity: 'epic',
    xpReward: 250,
  },
  {
    id: 'hotStreak3',
    index: '17',
    title: '3-Day Flame',
    criterion: '3-day check-in streak',
    description: 'Check in to HYPE for three consecutive days to ignite your streak.',
    category: 'streak',
    rarity: 'common',
    xpReward: 100,
  },
  {
    id: 'weekWarrior',
    index: '18',
    title: '7-Day Unbroken',
    criterion: '7-day check-in streak',
    description: 'Hold a full seven-day daily check-in streak without missing a day.',
    category: 'streak',
    rarity: 'rare',
    xpReward: 220,
  },
  {
    id: 'goalCrusher',
    index: '19',
    title: 'Goal Crusher',
    criterion: 'Complete 1 goal',
    description: 'Hit 100% completion on any active fitness goal in your dashboard.',
    category: 'goals',
    rarity: 'rare',
    xpReward: 180,
  },
  {
    id: 'cardCreator',
    index: '20',
    title: 'Live Link Flex',
    criterion: 'Publish short link',
    description: 'Customize your short athlete URL and publish your live public card.',
    category: 'community',
    rarity: 'common',
    xpReward: 100,
  },
];

export const BADGE_MAP: Record<BadgeId, BadgeDef> = BADGE_DEFINITIONS.reduce(
  (acc, badge) => {
    acc[badge.id] = badge;
    return acc;
  },
  {} as Record<BadgeId, BadgeDef>
);

export const RARITY_LABELS: Record<BadgeDef['rarity'], string> = {
  common: 'Standard',
  rare: 'Rare',
  epic: 'Epic',
  legend: 'Legend',
};

export interface CardThemeSpec {
  id: CardThemeId;
  name: string;
  subtitle: string;
  bgClass: string;
  borderClass: string;
  textPrimary: string;
  textMuted: string;
  accentColor: string;
  surfaceTint: string;
  canvasBgStart: string;
  canvasBgEnd: string;
  canvasAccent: string;
  canvasInk: string;
  canvasMuted: string;
}

export const CARD_THEMES: Record<CardThemeId, CardThemeSpec> = {
  obsidian: {
    id: 'obsidian',
    name: 'Arena Black',
    subtitle: 'Pitch black + racing yellow',
    bgClass: 'bg-[#080808]',
    borderClass: 'border-[#2E2E2E]',
    textPrimary: 'text-white',
    textMuted: 'text-[#A3A3A3]',
    accentColor: '#FFE100',
    surfaceTint: 'bg-white/[0.05]',
    canvasBgStart: '#0D0D0D',
    canvasBgEnd: '#000000',
    canvasAccent: '#FFE100',
    canvasInk: '#FFFFFF',
    canvasMuted: '#A3A3A3',
  },
  volt: {
    id: 'volt',
    name: 'Pro Yellow',
    subtitle: 'Signature racing yellow + carbon black',
    bgClass: 'bg-[#FFE100]',
    borderClass: 'border-[#E6CA00]',
    textPrimary: 'text-black',
    textMuted: 'text-black/70',
    accentColor: '#000000',
    surfaceTint: 'bg-black/[0.08]',
    canvasBgStart: '#FFE100',
    canvasBgEnd: '#E5C900',
    canvasAccent: '#000000',
    canvasInk: '#000000',
    canvasMuted: 'rgba(0,0,0,0.68)',
  },
  chalk: {
    id: 'chalk',
    name: 'White Bib',
    subtitle: 'Official race bib white + black ink',
    bgClass: 'bg-[#F5F5F3]',
    borderClass: 'border-[#D4D4D0]',
    textPrimary: 'text-black',
    textMuted: 'text-[#525252]',
    accentColor: '#000000',
    surfaceTint: 'bg-black/[0.055]',
    canvasBgStart: '#F7F7F5',
    canvasBgEnd: '#E8E8E4',
    canvasAccent: '#000000',
    canvasInk: '#000000',
    canvasMuted: '#525252',
  },
  copper: {
    id: 'copper',
    name: 'Finisher Brass',
    subtitle: 'Deep charcoal + burnished medal gold',
    bgClass: 'bg-[#12100C]',
    borderClass: 'border-[#3A3122]',
    textPrimary: 'text-[#FAF8F2]',
    textMuted: 'text-[#A89E8A]',
    accentColor: '#EAB308',
    surfaceTint: 'bg-[#EAB308]/[0.08]',
    canvasBgStart: '#17140E',
    canvasBgEnd: '#080705',
    canvasAccent: '#EAB308',
    canvasInk: '#FAF8F2',
    canvasMuted: '#A89E8A',
  },
  cobalt: {
    id: 'cobalt',
    name: 'Roxzone Steel',
    subtitle: 'Raw concrete graphite + crisp white',
    bgClass: 'bg-[#141414]',
    borderClass: 'border-[#333333]',
    textPrimary: 'text-white',
    textMuted: 'text-[#A3A3A3]',
    accentColor: '#FFFFFF',
    surfaceTint: 'bg-white/[0.06]',
    canvasBgStart: '#1A1A1A',
    canvasBgEnd: '#0A0A0A',
    canvasAccent: '#FFFFFF',
    canvasInk: '#FFFFFF',
    canvasMuted: '#A3A3A3',
  },
};

export const SAMPLE_CREW_BOARD: CrewRankRow[] = [
  {
    rank: '01',
    initials: 'AM',
    name: 'Arjun Mehta',
    crew: 'Delhi Hybrid Club',
    time: '01:08:42',
    stationTime: '03:38',
    xp: 2480,
    streak: 14,
    change: '+2',
    direction: 'up',
  },
  {
    rank: '02',
    initials: 'NS',
    name: 'Neha Sethi',
    crew: 'Delhi Hybrid Club',
    time: '01:12:19',
    stationTime: '03:44',
    xp: 1940,
    streak: 9,
    change: '+1',
    direction: 'up',
  },
  {
    rank: '03',
    initials: 'VK',
    name: 'Vikram Khanna',
    crew: 'Delhi Hybrid Club',
    time: '01:15:08',
    stationTime: '03:56',
    xp: 1620,
    streak: 7,
    change: '0',
    direction: 'flat',
  },
  {
    rank: '04',
    initials: 'PS',
    name: 'Priya Shah',
    crew: 'Mumbai Track Lab',
    time: '01:17:51',
    stationTime: '04:05',
    xp: 1410,
    streak: 6,
    change: '+3',
    direction: 'up',
  },
  {
    rank: '05',
    initials: 'AD',
    name: 'Aman Desai',
    crew: 'Bengaluru Pace Co',
    time: '01:19:24',
    stationTime: '04:12',
    xp: 1180,
    streak: 4,
    change: '-1',
    direction: 'down',
  },
  {
    rank: '06',
    initials: 'SI',
    name: 'Sara Iqbal',
    crew: 'Delhi Hybrid Club',
    time: '01:21:47',
    stationTime: '04:19',
    xp: 940,
    streak: 3,
    change: '+1',
    direction: 'up',
  },
];

export function timeInSeconds(value: string | undefined): number {
  const parts = String(value || '')
    .trim()
    .split(':')
    .map(Number);
  if (parts.length === 3 && parts.every((n) => Number.isFinite(n) && n >= 0)) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  return Infinity;
}

export function computeEarnedBadges(
  races: RaceRecord[],
  options?: {
    goals?: FitnessGoal[];
    engagement?: Partial<EngagementState>;
  }
): BadgeId[] {
  const verified = races.filter((race) => race.status === 'verified');
  const cities = new Set(
    verified.map((r) => String(r.city || '').trim().toLowerCase()).filter(Boolean)
  );
  const divisions = new Set(
    verified.map((r) => String(r.division || '').trim().toLowerCase()).filter(Boolean)
  );
  const proofTypes = new Set(
    verified.map((r) => r.proofType).filter((t): t is NonNullable<RaceRecord['proofType']> => Boolean(t && t !== 'unrecognized'))
  );
  const doublesCount = verified.filter((r) => /double/i.test(r.division || '')).length;
  const maxStreak = Math.max(
    options?.engagement?.longestStreak || 0,
    options?.engagement?.currentStreak || 0
  );
  const hasCompletedGoal = Boolean(
    options?.goals?.some((g) => g.target > 0 && g.current >= g.target)
  );

  const earned: BadgeId[] = [];
  if (verified.length >= 1) earned.push('first');
  if (verified.some((r) => timeInSeconds(r.time) < 75 * 60)) earned.push('sub75');
  if (verified.some((r) => timeInSeconds(r.time) < 65 * 60)) earned.push('sub65');
  if (verified.some((r) => timeInSeconds(r.time) < 60 * 60)) earned.push('sub60');
  if (divisions.size >= 2) earned.push('division');
  if (doublesCount >= 1) earned.push('duo');
  if (doublesCount >= 2) earned.push('doubleDown');
  if (cities.size >= 2) earned.push('city');
  if (cities.size >= 3) earned.push('cityHopper');
  if (verified.length >= 3) earned.push('streak');
  if (verified.length >= 5) earned.push('five');
  if (verified.length >= 10) earned.push('ten');
  if (
    verified.some((r) => {
      const parsed = new Date(`${r.date}T00:00:00`);
      return !Number.isNaN(parsed.getTime()) && (parsed.getDay() === 0 || parsed.getDay() === 6);
    })
  ) {
    earned.push('weekend');
  }
  if (verified.some((r) => r.proofType === 'finisher_medal')) earned.push('medalProof');
  if (verified.some((r) => r.proofType === 'official_certificate')) earned.push('certProof');
  if (proofTypes.size >= 3) earned.push('tripleProof');
  if (maxStreak >= 3) earned.push('hotStreak3');
  if (maxStreak >= 7) earned.push('weekWarrior');
  if (hasCompletedGoal) earned.push('goalCrusher');
  if (options?.engagement?.hasPublishedLink) earned.push('cardCreator');

  return earned;
}

export function getBestVerifiedRace(races: RaceRecord[]): RaceRecord | null {
  const verified = races.filter(
    (r) => r.status === 'verified' && Number.isFinite(timeInSeconds(r.time))
  );
  if (!verified.length) return null;
  return verified.slice().sort((a, b) => timeInSeconds(a.time) - timeInSeconds(b.time))[0];
}

export function formatDisplayDate(dateStr: string | undefined): string {
  if (!dateStr) return 'Date not set';
  const parsed = new Date(`${dateStr.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function initialsFor(name: string | undefined): string {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return 'HY';
  return parts
    .slice(0, 2)
    .map((p) => p[0] || '')
    .join('')
    .toUpperCase();
}

export function slugifyShortSlug(raw: string): string {
  const clean = String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/^@+/, '')
    .replace(/[^a-z0-9._-]/g, '-')
    .replace(/^[._-]+|[._-]+$/g, '')
    .replace(/[._-]{2,}/g, '-')
    .slice(0, 24);
  return clean;
}

export function slugifyHandle(name: string): string {
  const clean = slugifyShortSlug(name).slice(0, 20);
  return clean ? `@${clean}` : '@athlete';
}
