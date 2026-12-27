import type {
  BadgeId,
  CardThemeId,
  CustomProfileStyle,
  EngagementState,
  FitnessGoal,
  GoalCategory,
  GoalLogEntry,
  ProofCheckItem,
  ProofType,
  RaceRecord,
  SharedProfilePayload,
} from '../types';
import { slugifyShortSlug } from './badges';
import { todayIsoDate, yesterdayIsoDate } from './engagement';
import { supabase } from './supabase';

export interface SupabaseProfileRow {
  id: string;
  email: string;
  full_name?: string | null;
  city?: string | null;
  crew?: string | null;
  division?: string | null;
  avatar_url?: string | null;
  share_token?: string | null;
  role?: string | null;
  created_at?: string | null;
  short_slug?: string | null;
  instagram_handle?: string | null;
  tagline?: string | null;
  discipline?: string | null;
  card_theme?: string | null;
  pinned_badges?: string[] | null;
  earned_badges?: string[] | null;
  xp?: number | null;
  level_name?: string | null;
  current_streak?: number | null;
  longest_streak?: number | null;
  last_check_in_date?: string | null;
  check_in_history?: string[] | null;
  bonus_xp?: number | null;
  has_published_link?: boolean | null;
  has_customized_card?: boolean | null;
  style_json?: Partial<CustomProfileStyle> | null;
}

export interface SupabaseRaceRow {
  id: string;
  user_id: string;
  race: string;
  city: string;
  division: string;
  date: string;
  time: string;
  status: 'pending' | 'verified' | 'rejected';
  created_at?: string;
  distance_km?: number | null;
  proof_type?: string | null;
  proof_confidence?: number | null;
  authenticity_score?: number | null;
  proof_summary?: string | null;
  proof_signals?: string[] | null;
  proof_checks?: ProofCheckItem[] | null;
  verification_id?: string | null;
  proof_hash?: string | null;
  verified_by_ai?: boolean | null;
  verified_at?: string | null;
}

export interface LeaderboardEntry {
  slug: string;
  name: string;
  crew: string;
  time: string;
  xp: number;
  streak: number;
}

const VALID_THEMES: CardThemeId[] = ['obsidian', 'volt', 'chalk', 'copper', 'cobalt'];

export function mapStyleFromProfile(
  row: SupabaseProfileRow,
  fallback: CustomProfileStyle
): CustomProfileStyle {
  const json = (row.style_json && typeof row.style_json === 'object' ? row.style_json : {}) as Partial<CustomProfileStyle>;
  const rawTheme = (row.card_theme || json.cardTheme || fallback.cardTheme) as CardThemeId;
  const cardTheme: CardThemeId = VALID_THEMES.includes(rawTheme) ? rawTheme : fallback.cardTheme;
  const shortSlug =
    slugifyShortSlug(row.short_slug || json.shortSlug || fallback.shortSlug || '') ||
    fallback.shortSlug;
  const pinnedRaw = Array.isArray(row.pinned_badges)
    ? row.pinned_badges
    : Array.isArray(json.pinnedBadges)
      ? json.pinnedBadges
      : fallback.pinnedBadges;

  return {
    ...fallback,
    ...json,
    shortSlug,
    handle: shortSlug ? `@${shortSlug}` : json.handle || fallback.handle,
    instagramHandle: row.instagram_handle ?? json.instagramHandle ?? fallback.instagramHandle,
    tagline: row.tagline ?? json.tagline ?? fallback.tagline,
    discipline: row.discipline ?? json.discipline ?? fallback.discipline,
    cardTheme,
    pinnedBadges: (pinnedRaw as BadgeId[]).slice(0, 3),
  };
}

