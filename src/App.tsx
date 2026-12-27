import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Camera,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Fingerprint,
  Flag,
  Instagram,
  LayoutDashboard,
  LogOut,
  Palette,
  Search,
  ShieldCheck,
  Target,
  X,
  XCircle,
} from 'lucide-react';
import type { User } from '@supabase/supabase-js';
import type {
  AthleteAccount,
  BadgeId,
  CardThemeId,
  CustomProfileStyle,
  DashboardTab,
  EngagementState,
  FitnessGoal,
  ProofVerificationResult,
  RaceRecord,
  SharedProfilePayload,
} from './types';
import {
  BADGE_DEFINITIONS,
  BADGE_MAP,
  RARITY_LABELS,
  SAMPLE_CREW_BOARD,
  computeEarnedBadges,
  formatDisplayDate,
  getBestVerifiedRace,
  initialsFor,
  slugifyShortSlug,
  timeInSeconds,
} from './lib/badges';
import { exportAthleteCardPng } from './lib/cardExport';
import {
  computeEngagementSummary,
  defaultEngagementState,
  loadEngagementState,
  performDailyCheckIn,
  saveEngagementState,
} from './lib/engagement';
import {
  buildShortShareUrl,
  clearGuestAccount,
  createStarterGuestAccount,
  decodeInstantCardShare,
  getOrCreateOwnerKey,
  loadGuestAccount,
  loadProofMetaMap,
  loadUserGoals,
  loadUserStyle,
  saveGuestAccount,
  saveProofMeta,
  saveUserGoals,
  saveUserStyle,
} from './lib/storage';
import { ARENA_IMAGES } from './lib/images';
import { supabase } from './lib/supabase';
import {
  deleteGoalFromSupabase,
  fetchGoalsFromSupabase,
  fetchLeaderboardFromSupabase,
  fetchPublicProfileBySlugFromSupabase,
  mapEngagementFromProfile,
  mapRaceFromSupabase,
  mapStyleFromProfile,
  syncEngagementToSupabase,
  syncProfileStyleToSupabase,
  upsertGoalToSupabase,
  type SupabaseProfileRow,
  type SupabaseRaceRow,
} from './lib/supabaseSync';
import { AdminDashboard } from './components/AdminDashboard';
import { AthleteCardFromAccount } from './components/AthleteCard';
import { AuthLanding } from './components/AuthLanding';
import { BadgeArtwork } from './components/BadgeArtwork';
import { GoalsPanel } from './components/GoalsPanel';
import { InstagramShareModal } from './components/InstagramShareModal';
import { ProfileStudio } from './components/ProfileStudio';
import { SharedProfileView } from './components/SharedProfileView';
import { StreakXpCard } from './components/StreakXpCard';
import { VerifyProofModal, formatProofLabel } from './components/VerifyProofModal';

const NAV_ITEMS: Array<{ id: DashboardTab; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'goals', label: 'Fitness Goals', icon: Target },
  { id: 'studio', label: 'Card Studio', icon: Palette },
  { id: 'badges', label: 'Badge Wall', icon: Award },
  { id: 'races', label: 'Race Log & Crew', icon: Flag },
];

function mergeProofMeta(userId: string, races: RaceRecord[]): RaceRecord[] {
  const metaMap = loadProofMetaMap(userId);
  return races.map((race) => {
    const meta = metaMap[race.id];
    if (!meta) return race;
    return {
      ...race,
      proofType: meta.proofType ?? race.proofType,
      proofImage: meta.proofImage ?? race.proofImage,
      proofConfidence: meta.proofConfidence ?? race.proofConfidence,
      authenticityScore: meta.authenticityScore ?? race.authenticityScore,
      proofSummary: meta.proofSummary ?? race.proofSummary,
      proofSignals: meta.proofSignals ?? race.proofSignals,
      proofChecks: meta.proofChecks ?? race.proofChecks,
      mismatchNotes: meta.mismatchNotes ?? race.mismatchNotes,
      verificationId: meta.verificationId ?? race.verificationId,
      verifiedAt: meta.verifiedAt ?? race.verifiedAt,
      proofHash: meta.proofHash ?? race.proofHash,
      verifiedByAi: meta.verifiedByAi ?? race.verifiedByAi,
      distanceKm: meta.distanceKm ?? race.distanceKm,
      // Keep verified status if AI verified locally while DB awaits admin sync
      status: race.status === 'verified' ? 'verified' : meta.statusOverride ?? race.status,
    };
  });
}

