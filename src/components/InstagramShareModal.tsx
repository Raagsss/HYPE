import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  ExternalLink,
  Instagram,
  Link2,
  Loader2,
  Smartphone,
  X,
} from 'lucide-react';
import type { AthleteAccount, EngagementSummary } from '../types';
import { BADGE_DEFINITIONS, getBestVerifiedRace, slugifyShortSlug } from '../lib/badges';
import { exportAthleteCardPng } from '../lib/cardExport';
import { getOrCreateOwnerKey } from '../lib/storage';
import { checkSlugAvailabilityInSupabase } from '../lib/supabaseSync';

interface InstagramShareModalProps {
  open: boolean;
  account: AthleteAccount;
  shareUrl: string;
  engagement?: EngagementSummary;
  onClaimSlug: (slug: string) => Promise<{ ok: boolean; error?: string; shortUrl?: string }>;
  onClose: () => void;
  onOpenPreview: () => void;
  onToast: (message: string) => void;
}

export function InstagramShareModal({
  open,
  account,
  shareUrl,
  engagement,
  onClaimSlug,
  onClose,
  onOpenPreview,
  onToast,
}: InstagramShareModalProps) {
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedBio, setCopiedBio] = useState(false);
  const [downloading, setDownloading] = useState<'story' | 'post' | null>(null);

  const activeSlug =
    slugifyShortSlug(account.style.shortSlug || account.style.handle || account.fullName) ||
    'athlete';
  const [draftSlug, setDraftSlug] = useState(activeSlug);
  const [checkStatus, setCheckStatus] = useState<{
    state: 'idle' | 'checking' | 'available' | 'yours' | 'taken' | 'invalid';
    message: string;
  }>({ state: 'idle', message: '' });
  const [savingSlug, setSavingSlug] = useState(false);

  useEffect(() => {
    if (open) {
      setDraftSlug(activeSlug);
    }
  }, [open, activeSlug]);

  useEffect(() => {
    if (!open) return;
    const cleaned = slugifyShortSlug(draftSlug);
    if (!cleaned || cleaned.length < 3) {
      setCheckStatus({ state: 'invalid', message: 'Use at least 3 letters or numbers.' });
      return;
    }
    const timer = window.setTimeout(async () => {
      setCheckStatus({ state: 'checking', message: 'Checking…' });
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
          setCheckStatus({ state: 'invalid', message: data.reason || 'Invalid handle.' });
        } else if (data.ownedByYou) {
          setCheckStatus({ state: 'yours', message: 'Your active short link' });
        } else if (data.available) {
          setCheckStatus({ state: 'available', message: 'Available to claim' });
        } else {
          setCheckStatus({ state: 'taken', message: data.reason || 'Already taken' });
        }
      } catch {
        setCheckStatus({ state: 'idle', message: '' });
      }
    }, 280);
    return () => window.clearTimeout(timer);
  }, [draftSlug, open, account.id, account.isGuest, activeSlug]);

  if (!open) return null;

  const displayName = (account.style.fullNameOverride || account.fullName || 'Athlete').trim();
  const igHandle = (account.style.instagramHandle || account.style.handle || 'athlete')
    .replace(/^@/, '')
    .trim();
  const bestRace = getBestVerifiedRace(account.races);
  const verifiedCount = account.races.filter((r) => r.status === 'verified').length;
  const totalBadges = BADGE_DEFINITIONS.length;

  const bioSnippet = [
    `${account.style.discipline || 'HYROX Athlete'} · ${account.style.cityOverride || account.city || 'Global'}`,
    bestRace
      ? `Verified PB ${bestRace.time} · ${account.earnedBadges.length}/${totalBadges} Badges${
          engagement ? ` · ${engagement.totalXp.toLocaleString()} XP` : ''
        }`
      : `${verifiedCount} Verified Finishes · ${account.earnedBadges.length}/${totalBadges} Badges`,
    `My verified athlete card 👇`,
  ].join('\n');

  const compactHostDisplay = (() => {
    try {
      const parsed = new URL(shareUrl);
      return `${parsed.host}/u/${activeSlug}`;
    } catch {
      return `hype.club/u/${activeSlug}`;
    }
  })();

  const hostPrefix = (() => {
    try {
      return `${new URL(shareUrl).host}/u/`;
    } catch {
      return 'hype.club/u/';
    }
  })();

  async function handleSaveCustomSlug() {
    const cleaned = slugifyShortSlug(draftSlug);
    if (!cleaned || cleaned.length < 3) {
      onToast('Pick a short link name with at least 3 characters.');
      return;
    }
    setSavingSlug(true);
    try {
      const res = await onClaimSlug(cleaned);
      if (res.ok) {
        setDraftSlug(cleaned);
        setCheckStatus({ state: 'yours', message: 'Your active short link' });
        onToast(`Short link live: /u/${cleaned} (+75 XP first claim)`);
      } else {
        onToast(res.error || 'Could not update short link.');
      }
    } finally {
      setSavingSlug(false);
    }
  }

  async function copyText(value: string, kind: 'link' | 'bio') {
    try {
      await navigator.clipboard.writeText(value);
      if (kind === 'link') {
        setCopiedLink(true);
        onToast('Short Instagram bio link copied.');
        setTimeout(() => setCopiedLink(false), 2200);
      } else {
        setCopiedBio(true);
        onToast('Formatted Instagram bio copied.');
        setTimeout(() => setCopiedBio(false), 2200);
      }
    } catch {
      onToast('Copy failed — select the link manually below.');
    }
  }

  async function handleDownload(format: 'story' | 'post') {
    setDownloading(format);
    try {
      await exportAthleteCardPng(account, format, compactHostDisplay);
      onToast(
        format === 'story'
          ? 'Downloaded 9:16 Instagram Story card with Link Sticker guide.'
          : 'Downloaded 4:5 Instagram Feed card.'
      );
    } finally {
      setDownloading(null);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ig-share-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[94svh] w-full max-w-2xl overflow-y-auto rounded-t-md border border-[#262626] bg-[#0B0B0B] p-4 pb-safe sm:max-h-[92vh] sm:rounded-sm sm:p-7">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#242424] pb-4">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#FFE100]">
              Short Custom Link & Instagram Kit
            </p>
            <h2
              id="ig-share-title"
              className="mt-1 font-display text-[clamp(1.3rem,4.8vw,1.95rem)] font-black uppercase leading-[1.04] tracking-tight text-[#FFFFFF]"
            >
              Customize & share your link
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Instagram share kit"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[2px] text-[#A3A3A3] transition-colors hover:bg-[#111111] hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Live Instagram Profile Bio Preview */}
        <div className="mt-5 rounded-sm border border-[#242424] bg-[#0B0C0F] p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[11px] font-mono-tabular text-[#A3A3A3]">
            <span className="inline-flex min-w-0 items-center gap-1.5 text-[#FFFFFF]">
              <Instagram className="h-3.5 w-3.5 shrink-0 text-[#FFE100]" />
              <span className="truncate">@{igHandle}</span>
            </span>
            <span className="text-[10px] sm:text-[11px]">Instagram Profile Preview</span>
          </div>
          <div className="mt-3 space-y-1 text-xs leading-relaxed text-[#D0D5DD]">
            <div className="font-semibold text-[#FFFFFF]">{displayName}</div>
            <div className="whitespace-pre-line break-words text-[#A3ABB7]">{bioSnippet}</div>
            <button
              type="button"
              onClick={onOpenPreview}
              className="mt-1.5 inline-flex max-w-full items-center gap-1.5 text-left font-mono-tabular text-xs font-medium text-[#FFE100] hover:underline cursor-pointer"
            >
              <Link2 className="h-3.5 w-3.5 shrink-0" />
              <span className="break-all">{compactHostDisplay}</span>
            </button>
          </div>
        </div>

        {/* Step 1: Customize Short Handle */}
        <div className="mt-5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-1">
            <span className="text-xs font-semibold text-[#FFFFFF]">
              1. Pick your custom short URL
            </span>
            {checkStatus.state !== 'idle' && (
              <span
                className={`inline-flex items-center gap-1 font-mono-tabular text-[11px] ${
                  checkStatus.state === 'available' || checkStatus.state === 'yours'
                    ? 'text-emerald-400'
                    : checkStatus.state === 'checking'
                    ? 'text-[#A3A3A3]'
                    : 'text-amber-300'
                }`}
              >
                {checkStatus.state === 'checking' ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : checkStatus.state === 'available' || checkStatus.state === 'yours' ? (
                  <Check className="h-3 w-3" />
                ) : (
                  <AlertCircle className="h-3 w-3" />
                )}
                {checkStatus.message}
              </span>
            )}
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="flex min-h-[44px] min-w-0 flex-1 items-center overflow-hidden rounded-[2px] border border-[#262626] bg-[#000000] focus-within:border-[#FFE100]">
              <span className="hidden shrink-0 border-r border-[#242424] bg-[#0E0E0E] px-3 py-2.5 font-mono-tabular text-[11px] text-[#737373] sm:inline">
                {hostPrefix}
              </span>
              <span className="shrink-0 pl-3 font-mono-tabular text-xs text-[#737373] sm:hidden">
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
                aria-label="Custom short URL handle"
                className="min-w-0 flex-1 bg-transparent px-2.5 py-2.5 font-mono-tabular text-base text-white placeholder-[#565D68] focus:outline-none sm:text-xs"
              />
            </div>
            <button
              type="button"
              disabled={
                savingSlug || checkStatus.state === 'taken' || checkStatus.state === 'invalid'
              }
              onClick={handleSaveCustomSlug}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-[2px] border border-[#FFE100]/50 bg-[#141414] px-4 py-2.5 text-xs font-bold text-[#FFE100] transition-colors hover:bg-[#FFE100] hover:text-black disabled:opacity-45 whitespace-nowrap cursor-pointer"
            >
              {savingSlug ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              {savingSlug ? 'Saving…' : 'Save Short Link'}
            </button>
          </div>
        </div>

        {/* Step 2: Copy Live Short URL */}
        <div className="mt-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-1">
            <span className="text-xs font-semibold text-[#FFFFFF]">
              2. Copy & paste in Instagram Bio → Links
            </span>
            <span className="font-mono-tabular text-[11px] text-[#737373]">
              Short · Public · Works everywhere
            </span>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              readOnly
              value={shareUrl}
              onFocus={(e) => e.currentTarget.select()}
              aria-label="Shareable Instagram profile link"
              className="min-h-[44px] min-w-0 flex-1 rounded-[2px] border border-[#262626] bg-[#000000] px-3.5 py-2.5 font-mono-tabular text-base sm:text-xs text-[#C7CDD6]"
            />
            <button
              type="button"
              onClick={() => copyText(shareUrl, 'link')}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-[2px] bg-[#FFE100] px-4 py-2.5 text-xs font-bold text-[#000000] transition-colors hover:bg-[#E6CA00] whitespace-nowrap cursor-pointer"
            >
              {copiedLink ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copiedLink ? 'Link Copied' : 'Copy Link'}
            </button>
          </div>
        </div>

        {/* Step 3: Copy Bio Text + Preview Link */}
        <div className="mt-5 grid grid-cols-1 gap-3 border-t border-[#242424] pt-5 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => copyText(bioSnippet, 'bio')}
            className="flex items-center justify-between gap-3 rounded-sm border border-[#262626] bg-[#121212] px-4 py-3 text-left transition-colors hover:border-[#3E4554] cursor-pointer"
          >
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#FFFFFF]">
                {copiedBio ? 'Bio Text Copied' : 'Copy IG Bio Text'}
              </div>
              <div className="mt-0.5 text-[11px] text-[#A3A3A3]">
                Includes PB, badges & HYPE XP
              </div>
            </div>
            {copiedBio ? (
              <Check className="h-4 w-4 shrink-0 text-emerald-400" />
            ) : (
              <Copy className="h-4 w-4 shrink-0 text-[#A3A3A3]" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenPreview}
            className="flex items-center justify-between gap-3 rounded-sm border border-[#262626] bg-[#121212] px-4 py-3 text-left transition-colors hover:border-[#3E4554] cursor-pointer"
          >
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#FFFFFF]">Open Public Page</div>
              <div className="mt-0.5 text-[11px] text-[#A3A3A3]">
                See what followers view at /u/{activeSlug}
              </div>
            </div>
            <ExternalLink className="h-4 w-4 shrink-0 text-[#FFE100]" />
          </button>
        </div>

        {/* Step 4: Story & Feed Exports */}
        <div className="mt-4 rounded-sm border border-[#242424] bg-[#080808] p-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#FFFFFF]">
                <Smartphone className="h-3.5 w-3.5 text-[#FFE100]" />
                Share on Instagram Story with Link Sticker
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-[#A3A3A3]">
                Download the 9:16 Story card, upload to Stories, add the Link sticker at the bottom
                zone, and paste your short link.
              </p>
            </div>
          </div>

          <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              disabled={downloading !== null}
              onClick={() => handleDownload('story')}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[2px] border border-[#262626] bg-[#161616] px-4 py-2.5 text-xs font-semibold text-[#FFFFFF] transition-colors hover:border-[#FFE100] disabled:opacity-50 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-[#FFE100]" />
              {downloading === 'story' ? 'Rendering 9:16…' : 'Download Story Card (9:16)'}
            </button>
            <button
              type="button"
              disabled={downloading !== null}
              onClick={() => handleDownload('post')}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[2px] border border-[#262626] bg-[#111111] px-4 py-2.5 text-xs font-medium text-[#C7CDD6] transition-colors hover:border-[#3F4655] hover:text-white disabled:opacity-50 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              {downloading === 'post' ? 'Rendering 4:5…' : 'Download Feed Card (4:5)'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