export function mapEngagementFromProfile(
  row: SupabaseProfileRow,
  fallback: EngagementState
): EngagementState {
  const hasAnyColumn =
    row.current_streak !== undefined ||
    row.longest_streak !== undefined ||
    row.last_check_in_date !== undefined ||
    row.bonus_xp !== undefined ||
    row.check_in_history !== undefined ||
    row.has_published_link !== undefined ||
    row.has_customized_card !== undefined;

  if (!hasAnyColumn) return fallback;

  const today = todayIsoDate();
  const yesterday = yesterdayIsoDate();
  const last =
    typeof row.last_check_in_date === 'string'
      ? row.last_check_in_date.slice(0, 10)
      : fallback.lastCheckInDate;
  const rawStreak =
    typeof row.current_streak === 'number' && Number.isFinite(row.current_streak)
      ? Math.max(0, Math.floor(row.current_streak))
      : fallback.currentStreak;
  const activeStreak = last === today || last === yesterday ? rawStreak : 0;
  const history = Array.isArray(row.check_in_history)
    ? row.check_in_history.filter((d): d is string => typeof d === 'string').slice(-60)
    : fallback.checkInHistory;

  return {
    ...fallback,
    currentStreak: activeStreak,
    longestStreak: Math.max(
      activeStreak,
      typeof row.longest_streak === 'number' ? Math.floor(row.longest_streak) : fallback.longestStreak
    ),
    lastCheckInDate: last,
    checkInHistory: history,
    bonusXp:
      typeof row.bonus_xp === 'number' && Number.isFinite(row.bonus_xp)
        ? Math.max(0, Math.floor(row.bonus_xp))
        : fallback.bonusXp,
    hasPublishedLink:
      typeof row.has_published_link === 'boolean'
        ? row.has_published_link
        : Boolean(row.short_slug || fallback.hasPublishedLink),
    hasCustomizedCard:
      typeof row.has_customized_card === 'boolean'
        ? row.has_customized_card
        : fallback.hasCustomizedCard,
  };
}

export function mapRaceFromSupabase(row: SupabaseRaceRow): RaceRecord {
  return {
    id: row.id,
    user_id: row.user_id,
    race: row.race,
    city: row.city,
    division: row.division,
    date: row.date,
    time: row.time,
    status: row.status,
    created_at: row.created_at,
    distanceKm: typeof row.distance_km === 'number' ? row.distance_km : undefined,
    proofType: (row.proof_type as ProofType | null) || undefined,
    proofConfidence: typeof row.proof_confidence === 'number' ? row.proof_confidence : undefined,
    authenticityScore:
      typeof row.authenticity_score === 'number' ? row.authenticity_score : undefined,
    proofSummary: row.proof_summary || undefined,
    proofSignals: Array.isArray(row.proof_signals) ? row.proof_signals : undefined,
    proofChecks: Array.isArray(row.proof_checks) ? row.proof_checks : undefined,
    verificationId: row.verification_id || undefined,
    proofHash: row.proof_hash || undefined,
    verifiedByAi: typeof row.verified_by_ai === 'boolean' ? row.verified_by_ai : undefined,
    verifiedAt: row.verified_at || undefined,
  };
}