export default function App() {
  const [initializing, setInitializing] = useState(true);
  const [authCallbackError, setAuthCallbackError] = useState<string>('');
  const [account, setAccount] = useState<AthleteAccount | null>(null);
  const [adminAccounts, setAdminAccounts] = useState<AthleteAccount[]>([]);
  const [adminLoading, setAdminLoading] = useState(false);
  const [goals, setGoals] = useState<FitnessGoal[]>([]);
  const [engagementState, setEngagementState] = useState<EngagementState>(defaultEngagementState());
  const [remoteLeaders, setRemoteLeaders] = useState<
    Array<{ slug: string; name: string; crew: string; time: string; xp: number; streak: number }>
  >([]);

  // Shared profile route state
  const [sharedMode, setSharedMode] = useState(false);
  const [sharedLoading, setSharedLoading] = useState(false);
  const [sharedError, setSharedError] = useState('');
  const [sharedProfile, setSharedProfile] = useState<SharedProfilePayload | null>(null);
  const [previewingOwnShared, setPreviewingOwnShared] = useState(false);

  // Dashboard UI state
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [verifyModalOpen, setVerifyModalOpen] = useState(false);
  const [igShareModalOpen, setIgShareModalOpen] = useState(false);
  const [badgeFilter, setBadgeFilter] = useState<'all' | 'earned' | 'locked'>('all');
  const [inspectedBadgeId, setInspectedBadgeId] = useState<BadgeId | null>(null);
  const [inspectedRace, setInspectedRace] = useState<RaceRecord | null>(null);
  const [crewBoardTab, setCrewBoardTab] = useState<'overall' | 'station' | 'xp'>('overall');
  const [raceSearch, setRaceSearch] = useState('');
  const [raceStatusFilter, setRaceStatusFilter] = useState<'all' | 'verified' | 'pending'>('all');
  const [toastMessage, setToastMessage] = useState('');

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(''), 2800);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const loadAdminData = useCallback(async () => {
    if (!supabase) return;
    setAdminLoading(true);
    try {
      const [{ data: profiles, error: pErr }, { data: races, error: rErr }] = await Promise.all([
        supabase.from('profiles').select('*'),
        supabase.from('races').select('*').order('date', { ascending: false }),
      ]);
      if (pErr || rErr) throw pErr || rErr;
      const mapped: AthleteAccount[] = (profiles || []).map((p) => {
        const userRaces = (races || []).filter((r) => r.user_id === p.id) as RaceRecord[];
        return {
          id: p.id,
          email: p.email,
          fullName: p.full_name || p.email.split('@')[0],
          city: p.city || '',
          crew: p.crew || '',
          division: p.division || '',
          avatarUrl: p.avatar_url || '',
          shareToken: p.share_token || '',
          role: p.role === 'admin' ? 'admin' : 'athlete',
          createdAt: p.created_at || '',
          races: userRaces,
          earnedBadges: computeEarnedBadges(userRaces),
          style: loadUserStyle(p.id, p.full_name || '', p.division || ''),
        };
      });
      setAdminAccounts(mapped);
    } finally {
      setAdminLoading(false);
    }
  }, []);

  const loadSupabaseUser = useCallback(
    async (user: User) => {
      if (!supabase) return;
      let { data: profile, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();

      // Auto-provision profile row on first Google OAuth login if DB trigger didn't create it
      if (!profile && !error) {
        const meta = user.user_metadata || {};
        const fallbackName =
          (meta.full_name as string | undefined) ||
          (meta.name as string | undefined) ||
          (user.email ? user.email.split('@')[0] : 'HYPE Athlete');
        const fallbackAvatar =
          (meta.picture as string | undefined) ||
          (meta.avatar_url as string | undefined) ||
          '';
        const insertRes = await supabase
          .from('profiles')
          .upsert(
            {
              id: user.id,
              email: user.email || `${user.id}@hype.local`,
              full_name: fallbackName,
              avatar_url: fallbackAvatar,
            },
            { onConflict: 'id' }
          )
          .select('*')
          .maybeSingle();
        profile = insertRes.data;
        error = insertRes.error;
      }

      if (error || !profile) {
        setAuthCallbackError(error ? `Could not load profile: ${error.message}` : 'Profile missing.');
        setInitializing(false);
        return;
      }

      const profileRow = profile as SupabaseProfileRow;
      const localStyle = loadUserStyle(
        profileRow.id,
        profileRow.full_name || user.email || '',
        profileRow.division || ''
      );
      let style = mapStyleFromProfile(profileRow, localStyle);
      let hadPendingStyle = false;
      try {
        const pendingRaw = sessionStorage.getItem('hype_pending_style');
        if (pendingRaw) {
          const pending = JSON.parse(pendingRaw) as Partial<CustomProfileStyle>;
          style = { ...style, ...pending };
          hadPendingStyle = true;
          sessionStorage.removeItem('hype_pending_style');
        }
      } catch {
        // Ignore
      }
      saveUserStyle(profileRow.id, style);
      if (hadPendingStyle) {
        void syncProfileStyleToSupabase(profileRow.id, style, { hasCustomizedCard: true });
      }

      const avatarUrl =
        profileRow.avatar_url ||
        (user.user_metadata?.picture as string | undefined) ||
        (user.user_metadata?.avatar_url as string | undefined) ||
        '';

      if (profileRow.role === 'admin') {
        await loadAdminData();
        setAccount({
          id: profileRow.id,
          email: profileRow.email,
          fullName: profileRow.full_name || profileRow.email,
          city: profileRow.city || '',
          crew: profileRow.crew || '',
          division: profileRow.division || '',
          avatarUrl,
          shareToken: profileRow.share_token || '',
          role: 'admin',
          createdAt: profileRow.created_at || '',
          races: [],
          earnedBadges: [],
          style,
        });
        setInitializing(false);
        return;
      }

      const [{ data: racesData }, remoteGoals] = await Promise.all([
        supabase
          .from('races')
          .select('*')
          .eq('user_id', user.id)
          .order('date', { ascending: false }),
        fetchGoalsFromSupabase(user.id),
      ]);

      const mappedRaces = ((racesData || []) as SupabaseRaceRow[]).map(mapRaceFromSupabase);
      const hydratedRaces = mergeProofMeta(user.id, mappedRaces);
      const localGoals = loadUserGoals(user.id);
      const resolvedGoals = remoteGoals !== null ? remoteGoals : localGoals;
      if (remoteGoals !== null) {
        saveUserGoals(user.id, remoteGoals);
      }
      const localEngagement = loadEngagementState(user.id);
      const resolvedEngagement = mapEngagementFromProfile(profileRow, localEngagement);
      saveEngagementState(user.id, resolvedEngagement);

      const earned = computeEarnedBadges(hydratedRaces, {
        goals: resolvedGoals,
        engagement: resolvedEngagement,
      });
      setAccount({
        id: profileRow.id,
        email: profileRow.email,
        fullName: profileRow.full_name || profileRow.email.split('@')[0],
        city: profileRow.city || '',
        crew: profileRow.crew || '',
        division: profileRow.division || '',
        avatarUrl,
        shareToken: profileRow.share_token || '',
        role: 'athlete',
        createdAt: profileRow.created_at || '',
        races: hydratedRaces,
        earnedBadges: earned,
        style,
      });
      setGoals(resolvedGoals);
      setEngagementState(resolvedEngagement);
      setInitializing(false);
    },
    [loadAdminData]
  );

  // Initial route & session hydration
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const shareToken = params.get('share');
    const cardParam = params.get('card');
    const cbError = params.get('error');

    // Short custom URL route: /u/:slug or /@:slug
    const shortMatch = window.location.pathname.match(/^\/(?:u|@)\/([a-zA-Z0-9._-]+)\/?$/);
    const atMatch = window.location.pathname.match(/^\/@([a-zA-Z0-9._-]+)\/?$/);
    const shortSlugParam = (shortMatch?.[1] || atMatch?.[1] || '').toLowerCase();

    if (shortSlugParam && !['vite', 'fs', 'id', 'react-refresh'].includes(shortSlugParam)) {
      setSharedMode(true);
      setSharedLoading(true);
      (async () => {
        try {
          const fromCloud = await fetchPublicProfileBySlugFromSupabase(shortSlugParam);
          if (fromCloud) {
            setSharedProfile(fromCloud);
            return;
          }
          const res = await fetch(`/api/profiles/${encodeURIComponent(shortSlugParam)}`);
          if (!res.ok) throw new Error('not_found');
          const data = (await res.json()) as { profile?: SharedProfilePayload };
          if (!data.profile) throw new Error('not_found');
          setSharedProfile(data.profile);
        } catch {
          setSharedError(`No athlete profile found at /u/${shortSlugParam}.`);
        } finally {
          setSharedLoading(false);
          setInitializing(false);
        }
      })();
      return;
    }

    if (cardParam) {
      setSharedMode(true);
      const decoded = decodeInstantCardShare(cardParam);
      if (decoded) {
        setSharedProfile(decoded);
      } else {
        setSharedError('This shared card link is invalid or corrupted.');
      }
      setInitializing(false);
      return;
    }

    if (shareToken) {
      setSharedMode(true);
      setSharedLoading(true);
      if (
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
          shareToken
        )
      ) {
        setSharedError('This share link is not a valid profile token.');
        setSharedLoading(false);
        setInitializing(false);
        return;
      }
      if (!supabase) {
        setSharedError('Shared profiles are temporarily unavailable.');
        setSharedLoading(false);
        setInitializing(false);
        return;
      }
      supabase
        .rpc('get_hype_share_profile', { p_token: shareToken })
        .then(({ data, error }) => {
          if (error || !data) {
            setSharedError('This shared athlete profile could not be found.');
          } else {
            setSharedProfile(data as SharedProfilePayload);
          }
          setSharedLoading(false);
          setInitializing(false);
        });
      return;
    }

    const hashParams = new URLSearchParams(
      window.location.hash.startsWith('#') ? window.location.hash.slice(1) : ''
    );
    const effectiveCbError = cbError || hashParams.get('error');
    const effectiveCbDesc =
      params.get('error_description') || hashParams.get('error_description') || effectiveCbError;
    const hasOAuthReturnToken = Boolean(
      hashParams.get('access_token') ||
        hashParams.get('refresh_token') ||
        params.get('code')
    );

    if (effectiveCbError) {
      const readable = decodeURIComponent(String(effectiveCbDesc || effectiveCbError).replace(/\+/g, ' '));
      setAuthCallbackError(`Sign-in could not complete: ${readable}`);
      window.history.replaceState({}, '', window.location.pathname);
    }

    let unsub: (() => void) | undefined;
    if (supabase) {
      const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
        if (session?.user) {
          if (window.location.hash.includes('access_token=') || window.location.search.includes('code=')) {
            window.history.replaceState({}, '', window.location.pathname);
          }
          void loadSupabaseUser(session.user);
        } else if (event === 'SIGNED_OUT') {
          setAccount(null);
        }
      });
      unsub = () => listener.subscription.unsubscribe();

      supabase.auth.getSession().then(({ data }) => {
        if (data.session?.user) {
          if (window.location.hash.includes('access_token=') || window.location.search.includes('code=')) {
            window.history.replaceState({}, '', window.location.pathname);
          }
          void loadSupabaseUser(data.session.user);
        } else if (hasOAuthReturnToken) {
          // Wait briefly for onAuthStateChange to finish exchanging OAuth return tokens
          window.setTimeout(() => {
            setInitializing(false);
          }, 2500);
        } else {
          const guest = loadGuestAccount();
          if (guest) {
            setAccount(guest);
            setGoals(loadUserGoals(guest.id));
            setEngagementState(loadEngagementState(guest.id));
          }
          setInitializing(false);
        }
      });
    } else {
      const guest = loadGuestAccount();
      if (guest) {
        setAccount(guest);
        setGoals(loadUserGoals(guest.id));
        setEngagementState(loadEngagementState(guest.id));
      }
      setInitializing(false);
    }

    return () => {
      if (unsub) unsub();
    };
  }, [loadSupabaseUser]);

  function handleStartInstantPass(seed: {
    fullName: string;
    city: string;
    crew: string;
    division: string;
    cardTheme: CardThemeId;
    handle: string;
    tagline: string;
  }) {
    const guest = createStarterGuestAccount(seed);
    setAccount(guest);
    setGoals(loadUserGoals(guest.id));
    setEngagementState(loadEngagementState(guest.id));
    setActiveTab('overview');
    showToast('Your custom HYPE Athlete Pass is live.');
  }

  async function handleSignOut() {
    if (account?.isGuest) {
      clearGuestAccount();
      setAccount(null);
      return;
    }
    if (supabase) {
      await supabase.auth.signOut();
    }
    setAccount(null);
  }

  function handleUpdateStyle(nextStyle: CustomProfileStyle) {
    if (!account) return;
    saveUserStyle(account.id, nextStyle);
    const updated: AthleteAccount = { ...account, style: nextStyle };
    setAccount(updated);
    if (account.isGuest) {
      saveGuestAccount(updated);
    }
    const nextHasCustomized = true;
    if (!engagementState.hasCustomizedCard) {
      const nextEng = { ...engagementState, hasCustomizedCard: true };
      setEngagementState(nextEng);
      saveEngagementState(account.id, nextEng);
    }
    if (!account.isGuest) {
      void syncProfileStyleToSupabase(account.id, nextStyle, {
        hasCustomizedCard: nextHasCustomized,
      });
    }
  }

  function handleAddGoal(payload: Omit<FitnessGoal, 'id' | 'logs' | 'createdAt'>) {
    if (!account) return;
    const goalId =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `goal-${Date.now()}`;
    const newGoal: FitnessGoal = {
      ...payload,
      id: goalId,
      createdAt: new Date().toISOString().slice(0, 10),
      logs: [],
    };
    const next = [newGoal, ...goals];
    setGoals(next);
    saveUserGoals(account.id, next);
    if (!account.isGuest) {
      void upsertGoalToSupabase(account.id, newGoal);
    }
    showToast(`Added goal: ${newGoal.title}`);
  }

  function handleLogGoalProgress(goalId: string, delta: number, note: string, date?: string) {
    if (!account) return;
    const entryDate = date || new Date().toISOString().slice(0, 10);
    let changedGoal: FitnessGoal | null = null;
    let effectiveDelta = delta;
    const next = goals.map((g) => {
      if (g.id !== goalId) return g;
      const clampedCurrent = Math.max(0, Number((g.current + delta).toFixed(2)));
      effectiveDelta = Number((clampedCurrent - g.current).toFixed(2));
      if (effectiveDelta === 0) return g;
      changedGoal = {
        ...g,
        current: clampedCurrent,
        logs: [
          { id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, date: entryDate, delta: effectiveDelta, note },
          ...g.logs,
        ].slice(0, 40),
      };
      return changedGoal;
    });
    if (!changedGoal) return;
    setGoals(next);
    saveUserGoals(account.id, next);
    if (!account.isGuest) {
      void upsertGoalToSupabase(account.id, changedGoal);
    }
    showToast(
      effectiveDelta >= 0
        ? `Logged +${effectiveDelta} toward your fitness goal.`
        : `Removed ${Math.abs(effectiveDelta)} from your fitness goal.`
    );
  }

  function handleSetGoalProgress(goalId: string, nextValue: number, note: string, date?: string) {
    if (!account) return;
    const entryDate = date || new Date().toISOString().slice(0, 10);
    const cleanTarget = Math.max(0, Number(nextValue.toFixed(2)));
    let changedGoal: FitnessGoal | null = null;
    const next = goals.map((g) => {
      if (g.id !== goalId) return g;
      const delta = Number((cleanTarget - g.current).toFixed(2));
      if (delta === 0) return g;
      changedGoal = {
        ...g,
        current: cleanTarget,
        logs: [
          { id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, date: entryDate, delta, note },
          ...g.logs,
        ].slice(0, 40),
      };
      return changedGoal;
    });
    if (!changedGoal) return;
    setGoals(next);
    saveUserGoals(account.id, next);
    if (!account.isGuest) {
      void upsertGoalToSupabase(account.id, changedGoal);
    }
    showToast(`Updated progress total to ${cleanTarget}.`);
  }

  function handleRemoveGoalLog(goalId: string, logId: string) {
    if (!account) return;
    let changedGoal: FitnessGoal | null = null;
    const next = goals.map((g) => {
      if (g.id !== goalId) return g;
      const targetLog = g.logs.find((l) => l.id === logId);
      if (!targetLog) return g;
      const reverted = Math.max(0, Number((g.current - targetLog.delta).toFixed(2)));
      changedGoal = {
        ...g,
        current: reverted,
        logs: g.logs.filter((l) => l.id !== logId),
      };
      return changedGoal;
    });
    if (!changedGoal) return;
    setGoals(next);
    saveUserGoals(account.id, next);
    if (!account.isGuest) {
      void upsertGoalToSupabase(account.id, changedGoal);
    }
    showToast('Log entry removed and total adjusted.');
  }

  function handleUpdateGoal(
    goalId: string,
    updates: Partial<Omit<FitnessGoal, 'id' | 'logs' | 'createdAt'>>
  ) {
    if (!account) return;
    let changedGoal: FitnessGoal | null = null;
    const next = goals.map((g) => {
      if (g.id !== goalId) return g;
      changedGoal = { ...g, ...updates };
      return changedGoal;
    });
    if (!changedGoal) return;
    setGoals(next);
    saveUserGoals(account.id, next);
    if (!account.isGuest) {
      void upsertGoalToSupabase(account.id, changedGoal);
    }
    showToast('Fitness goal updated.');
  }

  function handleResetGoal(goalId: string) {
    if (!account) return;
    let changedGoal: FitnessGoal | null = null;
    const next = goals.map((g) => {
      if (g.id !== goalId) return g;
      changedGoal = { ...g, current: 0, logs: [] };
      return changedGoal;
    });
    if (!changedGoal) return;
    setGoals(next);
    saveUserGoals(account.id, next);
    if (!account.isGuest) {
      void upsertGoalToSupabase(account.id, changedGoal);
    }
    showToast('Goal reset to 0.');
  }

  function handleDeleteGoal(goalId: string) {
    if (!account) return;
    const next = goals.filter((g) => g.id !== goalId);
    setGoals(next);
    saveUserGoals(account.id, next);
    if (!account.isGuest) {
      void deleteGoalFromSupabase(account.id, goalId);
    }
    showToast('Fitness goal removed.');
  }

  async function handleSaveFinish(payload: {
    race: string;
    city: string;
    division: string;
    date: string;
    time: string;
    distanceKm?: number;
    proofImage?: string;
    verification?: ProofVerificationResult;
    linkedGoalId?: string;
  }) {
    if (!account) return;
    const aiVerified = payload.verification?.verdict === 'verified';
    const nextStatus = aiVerified ? 'verified' : 'pending';

    let savedRace: RaceRecord;

    if (!account.isGuest && supabase) {
      // Respect existing RLS policy: athletes insert pending rows with extended proof columns
      const baseInsert = {
        user_id: account.id,
        race: payload.race,
        city: payload.city,
        division: payload.division,
        date: payload.date,
        time: payload.time,
        status: 'pending' as const,
      };
      const extendedInsert = {
        ...baseInsert,
        distance_km: payload.distanceKm ?? null,
        proof_type: payload.verification?.proofType ?? null,
        proof_confidence: payload.verification?.confidence ?? null,
        authenticity_score: payload.verification?.authenticityScore ?? null,
        proof_summary: payload.verification?.summary ?? null,
        proof_signals: payload.verification?.visualSignals ?? null,
        proof_checks: payload.verification?.checks ?? null,
        verification_id: payload.verification?.verificationId ?? null,
        proof_hash: payload.verification?.imageSha256 ?? null,
        verified_by_ai: aiVerified,
        verified_at: payload.verification?.verifiedAt ?? null,
      };

      let { data, error } = await supabase
        .from('races')
        .insert(extendedInsert)
        .select()
        .single();

      // Fallback cleanly to base columns if the extended columns aren't migrated yet
      if (error && (error.code === '42703' || error.code === 'PGRST204')) {
        const retry = await supabase.from('races').insert(baseInsert).select().single();
        data = retry.data;
        error = retry.error;
      }

      if (error || !data) {
        throw new Error(error?.message || 'Could not save your race result.');
      }

      savedRace = {
        ...mapRaceFromSupabase(data as SupabaseRaceRow),
        status: nextStatus,
        distanceKm: payload.distanceKm,
        proofType: payload.verification?.proofType,
        proofImage: payload.proofImage,
        proofConfidence: payload.verification?.confidence,
        authenticityScore: payload.verification?.authenticityScore,
        proofSummary: payload.verification?.summary,
        proofSignals: payload.verification?.visualSignals,
        proofChecks: payload.verification?.checks,
        mismatchNotes: payload.verification?.mismatchNotes,
        verificationId: payload.verification?.verificationId,
        verifiedAt: payload.verification?.verifiedAt,
        proofHash: payload.verification?.imageSha256,
        verifiedByAi: aiVerified,
      };

      saveProofMeta(account.id, savedRace.id, {
        proofType: savedRace.proofType,
        proofImage: savedRace.proofImage,
        proofConfidence: savedRace.proofConfidence,
        authenticityScore: savedRace.authenticityScore,
        proofSummary: savedRace.proofSummary,
        proofSignals: savedRace.proofSignals,
        proofChecks: savedRace.proofChecks,
        mismatchNotes: savedRace.mismatchNotes,
        verificationId: savedRace.verificationId,
        verifiedAt: savedRace.verifiedAt,
        proofHash: savedRace.proofHash,
        verifiedByAi: aiVerified,
        distanceKm: savedRace.distanceKm,
        statusOverride: aiVerified ? 'verified' : undefined,
      });
    } else {
      savedRace = {
        id: `race-${Date.now()}`,
        user_id: account.id,
        race: payload.race,
        city: payload.city,
        division: payload.division,
        date: payload.date,
        time: payload.time,
        status: nextStatus,
        distanceKm: payload.distanceKm,
        proofType: payload.verification?.proofType,
        proofImage: payload.proofImage,
        proofConfidence: payload.verification?.confidence,
        authenticityScore: payload.verification?.authenticityScore,
        proofSummary: payload.verification?.summary,
        proofSignals: payload.verification?.visualSignals,
        proofChecks: payload.verification?.checks,
        mismatchNotes: payload.verification?.mismatchNotes,
        verificationId: payload.verification?.verificationId,
        verifiedAt: payload.verification?.verifiedAt,
        proofHash: payload.verification?.imageSha256,
        verifiedByAi: aiVerified,
      };
    }

    const updatedRaces = [savedRace, ...account.races];
    const updatedBadges = computeEarnedBadges(updatedRaces);
    const updatedAccount: AthleteAccount = {
      ...account,
      races: updatedRaces,
      earnedBadges: updatedBadges,
    };
    setAccount(updatedAccount);
    if (account.isGuest) {
      saveGuestAccount(updatedAccount);
    }

    // Automatically credit linked fitness goal if chosen
    if (payload.linkedGoalId) {
      const targetGoal = goals.find((g) => g.id === payload.linkedGoalId);
      if (targetGoal) {
        const increment =
          targetGoal.category === 'distance' && payload.distanceKm && payload.distanceKm > 0
            ? payload.distanceKm
            : targetGoal.quickStep;
        handleLogGoalProgress(
          targetGoal.id,
          increment,
          `${payload.race} (${aiVerified ? 'AI verified' : 'submitted'})`
        );
      }
    }

    showToast(
      aiVerified
        ? 'Verified finish saved — stats and badge wall updated.'
        : 'Finish submitted to the review queue.'
    );
  }

  async function handleAdminReview(raceId: string, status: 'verified' | 'rejected') {
    if (!supabase) return;
    const { error } = await supabase
      .from('races')
      .update({ status })
      .eq('id', raceId)
      .eq('status', 'pending');
    if (error) {
      showToast(`Update failed: ${error.message}`);
      return;
    }
    await loadAdminData();
    showToast(status === 'verified' ? 'Race result verified.' : 'Race result rejected.');
  }

  // Dynamic earned badges including streaks, completed goals, proofs & published short link
  const liveEarnedBadges = useMemo(() => {
    if (!account) return [] as BadgeId[];
    return computeEarnedBadges(account.races, { goals, engagement: engagementState });
  }, [account, goals, engagementState]);

  const effectiveAccount = useMemo(() => {
    if (!account) return null;
    return { ...account, earnedBadges: liveEarnedBadges };
  }, [account, liveEarnedBadges]);

  const engagementSummary = useMemo(() => {
    return computeEngagementSummary(
      account?.races || [],
      goals,
      liveEarnedBadges,
      engagementState
    );
  }, [account?.races, goals, liveEarnedBadges, engagementState]);

  const activeShortSlug = useMemo(() => {
    if (!account) return 'athlete';
    return (
      slugifyShortSlug(
        account.style.shortSlug || account.style.handle || account.fullName
      ) || 'athlete'
    );
  }, [account]);

  // Clean, short custom Instagram-ready URL: https://<host>/u/<slug>
  const shareUrl = useMemo(() => {
    if (!account) return '';
    return buildShortShareUrl(activeShortSlug);
  }, [account, activeShortSlug]);

  const publishProfileToServer = useCallback(
    async (
      slugToSave: string,
      targetAccount: AthleteAccount,
      targetEng: EngagementState,
      targetSummary: ReturnType<typeof computeEngagementSummary>,
      targetBadges: BadgeId[]
    ): Promise<{ ok: boolean; error?: string; shortUrl?: string; slug?: string }> => {
      try {
        const ownerKey = getOrCreateOwnerKey(targetAccount.id);
        const res = await fetch('/api/profiles/publish', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            slug: slugToSave,
            ownerKey,
            profile: {
              full_name: targetAccount.style.fullNameOverride || targetAccount.fullName,
              avatar_url: targetAccount.style.customAvatarDataUrl || targetAccount.avatarUrl,
              city: targetAccount.style.cityOverride || targetAccount.city,
              crew: targetAccount.style.crewOverride || targetAccount.crew,
              division: targetAccount.style.divisionOverride || targetAccount.division,
              instagramHandle: targetAccount.style.instagramHandle,
              tagline: targetAccount.style.tagline,
              discipline: targetAccount.style.discipline,
              cardTheme: targetAccount.style.cardTheme,
              pinnedBadges: targetAccount.style.pinnedBadges,
              earnedBadges: targetBadges,
              xp: targetSummary.totalXp,
              levelName: targetSummary.tier.name,
              streak: targetSummary.currentStreak,
              verified_races: targetAccount.races
                .filter((r) => r.status === 'verified')
                .map((r) => ({
                  race: r.race,
                  city: r.city,
                  division: r.division,
                  date: r.date,
                  time: r.time,
                  status: r.status,
                  proofType: r.proofType,
                })),
            },
          }),
        });
        const data = (await res.json()) as {
          slug?: string;
          shortPath?: string;
          error?: string;
        };
        if (!res.ok || !data.slug) {
          return { ok: false, error: data.error || 'Could not publish link.' };
        }
        return {
          ok: true,
          slug: data.slug,
          shortUrl: `${window.location.origin}${data.shortPath || `/u/${data.slug}`}`,
        };
      } catch {
        return { ok: false, error: 'Network error while saving short link.' };
      }
    },
    []
  );

  async function handleClaimSlug(rawSlug: string) {
    if (!effectiveAccount) return { ok: false, error: 'Sign in first.' };
    const cleaned = slugifyShortSlug(rawSlug);
    if (!cleaned || cleaned.length < 3) {
      return { ok: false, error: 'Use at least 3 letters or numbers.' };
    }
    const nextEng: EngagementState = { ...engagementState, hasPublishedLink: true };
    const nextBadges = computeEarnedBadges(effectiveAccount.races, {
      goals,
      engagement: nextEng,
    });
    const nextSummary = computeEngagementSummary(
      effectiveAccount.races,
      goals,
      nextBadges,
      nextEng
    );
    const nextStyleDraft: CustomProfileStyle = {
      ...effectiveAccount.style,
      shortSlug: cleaned,
      handle: `@${cleaned}`,
    };

    // For signed-in athletes, claim the unique short_slug in Supabase first
    if (!effectiveAccount.isGuest) {
      const dbRes = await syncProfileStyleToSupabase(effectiveAccount.id, nextStyleDraft, {
        shortSlug: cleaned,
        hasPublishedLink: true,
      });
      if (!dbRes.ok && dbRes.conflict) {
        return { ok: false, error: dbRes.error || 'That short link is already taken.' };
      }
      if (dbRes.ok) {
        void syncEngagementToSupabase(effectiveAccount.id, nextEng, {
          totalXp: nextSummary.totalXp,
          levelName: nextSummary.tier.name,
          earnedBadges: nextBadges,
        });
      }
    }

    const result = await publishProfileToServer(
      cleaned,
      { ...effectiveAccount, style: nextStyleDraft },
      nextEng,
      nextSummary,
      nextBadges
    );
    if (!result.ok && effectiveAccount.isGuest) {
      return result;
    }

    const finalSlug = result.slug || cleaned;
    const nextStyle: CustomProfileStyle = {
      ...effectiveAccount.style,
      shortSlug: finalSlug,
      handle: `@${finalSlug}`,
    };
    saveUserStyle(effectiveAccount.id, nextStyle);
    const updatedAcc: AthleteAccount = {
      ...effectiveAccount,
      style: nextStyle,
      earnedBadges: nextBadges,
    };
    setAccount(updatedAcc);
    if (effectiveAccount.isGuest) saveGuestAccount(updatedAcc);
    setEngagementState(nextEng);
    saveEngagementState(effectiveAccount.id, nextEng);
    return {
      ok: true,
      slug: finalSlug,
      shortUrl: result.shortUrl || buildShortShareUrl(finalSlug),
    };
  }

  function handleCheckIn() {
    if (!account) return;
    const { next, rewardXp, alreadyDone, milestoneHit } = performDailyCheckIn(engagementState);
    if (alreadyDone) {
      showToast('Already checked in today — come back tomorrow to keep your streak alive!');
      return;
    }
    setEngagementState(next);
    saveEngagementState(account.id, next);
    if (!account.isGuest) {
      const nextBadges = computeEarnedBadges(account.races, { goals, engagement: next });
      const nextSummary = computeEngagementSummary(account.races, goals, nextBadges, next);
      void syncEngagementToSupabase(account.id, next, {
        totalXp: nextSummary.totalXp,
        levelName: nextSummary.tier.name,
        earnedBadges: nextBadges,
      });
    }
    showToast(
      milestoneHit
        ? `${milestoneHit} +${rewardXp} XP earned (${next.currentStreak}d streak)`
        : `Daily check-in complete! +${rewardXp} XP (${next.currentStreak}d streak)`
    );
  }

  // Silently keep the athlete's short link + Supabase engagement synced whenever card, races, XP, or badges update
  useEffect(() => {
    if (!effectiveAccount || effectiveAccount.role !== 'athlete') return;
    const timer = window.setTimeout(() => {
      void publishProfileToServer(
        activeShortSlug,
        effectiveAccount,
        engagementState,
        engagementSummary,
        liveEarnedBadges
      );
      if (!effectiveAccount.isGuest) {
        void syncEngagementToSupabase(effectiveAccount.id, engagementState, {
          totalXp: engagementSummary.totalXp,
          levelName: engagementSummary.tier.name,
          earnedBadges: liveEarnedBadges,
        });
      }
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [
    effectiveAccount,
    activeShortSlug,
    engagementState,
    engagementSummary,
    liveEarnedBadges,
    publishProfileToServer,
  ]);

  // Fetch published community leaders for the XP board (Supabase RPC merged with Express fallback)
  useEffect(() => {
    if (!account) return;
    let cancelled = false;
    (async () => {
      const [cloudRows, localData] = await Promise.all([
        fetchLeaderboardFromSupabase(),
        fetch('/api/leaderboard')
          .then((res) => (res.ok ? res.json() : { entries: [] }))
          .catch(() => ({ entries: [] as typeof remoteLeaders })),
      ]);
      if (cancelled) return;
      const merged = new Map<string, (typeof remoteLeaders)[number]>();
      const localRows = Array.isArray(localData.entries) ? localData.entries : [];
      [...localRows, ...(cloudRows || [])].forEach((entry) => {
        const key = (entry.slug || entry.name).toLowerCase();
        const prev = merged.get(key);
        if (!prev || entry.xp >= prev.xp) {
          merged.set(key, entry);
        }
      });
      setRemoteLeaders(Array.from(merged.values()));
    })();
    return () => {
      cancelled = true;
    };
  }, [account, activeTab]);

  // 14-day training consistency activity array
  const activity14Days = useMemo(() => {
    const days: Array<{ date: string; label: string; count: number }> = [];
    const today = new Date();
    const raceDates = new Map<string, number>();
    (account?.races || []).forEach((r) => {
      const d = r.date?.slice(0, 10);
      if (d) raceDates.set(d, (raceDates.get(d) || 0) + 2);
    });
    goals.forEach((g) => {
      g.logs.forEach((l) => {
        const d = l.date?.slice(0, 10);
        if (d) raceDates.set(d, (raceDates.get(d) || 0) + 1);
      });
    });

    for (let offset = 13; offset >= 0; offset -= 1) {
      const dt = new Date(today.getTime() - offset * 86400_000);
      const iso = dt.toISOString().slice(0, 10);
      const label = dt.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 2);
      days.push({ date: iso, label, count: raceDates.get(iso) || 0 });
    }
    return days;
  }, [account?.races, goals]);

  // Dynamic crew leaderboard injecting the athlete's real PB + live XP & streak
  const crewRows = useMemo(() => {
    const best = effectiveAccount ? getBestVerifiedRace(effectiveAccount.races) : null;
    const base = SAMPLE_CREW_BOARD.map((row) => ({ ...row }));
    const remoteRows = remoteLeaders
      .filter((r) => r.slug !== activeShortSlug)
      .map((r) => ({
        rank: '00',
        initials: initialsFor(r.name),
        name: r.name,
        crew: r.crew,
        time: r.time || '--:--:--',
        stationTime: '—',
        xp: r.xp,
        streak: r.streak,
        change: 'LIVE',
        direction: 'up' as const,
        isCurrentUser: false,
      }));
    const pool = [...base, ...remoteRows];
    if (effectiveAccount) {
      const displayName = effectiveAccount.style.fullNameOverride || effectiveAccount.fullName;
      const inserted = {
        rank: '00',
        initials: initialsFor(displayName),
        name: displayName,
        crew: effectiveAccount.style.crewOverride || effectiveAccount.crew || 'Independent',
        time: best?.time || '--:--:--',
        stationTime: '03:54',
        xp: engagementSummary.totalXp,
        streak: engagementSummary.currentStreak,
        change: engagementSummary.currentStreak > 0 ? `${engagementSummary.currentStreak}d` : '+1',
        direction: 'up' as const,
        isCurrentUser: true,
      };
      pool.push(inserted);
    }
    const sorted = pool.sort((a, b) => {
      if (crewBoardTab === 'xp') return b.xp - a.xp;
      return timeInSeconds(a.time) - timeInSeconds(b.time);
    });
    return sorted.map((row, i) => ({
      ...row,
      rank: String(i + 1).padStart(2, '0'),
    }));
  }, [effectiveAccount, remoteLeaders, activeShortSlug, crewBoardTab, engagementSummary]);

  // Public shared profile view (external link or in-app preview)
  if (sharedMode || (previewingOwnShared && effectiveAccount)) {
    const activePayload: SharedProfilePayload | null = previewingOwnShared && effectiveAccount
      ? {
          full_name: effectiveAccount.style.fullNameOverride || effectiveAccount.fullName,
          avatar_url: effectiveAccount.style.customAvatarDataUrl || effectiveAccount.avatarUrl,
          city: effectiveAccount.style.cityOverride || effectiveAccount.city,
          crew: effectiveAccount.style.crewOverride || effectiveAccount.crew,
          division: effectiveAccount.style.divisionOverride || effectiveAccount.division,
          handle: `@${activeShortSlug}`,
          shortSlug: activeShortSlug,
          instagramHandle: effectiveAccount.style.instagramHandle,
          tagline: effectiveAccount.style.tagline,
          discipline: effectiveAccount.style.discipline,
          cardTheme: effectiveAccount.style.cardTheme,
          pinnedBadges: effectiveAccount.style.pinnedBadges,
          earnedBadges: liveEarnedBadges,
          xp: engagementSummary.totalXp,
          levelName: engagementSummary.tier.name,
          streak: engagementSummary.currentStreak,
          verified_races: effectiveAccount.races
            .filter((r) => r.status === 'verified')
            .map((r) => ({
              race: r.race,
              city: r.city,
              division: r.division,
              date: r.date,
              time: r.time,
              status: r.status,
              proofType: r.proofType,
            })),
        }
      : sharedProfile;

    return (
      <SharedProfileView
        profile={activePayload}
        loading={sharedLoading}
        error={sharedError}
        onBack={previewingOwnShared ? () => setPreviewingOwnShared(false) : undefined}
        onClaimOwn={() => {
          setPreviewingOwnShared(false);
          setSharedMode(false);
          window.history.replaceState({}, '', '/');
        }}
      />
    );
  }

  if (initializing) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#000000] text-sm text-[#A3A3A3]">
        Loading HYPE…
      </div>
    );
  }

  if (!account) {
    return (
      <AuthLanding
        initialError={authCallbackError}
        onStartInstantPass={handleStartInstantPass}
      />
    );
  }

  if (account.role === 'admin') {
    return (
      <>
        <AdminDashboard
          accounts={adminAccounts}
          loading={adminLoading}
          onRefresh={loadAdminData}
          onReviewRace={handleAdminReview}
          onSignOut={handleSignOut}
        />
        {toastMessage && (
          <div className="fixed bottom-6 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-[2px] border border-[#FFE100]/40 bg-[#111111] px-4 py-2.5 text-center text-xs font-semibold text-[#FFFFFF] shadow-xl sm:w-auto">
            {toastMessage}
          </div>
        )}
      </>
    );
  }

  // Athlete Dashboard Metrics
  const displayName = account.style.fullNameOverride || account.fullName;
  const displayCity = account.style.cityOverride || account.city || 'Global';
  const displayDivision = account.style.divisionOverride || account.division || 'Open';
  const verifiedRaces = account.races.filter((r) => r.status === 'verified');
  const pendingRaces = account.races.filter((r) => r.status === 'pending');
  const bestRace = getBestVerifiedRace(account.races);
  const citiesCount = new Set(
    verifiedRaces.map((r) => String(r.city || '').trim().toLowerCase()).filter(Boolean)
  ).size;
  const goalCompletionPct =
    goals.length > 0
      ? Math.round(
          goals.reduce(
            (sum, g) => sum + Math.min(100, (g.current / Math.max(1, g.target)) * 100),
            0
          ) / goals.length
        )
      : 0;

  const nextMilestonePct = Math.round((liveEarnedBadges.length / BADGE_DEFINITIONS.length) * 100);

  const filteredRaces = account.races.filter((r) => {
    if (raceStatusFilter !== 'all' && r.status !== raceStatusFilter) return false;
    if (!raceSearch.trim()) return true;
    const q = raceSearch.toLowerCase();
    return (
      r.race.toLowerCase().includes(q) ||
      r.city.toLowerCase().includes(q) ||
      r.division.toLowerCase().includes(q)
    );
  });

  const filteredBadges = BADGE_DEFINITIONS.filter((b) => {
    const earned = liveEarnedBadges.includes(b.id);
    if (badgeFilter === 'earned') return earned;
    if (badgeFilter === 'locked') return !earned;
    return true;
  });

  const activeNavTitle = NAV_ITEMS.find((n) => n.id === activeTab)?.label || 'Overview';

  async function copyShareUrl() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast('Shareable athlete profile link copied.');
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = shareUrl;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        showToast('Shareable athlete profile link copied.');
      } catch {
        showToast('Open Share on IG to copy your profile link.');
      } finally {
        document.body.removeChild(textarea);
      }
    }
  }

  return (
    <div className="min-h-screen bg-[#000000] text-[#FFFFFF] lg:flex">
      {/* Persistent Sticky Desktop Sidebar (252px) */}
      <aside className="hidden lg:flex lg:sticky lg:top-0 lg:h-screen lg:w-[252px] lg:shrink-0 lg:flex-col lg:border-r lg:border-[#242424] lg:bg-[#080808]">
        <div className="flex h-16 items-center gap-2.5 border-b border-[#242424] px-6">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded bg-[#FFE100] font-display text-lg font-black text-[#000000] leading-none">
            H
          </span>
          <span className="font-display text-2xl font-black tracking-wide leading-none text-[#FFFFFF]">
            HYPE
          </span>
          <span className="ml-auto font-mono-tabular text-[10px] tracking-widest uppercase text-[#666E7A]">
            8×1KM
          </span>
        </div>

        <nav className="flex-1 space-y-1 p-4" aria-label="Workspace navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex w-full items-center gap-3 rounded-[2px] px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#161616] text-[#FFFFFF]'
                    : 'text-[#A3A3A3] hover:bg-[#111111] hover:text-[#FFFFFF]'
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? 'text-[#FFE100]' : 'text-[#68707D]'}`} />
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Bottom Athlete Identity Summary */}
        <div className="border-t border-[#242424] p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#262626] bg-[#161920] font-display text-sm font-bold text-[#FFFFFF]">
              {account.style.customAvatarDataUrl || account.avatarUrl ? (
                <img
                  src={account.style.customAvatarDataUrl || account.avatarUrl}
                  alt={displayName}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                initialsFor(displayName)
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-semibold text-[#FFFFFF]">{displayName}</div>
              <div className="truncate font-mono-tabular text-[11px] text-[#A3A3A3]">
                {account.style.instagramHandle || account.style.handle}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-[2px] border border-[#242424] py-2 text-xs font-medium text-[#A3A3A3] transition-colors hover:border-[#262626] hover:text-[#FFFFFF] cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            {account.isGuest ? 'Switch / Register Account' : 'Sign Out'}
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Clean Contextual Top Bar (non-sticky on mobile to keep sticky chrome < 10%) */}
        <header className="relative z-30 border-b border-[#242424] bg-[#000000]/95 backdrop-blur-md pt-safe sm:sticky sm:top-0">
          <div className="flex h-14 items-center justify-between gap-2.5 px-4 sm:h-16 sm:gap-4 sm:px-8">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[2px] bg-[#FFE100] font-display text-lg font-black leading-none text-[#000000] lg:hidden">
                H
              </span>
              <div className="truncate text-sm text-[#A3A3A3]">
                <span className="hidden sm:inline">HYPE</span>
                <span className="hidden sm:inline mx-2 text-[#3B424E]">/</span>
                <span className="font-semibold text-[#FFFFFF]">{activeNavTitle}</span>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
              <button
                type="button"
                onClick={() => setIgShareModalOpen(true)}
                aria-label="Share link on Instagram"
                className="inline-flex min-h-[38px] min-w-[38px] shrink-0 items-center justify-center gap-1.5 rounded-[2px] border border-[#262626] bg-[#111111] px-2.5 py-2 text-xs font-medium text-[#E4E6E8] transition-colors hover:border-[#FFE100]/60 hover:text-[#FFFFFF] whitespace-nowrap sm:px-3.5 cursor-pointer"
              >
                <Instagram className="h-3.5 w-3.5 text-[#FFE100]" />
                <span className="hidden sm:inline">Share on IG</span>
                <span className="hidden min-[420px]:inline sm:hidden">IG Link</span>
              </button>
              <button
                type="button"
                onClick={() => setVerifyModalOpen(true)}
                className="inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-[2px] bg-[#FFE100] px-3 py-2 text-xs font-bold text-[#000000] transition-colors hover:bg-[#E6CA00] whitespace-nowrap sm:gap-2 sm:px-4 cursor-pointer"
              >
                <Camera className="h-3.5 w-3.5" />
                <span className="hidden min-[380px]:inline">Verify</span>
                <span className="hidden sm:inline">Workout</span>
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                aria-label={account.isGuest ? 'Switch or register account' : 'Sign out'}
                title={account.isGuest ? 'Switch / Register Account' : 'Sign Out'}
                className="inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[2px] border border-[#242424] text-[#A3A3A3] transition-colors hover:border-[#FFE100]/50 hover:text-white lg:hidden cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="mx-auto w-full max-w-[1280px] 2xl:max-w-[1440px] flex-1 px-4 pt-5 pb-24 sm:px-8 sm:pt-8 lg:pb-10">
          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <div className="space-y-8">
              {/* Cinematic Arena Hero Banner */}
              <div className="relative overflow-hidden rounded-sm border border-[#242424] bg-black">
                <img
                  src={ARENA_IMAGES.heroArena}
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 h-full w-full object-cover object-center opacity-40"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-black via-black/80 to-black/35" />
                <div className="relative flex flex-col gap-5 p-5 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-6 sm:p-8">
                  <div className="min-w-0">
                    <p className="font-mono-tabular text-[10px] font-bold uppercase leading-snug tracking-[0.08em] text-[#FFE100] sm:text-xs sm:tracking-[0.16em]">
                      {displayCity} · {displayDivision}
                      {account.isGuest ? ' · Instant Athlete Pass' : ''}
                    </p>
                    <h1 className="mt-1.5 break-words font-display text-[clamp(1.5rem,6.5vw,3rem)] font-black uppercase leading-[1.02] tracking-[-0.025em] text-white sm:leading-[0.98]">
                      Welcome back, {displayName.split(/\s+/)[0]}.
                    </h1>
                    <p className="mt-2 max-w-xl text-xs leading-relaxed text-[#CCCCCC] sm:text-sm">
                      {pendingRaces.length > 0
                        ? `${pendingRaces.length} finish awaiting manual review · `
                        : ''}
                      Every medal, watch split, and badge verified for your public profile.
                    </p>
                  </div>
                  <div className="shrink-0 border-t border-white/10 pt-3 text-left sm:border-t-0 sm:pt-0 sm:text-right">
                    <div className="font-mono-tabular text-[10px] font-bold uppercase tracking-[0.1em] text-[#A3A3A3] sm:tracking-[0.16em]">
                      Verified PB
                    </div>
                    <div className="mt-0.5 font-mono-tabular text-[clamp(1.45rem,6vw,2.25rem)] font-bold leading-none text-white">
                      {bestRace?.time || '--:--:--'}
                    </div>
                  </div>
                </div>
              </div>

              {/* 4-Column Full-Width KPI Strip */}
              <section
                aria-label="Key athlete metrics"
                className="grid grid-cols-2 gap-px overflow-hidden rounded-sm border border-[#242424] bg-[#242424] md:grid-cols-4"
              >
                <div className="flex min-w-0 flex-col justify-between bg-[#0B0B0B] p-4 sm:p-5">
                  <div className="text-xs text-[#A3A3A3]">Verified Finishes</div>
                  <div className="mt-2 font-display text-[26px] leading-none font-extrabold tabular-nums text-white sm:text-[30px]">
                    {String(verifiedRaces.length).padStart(2, '0')}
                  </div>
                  <div className="mt-1.5 font-mono-tabular text-[11px] text-[#737373]">
                    {citiesCount} {citiesCount === 1 ? 'host city' : 'host cities'}
                  </div>
                </div>

                <div className="flex min-w-0 flex-col justify-between bg-[#0B0B0B] p-4 sm:p-5">
                  <div className="text-xs text-[#A3A3A3]">Personal Best</div>
                  <div className="mt-2 font-mono-tabular text-[clamp(1.15rem,5vw,1.75rem)] leading-none font-bold text-white">
                    {bestRace?.time || '--:--:--'}
                  </div>
                  <div className="mt-1.5 truncate text-[11px] text-[#737373]">
                    {bestRace ? bestRace.race : 'Verify first finish'}
                  </div>
                </div>

                <div className="flex min-w-0 flex-col justify-between bg-[#0B0B0B] p-4 sm:p-5">
                  <div className="text-xs text-[#A3A3A3]">Badges Earned</div>
                  <div className="mt-2 font-display text-[26px] leading-none font-extrabold tabular-nums text-[#FFE100] sm:text-[30px]">
                    {liveEarnedBadges.length}
                    <span className="text-lg font-bold text-[#737373] sm:text-xl">
                      {' '}
                      / {BADGE_DEFINITIONS.length}
                    </span>
                  </div>
                  <div className="mt-1.5 font-mono-tabular text-[11px] text-[#737373]">
                    {nextMilestonePct}% wall complete
                  </div>
                </div>

                <div className="flex min-w-0 flex-col justify-between bg-[#0B0B0B] p-4 sm:p-5">
                  <div className="text-xs text-[#A3A3A3]">Fitness Goals</div>
                  <div className="mt-2 font-display text-[26px] leading-none font-extrabold tabular-nums text-emerald-400 sm:text-[30px]">
                    {goalCompletionPct}%
                  </div>
                  <div className="mt-1.5 font-mono-tabular text-[11px] text-[#737373]">
                    {goals.length} active targets
                  </div>
                </div>
              </section>

              {/* Daily Check-In Streak & HYPE XP Progress */}
              <StreakXpCard summary={engagementSummary} onCheckIn={handleCheckIn} />

              {/* Balanced 2-Column Workspace */}
              <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
                {/* Left Column (7 cols): Goals + Recent Activity + 14-day Consistency */}
                <div className="space-y-8 lg:col-span-7">
                  {/* Verification Prompt Banner with Finisher Medal Visual */}
                  <div className="relative overflow-hidden rounded-sm border border-[#242424] bg-[#0B0B0B]">
                    <img
                      src={ARENA_IMAGES.finisherMedal}
                      alt=""
                      aria-hidden="true"
                      className="absolute inset-0 h-full w-full object-cover object-right opacity-30"
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-black via-black/85 to-black/45" />
                    <div className="relative flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 font-mono-tabular text-[11px] font-bold uppercase tracking-wider text-[#FFE100] sm:text-xs">
                          <ShieldCheck className="h-4 w-4 shrink-0" />
                          <span>AI Medal & Workout Verification</span>
                        </div>
                        <h2 className="mt-1.5 font-display text-xl font-black uppercase leading-tight text-white sm:text-2xl">
                          Got a finisher medal or watch summary?
                        </h2>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#CCCCCC]">
                          Upload a photo to verify your workout time, unlock badges, and credit your
                          fitness goals automatically.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setVerifyModalOpen(true)}
                        className="min-h-[42px] w-full shrink-0 rounded-[2px] bg-[#FFE100] px-4 py-2.5 text-xs font-black uppercase tracking-wider text-black transition-colors hover:bg-[#E6CA00] whitespace-nowrap sm:w-auto cursor-pointer"
                      >
                        Verify Proof Photo
                      </button>
                    </div>
                  </div>

                  {/* Active Fitness Goals Compact Panel */}
                  <GoalsPanel
                    goals={goals}
                    compact
                    onAddGoal={handleAddGoal}
                    onLogProgress={handleLogGoalProgress}
                    onSetProgress={handleSetGoalProgress}
                    onRemoveLog={handleRemoveGoalLog}
                    onUpdateGoal={handleUpdateGoal}
                    onResetGoal={handleResetGoal}
                    onDeleteGoal={handleDeleteGoal}
                    onViewAll={() => setActiveTab('goals')}
                  />

                  {/* 14-Day Training Consistency Bar */}
                  <section className="rounded-sm border border-[#242424] bg-[#0B0B0B] p-4 sm:p-5">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                      <div className="min-w-0">
                        <h3 className="font-display text-[clamp(1.05rem,4.5vw,1.5rem)] font-extrabold uppercase leading-tight text-[#FFFFFF]">
                          14-day training pulse
                        </h3>
                        <p className="mt-0.5 text-xs text-[#A3A3A3]">
                          Logged sessions & verified finishes across the past two weeks
                        </p>
                      </div>
                      <span className="shrink-0 whitespace-nowrap font-mono-tabular text-xs text-[#A3A3A3]">
                        {activity14Days.filter((d) => d.count > 0).length} / 14 active days
                      </span>
                    </div>
                    <div className="mt-5 grid grid-cols-7 gap-x-1.5 gap-y-3 sm:grid-cols-[repeat(14,minmax(0,1fr))]">
                      {activity14Days.map((day) => {
                        const heightPct =
                          day.count === 0 ? 14 : Math.min(100, 32 + day.count * 24);
                        return (
                          <div
                            key={day.date}
                            className="flex flex-col items-center gap-1.5"
                            title={`${formatDisplayDate(day.date)}: ${day.count} activity units`}
                          >
                            <div className="flex h-12 w-full items-end rounded-[2px] bg-[#121212]/60 sm:h-16">
                              <div
                                className={`w-full rounded-[2px] transition-all ${
                                  day.count > 0 ? 'bg-[#FFE100]' : 'bg-[#262626]'
                                }`}
                                style={{ height: `${heightPct}%` }}
                              />
                            </div>
                            <span className="font-mono-tabular text-[10px] leading-none text-[#727A87]">
                              {day.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                </div>

                {/* Right Column (5 cols): Custom Athlete Card + Quick Actions + Crew Standing */}
                <div className="space-y-6 lg:col-span-5">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                      <h2 className="min-w-0 font-display text-[clamp(1.05rem,4.5vw,1.5rem)] font-extrabold uppercase leading-tight text-[#FFFFFF]">
                        Your HYPE card
                      </h2>
                      <button
                        type="button"
                        onClick={() => setActiveTab('studio')}
                        className="shrink-0 whitespace-nowrap text-xs font-semibold text-[#FFE100] hover:underline cursor-pointer"
                      >
                        Customize card
                      </button>
                    </div>

                    <AthleteCardFromAccount
                      account={effectiveAccount || account}
                      compact
                      xp={engagementSummary.totalXp}
                      levelName={engagementSummary.tier.name}
                      streak={engagementSummary.currentStreak}
                    />

                    <button
                      type="button"
                      onClick={() => setIgShareModalOpen(true)}
                      className="flex w-full items-center justify-center gap-2 rounded-[2px] bg-[#FFE100] px-4 py-2.5 text-xs font-bold text-[#000000] transition-colors hover:bg-[#E6CA00] cursor-pointer"
                    >
                      <Instagram className="h-3.5 w-3.5" />
                      Share Link to Instagram Profile & Story
                    </button>

                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={async () => {
                          await exportAthleteCardPng(account, 'story');
                          showToast('Downloaded 9:16 Instagram Story card PNG.');
                        }}
                        className="inline-flex items-center justify-center gap-1.5 rounded-[2px] border border-[#262626] bg-[#111111] px-3 py-2 text-xs font-semibold text-[#FFFFFF] hover:border-[#3E4554] cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Story PNG
                      </button>
                      <button
                        type="button"
                        onClick={copyShareUrl}
                        className="inline-flex items-center justify-center gap-1.5 rounded-[2px] border border-[#262626] bg-[#0B0B0B] px-3 py-2 text-xs font-semibold text-[#C8CFD8] hover:border-[#3E4554] hover:text-[#FFFFFF] cursor-pointer"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        Copy Link
                      </button>
                    </div>
                  </div>

                  {/* Crew Standings Card */}
                  <section className="overflow-hidden rounded-sm border border-[#242424] bg-[#0B0B0B]">
                    <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1.5 border-b border-[#242424] px-4 py-4 sm:px-5">
                      <div className="min-w-0">
                        <h3 className="font-display text-[clamp(1.05rem,4.5vw,1.5rem)] font-extrabold uppercase leading-tight text-[#FFFFFF]">
                          Crew standings
                        </h3>
                        <p className="mt-0.5 break-words text-xs text-[#A3A3A3]">
                          {account.style.crewOverride || account.crew || 'Community benchmark'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('races')}
                        className="shrink-0 whitespace-nowrap pt-0.5 text-xs font-semibold text-[#FFE100] hover:underline cursor-pointer"
                      >
                        Full board
                      </button>
                    </div>
                    <table className="w-full border-collapse text-left text-xs">
                      <tbody className="divide-y divide-[#1F1F1F]">
                        {crewRows.slice(0, 4).map((row) => (
                          <tr
                            key={`${row.rank}-${row.name}`}
                            className={row.isCurrentUser ? 'bg-[#FFE100]/10' : ''}
                          >
                            <td className="w-10 whitespace-nowrap px-4 py-3 font-mono-tabular font-semibold text-[#A3A3A3] sm:w-12 sm:px-5">
                              {row.rank}
                            </td>
                            <td className="px-2 py-3 font-medium text-[#FFFFFF]">
                              <span className="break-words">{row.name}</span>
                              {row.isCurrentUser && (
                                <span className="ml-1.5 inline-block whitespace-nowrap font-mono-tabular text-[10px] font-semibold text-[#FFE100]">
                                  YOU
                                </span>
                              )}
                            </td>
                            <td className="whitespace-nowrap px-4 py-3 text-right font-mono-tabular font-semibold text-[#FFFFFF] sm:px-5">
                              {row.time}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </section>
                </div>
              </div>
            </div>
          )}

          {/* GOALS TAB */}
          {activeTab === 'goals' && (
            <div className="space-y-8">
              <GoalsPanel
                goals={goals}
                onAddGoal={handleAddGoal}
                onLogProgress={handleLogGoalProgress}
                onSetProgress={handleSetGoalProgress}
                onRemoveLog={handleRemoveGoalLog}
                onUpdateGoal={handleUpdateGoal}
                onResetGoal={handleResetGoal}
                onDeleteGoal={handleDeleteGoal}
              />

              <section className="rounded-sm border border-[#242424] bg-[#0B0B0B] p-4 sm:p-6">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <div className="min-w-0">
                    <h3 className="font-display text-[clamp(1.05rem,4.5vw,1.5rem)] font-extrabold uppercase leading-tight text-[#FFFFFF]">
                      14-day training consistency
                    </h3>
                    <p className="mt-0.5 text-xs text-[#A3A3A3]">
                      Every logged goal update and verified workout contributes to your streak.
                    </p>
                  </div>
                  <span className="shrink-0 whitespace-nowrap font-mono-tabular text-xs text-[#FFFFFF]">
                    {activity14Days.filter((d) => d.count > 0).length} active days
                  </span>
                </div>
                <div className="mt-6 grid grid-cols-7 gap-x-2 gap-y-3 sm:grid-cols-[repeat(14,minmax(0,1fr))]">
                  {activity14Days.map((day) => {
                    const heightPct =
                      day.count === 0 ? 12 : Math.min(100, 30 + day.count * 24);
                    return (
                      <div
                        key={day.date}
                        className="flex flex-col items-center gap-1.5 sm:gap-2"
                        title={`${formatDisplayDate(day.date)}: ${day.count} entries`}
                      >
                        <div className="flex h-16 w-full items-end rounded-[2px] bg-[#121212]/60 sm:h-24">
                          <div
                            className={`w-full rounded-[2px] ${
                              day.count > 0 ? 'bg-[#FFE100]' : 'bg-[#262626]'
                            }`}
                            style={{ height: `${heightPct}%` }}
                          />
                        </div>
                        <span className="font-mono-tabular text-[10px] leading-none text-[#727A87] sm:text-[11px]">
                          {day.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          )}

          {/* CARD STUDIO TAB */}
          {activeTab === 'studio' && (
            <div className="space-y-6">
              <div>
                <h1 className="break-words font-display text-[clamp(1.5rem,5.5vw,2.5rem)] font-black uppercase leading-[1.02] tracking-tight text-[#FFFFFF]">
                  Custom athlete card studio
                </h1>
                <p className="mt-1.5 text-xs sm:text-sm text-[#A3A3A3]">
                  Style your HYROX athlete pass, link your Instagram handle, and share directly to
                  your IG bio or Story.
                </p>
              </div>
              <ProfileStudio
                account={effectiveAccount || account}
                shareUrl={shareUrl}
                engagement={engagementSummary}
                onClaimSlug={handleClaimSlug}
                onUpdateStyle={handleUpdateStyle}
                onToast={showToast}
                onPreviewShared={() => setPreviewingOwnShared(true)}
                onOpenInstagramShare={() => setIgShareModalOpen(true)}
              />
            </div>
          )}

          {/* BADGE WALL TAB */}
          {activeTab === 'badges' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h1 className="break-words font-display text-[clamp(1.5rem,5.5vw,2.5rem)] font-black uppercase leading-[1.02] tracking-tight">
                    Badge wall
                  </h1>
                  <p className="mt-1.5 text-xs sm:text-sm text-[#A3A3A3]">
                    <span className="font-mono-tabular text-white">
                      {liveEarnedBadges.length}
                    </span>{' '}
                    of {BADGE_DEFINITIONS.length} earned · +{engagementSummary.badgeXp} XP from
                    badges. Click any badge to inspect or pin.
                  </p>
                </div>

                <div className="grid w-full grid-cols-3 items-center gap-1 rounded-[2px] border border-[#242424] bg-[#080808] p-1 sm:flex sm:w-auto">
                  {(['all', 'earned', 'locked'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setBadgeFilter(f)}
                      className={`min-h-[36px] rounded-[2px] px-1.5 py-1.5 text-[11px] font-medium capitalize transition-colors whitespace-nowrap sm:px-3.5 sm:text-xs cursor-pointer ${
                        badgeFilter === f
                          ? 'bg-[#1D2430] text-white'
                          : 'text-[#A3A3A3] hover:text-white'
                      }`}
                    >
                      {f === 'all'
                        ? `All ${BADGE_DEFINITIONS.length}`
                        : f === 'earned'
                        ? `Earned ${liveEarnedBadges.length}`
                        : `Locked ${BADGE_DEFINITIONS.length - liveEarnedBadges.length}`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
                {filteredBadges.map((badge) => {
                  const isEarned = liveEarnedBadges.includes(badge.id);
                  const isPinned = account.style.pinnedBadges.includes(badge.id);
                  return (
                    <button
                      key={badge.id}
                      type="button"
                      onClick={() => setInspectedBadgeId(badge.id)}
                      className={`group flex h-full flex-col rounded-sm border p-3.5 text-left transition-all hover:-translate-y-0.5 sm:p-4 cursor-pointer ${
                        isEarned
                          ? 'border-[#262626] bg-[#0B0B0B] hover:border-[#FFE100]/70'
                          : 'border-[#1F1F1F] bg-[#080808] hover:border-[#2E3440]'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-2 text-[10px] font-mono-tabular sm:text-[11px]">
                        <span className="text-[#7D899B]">{badge.index}</span>
                        <span className={isEarned ? 'text-emerald-400' : 'text-[#6B7686]'}>
                          {isPinned ? 'Pinned' : isEarned ? 'Earned' : 'Locked'}
                        </span>
                      </div>

                      <div className="my-3.5 flex w-full justify-center transition-transform group-hover:scale-105 sm:my-5">
                        <BadgeArtwork id={badge.id} earned={isEarned} size="md" />
                      </div>

                      <div className="mt-auto w-full">
                        <div className="font-display text-base font-bold uppercase leading-tight text-white sm:text-lg xl:text-xl">
                          {badge.title}
                        </div>
                        <p className="mt-1 text-xs leading-snug text-[#A3A3A3]">{badge.criterion}</p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono-tabular text-[10px] uppercase tracking-wider">
                          <span
                            className={
                              badge.rarity === 'legend'
                                ? 'text-[#FFE100]'
                                : badge.rarity === 'epic'
                                ? 'text-amber-400'
                                : badge.rarity === 'rare'
                                ? 'text-sky-400'
                                : 'text-[#737373]'
                            }
                          >
                            {RARITY_LABELS[badge.rarity]}
                          </span>
                          <span className="text-[#666666]">+{badge.xpReward} XP</span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* RACE LOG & CREW TAB */}
          {activeTab === 'races' && (
            <div className="space-y-8">
              {/* Race Log Section */}
              <section className="space-y-4">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <h1 className="break-words font-display text-[clamp(1.5rem,5.5vw,2.5rem)] font-black uppercase leading-[1.02] tracking-tight">
                      Race & workout log
                    </h1>
                    <p className="mt-1.5 text-xs sm:text-sm text-[#A3A3A3]">
                      Verified medal proofs, watch summaries, and official race records.
                    </p>
                  </div>

                  <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
                    <div className="relative w-full sm:w-auto">
                      <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7686]" />
                      <input
                        type="search"
                        value={raceSearch}
                        onChange={(e) => setRaceSearch(e.target.value)}
                        placeholder="Search race or city…"
                        className="min-h-[40px] w-full rounded-[2px] border border-[#262626] bg-[#0B0B0B] py-2 pr-3 pl-8 text-base text-[#FFFFFF] placeholder-[#666E7A] focus:border-[#FFE100] sm:w-56 sm:text-xs"
                      />
                    </div>

                    <div className="grid grid-cols-3 items-center gap-1 rounded-[2px] border border-[#242424] bg-[#080808] p-1 sm:flex">
                      {(['all', 'verified', 'pending'] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setRaceStatusFilter(st)}
                          className={`min-h-[34px] rounded-[2px] px-2 py-1.5 text-[11px] font-medium capitalize whitespace-nowrap sm:px-3 sm:text-xs cursor-pointer ${
                            raceStatusFilter === st
                              ? 'bg-[#1D2430] text-[#FFFFFF]'
                              : 'text-[#A3A3A3] hover:text-[#FFFFFF]'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {filteredRaces.length === 0 ? (
                  <div className="rounded-sm border border-[#242424] bg-[#0B0B0B] p-10 text-center">
                    <p className="text-sm font-semibold text-[#FFFFFF]">No finishes match this filter</p>
                    <p className="mt-1 text-xs text-[#A3A3A3]">
                      Verify a finisher medal photo or workout screenshot to add your first record.
                    </p>
                    <button
                      type="button"
                      onClick={() => setVerifyModalOpen(true)}
                      className="mt-4 rounded-[2px] bg-[#FFE100] px-4 py-2 text-xs font-bold text-[#000000] hover:bg-[#E6CA00] cursor-pointer"
                    >
                      Verify First Workout
                    </button>
                  </div>
                ) : (
                  <>
                    {/* Mobile Card Stack View */}
                    <div className="divide-y divide-[#242424] overflow-hidden rounded-sm border border-[#242424] bg-[#0B0B0B] md:hidden">
                      {filteredRaces.map((r) => (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => setInspectedRace(r)}
                          className="w-full p-4 text-left transition-colors hover:bg-white/[0.02] active:bg-white/[0.04] cursor-pointer"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0 flex-1">
                              <div className="truncate text-sm font-semibold text-white">
                                {r.race}
                              </div>
                              <div className="mt-0.5 text-xs text-[#A3A3A3]">
                                {r.city} · {r.division}
                              </div>
                            </div>
                            <div className="shrink-0 text-right">
                              <div className="font-mono-tabular text-sm font-bold text-white">
                                {r.time}
                              </div>
                              <div className="mt-0.5 font-mono-tabular text-[10px] text-[#737373]">
                                {formatDisplayDate(r.date)}
                              </div>
                            </div>
                          </div>
                          <div className="mt-2.5 flex items-center justify-between gap-2 text-xs">
                            <span className="truncate text-[#8E9AA9]">
                              {formatProofLabel(r.proofType)}
                              {r.proofConfidence ? ` · ${r.proofConfidence}% match` : ''}
                            </span>
                            {r.status === 'verified' ? (
                              <span className="inline-flex items-center gap-1 font-medium text-emerald-400 shrink-0">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Verified
                              </span>
                            ) : r.status === 'pending' ? (
                              <span className="inline-flex items-center gap-1 font-medium text-amber-300 shrink-0">
                                <Clock className="h-3.5 w-3.5" />
                                Pending
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 font-medium text-red-400 shrink-0">
                                <XCircle className="h-3.5 w-3.5" />
                                Rejected
                              </span>
                            )}
                          </div>
                        </button>
                      ))}
                    </div>

                    {/* Desktop Table View */}
                    <div className="hidden md:block overflow-x-auto rounded-sm border border-[#242424] bg-[#0B0B0B]">
                      <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                        <thead>
                          <tr className="border-b border-[#242424] text-xs text-[#A3A3A3]">
                            <th className="px-5 py-3 font-medium">Event / Workout</th>
                            <th className="px-5 py-3 font-medium">City · Division</th>
                            <th className="px-5 py-3 font-medium">Date</th>
                            <th className="px-5 py-3 text-right font-medium">Finish Time</th>
                            <th className="px-5 py-3 text-right font-medium">Verification</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#1F1F1F]">
                          {filteredRaces.map((r) => (
                            <tr
                              key={r.id}
                              onClick={() => setInspectedRace(r)}
                              className="transition-colors hover:bg-white/[0.02] cursor-pointer"
                            >
                              <td className="px-5 py-3.5">
                                <div className="font-semibold text-white">{r.race}</div>
                                <div className="mt-0.5 text-xs text-[#8E9AA9]">
                                  {formatProofLabel(r.proofType)}
                                  {r.proofConfidence ? ` · ${r.proofConfidence}% AI match` : ''}
                                </div>
                              </td>
                              <td className="px-5 py-3.5 text-xs text-[#A3A3A3]">
                                {r.city} · {r.division}
                              </td>
                              <td className="px-5 py-3.5 font-mono-tabular text-xs text-[#A3A3A3]">
                                {formatDisplayDate(r.date)}
                              </td>
                              <td className="px-5 py-3.5 text-right font-mono-tabular font-semibold text-white">
                                {r.time}
                              </td>
                              <td className="px-5 py-3.5 text-right">
                                {r.status === 'verified' ? (
                                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    Verified
                                  </span>
                                ) : r.status === 'pending' ? (
                                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300">
                                    <Clock className="h-3.5 w-3.5" />
                                    Pending
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-400">
                                    <XCircle className="h-3.5 w-3.5" />
                                    Rejected
                                  </span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </section>

              {/* Full Crew Leaderboard */}
              <section className="space-y-4">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <h2 className="font-display text-[clamp(1.45rem,5vw,1.875rem)] font-extrabold uppercase leading-tight">
                      Crew board
                    </h2>
                    <p className="mt-1 text-xs text-[#A3A3A3]">
                      Community benchmark standings · your verified personal best ranks automatically.
                    </p>
                  </div>
                  <div className="grid w-full grid-cols-3 items-center gap-1 rounded-[2px] border border-[#242424] bg-[#080808] p-1 sm:flex sm:w-auto">
                    <button
                      type="button"
                      onClick={() => setCrewBoardTab('overall')}
                      className={`min-h-[36px] rounded-[2px] px-2 py-1.5 text-[11px] font-medium whitespace-nowrap sm:px-3 sm:text-xs cursor-pointer ${
                        crewBoardTab === 'overall'
                          ? 'bg-[#1D2430] text-white'
                          : 'text-[#A3A3A3] hover:text-white'
                      }`}
                    >
                      Overall PB
                    </button>
                    <button
                      type="button"
                      onClick={() => setCrewBoardTab('station')}
                      className={`min-h-[36px] rounded-[2px] px-2 py-1.5 text-[11px] font-medium whitespace-nowrap sm:px-3 sm:text-xs cursor-pointer ${
                        crewBoardTab === 'station'
                          ? 'bg-[#1D2430] text-white'
                          : 'text-[#A3A3A3] hover:text-white'
                      }`}
                    >
                      Wall Balls
                    </button>
                    <button
                      type="button"
                      onClick={() => setCrewBoardTab('xp')}
                      className={`min-h-[36px] rounded-[2px] px-2 py-1.5 text-[11px] font-medium whitespace-nowrap sm:px-3 sm:text-xs cursor-pointer ${
                        crewBoardTab === 'xp'
                          ? 'bg-[#FFE100] text-black font-bold'
                          : 'text-[#A3A3A3] hover:text-white'
                      }`}
                    >
                      XP Points
                    </button>
                  </div>
                </div>

                {/* Mobile Crew Cards */}
                <div className="divide-y divide-[#1F1F1F] overflow-hidden rounded-sm border border-[#242424] bg-[#0B0B0B] md:hidden">
                  {crewRows.map((row) => (
                    <div
                      key={`${row.rank}-${row.name}`}
                      className={`flex items-center justify-between gap-3 px-4 py-3.5 ${
                        row.isCurrentUser ? 'bg-[#FFE100]/10' : ''
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-mono-tabular text-xs font-bold text-[#A3A3A3] w-5 shrink-0">
                          {row.rank}
                        </span>
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium text-white">
                            {row.name}
                            {row.isCurrentUser && (
                              <span className="ml-1.5 font-mono-tabular text-[10px] font-semibold text-[#FFE100]">
                                YOU
                              </span>
                            )}
                          </div>
                          <div className="truncate text-xs text-[#A3A3A3]">{row.crew}</div>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-mono-tabular text-sm font-semibold text-white">
                          {crewBoardTab === 'overall'
                            ? row.time
                            : crewBoardTab === 'station'
                            ? row.stationTime
                            : `${row.xp.toLocaleString()} XP`}
                        </div>
                        <div
                          className={`font-mono-tabular text-[11px] font-semibold ${
                            row.direction === 'up'
                              ? 'text-emerald-400'
                              : row.direction === 'down'
                              ? 'text-red-400'
                              : 'text-[#7D899B]'
                          }`}
                        >
                          {crewBoardTab === 'xp' ? `${row.streak}d streak` : row.change}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop Crew Table */}
                <div className="hidden md:block overflow-x-auto rounded-sm border border-[#242424] bg-[#0B0B0B]">
                  <table className="w-full min-w-[560px] border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#242424] text-xs text-[#A3A3A3]">
                        <th className="px-5 py-3 font-medium">#</th>
                        <th className="px-5 py-3 font-medium">Athlete</th>
                        <th className="px-5 py-3 font-medium">Crew</th>
                        <th className="px-5 py-3 text-right font-medium">
                          {crewBoardTab === 'overall'
                            ? 'Best Time'
                            : crewBoardTab === 'station'
                            ? 'Wall Balls'
                            : 'HYPE XP'}
                        </th>
                        <th className="px-5 py-3 text-right font-medium">
                          {crewBoardTab === 'xp' ? 'Streak' : 'Trend'}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1F1F1F]">
                      {crewRows.map((row) => (
                        <tr
                          key={`${row.rank}-${row.name}`}
                          className={row.isCurrentUser ? 'bg-[#FFE100]/10' : ''}
                        >
                          <td className="px-5 py-3.5 font-mono-tabular font-semibold text-[#A3A3A3]">
                            {row.rank}
                          </td>
                          <td className="px-5 py-3.5 font-medium text-[#FFFFFF]">
                            {row.name}
                            {row.isCurrentUser && (
                              <span className="ml-2 font-mono-tabular text-[11px] font-semibold text-[#FFE100]">
                                YOU
                              </span>
                            )}
                          </td>
                          <td className="px-5 py-3.5 text-xs text-[#A3A3A3]">{row.crew}</td>
                          <td className="px-5 py-3.5 text-right font-mono-tabular font-semibold text-white">
                            {crewBoardTab === 'overall'
                              ? row.time
                              : crewBoardTab === 'station'
                              ? row.stationTime
                              : `${row.xp.toLocaleString()} XP`}
                          </td>
                          <td
                            className={`px-5 py-3.5 text-right font-mono-tabular text-xs font-semibold ${
                              row.direction === 'up'
                                ? 'text-emerald-400'
                                : row.direction === 'down'
                                ? 'text-red-400'
                                : 'text-[#7D899B]'
                            }`}
                          >
                            {crewBoardTab === 'xp' ? `${row.streak}d` : row.change}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}
        </main>

        {/* Fixed Mobile / Tablet Bottom Tab Bar */}
        <nav
          aria-label="Mobile workspace navigation"
          className="fixed inset-x-0 bottom-0 z-30 border-t border-[#242424] bg-[#080808]/95 backdrop-blur-md pb-safe lg:hidden"
        >
          <div className="grid grid-cols-5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              const shortLabel =
                item.id === 'goals'
                  ? 'Goals'
                  : item.id === 'studio'
                  ? 'Studio'
                  : item.id === 'badges'
                  ? 'Badges'
                  : item.id === 'races'
                  ? 'Log'
                  : 'Home';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative flex min-h-[56px] flex-col items-center justify-center gap-1 text-[10px] font-semibold transition-colors cursor-pointer ${
                    active ? 'text-[#FFE100]' : 'text-[#8E8E8E] hover:text-white'
                  }`}
                >
                  {active && (
                    <span className="absolute inset-x-3 top-0 h-[2px] bg-[#FFE100]" aria-hidden="true" />
                  )}
                  <Icon className="h-[18px] w-[18px]" />
                  <span>{shortLabel}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>

      {/* Verify Proof Modal */}
      <VerifyProofModal
        open={verifyModalOpen}
        defaultCity={displayCity}
        defaultDivision={displayDivision}
        athleteName={displayName}
        existingProofHashes={account.races
          .map((r) => r.proofHash)
          .filter((h): h is string => Boolean(h))}
        goals={goals}
        onClose={() => setVerifyModalOpen(false)}
        onSaveFinish={handleSaveFinish}
      />

      {/* Badge Detail Modal */}
      {inspectedBadgeId && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setInspectedBadgeId(null);
          }}
        >
          {(() => {
            const def = BADGE_MAP[inspectedBadgeId];
            const isEarned = liveEarnedBadges.includes(inspectedBadgeId);
            const isPinned = account.style.pinnedBadges.includes(inspectedBadgeId);
            return (
              <div className="max-h-[92svh] w-full max-w-md overflow-y-auto rounded-t-md border border-[#262626] bg-[#0B0B0B] p-5 pb-safe text-center sm:rounded-sm sm:p-6">
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setInspectedBadgeId(null)}
                    aria-label="Close badge details"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-[2px] text-[#A3A3A3] hover:text-white cursor-pointer"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <div className="my-2 flex justify-center">
                  <BadgeArtwork id={inspectedBadgeId} earned={isEarned} size="lg" />
                </div>
                <p
                  className={`mt-3 font-mono-tabular text-xs font-semibold ${
                    isEarned ? 'text-emerald-400' : 'text-[#A3A3A3]'
                  }`}
                >
                  #{def.index} · {RARITY_LABELS[def.rarity]} · +{def.xpReward} XP ·{' '}
                  {isEarned ? 'Earned' : `Locked`}
                </p>
                <h2 className="mt-1 font-display text-2xl font-black uppercase leading-tight text-white sm:text-3xl">
                  {def.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#A3A3A3]">{def.description}</p>
                <div className="mt-6 flex flex-col gap-2.5">
                  {isEarned ? (
                    <button
                      type="button"
                      onClick={() => {
                        const nextPinned = isPinned
                          ? account.style.pinnedBadges.filter((b) => b !== inspectedBadgeId)
                          : [...account.style.pinnedBadges, inspectedBadgeId].slice(-3);
                        handleUpdateStyle({ ...account.style, pinnedBadges: nextPinned });
                        showToast(
                          isPinned
                            ? `Unpinned ${def.title} from your card.`
                            : `Pinned ${def.title} to your HYPE card.`
                        );
                        setInspectedBadgeId(null);
                      }}
                      className="min-h-[44px] w-full rounded-[2px] bg-[#FFE100] py-2.5 text-xs font-bold text-[#000000] hover:bg-[#E6CA00] cursor-pointer"
                    >
                      {isPinned ? 'Unpin from HYPE Card' : 'Pin to Front of HYPE Card'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setInspectedBadgeId(null);
                        setVerifyModalOpen(true);
                      }}
                      className="min-h-[44px] w-full rounded-[2px] bg-[#FFE100] py-2.5 text-xs font-bold text-[#000000] hover:bg-[#E6CA00] cursor-pointer"
                    >
                      Verify a Finish to Unlock
                    </button>
                  )}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* Race Proof Inspection Modal */}
      {inspectedRace && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setInspectedRace(null);
          }}
        >
          <div className="max-h-[94svh] w-full max-w-lg overflow-y-auto rounded-t-md border border-[#262626] bg-[#0B0B0B] p-5 pb-safe sm:max-h-[90vh] sm:rounded-sm sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#FFE100]">
                  {formatProofLabel(inspectedRace.proofType)} · {formatDisplayDate(inspectedRace.date)}
                </p>
                <h2 className="mt-1 break-words font-display text-[clamp(1.3rem,5vw,1.875rem)] font-black uppercase leading-tight text-white">
                  {inspectedRace.race}
                </h2>
                <p className="mt-1 text-xs text-[#A3A3A3]">
                  {inspectedRace.city} · {inspectedRace.division}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectedRace(null)}
                aria-label="Close proof record"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[2px] text-[#A3A3A3] hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {inspectedRace.proofImage && (
              <div className="mt-4 overflow-hidden rounded-sm border border-[#242424] bg-[#000000]">
                <img
                  src={inspectedRace.proofImage}
                  alt={`Proof for ${inspectedRace.race}`}
                  referrerPolicy="no-referrer"
                  className="max-h-60 w-full object-contain"
                />
              </div>
            )}

            <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-sm border border-[#242424] bg-[#0B0E13] p-4">
              <div>
                <div className="text-[11px] text-[#A3A3A3]">Finish Time</div>
                <div className="mt-0.5 font-mono-tabular text-base font-bold text-white">
                  {inspectedRace.time}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#A3A3A3]">Status</div>
                <div
                  className={`mt-0.5 text-sm font-semibold capitalize ${
                    inspectedRace.status === 'verified'
                      ? 'text-emerald-400'
                      : inspectedRace.status === 'pending'
                      ? 'text-amber-300'
                      : 'text-red-400'
                  }`}
                >
                  {inspectedRace.status}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#A3A3A3]">Match Score</div>
                <div className="mt-0.5 font-mono-tabular text-base font-bold text-white">
                  {inspectedRace.proofConfidence ? `${inspectedRace.proofConfidence}%` : '—'}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#A3A3A3]">Integrity</div>
                <div className="mt-0.5 font-mono-tabular text-base font-bold text-white">
                  {inspectedRace.authenticityScore ? `${inspectedRace.authenticityScore}%` : '—'}
                </div>
              </div>
            </div>

            {inspectedRace.proofSummary && (
              <p className="mt-4 text-xs leading-relaxed text-[#C7D0DC]">
                {inspectedRace.proofSummary}
              </p>
            )}

            {inspectedRace.mismatchNotes && inspectedRace.mismatchNotes.length > 0 && (
              <div className="mt-3 rounded-[2px] border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-200">
                {inspectedRace.mismatchNotes.map((n, idx) => (
                  <p key={idx}>{n}</p>
                ))}
              </div>
            )}

            {inspectedRace.proofChecks && inspectedRace.proofChecks.length > 0 && (
              <ul className="mt-3 space-y-1.5 border-t border-[#242424] pt-3">
                {inspectedRace.proofChecks.map((chk, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-xs text-[#C7D0DC]">
                    {chk.status === 'pass' ? (
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    ) : chk.status === 'warn' ? (
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
                    ) : (
                      <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-400" />
                    )}
                    <span>
                      <strong className="font-semibold text-white">{chk.label}:</strong> {chk.detail}
                    </span>
                  </li>
                ))}
              </ul>
            )}

            {inspectedRace.proofSignals && inspectedRace.proofSignals.length > 0 && (
              <ul className="mt-3 space-y-1 border-t border-[#242424] pt-3 text-xs text-[#A3A3A3]">
                {inspectedRace.proofSignals.map((sig, idx) => (
                  <li key={idx}>• {sig}</li>
                ))}
              </ul>
            )}

            {(inspectedRace.verificationId || inspectedRace.proofHash) && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#242424] pt-3 font-mono-tabular text-[11px] text-[#737373]">
                <span className="inline-flex min-w-0 items-center gap-1.5 break-all text-[#FFE100]">
                  <Fingerprint className="h-3.5 w-3.5 shrink-0" />
                  <span>{inspectedRace.verificationId || 'Verified Receipt'}</span>
                </span>
                {inspectedRace.proofHash && (
                  <span className="break-all">SHA-256 {inspectedRace.proofHash.slice(0, 14)}…</span>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Instagram Bio & Story Link Kit Modal */}
      <InstagramShareModal
        open={igShareModalOpen}
        account={effectiveAccount || account}
        shareUrl={shareUrl}
        engagement={engagementSummary}
        onClaimSlug={handleClaimSlug}
        onClose={() => setIgShareModalOpen(false)}
        onOpenPreview={() => {
          setIgShareModalOpen(false);
          setPreviewingOwnShared(true);
        }}
        onToast={showToast}
      />

      {/* Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-[2px] border border-[#FFE100]/45 bg-[#111111] px-4 py-2.5 text-center text-xs font-semibold text-[#FFFFFF] shadow-xl lg:bottom-6 lg:w-auto"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
