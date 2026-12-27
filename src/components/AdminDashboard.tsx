import { useState } from 'react';
import { Check, RefreshCw, X } from 'lucide-react';
import type { AthleteAccount } from '../types';
import { BADGE_MAP, formatDisplayDate } from '../lib/badges';

interface AdminDashboardProps {
  accounts: AthleteAccount[];
  loading: boolean;
  onRefresh: () => Promise<void>;
  onReviewRace: (raceId: string, status: 'verified' | 'rejected') => Promise<void>;
  onSignOut: () => void;
}

export function AdminDashboard({
  accounts,
  loading,
  onRefresh,
  onReviewRace,
  onSignOut,
}: AdminDashboardProps) {
  const [selectedAthlete, setSelectedAthlete] = useState<AthleteAccount | null>(null);
  const [busyRaceId, setBusyRaceId] = useState<string | null>(null);

  const athletes = accounts.filter((a) => a.role === 'athlete');
  const admins = accounts.filter((a) => a.role === 'admin');
  const allRaces = accounts
    .flatMap((account) => account.races.map((race) => ({ account, race })))
    .sort((a, b) => String(b.race.date).localeCompare(String(a.race.date)));
  const pendingCount = allRaces.filter((item) => item.race.status === 'pending').length;

  async function handleReview(raceId: string, status: 'verified' | 'rejected') {
    setBusyRaceId(raceId);
    try {
      await onReviewRace(raceId, status);
    } finally {
      setBusyRaceId(null);
    }
  }

  return (
    <div className="min-h-screen bg-[#000000] text-[#FFFFFF]">
      <header className="border-b border-[#242424] bg-[#000000] pt-safe">
        <div className="mx-auto flex h-14 max-w-[1360px] items-center justify-between gap-3 px-4 sm:h-16 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[2px] bg-[#FFE100] font-display text-lg font-black leading-none text-[#000000]">
              H
            </span>
            <span className="truncate font-display text-xl font-black tracking-wide sm:text-2xl">
              HYPE Admin
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              aria-label="Refresh data"
              className="inline-flex min-h-[38px] items-center gap-2 rounded-[2px] border border-[#262626] bg-[#161B22] px-3 py-2 text-xs font-semibold text-white hover:border-[#49576E] sm:px-3.5 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh Data</span>
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="min-h-[38px] rounded-[2px] border border-[#242424] px-3 py-2 text-xs font-medium text-[#A3A3A3] hover:text-white sm:px-3.5 cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1360px] space-y-6 sm:space-y-8 px-4 py-6 pb-safe sm:px-6 sm:py-8">
        <div>
          <p className="text-xs font-medium text-[#FFE100]">Operations Console</p>
          <h1 className="mt-1 break-words font-display text-[clamp(1.5rem,5.5vw,2.5rem)] font-black uppercase leading-[1.02]">
            Race review & athlete directory
          </h1>
        </div>

        {/* 4 KPI Strip */}
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-sm border border-[#242424] bg-[#242424] md:grid-cols-4">
          <div className="flex min-w-0 flex-col justify-between bg-[#0B0B0B] p-4 sm:p-5">
            <div className="text-xs text-[#A3A3A3]">Total Profiles</div>
            <div className="mt-2 font-display text-[26px] leading-none font-extrabold tabular-nums sm:text-[30px]">
              {accounts.length}
            </div>
          </div>
          <div className="flex min-w-0 flex-col justify-between bg-[#0B0B0B] p-4 sm:p-5">
            <div className="text-xs text-[#A3A3A3]">Athletes</div>
            <div className="mt-2 font-display text-[26px] leading-none font-extrabold tabular-nums sm:text-[30px]">
              {athletes.length}
            </div>
          </div>
          <div className="flex min-w-0 flex-col justify-between bg-[#0B0B0B] p-4 sm:p-5">
            <div className="text-xs text-[#A3A3A3]">Admins</div>
            <div className="mt-2 font-display text-[26px] leading-none font-extrabold tabular-nums sm:text-[30px]">
              {admins.length}
            </div>
          </div>
          <div className="flex min-w-0 flex-col justify-between bg-[#0B0B0B] p-4 sm:p-5">
            <div className="text-xs text-[#A3A3A3]">Pending Review</div>
            <div className="mt-2 font-display text-[26px] leading-none font-extrabold tabular-nums text-[#FFE100] sm:text-[30px]">
              {pendingCount}
            </div>
          </div>
        </div>

        {/* Race Submissions Table + Mobile Card Stack */}
        <section>
          <h2 className="font-display text-xl sm:text-2xl font-extrabold uppercase">Race submissions</h2>
          <div className="mt-3 space-y-2.5 md:hidden">
            {allRaces.length === 0 ? (
              <div className="rounded-sm border border-[#242424] bg-[#0B0B0B] p-6 text-center text-xs text-[#A3A3A3]">
                No race submissions logged yet.
              </div>
            ) : (
              allRaces.map(({ account, race }) => (
                <div
                  key={race.id}
                  className="rounded-sm border border-[#242424] bg-[#0B0B0B] p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-white">{race.race}</div>
                      <div className="mt-0.5 text-xs text-[#A3A3A3]">
                        {account.fullName} · {race.city} · {race.division}
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="font-mono-tabular text-sm font-bold text-white">{race.time}</div>
                      <div
                        className={`mt-0.5 font-mono-tabular text-[10px] font-semibold uppercase ${
                          race.status === 'verified'
                            ? 'text-emerald-400'
                            : race.status === 'pending'
                            ? 'text-amber-300'
                            : 'text-red-400'
                        }`}
                      >
                        {race.status}
                      </div>
                    </div>
                  </div>
                  {race.status === 'pending' && (
                    <div className="grid grid-cols-2 gap-2 border-t border-[#1F1F1F] pt-3">
                      <button
                        type="button"
                        disabled={busyRaceId === race.id}
                        onClick={() => handleReview(race.id, 'verified')}
                        className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-[2px] bg-[#22C55E] px-3 py-1.5 text-xs font-semibold text-[#06130B] hover:bg-[#1EB054] cursor-pointer"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Verify
                      </button>
                      <button
                        type="button"
                        disabled={busyRaceId === race.id}
                        onClick={() => handleReview(race.id, 'rejected')}
                        className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-[2px] border border-[#343E4F] px-3 py-1.5 text-xs font-medium text-[#A3A3A3] hover:text-red-300 cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
          <div className="mt-3 hidden overflow-x-auto rounded-sm border border-[#242424] bg-[#0B0B0B] md:block">
            <table className="w-full min-w-[760px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#242424] text-[#A3A3A3]">
                  <th className="px-4 py-3 font-medium">Athlete</th>
                  <th className="px-4 py-3 font-medium">Race</th>
                  <th className="px-4 py-3 font-medium">City</th>
                  <th className="px-4 py-3 font-medium">Division</th>
                  <th className="px-4 py-3 text-right font-medium">Finish</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1F1F1F]">
                {allRaces.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-[#A3A3A3]">
                      No race submissions logged yet.
                    </td>
                  </tr>
                ) : (
                  allRaces.map(({ account, race }) => (
                    <tr key={race.id} className="hover:bg-white/[0.015]">
                      <td className="px-4 py-3 font-medium text-white">{account.fullName}</td>
                      <td className="px-4 py-3 text-white">{race.race}</td>
                      <td className="px-4 py-3 text-[#A3A3A3]">{race.city}</td>
                      <td className="px-4 py-3 text-[#A3A3A3]">{race.division}</td>
                      <td className="px-4 py-3 text-right font-mono-tabular font-semibold text-white">
                        {race.time}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`font-mono-tabular font-semibold uppercase ${
                            race.status === 'verified'
                              ? 'text-emerald-400'
                              : race.status === 'pending'
                              ? 'text-amber-300'
                              : 'text-red-400'
                          }`}
                        >
                          {race.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {race.status === 'pending' ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              disabled={busyRaceId === race.id}
                              onClick={() => handleReview(race.id, 'verified')}
                              className="inline-flex items-center gap-1 rounded bg-[#22C55E] px-2.5 py-1 text-[11px] font-semibold text-[#06130B] hover:bg-[#1EB054] cursor-pointer"
                            >
                              <Check className="h-3 w-3" />
                              Verify
                            </button>
                            <button
                              type="button"
                              disabled={busyRaceId === race.id}
                              onClick={() => handleReview(race.id, 'rejected')}
                              className="inline-flex items-center gap-1 rounded border border-[#343E4F] px-2.5 py-1 text-[11px] font-medium text-[#A3A3A3] hover:text-red-300 cursor-pointer"
                            >
                              <X className="h-3 w-3" />
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span className="text-[#6B7686]">Reviewed</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Registered Athletes Directory */}
        <section>
          <h2 className="font-display text-xl sm:text-2xl font-extrabold uppercase">Registered profiles</h2>
          <div className="mt-3 space-y-2.5 md:hidden">
            {accounts.map((acc) => (
              <div
                key={acc.id}
                className="rounded-sm border border-[#242424] bg-[#0B0B0B] p-4 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-white">{acc.fullName}</div>
                    <div className="truncate font-mono-tabular text-[11px] text-[#A3A3A3]">
                      {acc.email}
                    </div>
                  </div>
                  <span className="shrink-0 font-mono-tabular text-[10px] font-bold uppercase text-[#FFE100]">
                    {acc.role}
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1F1F1F] pt-2.5 text-xs text-[#A3A3A3]">
                  <span>
                    {acc.races.length} races · {acc.earnedBadges.length} badges
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedAthlete(acc)}
                    className="min-h-[34px] font-semibold text-[#FFE100] hover:underline cursor-pointer"
                  >
                    Inspect
                  </button>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-3 hidden overflow-x-auto rounded-sm border border-[#242424] bg-[#0B0B0B] md:block">
            <table className="w-full min-w-[760px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#242424] text-[#A3A3A3]">
                  <th className="px-4 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 font-medium">Email</th>
                  <th className="px-4 py-3 font-medium">Role</th>
                  <th className="px-4 py-3 font-medium">City · Crew</th>
                  <th className="px-4 py-3 text-right font-medium">Races</th>
                  <th className="px-4 py-3 text-right font-medium">Badges</th>
                  <th className="px-4 py-3 text-right font-medium">Joined</th>
                  <th className="px-4 py-3 text-right font-medium">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1F1F1F]">
                {accounts.map((acc) => (
                  <tr key={acc.id} className="hover:bg-white/[0.015]">
                    <td className="px-4 py-3 font-medium text-white">{acc.fullName}</td>
                    <td className="px-4 py-3 font-mono-tabular text-[#A3A3A3]">{acc.email}</td>
                    <td className="px-4 py-3 font-mono-tabular uppercase text-[#FFE100]">
                      {acc.role}
                    </td>
                    <td className="px-4 py-3 text-[#A3A3A3]">
                      {[acc.city, acc.crew].filter(Boolean).join(' · ') || '—'}
                    </td>
                    <td className="px-4 py-3 text-right font-mono-tabular text-white">
                      {acc.races.length}
                    </td>
                    <td className="px-4 py-3 text-right font-mono-tabular text-white">
                      {acc.earnedBadges.length}
                    </td>
                    <td className="px-4 py-3 text-right font-mono-tabular text-[#A3A3A3]">
                      {formatDisplayDate(acc.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedAthlete(acc)}
                        className="font-semibold text-[#FFE100] hover:underline cursor-pointer"
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {selectedAthlete && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedAthlete(null);
          }}
        >
          <div className="max-h-[90svh] w-full max-w-md overflow-y-auto rounded-t-md border border-[#262626] bg-[#0B0B0B] p-5 pb-safe sm:rounded-sm sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#FFE100] uppercase">
                  {selectedAthlete.role} profile
                </p>
                <h3 className="mt-1 break-words font-display text-2xl font-extrabold uppercase leading-tight sm:text-3xl">
                  {selectedAthlete.fullName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAthlete(null)}
                aria-label="Close profile details"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[2px] text-[#A3A3A3] hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-2 font-mono-tabular text-xs text-[#A3A3A3]">{selectedAthlete.email}</p>
            <p className="mt-2 text-xs text-[#A3A3A3]">
              {[selectedAthlete.city, selectedAthlete.crew, selectedAthlete.division]
                .filter(Boolean)
                .join(' · ') || 'Profile details not set'}
            </p>
            <div className="mt-4 space-y-1.5 border-t border-[#242424] pt-4 text-xs text-[#C7D0DC]">
              <div>
                Submissions:{' '}
                <strong className="font-mono-tabular text-white">
                  {selectedAthlete.races.length}
                </strong>
              </div>
              <div>
                Verified:{' '}
                <strong className="font-mono-tabular text-emerald-400">
                  {selectedAthlete.races.filter((r) => r.status === 'verified').length}
                </strong>
              </div>
              <div>
                Badges:{' '}
                <span className="text-[#A3A3A3]">
                  {selectedAthlete.earnedBadges
                    .map((id) => BADGE_MAP[id]?.title)
                    .filter(Boolean)
                    .join(', ') || 'None earned'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
