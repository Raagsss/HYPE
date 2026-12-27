import type {
  AthleteAccount,
  CustomProfileStyle,
  FitnessGoal,
  RaceRecord,
  SharedProfilePayload,
} from '../types';
import { computeEarnedBadges, slugifyHandle, slugifyShortSlug } from './badges';

const STYLE_PREFIX = 'hype_style_v2_';
const GOALS_PREFIX = 'hype_goals_v2_';
const PROOF_META_PREFIX = 'hype_proof_meta_v2_';
const GUEST_ACCOUNT_KEY = 'hype_guest_account_v2';

export function defaultStyleFor(name: string, division?: string): CustomProfileStyle {
  const handle = slugifyHandle(name || 'athlete');
  const shortSlug = slugifyShortSlug(name || 'athlete') || 'athlete';
  return {
    handle,
    shortSlug,
    instagramHandle: handle.replace(/^@/, ''),
    tagline: '8 × 1km · 8 stations. Every split earned.',
    discipline: division || 'HYROX Open',
    cardTheme: 'obsidian',
    pinnedBadges: [],
  };
}

export function buildShortShareUrl(slug: string): string {
  const clean = slugifyShortSlug(slug) || 'athlete';
  return `${window.location.origin}/u/${clean}`;
}

export function getOrCreateOwnerKey(accountId: string): string {
  const key = `hype_owner_key_${accountId}`;
  try {
    const existing = localStorage.getItem(key);
    if (existing && existing.length >= 12) return existing;
    const rand =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const next = `${accountId.slice(0, 12)}-${rand}`;
    localStorage.setItem(key, next);
    return next;
  } catch {
    return `${accountId}-local-owner`;
  }
}

export function defaultGoals(): FitnessGoal[] {
  const today = new Date();
  const in30Days = new Date(today.getTime() + 30 * 86400_000).toISOString().slice(0, 10);
  const in14Days = new Date(today.getTime() + 14 * 86400_000).toISOString().slice(0, 10);
  const twoDaysAgo = new Date(today.getTime() - 2 * 86400_000).toISOString().slice(0, 10);
  const yesterday = new Date(today.getTime() - 1 * 86400_000).toISOString().slice(0, 10);

  return [
    {
      id: 'goal-weekly-run',
      title: 'Monthly Hybrid Running Volume',
      category: 'distance',
      current: 42,
      target: 80,
      unit: 'km',
      deadline: in30Days,
      quickStep: 5,
      createdAt: twoDaysAgo,
      logs: [
        { id: 'l1', date: twoDaysAgo, delta: 10, note: 'Threshold intervals + sled prep' },
        { id: 'l2', date: yesterday, delta: 8, note: 'Zone 2 aerobic base run' },
      ],
    },
    {
      id: 'goal-sessions',
      title: 'Verified Conditioning Sessions',
      category: 'sessions',
      current: 7,
      target: 12,
      unit: 'sessions',
      deadline: in14Days,
      quickStep: 1,
      createdAt: twoDaysAgo,
      logs: [
        { id: 'l3', date: yesterday, delta: 1, note: 'HYROX simulation block' },
      ],
    },
    {
      id: 'goal-wallballs',
      title: 'Unbroken Wall Balls Benchmark',
      category: 'strength',
      current: 65,
      target: 100,
      unit: 'reps',
      deadline: in30Days,
      quickStep: 10,
      createdAt: twoDaysAgo,
      logs: [],
    },
  ];
}

export function loadUserStyle(userId: string, fallbackName: string, division?: string): CustomProfileStyle {
  try {
    const raw = localStorage.getItem(`${STYLE_PREFIX}${userId}`);
    if (!raw) return defaultStyleFor(fallbackName, division);
    const parsed = JSON.parse(raw) as Partial<CustomProfileStyle>;
    return {
      ...defaultStyleFor(fallbackName, division),
      ...parsed,
      pinnedBadges: Array.isArray(parsed.pinnedBadges) ? parsed.pinnedBadges.slice(0, 3) : [],
    };
  } catch {
    return defaultStyleFor(fallbackName, division);
  }
}

