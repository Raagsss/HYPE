import { useEffect, useState } from 'react';
import { ArrowLeft, Check, CheckCircle2, Copy, Instagram } from 'lucide-react';
import type { RaceRecord, SharedProfilePayload } from '../types';
import {
  BADGE_DEFINITIONS,
  RARITY_LABELS,
  computeEarnedBadges,
  formatDisplayDate,
  getBestVerifiedRace,
} from '../lib/badges';
import { AthleteCard } from './AthleteCard';
import { BadgeArtwork } from './BadgeArtwork';
import { formatProofLabel } from './VerifyProofModal';
import { ARENA_IMAGES } from '../lib/images';

interface SharedProfileViewProps {
  profile: SharedProfilePayload | null;
  loading: boolean;
  error?: string;
  onClaimOwn: () => void;
  onBack?: () => void;
}

export function SharedProfileView({
  profile,
  loading,
  error,
  onClaimOwn,
  onBack,
}: SharedProfileViewProps) {
  const [copiedUrl, setCopiedUrl] = useState(false);

  useEffect(() => {
    if (!profile) return;
    const prevTitle = document.title;
    document.title = `${profile.full_name} — Verified HYROX Profile · HYPE`;
    return () => {
      document.title = prevTitle;
    };
  }, [profile]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#000000] p-6 text-sm text-[#A3A3A3]">
        Loading verified HYROX profile…
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#000000] p-6 text-center">
        <div className="max-w-md rounded-sm border border-[#242424] bg-[#0B0B0B] p-8">
          <h1 className="font-display text-2xl font-black uppercase text-[#FFFFFF] sm:text-3xl">
            Profile unavailable
          </h1>
          <p className="mt-2 text-sm text-[#A3A3A3]">
            {error || 'This share link could not be found.'}
          </p>
          <button
            type="button"
            onClick={onClaimOwn}
            className="mt-6 rounded-[2px] bg-[#FFE100] px-5 py-2.5 text-xs font-bold text-[#000000] hover:bg-[#E6CA00] cursor-pointer"
          >
            Build Your Own HYPE Card
          </button>
        </div>
      </div>
    );
  }

  const races: RaceRecord[] = (profile.verified_races || []).map((r, i) => ({
    id: `shared-${i}`,
    user_id: 'shared',
    race: r.race,
    city: r.city,
    division: r.division,
    date: r.date,
    time: r.time,
    status: 'verified',
    proofType: r.proofType,
  }));

  const computedEarned = computeEarnedBadges(races);
  const earned = Array.from(new Set([...(profile.earnedBadges || []), ...computedEarned]));
  const bestRace = getBestVerifiedRace(races);
  const cleanIg = (profile.instagramHandle || '').replace(/^@/, '').trim();

  async function handleCopyCurrentUrl() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // Ignore
    }
  }

  return (
    <div className="min-h-screen bg-black text-white">
      <header className="pt-safe sticky top-0 z-30 border-b border-[#242424] bg-black/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 sm:h-16 max-w-[1160px] items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            {onBack ? (
              <button
                type="button"
                onClick={onBack}
                className="inline-flex min-h-[38px] items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#A3A3A3] hover:text-[#FFE100] cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4 shrink-0" />
                <span className="truncate">Back<span className="hidden sm:inline"> to dashboard</span></span>
              </button>
            ) : (
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[2px] bg-[#FFE100] font-display text-lg font-black text-black">
                  H
                </span>
                <span className="font-display text-xl font-black leading-none tracking-[0.12em] sm:text-2xl sm:tracking-[0.18em]">
                  HYPE
                </span>
              </div>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={handleCopyCurrentUrl}
              aria-label="Copy profile link"
              className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center gap-1.5 rounded-[2px] border border-[#303030] bg-[#0B0B0B] px-2.5 sm:px-3 py-2 text-xs font-semibold text-[#D4D4D4] hover:border-white hover:text-white cursor-pointer"
            >
              {copiedUrl ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">{copiedUrl ? 'Copied' : 'Copy Link'}</span>
            </button>
            <button
              type="button"
              onClick={onClaimOwn}
              className="min-h-[38px] rounded-[2px] bg-[#FFE100] px-3 sm:px-4 py-2 text-xs font-black uppercase tracking-[0.06em] text-black hover:bg-[#E6CA00] whitespace-nowrap cursor-pointer"
            >
              Claim Card<span className="hidden sm:inline"> Free</span>
            </button>
          </div>
        </div>
      </header>

      {/* Subtle Arena Backdrop Hero Strip */}
      <div className="relative overflow-hidden border-b border-[#242424]">
        <img
          src={ARENA_IMAGES.heroArena}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover opacity-25 grayscale"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/80 to-black" />

        <div className="relative mx-auto max-w-[1160px] px-4 py-8 sm:px-6 sm:py-14">
          <div className="grid grid-cols-1 items-center gap-7 sm:gap-8 lg:grid-cols-12">
            <div className="w-full min-w-0 lg:col-span-6">
              <AthleteCard
                fullName={profile.full_name}
                handle={profile.handle || `@${profile.full_name.toLowerCase().replace(/\s+/g, '.')}`}
                instagramHandle={cleanIg}
                tagline={profile.tagline || '8 × 1km · 8 stations. Every split earned.'}
                city={profile.city || 'Global'}
                crew={profile.crew || 'Independent'}
                division={profile.division || 'Open'}
                discipline={profile.discipline || 'HYROX Open'}
                avatarUrl={profile.avatar_url}
                themeId={profile.cardTheme || 'obsidian'}
                races={races}
                earnedBadges={earned}
                pinnedBadges={profile.pinnedBadges}
                xp={profile.xp}
                levelName={profile.levelName}
                streak={profile.streak}
              />
            </div>

            <div className="min-w-0 space-y-4 lg:col-span-6">
              <p className="font-mono-tabular text-[10px] font-bold uppercase leading-snug tracking-[0.09em] text-[#FFE100] sm:text-xs sm:tracking-[0.18em]">
                Verified Athlete Record · Official Public Pass
              </p>
              <h1 className="break-words font-display text-[clamp(1.65rem,6.5vw,3.15rem)] font-black uppercase leading-[0.98] tracking-[-0.025em] text-white sm:leading-[0.96]">
                {profile.full_name}
              </h1>
              <p className="text-sm text-[#A3A3A3]">
                {[profile.crew, profile.division, profile.city].filter(Boolean).join(' · ') ||
                  'Independent hybrid athlete'}
              </p>

              {cleanIg && (
                <div className="pt-1">
                  <a
                    href={`https://instagram.com/${encodeURIComponent(cleanIg)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-[2px] border border-[#303030] bg-black/70 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:border-[#FFE100] hover:text-[#FFE100]"
                  >
                    <Instagram className="h-3.5 w-3.5 shrink-0 text-[#FFE100]" />
                    <span className="truncate">@{cleanIg} on Instagram</span>
                  </a>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4 border-y border-white/15 py-5 sm:grid-cols-3">
                <div className="min-w-0">
                  <div className="font-mono-tabular text-[11px] uppercase tracking-wider text-[#A3A3A3]">
                    Personal Best
                  </div>
                  <div className="mt-1 font-mono-tabular text-[clamp(1.25rem,5.5vw,1.875rem)] font-bold leading-none text-white">
                    {bestRace?.time || '--:--:--'}
                  </div>
                </div>
                <div className="min-w-0">
                  <div className="font-mono-tabular text-[10px] uppercase tracking-[0.08em] text-[#A3A3A3] sm:text-[11px] sm:tracking-wider">
                    Badges Unlocked
                  </div>
                  <div className="mt-1 font-mono-tabular text-[clamp(1.25rem,5.5vw,1.875rem)] font-bold leading-none text-[#FFE100]">
                    {earned.length} / {BADGE_DEFINITIONS.length}
                  </div>
                </div>
                <div className="col-span-2 min-w-0 sm:col-span-1">
                  <div className="font-mono-tabular text-[10px] uppercase tracking-[0.08em] text-[#A3A3A3] sm:text-[11px] sm:tracking-wider">
                    HYPE XP · Streak
                  </div>
                  <div className="mt-1 font-mono-tabular text-[clamp(1.15rem,4.8vw,1.65rem)] font-bold leading-none text-white">
                    {(profile.xp || 0).toLocaleString()} XP
                    {profile.streak && profile.streak > 0 ? (
                      <span className="ml-2 text-xs font-semibold text-[#FFE100]">
                        {profile.streak}d
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>
              <p className="text-xs leading-relaxed text-[#8C8C8C]">
                Only verified finishes and public card fields appear here. Account email, pending
                submissions, and private training goals stay hidden.
              </p>
            </div>
          </div>
        </div>
      </div>

      <main className="pb-safe mx-auto max-w-[1160px] space-y-10 px-4 py-8 sm:space-y-12 sm:px-6 sm:py-10">

        {/* Badge Wall */}
        <section>
          <h2 className="font-display text-[clamp(1.4rem,5vw,1.875rem)] font-extrabold uppercase leading-tight">
            Badge wall
          </h2>
          <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
            {BADGE_DEFINITIONS.map((badge) => {
              const isEarned = earned.includes(badge.id);
              return (
                <div
                  key={badge.id}
                  className={`flex h-full flex-col rounded-sm border p-3.5 sm:p-4 ${
                    isEarned
                      ? 'border-[#262626] bg-[#0B0B0B]'
                      : 'border-[#111111] bg-[#0E1014] opacity-55'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[10px] font-mono-tabular text-[#A3A3A3] sm:text-[11px]">
                    <span>{badge.index}</span>
                    <span className={isEarned ? 'text-emerald-400' : ''}>
                      {isEarned ? 'Earned' : 'Locked'}
                    </span>
                  </div>
                  <div className="my-3 flex justify-center sm:my-4">
                    <BadgeArtwork id={badge.id} earned={isEarned} size="md" />
                  </div>
                  <div className="mt-auto">
                    <div className="font-display text-base font-bold uppercase leading-tight text-[#FFFFFF] sm:text-lg">
                      {badge.title}
                    </div>
                    <p className="mt-1 text-xs leading-snug text-[#A3A3A3]">{badge.criterion}</p>
                    <p className="mt-1 font-mono-tabular text-[10px] uppercase tracking-wider text-[#737373]">
                      {RARITY_LABELS[badge.rarity]} · +{badge.xpReward} XP
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Verified Race Log */}
        <section>
          <h2 className="font-display text-[clamp(1.4rem,5vw,1.875rem)] font-extrabold uppercase leading-tight">
            Verified record
          </h2>
          {races.length === 0 ? (
            <div className="mt-4 rounded-sm border border-[#242424] bg-[#0B0B0B] p-6 text-sm text-[#A3A3A3]">
              No verified finishes published yet.
            </div>
          ) : (
            <>
              <div className="mt-4 space-y-2.5 md:hidden">
                {races.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-sm border border-[#242424] bg-[#0B0B0B] p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-white">{r.race}</div>
                        <div className="mt-0.5 text-xs text-[#A3A3A3]">
                          {r.city} · {r.division}
                        </div>
                      </div>
                      <div className="shrink-0 text-right font-mono-tabular text-sm font-bold text-white">
                        {r.time}
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-[#1F1F1F] pt-2.5 text-xs">
                      <span className="min-w-0 font-mono-tabular text-[#A3A3A3]">
                        {formatDisplayDate(r.date)}
                        {r.proofType ? ` · ${formatProofLabel(r.proofType)}` : ''}
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap font-medium text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Verified
                      </span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-4 hidden overflow-x-auto rounded-sm border border-[#242424] bg-[#0B0B0B] md:block">
              <table className="w-full min-w-[600px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#242424] text-xs text-[#A3A3A3]">
                    <th className="px-5 py-3 font-medium">Event</th>
                    <th className="px-5 py-3 font-medium">City · Division</th>
                    <th className="px-5 py-3 font-medium">Date</th>
                    <th className="px-5 py-3 text-right font-medium">Finish Time</th>
                    <th className="px-5 py-3 text-right font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1F1F1F]">
                  {races.map((r) => (
                    <tr key={r.id}>
                      <td className="px-5 py-3.5 font-medium text-[#FFFFFF]">
                        {r.race}
                        {r.proofType && (
                          <span className="ml-2 text-xs font-normal text-[#A3A3A3]">
                            · {formatProofLabel(r.proofType)}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#A3A3A3]">
                        {r.city} · {r.division}
                      </td>
                      <td className="px-5 py-3.5 font-mono-tabular text-xs text-[#A3A3A3]">
                        {formatDisplayDate(r.date)}
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono-tabular font-semibold text-[#FFFFFF]">
                        {r.time}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Verified
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            </>
          )}
        </section>

        {/* Subtle Bottom Conversion Banner */}
        <section className="flex flex-wrap items-center justify-between gap-4 border-t border-[#242424] pt-8">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold uppercase text-[#FFFFFF]">
              Put your HYROX card in your Instagram bio.
            </h2>
            <p className="mt-1 text-xs text-[#A3A3A3]">
              Verify your medal or watch split, customize your pass, and get your shareable link in
              under a minute.
            </p>
          </div>
          <button
            type="button"
            onClick={onClaimOwn}
            className="min-h-[44px] w-full rounded-[2px] bg-[#FFE100] px-5 py-2.5 text-xs font-bold text-[#000000] hover:bg-[#E6CA00] sm:w-auto cursor-pointer"
          >
            Create Your Card
          </button>
        </section>
      </main>
    </div>
  );
}