export async function syncProfileStyleToSupabase(
  userId: string,
  style: CustomProfileStyle,
  opts?: { hasCustomizedCard?: boolean; hasPublishedLink?: boolean; shortSlug?: string | null }
): Promise<{ ok: boolean; conflict?: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Not connected.' };

  // Strip large avatar data URL from style_json so profile rows stay compact
  const compactStyle: Partial<CustomProfileStyle> = {
    handle: style.handle,
    shortSlug: style.shortSlug,
    instagramHandle: style.instagramHandle,
    tagline: style.tagline,
    discipline: style.discipline,
    cardTheme: style.cardTheme,
    pinnedBadges: style.pinnedBadges.slice(0, 3),
    cityOverride: style.cityOverride,
    crewOverride: style.crewOverride,
    divisionOverride: style.divisionOverride,
    fullNameOverride: style.fullNameOverride,
  };

  const payload: Record<string, unknown> = {
    instagram_handle: style.instagramHandle || '',
    tagline: style.tagline || '',
    discipline: style.discipline || '',
    card_theme: style.cardTheme || 'obsidian',
    pinned_badges: style.pinnedBadges.slice(0, 3),
    style_json: compactStyle,
  };

  if (opts?.shortSlug !== undefined) {
    payload.short_slug = opts.shortSlug ? slugifyShortSlug(opts.shortSlug) : null;
  }
  if (opts?.hasCustomizedCard !== undefined) {
    payload.has_customized_card = opts.hasCustomizedCard;
  }
  if (opts?.hasPublishedLink !== undefined) {
    payload.has_published_link = opts.hasPublishedLink;
  }

  const { error } = await supabase.from('profiles').update(payload).eq('id', userId);
  if (error) {
    if (error.code === '23505') {
      return { ok: false, conflict: true, error: 'That short link is already taken.' };
    }
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

export async function syncEngagementToSupabase(
  userId: string,
  state: EngagementState,
  summary: { totalXp: number; levelName: string; earnedBadges: BadgeId[] }
): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase
    .from('profiles')
    .update({
      xp: Math.max(0, Math.floor(summary.totalXp)),
      level_name: summary.levelName,
      earned_badges: summary.earnedBadges,
      current_streak: Math.max(0, Math.floor(state.currentStreak)),
      longest_streak: Math.max(0, Math.floor(state.longestStreak)),
      last_check_in_date: state.lastCheckInDate || null,
      check_in_history: state.checkInHistory.slice(-60),
      bonus_xp: Math.max(0, Math.floor(state.bonusXp)),
      has_published_link: state.hasPublishedLink,
      has_customized_card: state.hasCustomizedCard,
    })
    .eq('id', userId);
  return !error;
}

function mapGoalRow(row: Record<string, unknown>): FitnessGoal {
  const categoryRaw = String(row.category || 'custom');
  const validCategories: GoalCategory[] = ['distance', 'sessions', 'race_time', 'strength', 'custom'];
  const category: GoalCategory = validCategories.includes(categoryRaw as GoalCategory)
    ? (categoryRaw as GoalCategory)
    : 'custom';
  const rawLogs = Array.isArray(row.logs) ? row.logs : [];
  const logs: GoalLogEntry[] = rawLogs
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => ({
      id: String(item.id || `log-${Math.random().toString(36).slice(2)}`),
      date: String(item.date || '').slice(0, 10),
      delta: Number(item.delta) || 0,
      note: String(item.note || ''),
    }));
  const current = Number(row.current ?? row.current_value ?? 0);
  const target = Number(row.target ?? row.target_value ?? 1);
  const quickStep = Number(row.quick_step ?? row.quickStep ?? 1);
  return {
    id: String(row.id),
    title: String(row.title || 'Fitness Goal'),
    category,
    current: Number.isFinite(current) ? current : 0,
    target: Number.isFinite(target) && target > 0 ? target : 1,
    unit: String(row.unit || 'units'),
    deadline: String(row.deadline || '').slice(0, 10),
    quickStep: Number.isFinite(quickStep) && quickStep > 0 ? quickStep : 1,
    logs,
    createdAt: String(row.created_at || '').slice(0, 10) || todayIsoDate(),
  };
}

export async function fetchGoalsFromSupabase(userId: string): Promise<FitnessGoal[] | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('fitness_goals')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error || !Array.isArray(data)) return null;
  return data.map((row) => mapGoalRow(row as Record<string, unknown>));
}

export async function upsertGoalToSupabase(
  userId: string,
  goal: FitnessGoal
): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase.from('fitness_goals').upsert({
    id: goal.id,
    user_id: userId,
    title: goal.title,
    category: goal.category,
    current: goal.current,
    target: goal.target,
    unit: goal.unit,
    deadline: goal.deadline || null,
    quick_step: goal.quickStep,
    logs: goal.logs.slice(0, 20),
  });
  return !error;
}

export async function deleteGoalFromSupabase(userId: string, goalId: string): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase
    .from('fitness_goals')
    .delete()
    .eq('id', goalId)
    .eq('user_id', userId);
  return !error;
}

