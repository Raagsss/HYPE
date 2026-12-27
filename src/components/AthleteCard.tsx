import { CheckCircle2, Instagram } from 'lucide-react';
import type { AthleteAccount, BadgeId, CardThemeId, RaceRecord } from '../types';
import { BADGE_DEFINITIONS, BADGE_MAP, CARD_THEMES, getBestVerifiedRace, initialsFor } from '../lib/badges';
import { ARENA_IMAGES } from '../lib/images';
import { BadgeArtwork } from './BadgeArtwork';

interface AthleteCardProps {
  fullName: string;
  handle: string;
  instagramHandle?: string;
  tagline: string;
  city: string;
  crew: string;
  division: string;
  discipline?: string;
  avatarUrl?: string;
  themeId: CardThemeId;
  races: RaceRecord[];
  earnedBadges: BadgeId[];
  pinnedBadges?: BadgeId[];
  xp?: number;
  levelName?: string;
  streak?: number;
  compact?: boolean;
}

export function AthleteCard({
  fullName,
  handle,
  instagramHandle,
  tagline,
  city,
  crew,
  division,
  discipline,
  avatarUrl,
  themeId,
  races,
  earnedBadges,
  pinnedBadges,
  xp,
  levelName,
  streak,
  compact = false,
}: AthleteCardProps) {
  const theme = CARD_THEMES[themeId] || CARD_THEMES.obsidian;
  const isLight = theme.id === 'chalk' || theme.id === 'volt';
  const showArenaTexture = theme.id === 'obsidian' || theme.id === 'cobalt';
  const verifiedRaces = races.filter((r) => r.status === 'verified');
  const bestRace = getBestVerifiedRace(races);
  const citiesCount = new Set(
    verifiedRaces.map((r) => String(r.city || '').trim().toLowerCase()).filter(Boolean)
  ).size;

  const displayBadges = (
    pinnedBadges && pinnedBadges.length > 0 ? pinnedBadges : earnedBadges.slice(0, 3)
  ).slice(0, 3);

  const safeName = fullName.trim() || 'Your Name';
  const cleanIg = (instagramHandle || '').replace(/^@/, '').trim();
  const safeHandle = handle.trim() || '@athlete';
  const metaParts = [crew.trim() || 'Independent', division.trim() || 'Open', city.trim() || 'Global'];

  // Deterministic race-bib ID derived from handle + name
  const bibSeed = Array.from(`${safeName}${safeHandle}`).reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const bibNumber = String((bibSeed % 8999) + 1000);

  return (
    <div
      className={`relative overflow-hidden rounded-sm border ${theme.bgClass} ${theme.borderClass} ${
        compact ? 'p-4 sm:p-5' : 'p-4 sm:p-6 lg:p-7'
      } transition-transform duration-200 hover:-translate-y-0.5`}
    >
      {/* Signature Top Racing Stripe */}
      <div
        className="absolute inset-x-0 top-0 h-1"
        style={{ backgroundColor: theme.id === 'volt' ? '#000000' : theme.accentColor }}
      />

      {/* Subtle Arena Backdrop on dark flagship finishes */}
      {showArenaTexture && (
        <>
          <img
            src={ARENA_IMAGES.heroArena}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-[0.18] grayscale contrast-125"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/75 via-black/80 to-black/95" />
        </>
      )}

      {/* Subtle Vertical Track Lanes */}
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage: `linear-gradient(to right, ${
            isLight ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.05)'
          } 1px, transparent 1px)`,
          backgroundSize: '25% 100%',
        }}
      />

      {/* Top row: Brand mark + Race Bib Number */}
      <div className="relative flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-b border-current/15 pb-3">
        <div className="flex items-center gap-2 shrink-0">
          <span
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[2px] font-display text-base font-black leading-none"
            style={{
              backgroundColor: theme.accentColor,
              color: theme.id === 'volt' ? '#FFE100' : theme.id === 'chalk' ? '#FFFFFF' : '#000000',
            }}
          >
            H
          </span>
          <span
            className={`font-display text-lg font-black tracking-[0.14em] leading-none ${theme.textPrimary}`}
          >
            HYPE
          </span>
        </div>
        <div className={`min-w-0 truncate font-mono-tabular text-[10px] sm:text-[11px] font-semibold tracking-wider ${theme.textMuted}`}>
          BIB #{bibNumber} · {(discipline || 'HYROX Open').toUpperCase()}
        </div>
      </div>

      {/* Athlete Identity */}
      <div className="relative mt-4 sm:mt-5 flex items-center gap-3 sm:gap-4">
        <div
          className="relative flex h-12 w-12 sm:h-16 sm:w-16 shrink-0 items-center justify-center overflow-hidden rounded-[2px] border-2 font-display text-lg sm:text-2xl font-black"
          style={{
            borderColor: theme.accentColor,
            backgroundColor: isLight ? '#000000' : '#141414',
            color: theme.id === 'volt' ? '#FFE100' : '#FFFFFF',
          }}
        >
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={`${safeName} avatar`}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          ) : (
            <span>{initialsFor(safeName)}</span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span
              className="truncate font-mono-tabular text-xs font-bold"
              style={{ color: theme.accentColor }}
            >
              {safeHandle}
            </span>
            {verifiedRaces.length > 0 && (
              <span
                className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                  isLight ? 'text-black' : 'text-emerald-400'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Verified
              </span>
            )}
          </div>
          <h3
            className={`mt-0.5 break-words font-display text-[clamp(1.2rem,5.2vw,1.875rem)] font-black uppercase leading-[1.05] tracking-[-0.02em] ${theme.textPrimary}`}
          >
            {safeName}
          </h3>
          <p className={`mt-1 text-[11px] font-medium leading-snug sm:text-xs ${theme.textMuted}`}>
            {metaParts.join(' · ')}
          </p>
        </div>
      </div>

      {/* Tagline */}
      {tagline && (
        <p className={`relative mt-4 text-xs sm:text-sm font-medium leading-relaxed ${theme.textPrimary} opacity-85`}>
          “{tagline}”
        </p>
      )}

      {/* Timing Board Personal Best */}
      <div
        className={`relative mt-5 rounded-[2px] border p-4 ${
          theme.id === 'volt'
            ? 'border-black/20 bg-black text-white'
            : theme.id === 'chalk'
            ? 'border-black/15 bg-black text-white'
            : 'border-white/10 bg-black/70 text-white'
        }`}
      >
        <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
          <span className="shrink-0 font-mono-tabular text-[10px] font-semibold tracking-wider text-[#A3A3A3]">
            PERSONAL BEST · VERIFIED
          </span>
          <span className="min-w-0 max-w-full truncate font-mono-tabular text-[10px] font-bold tracking-wider text-[#FFE100]">
            {bestRace ? bestRace.race.toUpperCase() : 'AWAITING FIRST FINISH'}
          </span>
        </div>
        <div className="mt-1 font-mono-tabular text-[clamp(1.45rem,6.8vw,2.25rem)] font-bold leading-none tracking-tight text-white">
          {bestRace?.time || '--:--:--'}
        </div>
      </div>

      {/* Three Key Metrics */}
      <div className="relative mt-5 grid grid-cols-3 gap-2 sm:gap-3 border-t border-current/15 pt-4">
        <div className="min-w-0">
          <div className={`font-mono-tabular text-[9px] uppercase tracking-[0.06em] sm:text-[10px] sm:tracking-wider ${theme.textMuted}`}>
            Finishes
          </div>
          <div className={`mt-1 font-display text-[21px] leading-none font-black tabular-nums tracking-[-0.02em] min-[420px]:text-2xl sm:text-[28px] ${theme.textPrimary}`}>
            {String(verifiedRaces.length).padStart(2, '0')}
          </div>
        </div>
        <div className="min-w-0">
          <div className={`font-mono-tabular text-[9px] uppercase tracking-[0.06em] sm:text-[10px] sm:tracking-wider ${theme.textMuted}`}>
            Badges
          </div>
          <div className={`mt-1 font-display text-[21px] leading-none font-black tabular-nums tracking-[-0.02em] min-[420px]:text-2xl sm:text-[28px] ${theme.textPrimary}`}>
            {earnedBadges.length}
            <span className={`text-sm font-bold sm:text-base ${theme.textMuted}`}>
              /{BADGE_DEFINITIONS.length}
            </span>
          </div>
        </div>
        <div className="min-w-0">
          <div className={`font-mono-tabular text-[9px] uppercase tracking-[0.06em] sm:text-[10px] sm:tracking-wider ${theme.textMuted}`}>
            Cities
          </div>
          <div className={`mt-1 font-display text-[21px] leading-none font-black tabular-nums tracking-[-0.02em] min-[420px]:text-2xl sm:text-[28px] ${theme.textPrimary}`}>
            {String(citiesCount).padStart(2, '0')}
          </div>
        </div>
      </div>

      {/* Pinned Badges Strip */}
      <div className="relative mt-4 border-t border-current/15 pt-3.5">
        <div className={`mb-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium ${theme.textMuted}`}>
          <span className="shrink-0">
            Pinned badges
            {typeof xp === 'number' && xp > 0 ? ` · ${xp.toLocaleString()} XP` : ''}
            {levelName ? ` (${levelName})` : ''}
            {typeof streak === 'number' && streak > 0 ? ` · ${streak}d streak` : ''}
          </span>
          {cleanIg ? (
            <span className="inline-flex min-w-0 items-center gap-1 font-mono-tabular font-semibold">
              <Instagram className="h-3 w-3 shrink-0" />
              <span className="truncate">@{cleanIg}</span>
            </span>
          ) : (
            <span className="font-mono-tabular font-semibold tracking-wider">8 × 1KM</span>
          )}
        </div>
        {displayBadges.length > 0 ? (
          <div className="grid grid-cols-3 gap-2">
            {displayBadges.map((id) => {
              const def = BADGE_MAP[id];
              if (!def) return null;
              return (
                <div
                  key={id}
                  className={`flex flex-col items-center justify-start gap-1.5 rounded-[2px] px-2 py-2.5 text-center ${theme.surfaceTint}`}
                >
                  <BadgeArtwork id={id} earned={true} size="sm" />
                  <span className={`w-full font-display text-[10px] sm:text-[11px] font-black uppercase leading-tight ${theme.textPrimary}`}>
                    {def.title}
                  </span>
                </div>
              );
            })}
          </div>
        ) : (
          <p className={`text-xs ${theme.textMuted}`}>
            Verify your first medal or workout screenshot to pin badges here.
          </p>
        )}
      </div>
    </div>
  );
}

export function AthleteCardFromAccount({
  account,
  compact,
  xp,
  levelName,
  streak,
}: {
  account: AthleteAccount;
  compact?: boolean;
  xp?: number;
  levelName?: string;
  streak?: number;
}) {
  return (
    <AthleteCard
      fullName={account.style.fullNameOverride || account.fullName}
      handle={account.style.handle}
      instagramHandle={account.style.instagramHandle}
      tagline={account.style.tagline}
      city={account.style.cityOverride || account.city}
      crew={account.style.crewOverride || account.crew}
      division={account.style.divisionOverride || account.division}
      discipline={account.style.discipline}
      avatarUrl={account.style.customAvatarDataUrl || account.avatarUrl}
      themeId={account.style.cardTheme}
      races={account.races}
      earnedBadges={account.earnedBadges}
      pinnedBadges={account.style.pinnedBadges}
      xp={xp}
      levelName={levelName}
      streak={streak}
      compact={compact}
    />
  );
}
