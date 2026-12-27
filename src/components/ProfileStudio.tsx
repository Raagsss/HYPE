import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  ExternalLink,
  ImagePlus,
  Instagram,
  Loader2,
  Trash2,
} from 'lucide-react';
import type {
  AthleteAccount,
  BadgeId,
  CardThemeId,
  CustomProfileStyle,
  EngagementSummary,
} from '../types';
import { BADGE_DEFINITIONS, CARD_THEMES, slugifyShortSlug } from '../lib/badges';
import { exportAthleteCardPng } from '../lib/cardExport';
import { ARENA_IMAGES } from '../lib/images';
import { getOrCreateOwnerKey } from '../lib/storage';
import { checkSlugAvailabilityInSupabase } from '../lib/supabaseSync';
import { AthleteCardFromAccount } from './AthleteCard';
import { BadgeArtwork } from './BadgeArtwork';

interface ProfileStudioProps {
  account: AthleteAccount;
  shareUrl: string;
  engagement?: EngagementSummary;
  onClaimSlug: (slug: string) => Promise<{ ok: boolean; error?: string; shortUrl?: string }>;
  onUpdateStyle: (next: CustomProfileStyle) => void;
  onToast: (message: string) => void;
  onPreviewShared: () => void;
  onOpenInstagramShare: () => void;
}

const DISCIPLINES = [
  'HYROX Open',
  'HYROX Pro',
  'HYROX Doubles',
  'HYROX Relay',
  'Hybrid Runner',
  'Endurance Athlete',
];