export async function fetchPublicProfileBySlugFromSupabase(
  slug: string
): Promise<SharedProfilePayload | null> {
  if (!supabase) return null;
  const clean = slugifyShortSlug(slug);
  if (!clean) return null;
  try {
    const { data, error } = await supabase.rpc('get_hype_profile_by_slug', { p_slug: clean });
    if (error || !data) return null;
    const raw = (Array.isArray(data) ? data[0] : data) as Record<string, unknown> | undefined;
    if (!raw || !raw.full_name) return null;
    const races = Array.isArray(raw.verified_races) ? raw.verified_races : [];
    return {
      full_name: String(raw.full_name),
      avatar_url: typeof raw.avatar_url === 'string' ? raw.avatar_url : undefined,
      city: typeof raw.city === 'string' ? raw.city : undefined,
      crew: typeof raw.crew === 'string' ? raw.crew : undefined,
      division: typeof raw.division === 'string' ? raw.division : undefined,
      handle: typeof raw.handle === 'string' ? raw.handle : `@${clean}`,
      shortSlug: typeof raw.short_slug === 'string' ? raw.short_slug : clean,
      instagramHandle:
        typeof raw.instagram_handle === 'string' ? raw.instagram_handle : undefined,
      tagline: typeof raw.tagline === 'string' ? raw.tagline : undefined,
      discipline: typeof raw.discipline === 'string' ? raw.discipline : undefined,
      cardTheme: VALID_THEMES.includes(raw.card_theme as CardThemeId)
        ? (raw.card_theme as CardThemeId)
        : undefined,
      pinnedBadges: Array.isArray(raw.pinned_badges) ? (raw.pinned_badges as BadgeId[]) : undefined,
      earnedBadges: Array.isArray(raw.earned_badges) ? (raw.earned_badges as BadgeId[]) : undefined,
      xp: typeof raw.xp === 'number' ? raw.xp : undefined,
      levelName: typeof raw.level_name === 'string' ? raw.level_name : undefined,
      streak: typeof raw.current_streak === 'number' ? raw.current_streak : undefined,
      verified_races: races as SharedProfilePayload['verified_races'],
    };
  } catch {
    return null;
  }
}

export async function checkSlugAvailabilityInSupabase(
  slug: string,
  currentUserSlug?: string
): Promise<{ valid: boolean; available: boolean; ownedByYou?: boolean; reason?: string } | null> {
  if (!supabase) return null;
  const clean = slugifyShortSlug(slug);
  if (!clean || clean.length < 3) {
    return { valid: false, available: false, reason: 'Min 3 chars' };
  }
  if (currentUserSlug && slugifyShortSlug(currentUserSlug) === clean) {
    return { valid: true, available: true, ownedByYou: true };
  }
  try {
    const { data, error } = await supabase.rpc('check_hype_slug_available', { p_slug: clean });
    if (error || data === null || data === undefined) return null;
    if (typeof data === 'boolean') {
      return { valid: true, available: data, ownedByYou: false };
    }
    if (typeof data === 'object') {
      const obj = data as { available?: boolean; valid?: boolean; reason?: string };
      return {
        valid: obj.valid !== false,
        available: Boolean(obj.available),
        reason: obj.reason,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export async function fetchLeaderboardFromSupabase(): Promise<LeaderboardEntry[] | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase.rpc('get_hype_xp_leaderboard');
    if (error || !Array.isArray(data)) return null;
    return data
      .filter((row): row is Record<string, unknown> => Boolean(row && typeof row === 'object'))
      .map((row) => ({
        slug: String(row.short_slug || row.slug || ''),
        name: String(row.full_name || row.name || 'HYPE Athlete'),
        crew: String(row.crew || 'Independent'),
        time: String(row.best_time || row.time || '--:--:--'),
        xp: Number(row.xp) || 0,
        streak: Number(row.current_streak ?? row.streak) || 0,
      }))
      .filter((row) => row.name.length > 0);
  } catch {
    return null;
  }
}
