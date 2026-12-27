import { useRef, useState, type PointerEvent } from 'react';
import { CheckCircle2, Flame, Instagram } from 'lucide-react';
import type { AthleteAccount, BadgeId, CardThemeId, RaceRecord } from '../types';
import {
  BADGE_DEFINITIONS,
  BADGE_MAP,
  CARD_THEMES,
  getBestVerifiedRace,
  initialsFor,
  timeInSeconds,
} from '../lib/badges';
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

const RARITY_EDGE: Record<string, string> = {
  legend: '#FFE100',
  epic: '#F59E0B',
  rare: '#60A5FA',
  common: 'rgba(255,255,255,0.22)',
};

function formatAvgPace(timeStr: string | undefined, distanceKm = 8): string {
  const totalSec = timeInSeconds(timeStr);
  if (!Number.isFinite(totalSec) || totalSec <= 0 || distanceKm <= 0) return '--:-- / km';
  const perKm = Math.round(totalSec / distanceKm);
  const mins = Math.floor(perKm / 60);
  const secs = perKm % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')} / km`;
}

function buildBarcodeBars(seed: number): number[] {
  const bars: number[] = [];
  let state = seed + 1337;
  for (let i = 0; i < 24; i += 1) {
    state = (state * 1103515245 + 12345) & 0x7fffffff;
    bars.push((state % 3) + 1);
  }
  return bars;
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
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [tilt, setTilt] = useState<{ rx: number; ry: number; gx: number; gy: number; active: boolean }>({
    rx: 0,
    ry: 0,
    gx: 50,
    gy: 20,
    active: false,
  });

  const theme = CARD_THEMES[themeId] || CARD_THEMES.obsidian;
  const isLight = theme.isLight;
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

  // Deterministic race-bib ID + authentic barcode derived from athlete identity
  const bibSeed = Array.from(`${safeName}${safeHandle}`).reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const bibNumber = String((bibSeed % 8999) + 1000);
  const barcodeBars = buildBarcodeBars(bibSeed);
  const avgPace = bestRace ? formatAvgPace(bestRace.time, bestRace.distanceKm || 8) : '--:-- / km';
  const accentBarColor = theme.accentColor;
  const bgImageSrc = ARENA_IMAGES[theme.bgImageKey];

  function handlePointerMove(e: PointerEvent<HTMLDivElement>) {
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 7,
      ry: (px - 0.5) * 8,
      gx: Math.round(px * 100),
      gy: Math.round(py * 100),
      active: true,
    });
  }

  function handlePointerLeave() {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 20, active: false });
  }

  const cornerColor = isLight ? 'rgba(17,17,17,0.42)' : theme.accentColor;
  const subtleDivider = isLight ? 'border-black/15' : 'border-white/15';

  return (
    <div
      className="relative"
      style={{ perspective: '1100px' }}
    >
      {/* Ambient Under-Glow matched to selected finish */}
      {!isLight && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-x-3 -bottom-2 top-6 rounded-sm opacity-35 blur-2xl"
          style={{
            background: `radial-gradient(circle at 50% 60%, ${theme.glowColor}, transparent 72%)`,
          }}
        />
      )}

      <div
        ref={cardRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className={`group relative overflow-hidden rounded-[4px] border ${theme.bgClass} ${theme.borderClass} ${
          compact ? 'p-4 sm:p-5' : 'p-4 sm:p-6 lg:p-7'
        } shadow-[0_26px_64px_-20px_rgba(0,0,0,0.9)] will-change-transform`}
        style={{
          transform: tilt.active
            ? `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg) translateY(-2px)`
            : 'rotateX(0deg) rotateY(0deg)',
          transition: tilt.active ? 'transform 90ms linear' : 'transform 380ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {/* Full-Bleed Photographic Surface Finish */}
        <img
          src={bgImageSrc}
          alt=""
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 h-full w-full object-cover object-center contrast-110 transition-transform duration-700 group-hover:scale-105 ${theme.bgOpacity}`}
        />

        {/* Curated Surface Glaze Overlay for crisp WCAG legibility */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{ background: theme.overlayGradient }}
        />

        {/* Subtle Inner Machined Bevel */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-[3px] rounded-[2px] border ${
            isLight ? 'border-black/[0.07]' : 'border-white/[0.08]'
          }`}
        />

        {/* Top Machined Racing Band + Stadium Lanyard Notch */}
        <div
          className="absolute inset-x-0 top-0 h-[5px]"
          style={{ backgroundColor: accentBarColor }}
        />
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute left-1/2 top-[5px] h-2 w-12 -translate-x-1/2 rounded-b-[2px] border-x border-b ${
            isLight ? 'border-black/25 bg-black/10' : 'border-white/15 bg-black/80'
          }`}
        />

        {/* Corner Registration Crosshairs (Broadcast Timing Aesthetic) */}
        <span aria-hidden="true" className="pointer-events-none absolute left-2 top-3 h-2.5 w-2.5 border-l border-t opacity-75" style={{ borderColor: cornerColor }} />
        <span aria-hidden="true" className="pointer-events-none absolute right-2 top-3 h-2.5 w-2.5 border-r border-t opacity-75" style={{ borderColor: cornerColor }} />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-2 left-2 h-2.5 w-2.5 border-b border-l opacity-75" style={{ borderColor: cornerColor }} />
        <span aria-hidden="true" className="pointer-events-none absolute bottom-2 right-2 h-2.5 w-2.5 border-b border-r opacity-75" style={{ borderColor: cornerColor }} />

        {/* Subtle Vertical Track Lane Stripes */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage: `linear-gradient(to right, ${
              isLight ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.06)'
            } 1px, transparent 1px)`,
            backgroundSize: '25% 100%',
          }}
        />

        {/* Interactive Specular Foil Reflection */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: tilt.active ? (isLight ? 0.34 : 0.48) : 0.16,
            background: `radial-gradient(420px circle at ${tilt.gx}% ${tilt.gy}%, ${
              isLight
                ? 'rgba(255,255,255,0.9)'
                : theme.id === 'copper'
                  ? 'rgba(245,158,11,0.32)'
                  : theme.id === 'cobalt'
                    ? 'rgba(224,242,254,0.28)'
                    : 'rgba(255,225,0,0.24)'
            }, transparent 62%)`,
          }}
        />

        {/* Top Credential Header */}
        <div className={`relative mt-1 flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-b ${subtleDivider} pb-3`}>
          <div className="flex items-center gap-2 shrink-0">
            <span
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[2px] font-display text-base font-black leading-none"
              style={{
                backgroundColor: accentBarColor,
                color: isLight ? '#FFFFFF' : '#000000',
              }}
            >
              H
            </span>
            <span
              className={`font-display text-lg font-black leading-none tracking-[0.16em] ${theme.textPrimary}`}
            >
              HYPE
            </span>
            <span
              className={`hidden min-[380px]:inline font-mono-tabular text-[10px] font-semibold tracking-[0.14em] ${theme.textMuted}`}
            >
              · OFFICIAL PASS
            </span>
          </div>
          <div className={`min-w-0 truncate font-mono-tabular text-[10px] sm:text-[11px] font-bold tracking-[0.1em] ${theme.textMuted}`}>
            BIB #{bibNumber} · {(discipline || 'HYROX Open').toUpperCase()}
          </div>
        </div>

        {/* Athlete Portrait + Hero Name Lockup */}
        {(() => {
          const maxWordLen = Math.max(...safeName.split(/\s+/).map((w) => w.length), 0);
          const nameSizeClass =
            maxWordLen >= 13 || safeName.length > 20
              ? 'text-[clamp(0.92rem,2.7vw,1.18rem)]'
              : maxWordLen >= 9 || safeName.length > 14
                ? 'text-[clamp(0.98rem,3.1vw,1.3rem)]'
                : 'text-[clamp(1.08rem,3.5vw,1.48rem)]';
          return (
            <div className="relative mt-4 sm:mt-5 flex items-center gap-3 sm:gap-4">
              <div
                className="relative flex h-14 w-14 sm:h-[68px] sm:w-[68px] shrink-0 items-center justify-center overflow-hidden rounded-[2px] border-2 font-display text-lg sm:text-xl font-black shadow-lg"
                style={{
                  borderColor: accentBarColor,
                  backgroundColor: '#111111',
                  color: '#FFFFFF',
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
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span
                    className="truncate font-mono-tabular text-[11px] sm:text-xs font-bold tracking-wide"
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
                  {typeof streak === 'number' && streak > 0 && (
                    <span
                      className={`inline-flex items-center gap-0.5 font-mono-tabular text-[11px] font-bold ${
                        isLight ? 'text-black' : 'text-[#FFE100]'
                      }`}
                    >
                      <Flame className="h-3 w-3" />
                      {streak}d
                    </span>
                  )}
                </div>

                <h3
                  className={`mt-1 font-display ${nameSizeClass} font-black uppercase leading-[1.06] tracking-[-0.02em] ${theme.textPrimary}`}
                >
                  {safeName}
                </h3>

                <p className={`mt-1 text-[11px] font-medium leading-snug sm:text-xs ${theme.textMuted}`}>
                  {metaParts.join(' · ')}
                </p>
              </div>
            </div>
          );
        })()}

        {/* Tagline */}
        {tagline && (
          <p className={`relative mt-4 text-xs sm:text-sm font-medium leading-relaxed ${theme.textPrimary} opacity-85`}>
            “{tagline}”
          </p>
        )}

        {/* Signature Stadium Timing Board */}
        <div
          className={`relative mt-5 overflow-hidden rounded-[2px] border p-3.5 sm:p-4 ${
            isLight
              ? 'border-black/25 bg-[#070707] text-white'
              : 'border-white/15 bg-[#050505]/90 text-white'
          }`}
        >
          {/* Subtle top timing bar accent */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-[2px]"
            style={{
              background:
                theme.id === 'copper'
                  ? 'linear-gradient(90deg, #F59E0B, transparent 85%)'
                  : theme.id === 'cobalt'
                    ? 'linear-gradient(90deg, #E0F2FE, transparent 85%)'
                    : 'linear-gradient(90deg, #FFE100, transparent 85%)',
            }}
          />

          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
            <span className="shrink-0 font-mono-tabular text-[10px] font-semibold tracking-[0.1em] text-[#9CA3AF]">
              PERSONAL BEST · VERIFIED
            </span>
            <span
              className="min-w-0 max-w-full truncate font-mono-tabular text-[10px] font-bold tracking-[0.08em]"
              style={{ color: theme.id === 'copper' ? '#F59E0B' : theme.id === 'cobalt' ? '#E0F2FE' : '#FFE100' }}
            >
              {bestRace ? bestRace.race.toUpperCase() : 'AWAITING FIRST FINISH'}
            </span>
          </div>

          <div className="mt-2 flex flex-wrap items-end justify-between gap-x-3 gap-y-1.5">
            <div className="font-mono-tabular text-[clamp(1.35rem,5.2vw,2.05rem)] font-bold leading-none tracking-[-0.025em] text-white whitespace-nowrap">
              {bestRace?.time || '--:--:--'}
            </div>
            <div className="text-left sm:text-right">
              <div className="font-mono-tabular text-[9px] font-semibold uppercase tracking-[0.12em] text-[#737373]">
                Avg 8km Pace
              </div>
              <div
                className="mt-0.5 font-mono-tabular text-xs sm:text-sm font-bold leading-none"
                style={{ color: theme.id === 'copper' ? '#EAB308' : '#FFE100' }}
              >
                {avgPace}
              </div>
            </div>
          </div>
        </div>

        {/* Clean 4-Metric Hairline Strip */}
        <div className={`relative mt-5 grid grid-cols-4 gap-2 sm:gap-3 border-t ${subtleDivider} pt-4`}>
          <div className="min-w-0">
            <div className={`font-mono-tabular text-[9px] uppercase tracking-[0.06em] sm:text-[10px] sm:tracking-[0.1em] ${theme.textMuted}`}>
              Finishes
            </div>
            <div className={`mt-1 font-display text-[20px] leading-none font-black tabular-nums tracking-[-0.02em] min-[420px]:text-2xl sm:text-[26px] ${theme.textPrimary}`}>
              {String(verifiedRaces.length).padStart(2, '0')}
            </div>
          </div>
          <div className="min-w-0">
            <div className={`font-mono-tabular text-[9px] uppercase tracking-[0.06em] sm:text-[10px] sm:tracking-[0.1em] ${theme.textMuted}`}>
              Badges
            </div>
            <div className={`mt-1 font-display text-[20px] leading-none font-black tabular-nums tracking-[-0.02em] min-[420px]:text-2xl sm:text-[26px] ${theme.textPrimary}`}>
              {earnedBadges.length}
              <span className={`text-xs font-bold sm:text-sm ${theme.textMuted}`}>
                /{BADGE_DEFINITIONS.length}
              </span>
            </div>
          </div>
          <div className="min-w-0">
            <div className={`font-mono-tabular text-[9px] uppercase tracking-[0.06em] sm:text-[10px] sm:tracking-[0.1em] ${theme.textMuted}`}>
              Cities
            </div>
            <div className={`mt-1 font-display text-[20px] leading-none font-black tabular-nums tracking-[-0.02em] min-[420px]:text-2xl sm:text-[26px] ${theme.textPrimary}`}>
              {String(citiesCount).padStart(2, '0')}
            </div>
          </div>
          <div className="min-w-0">
            <div className={`font-mono-tabular text-[9px] uppercase tracking-[0.06em] sm:text-[10px] sm:tracking-[0.1em] ${theme.textMuted}`}>
              {typeof xp === 'number' && xp > 0 ? 'XP' : 'Tier'}
            </div>
            <div
              className="mt-1 truncate font-display text-[17px] leading-none font-black tabular-nums tracking-[-0.02em] min-[420px]:text-xl sm:text-[24px]"
              style={{
                color: theme.accentColor,
              }}
            >
              {typeof xp === 'number' && xp > 0
                ? xp >= 1000
                  ? `${(xp / 1000).toFixed(1)}k`
                  : String(xp)
                : levelName || 'Rookie'}
            </div>
          </div>
        </div>

        {/* Pinned Badges Showcase Row */}
        <div className={`relative mt-4 border-t ${subtleDivider} pt-3.5`}>
          <div className={`mb-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium ${theme.textMuted}`}>
            <span className="shrink-0">
              Pinned badges
              {levelName ? ` · ${levelName}` : ''}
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
                const edgeColor = isLight ? 'rgba(0,0,0,0.22)' : RARITY_EDGE[def.rarity] || RARITY_EDGE.common;
                return (
                  <div
                    key={id}
                    className={`relative flex flex-col items-center justify-start gap-1.5 overflow-hidden rounded-[2px] border px-2 py-2.5 text-center ${
                      isLight ? 'border-black/10' : 'border-white/10'
                    } ${theme.surfaceTint}`}
                  >
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 top-0 h-[2px]"
                      style={{ backgroundColor: edgeColor }}
                    />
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

        {/* Authentic Credential Barcode Footer */}
        <div className={`relative mt-4 flex items-center justify-between gap-3 border-t ${subtleDivider} pt-3`}>
          <div className="flex h-5 items-stretch gap-[2px] opacity-65" aria-hidden="true">
            {barcodeBars.map((w, idx) => (
              <span
                key={idx}
                className="block h-full"
                style={{
                  width: `${w === 3 ? 3 : w === 2 ? 2 : 1}px`,
                  backgroundColor: isLight ? '#000000' : '#FFFFFF',
                  opacity: idx % 4 === 0 ? 0.95 : 0.65,
                }}
              />
            ))}
          </div>
          <div className={`shrink-0 font-mono-tabular text-[9px] sm:text-[10px] font-semibold tracking-[0.12em] ${theme.textMuted}`}>
            HYPE-{bibNumber} · VERIFIED
          </div>
        </div>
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