export function saveUserStyle(userId: string, style: CustomProfileStyle): void {
  try {
    localStorage.setItem(`${STYLE_PREFIX}${userId}`, JSON.stringify(style));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function loadUserGoals(userId: string): FitnessGoal[] {
  try {
    const raw = localStorage.getItem(`${GOALS_PREFIX}${userId}`);
    if (!raw) return defaultGoals();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : defaultGoals();
  } catch {
    return defaultGoals();
  }
}

export function saveUserGoals(userId: string, goals: FitnessGoal[]): void {
  try {
    localStorage.setItem(`${GOALS_PREFIX}${userId}`, JSON.stringify(goals));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export interface LocalProofMeta {
  proofType?: RaceRecord['proofType'];
  proofImage?: string;
  proofConfidence?: number;
  authenticityScore?: number;
  proofSummary?: string;
  proofSignals?: string[];
  proofChecks?: RaceRecord['proofChecks'];
  mismatchNotes?: string[];
  verificationId?: string;
  verifiedAt?: string;
  proofHash?: string;
  verifiedByAi?: boolean;
  distanceKm?: number;
  statusOverride?: RaceRecord['status'];
}

export function loadProofMetaMap(userId: string): Record<string, LocalProofMeta> {
  try {
    const raw = localStorage.getItem(`${PROOF_META_PREFIX}${userId}`);
    return raw ? (JSON.parse(raw) as Record<string, LocalProofMeta>) : {};
  } catch {
    return {};
  }
}

export function saveProofMeta(userId: string, raceId: string, meta: LocalProofMeta): void {
  try {
    const map = loadProofMetaMap(userId);
    map[raceId] = meta;
    localStorage.setItem(`${PROOF_META_PREFIX}${userId}`, JSON.stringify(map));
  } catch {
    // If image thumbnail exceeds localStorage quota, store without thumbnail
    try {
      const map = loadProofMetaMap(userId);
      map[raceId] = { ...meta, proofImage: undefined };
      localStorage.setItem(`${PROOF_META_PREFIX}${userId}`, JSON.stringify(map));
    } catch {
      // Ignore
    }
  }
}

export function createStarterGuestAccount(seed?: {
  fullName?: string;
  city?: string;
  crew?: string;
  division?: string;
  cardTheme?: CustomProfileStyle['cardTheme'];
  handle?: string;
  tagline?: string;
}): AthleteAccount {
  const fullName = seed?.fullName?.trim() || 'Raghav Rana';
  const city = seed?.city?.trim() || 'Delhi';
  const crew = seed?.crew?.trim() || 'Delhi Hybrid Club';
  const division = seed?.division?.trim() || 'Open Men';
  const id = 'guest-athlete-local';

  const starterRaces: RaceRecord[] = [
    {
      id: 'race-demo-1',
      user_id: id,
      race: 'HYROX Delhi Open',
      city: 'Delhi',
      division: 'Open Men',
      date: '2026-11-15',
      time: '01:12:44',
      status: 'verified',
      distanceKm: 8,
      proofType: 'finisher_medal',
      proofConfidence: 96,
      proofSummary: 'Verified HYROX Delhi finisher medal and official timing readout.',
      proofSignals: ['Engraved HYROX Delhi finisher medal', 'Elapsed time 01:12:44'],
      verifiedByAi: true,
    },
    {
      id: 'race-demo-2',
      user_id: id,
      race: 'Mumbai Coastal Doubles',
      city: 'Mumbai',
      division: 'Doubles Men',
      date: '2026-10-18',
      time: '01:06:19',
      status: 'verified',
      distanceKm: 8,
      proofType: 'watch_screenshot',
      proofConfidence: 94,
      proofSummary: 'Verified GPS multisport watch summary with split breakdown.',
      proofSignals: ['Watch elapsed timer 01:06:19', '8.0 km run + station splits'],
      verifiedByAi: true,
    },
  ];

  const earned = computeEarnedBadges(starterRaces);
  const style: CustomProfileStyle = {
    ...defaultStyleFor(fullName, division),
    cardTheme: seed?.cardTheme || 'obsidian',
    handle: seed?.handle?.trim() || slugifyHandle(fullName),
    tagline: seed?.tagline?.trim() || 'Chasing sub-65. Every split earned.',
    pinnedBadges: earned.slice(0, 3),
  };

  const account: AthleteAccount = {
    id,
    email: 'athlete@hype.club',
    fullName,
    city,
    crew,
    division,
    avatarUrl: '',
    shareToken: 'local-preview',
    role: 'athlete',
    createdAt: new Date().toISOString(),
    isGuest: true,
    races: starterRaces,
    earnedBadges: earned,
    style,
  };

  saveGuestAccount(account);
  saveUserStyle(id, style);
  return account;
}

export function loadGuestAccount(): AthleteAccount | null {
  try {
    const raw = localStorage.getItem(GUEST_ACCOUNT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AthleteAccount;
    const style = loadUserStyle(parsed.id, parsed.fullName, parsed.division);
    const races = Array.isArray(parsed.races) ? parsed.races : [];
    return {
      ...parsed,
      races,
      earnedBadges: computeEarnedBadges(races),
      style,
    };
  } catch {
    return null;
  }
}

export function saveGuestAccount(account: AthleteAccount): void {
  try {
    // Strip large proof image data URLs if needed on fallback
    localStorage.setItem(GUEST_ACCOUNT_KEY, JSON.stringify(account));
  } catch {
    try {
      const compact: AthleteAccount = {
        ...account,
        races: account.races.map((r) => ({ ...r, proofImage: undefined })),
      };
      localStorage.setItem(GUEST_ACCOUNT_KEY, JSON.stringify(compact));
    } catch {
      // Ignore quota issue
    }
  }
}

export function clearGuestAccount(): void {
  try {
    localStorage.removeItem(GUEST_ACCOUNT_KEY);
  } catch {
    // Ignore
  }
}

export function encodeInstantCardShare(account: AthleteAccount): string {
  const payload: SharedProfilePayload = {
    full_name: account.style.fullNameOverride || account.fullName,
    city: account.style.cityOverride || account.city,
    crew: account.style.crewOverride || account.crew,
    division: account.style.divisionOverride || account.division,
    handle: account.style.handle,
    instagramHandle: account.style.instagramHandle,
    tagline: account.style.tagline,
    discipline: account.style.discipline,
    cardTheme: account.style.cardTheme,
    pinnedBadges: account.style.pinnedBadges,
    verified_races: account.races
      .filter((r) => r.status === 'verified')
      .slice(0, 8)
      .map((r) => ({
        race: r.race,
        city: r.city,
        division: r.division,
        date: r.date,
        time: r.time,
        status: r.status,
        proofType: r.proofType,
      })),
  };
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodeInstantCardShare(encoded: string): SharedProfilePayload | null {
  try {
    const padded = encoded.replace(/-/g, '+').replace(/_/g, '/');
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as Partial<SharedProfilePayload>;
    if (!parsed || typeof parsed !== 'object' || typeof parsed.full_name !== 'string') {
      return null;
    }
    return {
      ...parsed,
      full_name: parsed.full_name.trim() || 'HYPE Athlete',
      verified_races: Array.isArray(parsed.verified_races) ? parsed.verified_races : [],
    };
  } catch {
    return null;
  }
}