export function ProfileStudio({
  account,
  shareUrl,
  engagement,
  onClaimSlug,
  onUpdateStyle,
  onToast,
  onPreviewShared,
  onOpenInstagramShare,
}: ProfileStudioProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [exporting, setExporting] = useState(false);

  const style = account.style;
  const activeSlug =
    slugifyShortSlug(style.shortSlug || style.handle || account.fullName) || 'athlete';
  const [draftSlug, setDraftSlug] = useState(activeSlug);
  const [savingSlug, setSavingSlug] = useState(false);
  const [slugCheck, setSlugCheck] = useState<{
    state: 'idle' | 'checking' | 'available' | 'yours' | 'taken' | 'invalid';
    message: string;
  }>({ state: 'idle', message: '' });

  useEffect(() => {
    setDraftSlug(activeSlug);
  }, [activeSlug]);

  useEffect(() => {
    const cleaned = slugifyShortSlug(draftSlug);
    if (!cleaned || cleaned.length < 3) {
      setSlugCheck({ state: 'invalid', message: 'Min 3 chars' });
      return;
    }
    const timer = window.setTimeout(async () => {
      setSlugCheck({ state: 'checking', message: 'Checking…' });
      try {
        let data: {
          valid: boolean;
          available: boolean;
          ownedByYou?: boolean;
          reason?: string;
        } | null = null;
        if (!account.isGuest) {
          data = await checkSlugAvailabilityInSupabase(cleaned, activeSlug);
        }
        if (!data) {
          const ownerKey = getOrCreateOwnerKey(account.id);
          const res = await fetch(
            `/api/profiles/check/${encodeURIComponent(cleaned)}?ownerKey=${encodeURIComponent(ownerKey)}`
          );
          if (!res.ok) throw new Error('check failed');
          data = (await res.json()) as {
            valid: boolean;
            available: boolean;
            ownedByYou?: boolean;
            reason?: string;
          };
        }
        if (!data.valid) {
          setSlugCheck({ state: 'invalid', message: data.reason || 'Invalid' });
        } else if (data.ownedByYou) {
          setSlugCheck({ state: 'yours', message: 'Your link' });
        } else if (data.available) {
          setSlugCheck({ state: 'available', message: 'Available' });
        } else {
          setSlugCheck({ state: 'taken', message: 'Taken' });
        }
      } catch {
        setSlugCheck({ state: 'idle', message: '' });
      }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [draftSlug, account.id, account.isGuest, activeSlug]);

  async function handleSaveShortLink() {
    const cleaned = slugifyShortSlug(draftSlug);
    if (!cleaned || cleaned.length < 3) {
      onToast('Use at least 3 letters or numbers for your custom link.');
      return;
    }
    setSavingSlug(true);
    try {
      const res = await onClaimSlug(cleaned);
      if (res.ok) {
        setSlugCheck({ state: 'yours', message: 'Your link' });
        onToast(`Short link published: /u/${cleaned}`);
      } else {
        onToast(res.error || 'Could not claim that link.');
      }
    } finally {
      setSavingSlug(false);
    }
  }

  function patch(partial: Partial<CustomProfileStyle>) {
    onUpdateStyle({ ...style, ...partial });
  }

  function handleAvatarUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !file.type.startsWith('image/')) {
      onToast('Choose a PNG, JPG, or WebP portrait image.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 360;
        canvas.height = 360;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = (img.height - side) / 2;
        ctx.drawImage(img, sx, sy, side, side, 0, 0, 360, 360);
        patch({ customAvatarDataUrl: canvas.toDataURL('image/jpeg', 0.86) });
        onToast('Profile photo updated on your HYPE card.');
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  function togglePinnedBadge(id: BadgeId) {
    if (!account.earnedBadges.includes(id)) {
      onToast('Earn this badge first by verifying a matching finish.');
      return;
    }
    const exists = style.pinnedBadges.includes(id);
    if (exists) {
      patch({ pinnedBadges: style.pinnedBadges.filter((b) => b !== id) });
    } else {
      const next = [...style.pinnedBadges, id].slice(-3);
      patch({ pinnedBadges: next });
    }
  }

  async function handleDownloadStory() {
    setExporting(true);
    try {
      const host = (() => {
        try {
          const u = new URL(shareUrl);
          return `${u.host}/@${(style.instagramHandle || style.handle).replace(/^@/, '')}`;
        } catch {
          return 'HYPE ATHLETE CARD';
        }
      })();
      await exportAthleteCardPng(account, 'story', host);
      onToast('Downloaded 9:16 Instagram Story card PNG.');
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
      {/* Left: Live Card Preview + IG Share Actions */}
      <div className="space-y-4 lg:col-span-5 lg:sticky lg:top-20">
        <AthleteCardFromAccount
          account={account}
          xp={engagement?.totalXp}
          levelName={engagement?.tier.name}
          streak={engagement?.currentStreak}
        />

        <button
          type="button"
          onClick={onOpenInstagramShare}
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[2px] bg-[#FFE100] px-4 py-3 text-center text-xs font-bold leading-tight text-[#000000] transition-colors hover:bg-[#E6CA00] cursor-pointer"
        >
          <Instagram className="h-4 w-4 shrink-0" />
          <span>Share Link to Instagram Bio & Story</span>
        </button>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={handleDownloadStory}
            disabled={exporting}
            className="inline-flex min-h-[44px] min-w-0 items-center justify-center gap-1.5 rounded-[2px] border border-[#262626] bg-[#121212] px-3 py-2.5 text-xs font-semibold text-[#FFFFFF] transition-colors hover:border-[#4A5161] whitespace-nowrap disabled:opacity-50 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 shrink-0 text-[#FFE100]" />
            <span className="truncate">{exporting ? 'Rendering…' : 'Story PNG'}</span>
          </button>

          <button
            type="button"
            onClick={onPreviewShared}
            className="inline-flex min-h-[44px] min-w-0 items-center justify-center gap-1.5 rounded-[2px] border border-[#242424] bg-[#0B0B0B] px-3 py-2.5 text-xs font-medium text-[#A1A8B4] transition-colors hover:border-[#39404F] hover:text-white whitespace-nowrap cursor-pointer"
          >
            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Public Page</span>
          </button>
        </div>
      </div>

      {/* Right: Studio Controls */}
      <div className="space-y-6 lg:col-span-7">
        {/* Card Finish Picker */}
        <section className="rounded-sm border border-[#242424] bg-[#0B0B0B] p-4 sm:p-6">
          <h3 className="font-display text-lg font-extrabold uppercase leading-tight tracking-[-0.02em] sm:text-2xl">
            01. Card finish
          </h3>
          <p className="mt-1 text-xs text-[#A3A3A3]">
            Select the surface finish for your digital pass and Instagram Story card.
          </p>
          <div className="mt-4 grid grid-cols-1 gap-2.5 min-[440px]:grid-cols-2 xl:grid-cols-3">
            {(Object.keys(CARD_THEMES) as CardThemeId[]).map((id) => {
              const t = CARD_THEMES[id];
              const active = style.cardTheme === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => patch({ cardTheme: id })}
                  className={`flex items-center gap-3 rounded-sm border p-3 text-left transition-colors cursor-pointer ${
                    active
                      ? 'border-[#FFE100] bg-[#111111]'
                      : 'border-[#242424] bg-[#0B0C0F] hover:border-[#3A404D]'
                  }`}
                >
                  <span
                    className="relative h-10 w-10 shrink-0 overflow-hidden rounded-[2px] border"
                    style={{ borderColor: t.accentColor }}
                  >
                    <img
                      src={ARENA_IMAGES[t.bgImageKey]}
                      alt=""
                      aria-hidden="true"
                      className="h-full w-full object-cover"
                    />
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-[#FFFFFF]">{t.name}</div>
                    <div className="truncate text-[11px] text-[#A3A3A3]">{t.subtitle}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Identity, Instagram Handle & Avatar */}
        <section className="rounded-sm border border-[#242424] bg-[#0B0B0B] p-4 sm:p-6">
          <h3 className="font-display text-lg font-extrabold uppercase leading-tight tracking-[-0.02em] sm:text-2xl">
            02. Athlete identity & Instagram
          </h3>
          <p className="mt-1 text-xs text-[#A3A3A3]">
            Connect your Instagram handle so followers see a verified profile link when tapping from
            your bio.
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-3 border-b border-[#242424] pb-5">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-[2px] border border-[#262626] bg-[#121212] px-3.5 py-2 text-xs font-semibold text-[#FFFFFF] hover:border-[#FFE100] cursor-pointer"
            >
              <ImagePlus className="h-4 w-4 shrink-0 text-[#FFE100]" />
              Upload Avatar Photo
            </button>
            {style.customAvatarDataUrl && (
              <button
                type="button"
                onClick={() => patch({ customAvatarDataUrl: undefined })}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-[2px] px-3 py-2 text-xs font-medium text-[#A3A3A3] hover:text-red-400 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5 shrink-0" />
                Remove photo
              </button>
            )}
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarUpload}
              className="hidden"
            />
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-medium text-[#A3A3A3]">Display Name</span>
              <input
                type="text"
                maxLength={50}
                value={style.fullNameOverride ?? account.fullName}
                onChange={(e) => patch({ fullNameOverride: e.target.value })}
                className="mt-1.5 min-h-[44px] w-full rounded-[2px] border border-[#262626] bg-[#000000] px-3.5 py-2.5 text-base sm:text-sm text-[#FFFFFF] focus:border-[#FFE100]"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[#A3A3A3]">Instagram Username</span>
              <input
                type="text"
                maxLength={30}
                value={style.instagramHandle || ''}
                onChange={(e) => {
                  const clean = e.target.value.replace(/[^a-zA-Z0-9._]/g, '');
                  patch({
                    instagramHandle: clean,
                    handle: clean ? `@${clean}` : style.handle,
                  });
                }}
                placeholder="your.ig.handle"
                className="mt-1.5 min-h-[44px] w-full rounded-[2px] border border-[#262626] bg-[#000000] px-3.5 py-2.5 font-mono-tabular text-base sm:text-sm text-[#FFFFFF] placeholder-[#565D68] focus:border-[#FFE100]"
              />
            </label>

            <label className="block sm:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#A3A3A3]">Custom Short Link</span>
                {slugCheck.state !== 'idle' && (
                  <span
                    className={`inline-flex items-center gap-1 font-mono-tabular text-[11px] ${
                      slugCheck.state === 'available' || slugCheck.state === 'yours'
                        ? 'text-emerald-400'
                        : slugCheck.state === 'checking'
                        ? 'text-[#A3A3A3]'
                        : 'text-amber-300'
                    }`}
                  >
                    {slugCheck.state === 'checking' ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : slugCheck.state === 'available' || slugCheck.state === 'yours' ? (
                      <Check className="h-3 w-3" />
                    ) : (
                      <AlertCircle className="h-3 w-3" />
                    )}
                    {slugCheck.message}
                  </span>
                )}
              </div>
              <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                <div className="flex min-h-[44px] min-w-0 flex-1 items-center overflow-hidden rounded-[2px] border border-[#262626] bg-[#000000] focus-within:border-[#FFE100]">
                  <span className="shrink-0 border-r border-[#242424] bg-[#0E0E0E] px-3 py-2.5 font-mono-tabular text-xs text-[#737373]">
                    /u/
                  </span>
                  <input
                    type="text"
                    maxLength={24}
                    value={draftSlug}
                    onChange={(e) =>
                      setDraftSlug(
                        e.target.value
                          .toLowerCase()
                          .replace(/[^a-z0-9._-]/g, '')
                          .slice(0, 24)
                      )
                    }
                    placeholder="yourname"
                    className="min-w-0 flex-1 bg-transparent px-3 py-2.5 font-mono-tabular text-base text-[#FFFFFF] placeholder-[#565D68] focus:outline-none sm:text-sm"
                  />
                </div>
                <button
                  type="button"
                  disabled={savingSlug || slugCheck.state === 'taken' || slugCheck.state === 'invalid'}
                  onClick={handleSaveShortLink}
                  className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-[2px] bg-[#FFE100] px-4 py-2.5 text-xs font-bold text-black hover:bg-[#E6CA00] disabled:opacity-45 whitespace-nowrap cursor-pointer"
                >
                  {savingSlug ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                  {savingSlug ? 'Saving…' : 'Claim Link'}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(shareUrl);
                      onToast(`Copied short link: ${shareUrl}`);
                    } catch {
                      onToast('Open Share modal to copy link.');
                    }
                  }}
                  className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-[2px] border border-[#262626] bg-[#121212] px-3.5 py-2.5 text-xs font-semibold text-white hover:border-[#FFE100] whitespace-nowrap cursor-pointer"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy
                </button>
              </div>
            </label>

            <label className="block sm:col-span-2">
              <span className="text-xs font-medium text-[#A3A3A3]">Card Tagline / Race Goal</span>
              <input
                type="text"
                maxLength={70}
                value={style.tagline}
                onChange={(e) => patch({ tagline: e.target.value })}
                placeholder="8 × 1km · 8 stations. Every split earned."
                className="mt-1.5 min-h-[44px] w-full rounded-[2px] border border-[#262626] bg-[#000000] px-3.5 py-2.5 text-base sm:text-sm text-[#FFFFFF] focus:border-[#FFE100]"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[#A3A3A3]">HYROX Discipline</span>
              <select
                value={style.discipline}
                onChange={(e) => patch({ discipline: e.target.value })}
                className="mt-1.5 min-h-[44px] w-full rounded-[2px] border border-[#262626] bg-[#000000] px-3.5 py-2.5 text-base sm:text-sm text-[#FFFFFF] focus:border-[#FFE100]"
              >
                {DISCIPLINES.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[#A3A3A3]">Home City</span>
              <input
                type="text"
                maxLength={40}
                value={style.cityOverride ?? account.city}
                onChange={(e) => patch({ cityOverride: e.target.value })}
                className="mt-1.5 min-h-[44px] w-full rounded-[2px] border border-[#262626] bg-[#000000] px-3.5 py-2.5 text-base sm:text-sm text-[#FFFFFF] focus:border-[#FFE100]"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[#A3A3A3]">Crew / Club</span>
              <input
                type="text"
                maxLength={50}
                value={style.crewOverride ?? account.crew}
                onChange={(e) => patch({ crewOverride: e.target.value })}
                className="mt-1.5 min-h-[44px] w-full rounded-[2px] border border-[#262626] bg-[#000000] px-3.5 py-2.5 text-base sm:text-sm text-[#FFFFFF] focus:border-[#FFE100]"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[#A3A3A3]">Division</span>
              <input
                type="text"
                maxLength={35}
                value={style.divisionOverride ?? account.division}
                onChange={(e) => patch({ divisionOverride: e.target.value })}
                className="mt-1.5 min-h-[44px] w-full rounded-[2px] border border-[#262626] bg-[#000000] px-3.5 py-2.5 text-base sm:text-sm text-[#FFFFFF] focus:border-[#FFE100]"
              />
            </label>
          </div>
        </section>

        {/* Pinned Badges Selector */}
        <section className="rounded-sm border border-[#242424] bg-[#0B0B0B] p-4 sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 sm:gap-4">
            <div>
              <h3 className="font-display text-lg font-extrabold uppercase leading-tight tracking-[-0.02em] sm:text-2xl">
                03. Pin up to 3 earned badges
              </h3>
              <p className="mt-1 text-xs text-[#A3A3A3]">
                Choose which earned milestones appear on your shareable HYROX card.
              </p>
            </div>
            <span className="font-mono-tabular text-xs text-[#A3A3A3]">
              {style.pinnedBadges.length} / 3 pinned
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-2.5 min-[420px]:grid-cols-2 md:grid-cols-3">
            {BADGE_DEFINITIONS.map((badge) => {
              const isEarned = account.earnedBadges.includes(badge.id);
              const isPinned = style.pinnedBadges.includes(badge.id);
              return (
                <button
                  key={badge.id}
                  type="button"
                  onClick={() => togglePinnedBadge(badge.id)}
                  className={`flex items-center gap-2.5 rounded-sm border p-2.5 text-left transition-colors cursor-pointer ${
                    isPinned
                      ? 'border-[#FFE100] bg-[#111111]'
                      : isEarned
                      ? 'border-[#262626] bg-[#0B0C0F] hover:border-[#424959]'
                      : 'border-[#1B1E26] bg-[#0B0C0F]/60 opacity-55'
                  }`}
                >
                  <BadgeArtwork id={badge.id} earned={isEarned} size="sm" />
                  <div className="min-w-0">
                    <div className="truncate font-display text-sm font-bold uppercase text-[#FFFFFF]">
                      {badge.title}
                    </div>
                    <div className="text-[11px] text-[#A3A3A3]">
                      {isPinned ? 'Pinned' : isEarned ? 'Click to pin' : `+${badge.xpReward} XP`}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
