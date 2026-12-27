import { useEffect, useState, type FormEvent } from 'react';
import { ArrowDown, ArrowRight, Camera, ExternalLink, Instagram, Menu, ShieldCheck, Trophy, X } from 'lucide-react';
import type { CardThemeId } from '../types';
import { CARD_THEMES, BADGE_DEFINITIONS, slugifyHandle } from '../lib/badges';
import { ARENA_IMAGES } from '../lib/images';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { AthleteCard } from './AthleteCard';

interface AuthLandingProps {
  initialError?: string;
  onStartInstantPass: (seed: {
    fullName: string;
    city: string;
    crew: string;
    division: string;
    cardTheme: CardThemeId;
    handle: string;
    tagline: string;
  }) => void;
}

const PREVIEW_RACES = [
  {
    id: 'prev-1',
    user_id: 'preview',
    race: 'HYROX Delhi Open',
    city: 'Delhi',
    division: 'Open Men',
    date: '2026-11-15',
    time: '01:12:44',
    status: 'verified' as const,
  },
  {
    id: 'prev-2',
    user_id: 'preview',
    race: 'Mumbai Doubles',
    city: 'Mumbai',
    division: 'Doubles Men',
    date: '2026-10-18',
    time: '01:06:19',
    status: 'verified' as const,
  },
];

const HYROX_STATIONS = [
  { idx: '01', name: 'SkiErg', distance: '1,000 m', open: 'Standard resistance', pro: 'Standard resistance' },
  { idx: '02', name: 'Sled Push', distance: '50 m', open: '102 / 152 kg', pro: '152 / 202 kg' },
  { idx: '03', name: 'Sled Pull', distance: '50 m', open: '78 / 103 kg', pro: '103 / 153 kg' },
  { idx: '04', name: 'Burpee Broad Jump', distance: '80 m', open: 'Bodyweight', pro: 'Bodyweight' },
  { idx: '05', name: 'Rowing', distance: '1,000 m', open: 'Standard damper', pro: 'Standard damper' },
  { idx: '06', name: 'Farmers Carry', distance: '200 m', open: '2 × 16 / 24 kg', pro: '2 × 24 / 32 kg' },
  { idx: '07', name: 'Sandbag Lunges', distance: '100 m', open: '10 / 20 kg', pro: '20 / 30 kg' },
  { idx: '08', name: 'Wall Balls', distance: '100 reps', open: '4 / 6 kg', pro: '6 / 9 kg' },
];

export function AuthLanding({ initialError, onStartInstantPass }: AuthLandingProps) {
  const [mode, setMode] = useState<'signup' | 'login'>('signup');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [divisionSpec, setDivisionSpec] = useState<'open' | 'pro'>('open');
  const [fullName, setFullName] = useState('Aarav Sharma');
  const [city, setCity] = useState('Delhi');
  const [crew, setCrew] = useState('Delhi Hybrid Club');
  const [division, setDivision] = useState('Open Men');
  const [cardTheme, setCardTheme] = useState<CardThemeId>('obsidian');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [googleExternalUrl, setGoogleExternalUrl] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ text: string; ok: boolean } | null>(
    initialError ? { text: initialError, ok: false } : null
  );

  useEffect(() => {
    if (initialError) {
      setFeedback({ text: initialError, ok: false });
    }
  }, [initialError]);

  const liveHandle = slugifyHandle(fullName || 'athlete');

  function scrollToId(id: string) {
    setMobileMenuOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function launchInstant() {
    onStartInstantPass({
      fullName,
      city,
      crew,
      division,
      cardTheme,
      handle: liveHandle,
      tagline: '8 × 1km · 8 stations. Every split earned.',
    });
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFeedback(null);

    if (!supabase || !isSupabaseConfigured) {
      setFeedback({
        text: 'Email sign-in is temporarily unavailable. You can continue with Instant Pass below.',
        ok: false,
      });
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || password.length < 8) {
      setFeedback({
        text: 'Enter a valid email address and a password with at least 8 characters.',
        ok: false,
      });
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (error) {
          setFeedback({ text: error.message, ok: false });
        }
      } else {
        try {
          sessionStorage.setItem(
            'hype_pending_style',
            JSON.stringify({ cardTheme, handle: liveHandle })
          );
        } catch {
          // Ignore
        }
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: {
              full_name: fullName.trim() || cleanEmail.split('@')[0],
              city: city.trim(),
              crew: crew.trim(),
              division: division.trim(),
            },
          },
        });
        if (error) {
          setFeedback({ text: error.message, ok: false });
        } else if (!data.session) {
          setFeedback({
            text: 'Account created. Check your inbox to confirm your email, then sign in.',
            ok: true,
          });
        }
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogleAuth() {
    setFeedback(null);
    setGoogleExternalUrl(null);
    if (!supabase || !isSupabaseConfigured) {
      setFeedback({
        text: 'Google sign-in is temporarily unavailable. You can continue with Instant Pass below.',
        ok: false,
      });
      return;
    }

    const redirectTo = `${window.location.origin}/`;
    const isInsideIframe = (() => {
      try {
        return window.self !== window.top;
      } catch {
        return true;
      }
    })();

    setGoogleLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          skipBrowserRedirect: isInsideIframe,
          queryParams: { prompt: 'select_account' },
        },
      });
      if (error) {
        setFeedback({ text: error.message, ok: false });
        return;
      }
      if (isInsideIframe && data?.url) {
        setGoogleExternalUrl(data.url);
        setFeedback({
          text: 'Google blocks sign-in inside preview frames. Tap "Open Google Sign-In" below to continue in a new tab.',
          ok: true,
        });
      }
    } catch {
      setFeedback({
        text: 'Could not start Google sign-in. Please open the app in a full browser tab and try again.',
        ok: false,
      });
    } finally {
      setGoogleLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Clean 3-Zone Industrial Top Bar with Mobile Drawer */}
      <header className="sticky top-0 z-40 border-b border-[#242424] bg-black/95 backdrop-blur-md pt-safe">
        <div className="mx-auto flex h-14 sm:h-16 max-w-[1440px] items-center justify-between gap-4 sm:gap-8 px-4 sm:px-8">
          <a
            href="#top"
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0"
          >
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-[2px] bg-[#FFE100] font-display text-lg font-black text-black leading-none">
              H
            </span>
            <span className="font-display text-xl sm:text-2xl font-black tracking-[0.16em] leading-none text-white">
              HYPE
            </span>
          </a>

          <nav className="hidden md:flex items-center gap-7 lg:gap-9 text-xs font-semibold uppercase tracking-[0.12em] text-[#A3A3A3]">
            <button
              type="button"
              onClick={() => scrollToId('format')}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-[#FFE100] cursor-pointer"
            >
              The Format
            </button>
            <button
              type="button"
              onClick={() => scrollToId('showcase')}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-[#FFE100] cursor-pointer"
            >
              Proof Engine
            </button>
            <button
              type="button"
              onClick={() => scrollToId('claim')}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-[#FFE100] cursor-pointer"
            >
              Card Forge
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('login');
                scrollToId('claim');
              }}
              className="whitespace-nowrap shrink-0 transition-colors hover:text-[#FFE100] cursor-pointer"
            >
              Sign In
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => scrollToId('claim')}
              className="rounded-[2px] bg-[#FFE100] px-3.5 sm:px-4 py-2 text-xs font-black uppercase tracking-[0.06em] text-black transition-colors hover:bg-[#E6CA00] whitespace-nowrap shrink-0 min-h-[38px] cursor-pointer"
            >
              Claim Pass
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="inline-flex md:hidden h-9 w-9 items-center justify-center rounded-[2px] border border-[#2C2C2C] text-white hover:border-[#FFE100] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Drawer */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="border-t border-[#242424] bg-[#060606] px-4 py-3 md:hidden"
          >
            <div className="flex flex-col divide-y divide-[#1A1A1A]">
              <button
                type="button"
                onClick={() => scrollToId('format')}
                className="flex min-h-[44px] items-center justify-between text-xs font-semibold uppercase tracking-[0.12em] text-[#D4D4D4] hover:text-[#FFE100] cursor-pointer"
              >
                The Format
                <ArrowRight className="h-3.5 w-3.5 text-[#737373]" />
              </button>
              <button
                type="button"
                onClick={() => scrollToId('showcase')}
                className="flex min-h-[44px] items-center justify-between text-xs font-semibold uppercase tracking-[0.12em] text-[#D4D4D4] hover:text-[#FFE100] cursor-pointer"
              >
                Proof Engine
                <ArrowRight className="h-3.5 w-3.5 text-[#737373]" />
              </button>
              <button
                type="button"
                onClick={() => scrollToId('claim')}
                className="flex min-h-[44px] items-center justify-between text-xs font-semibold uppercase tracking-[0.12em] text-[#D4D4D4] hover:text-[#FFE100] cursor-pointer"
              >
                Card Forge
                <ArrowRight className="h-3.5 w-3.5 text-[#737373]" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  scrollToId('claim');
                }}
                className="flex min-h-[44px] items-center justify-between text-xs font-semibold uppercase tracking-[0.12em] text-[#FFE100] cursor-pointer"
              >
                Sign In
                <ArrowRight className="h-3.5 w-3.5 text-[#FFE100]" />
              </button>
            </div>
          </nav>
        )}
      </header>

      {/* FULL-BLEED CINEMATIC ARENA HERO */}
      <section
        id="top"
        className="relative flex min-h-[540px] items-end overflow-hidden border-b border-[#242424] sm:min-h-[620px] lg:min-h-[700px]"
      >
        <img
          src={ARENA_IMAGES.heroArena}
          alt="Indoor hybrid fitness race arena with black running lanes and yellow markings"
          className="absolute inset-0 h-full w-full object-cover object-center contrast-110"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/75 to-black/40" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/40 to-transparent" />

        <div className="relative mx-auto w-full max-w-[1440px] px-4 pb-10 pt-16 sm:px-8 sm:pb-16 sm:pt-24 lg:pb-20">
          <div className="max-w-3xl">
            <p className="font-mono-tabular text-[10px] font-bold uppercase leading-snug tracking-[0.08em] text-[#FFE100] sm:text-xs sm:tracking-[0.16em]">
              8 × 1KM Run · 8 Functional Stations · Verified Global Record
            </p>
            <h1 className="mt-2.5 font-display text-[clamp(1.95rem,8vw,4.9rem)] font-black uppercase leading-[0.98] tracking-[-0.03em] text-white text-balance sm:mt-4 sm:leading-[0.94]">
              Own the arena. Wear your time.
            </h1>
            <p className="mt-4 sm:mt-5 max-w-xl text-sm leading-relaxed text-[#D4D4D4] sm:text-base lg:text-lg">
              Build an official-grade athlete card, verify your finisher medal, certificate, band,
              or timing board with AI, track race-prep goals, and drop your live card link into
              your Instagram bio.
            </p>

            <div className="mt-7 sm:mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
              <button
                type="button"
                onClick={launchInstant}
                className="inline-flex min-h-[48px] w-full sm:w-auto items-center justify-center gap-2.5 rounded-[2px] bg-[#FFE100] px-7 py-3.5 text-sm font-black uppercase tracking-[0.06em] text-black transition-colors hover:bg-[#E6CA00] cursor-pointer"
              >
                Launch Athlete Pass
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollToId('claim')}
                className="inline-flex min-h-[48px] w-full sm:w-auto items-center justify-center gap-2 rounded-[2px] border border-white/30 bg-black/55 px-6 py-3.5 text-sm font-bold uppercase tracking-[0.06em] text-white backdrop-blur-sm transition-colors hover:border-[#FFE100] hover:text-[#FFE100] cursor-pointer"
              >
                Customize Card
                <ArrowDown className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Grounded Metric Strip */}
          <div className="mt-9 grid grid-cols-2 gap-x-4 gap-y-4 border-t border-white/15 pt-5 sm:mt-14 sm:grid-cols-4 sm:gap-6 lg:max-w-4xl">
            <div className="min-w-0">
              <div className="font-mono-tabular text-lg font-bold leading-tight text-white min-[400px]:text-xl sm:text-2xl lg:text-3xl">
                8 × 1KM
              </div>
              <div className="mt-0.5 text-[11px] leading-snug text-[#A3A3A3] sm:text-xs">
                Standardized run legs
              </div>
            </div>
            <div className="min-w-0">
              <div className="font-mono-tabular text-lg font-bold leading-tight text-[#FFE100] min-[400px]:text-xl sm:text-2xl lg:text-3xl">
                {BADGE_DEFINITIONS.length} Badges
              </div>
              <div className="mt-0.5 text-[11px] leading-snug text-[#A3A3A3] sm:text-xs">
                Earned from verified proof
              </div>
            </div>
            <div className="min-w-0">
              <div className="font-mono-tabular text-lg font-bold leading-tight text-white min-[400px]:text-xl sm:text-2xl lg:text-3xl">
                5 Finishes
              </div>
              <div className="mt-0.5 text-[11px] leading-snug text-[#A3A3A3] sm:text-xs">
                Arena Night to Carbon
              </div>
            </div>
            <div className="min-w-0">
              <div className="font-mono-tabular text-lg font-bold leading-tight text-white min-[400px]:text-xl sm:text-2xl lg:text-3xl">
                9:16 Ready
              </div>
              <div className="mt-0.5 text-[11px] leading-snug text-[#A3A3A3] sm:text-xs">
                IG bio link + Story PNG
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Industrial Accent Divider */}
      <div className="hyrox-rule h-2 w-full opacity-90" aria-hidden="true" />

      {/* DOCUMENTARY EDITORIAL BENTO SHOWCASE */}
      <section id="showcase" className="mx-auto max-w-[1440px] px-4 py-12 sm:px-8 sm:py-16 lg:py-24">
        <div className="flex flex-wrap items-end justify-between gap-4 sm:gap-6 border-b border-[#242424] pb-5 sm:pb-6">
          <div>
            <p className="font-mono-tabular text-[10px] font-bold uppercase tracking-[0.1em] text-[#FFE100] sm:text-xs sm:tracking-[0.18em]">
              Built for Hybrid Athletes
            </p>
            <h2 className="mt-1.5 font-display text-[clamp(1.5rem,5.5vw,2.75rem)] font-black uppercase leading-[1.02] tracking-[-0.025em] text-balance sm:mt-2 sm:leading-[0.98]">
              Zero guesswork. Every finish verified.
            </h2>
          </div>
          <p className="max-w-md text-sm text-[#A3A3A3]">
            From sled push prep to crossing the finish tunnel with a medal — everything lives on one
            high-contrast public profile.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Primary Wide Feature Card */}
          <article className="group relative flex min-h-[320px] flex-col justify-end overflow-hidden rounded-sm border border-[#242424] bg-[#0A0A0A] sm:min-h-[360px] lg:col-span-7">
            <img
              src={ARENA_IMAGES.finisherMedal}
              alt="Heavy matte black finisher medal and GPS watch on concrete"
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/70 to-black/15" />
            <div className="relative z-10 p-5 sm:p-7">
              <span className="font-mono-tabular text-[10px] font-bold uppercase tracking-[0.1em] text-[#FFE100] sm:text-xs sm:tracking-[0.16em]">
                01. AI Proof Verification
              </span>
              <h3 className="mt-1.5 font-display text-[clamp(1.5rem,3.6vw,2.25rem)] font-black uppercase leading-[1.02] text-white">
                Snap your medal or watch split
              </h3>
              <p className="mt-2 max-w-lg text-xs sm:text-sm leading-relaxed text-[#D4D4D4]">
                Upload a finisher medal, Garmin or Strava summary, or race timing board. Proofs are
                verified automatically and unlock matching performance badges.
              </p>
            </div>
          </article>

          {/* Secondary Stack Right */}
          <article className="group relative flex min-h-[320px] flex-col justify-end overflow-hidden rounded-sm border border-[#242424] bg-[#0A0A0A] sm:min-h-[360px] lg:col-span-5">
            <img
              src={ARENA_IMAGES.sledPush}
              alt="Athlete pushing a heavy weighted black sled down a yellow striped lane"
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/75 to-black/15" />
            <div className="relative z-10 p-5 sm:p-7">
              <span className="font-mono-tabular text-[10px] font-bold uppercase tracking-[0.1em] text-[#FFE100] sm:text-xs sm:tracking-[0.16em]">
                02. Race-Prep Goals
              </span>
              <h3 className="mt-1.5 font-display text-[clamp(1.45rem,3.2vw,1.95rem)] font-black uppercase leading-[1.04] text-white">
                Track every kilometer & station
              </h3>
              <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[#D4D4D4]">
                Log weekly run volume, sled blocks, and wall balls with a 14-day training pulse.
              </p>
            </div>
          </article>

          {/* Wide Bottom Card: Instagram Bio Link */}
          <article className="group relative overflow-hidden rounded-sm border border-[#242424] bg-[#0A0A0A] lg:col-span-12">
            <div className="grid grid-cols-1 items-stretch lg:grid-cols-12">
              <div className="relative h-56 overflow-hidden sm:h-64 lg:col-span-5 lg:h-auto lg:min-h-[280px]">
                <img
                  src={ARENA_IMAGES.wallBalls}
                  alt="Athlete performing wall balls under arena spotlight with chalk dust"
                  className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent lg:bg-gradient-to-r lg:from-transparent lg:via-black/25 lg:to-black" />
              </div>
              <div className="flex flex-col justify-center p-5 sm:p-8 lg:col-span-7 lg:p-10">
                <span className="font-mono-tabular text-[10px] font-bold uppercase tracking-[0.1em] text-[#FFE100] sm:text-xs sm:tracking-[0.16em]">
                  03. Instagram Bio & Story Link Kit
                </span>
                <h3 className="mt-2 font-display text-[clamp(1.65rem,4vw,2.75rem)] font-black uppercase leading-[0.96] tracking-[-0.025em] text-white">
                  Turn your profile link into a flex.
                </h3>
                <p className="mt-3 max-w-xl text-xs sm:text-sm leading-relaxed text-[#A3A3A3]">
                  Drop one clean link in your Instagram bio so followers, coaches, and race crews
                  see your custom card, verified personal best, and unlocked badge wall. Export a
                  9:16 Story PNG with a built-in Link Sticker placement zone in one click.
                </p>
                <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-[#242424] pt-4 text-xs font-medium text-[#D4D4D4] sm:mt-6 sm:pt-5">
                  <span className="inline-flex items-center gap-2">
                    <Instagram className="h-4 w-4 shrink-0 text-[#FFE100]" />
                    Bio link & formatted copy
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <Camera className="h-4 w-4 shrink-0 text-[#FFE100]" />
                    1080×1920 Story card PNG
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-[#FFE100]" />
                    Public verified record only
                  </span>
                </div>
              </div>
            </div>
          </article>
        </div>
      </section>

      {/* INTERACTIVE 8-STATION RACE FORMAT STRIP */}
      <section id="format" className="border-y border-[#242424] bg-[#080808]">
        <div className="mx-auto max-w-[1440px] px-4 py-12 sm:px-8 sm:py-16">
          <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
            <div>
              <p className="font-mono-tabular text-[10px] font-bold uppercase tracking-[0.1em] text-[#FFE100] sm:text-xs sm:tracking-[0.18em]">
                The Race Format
              </p>
              <h2 className="mt-1.5 font-display text-[clamp(1.5rem,5.2vw,2.5rem)] font-black uppercase leading-[1.02] tracking-[-0.025em]">
                8 runs. 8 workout stations.
              </h2>
            </div>

            <div className="grid w-full grid-cols-2 items-center gap-1 rounded-[2px] border border-[#2A2A2A] bg-black p-1 sm:flex sm:w-auto" role="group" aria-label="Division standards">
              <button
                type="button"
                onClick={() => setDivisionSpec('open')}
                className={`min-h-[38px] rounded-[2px] px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.05em] transition-colors whitespace-nowrap sm:px-4 sm:text-xs sm:tracking-wider cursor-pointer ${
                  divisionSpec === 'open' ? 'bg-[#FFE100] text-black' : 'text-[#A3A3A3] hover:text-white'
                }`}
              >
                Open Standards
              </button>
              <button
                type="button"
                onClick={() => setDivisionSpec('pro')}
                className={`min-h-[38px] rounded-[2px] px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.05em] transition-colors whitespace-nowrap sm:px-4 sm:text-xs sm:tracking-wider cursor-pointer ${
                  divisionSpec === 'pro' ? 'bg-[#FFE100] text-black' : 'text-[#A3A3A3] hover:text-white'
                }`}
              >
                Pro Standards
              </button>
            </div>
          </div>

          <div className="mt-7 sm:mt-8 grid grid-cols-1 gap-px border border-[#222222] bg-[#222222] min-[420px]:grid-cols-2 lg:grid-cols-4">
            {HYROX_STATIONS.map((st) => (
              <div key={st.idx} className="flex flex-col bg-[#0B0B0B] p-4 sm:p-5 transition-colors hover:bg-[#121212]">
                <div className="flex items-baseline justify-between gap-2 font-mono-tabular text-xs">
                  <span className="font-bold text-[#FFE100]">{st.idx}</span>
                  <span className="text-[#888888]">{st.distance}</span>
                </div>
                <div className="mt-2.5 font-display text-lg sm:text-xl lg:text-2xl font-black uppercase leading-tight tracking-[-0.015em] text-white">
                  {st.name}
                </div>
                <div className="mt-1 font-mono-tabular text-xs text-[#A3A3A3]">
                  {divisionSpec === 'open' ? st.open : st.pro}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* INTERACTIVE CARD FORGE + CLAIM PROFILE SPLIT */}
      <main id="claim" className="mx-auto max-w-[1440px] px-4 py-12 sm:px-8 sm:py-16 lg:py-24">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left: Live Interactive Athlete Card Preview */}
          <section className="lg:col-span-6 lg:sticky lg:top-24">
            <p className="font-mono-tabular text-[10px] font-bold uppercase tracking-[0.1em] text-[#FFE100] sm:text-xs sm:tracking-[0.18em]">
              Live Card Forge
            </p>
            <h2 className="mt-1.5 font-display text-[clamp(1.5rem,5.2vw,2.25rem)] font-black uppercase leading-[1.02] tracking-[-0.025em]">
              Design your pass in real time.
            </h2>
            <p className="mt-2.5 text-sm text-[#A3A3A3]">
              Pick an official finish and type your details — your card updates instantaneously.
            </p>

            {/* Theme Selector Buttons */}
            <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Choose card finish">
              {(Object.keys(CARD_THEMES) as CardThemeId[]).map((id) => {
                const t = CARD_THEMES[id];
                const active = cardTheme === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setCardTheme(id)}
                    className={`inline-flex items-center gap-2 rounded-[2px] border px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                      active
                        ? 'border-[#FFE100] bg-[#FFE100] text-black'
                        : 'border-[#2A2A2A] bg-[#0B0B0B] text-[#CCCCCC] hover:border-white'
                    }`}
                  >
                    <span className="relative h-4 w-4 shrink-0 overflow-hidden rounded-[1px] border border-black/30">
                      <img
                        src={ARENA_IMAGES[t.bgImageKey]}
                        alt=""
                        aria-hidden="true"
                        className="h-full w-full object-cover"
                      />
                    </span>
                    {t.name}
                  </button>
                );
              })}
            </div>

            <div className="mt-5 w-full">
              <AthleteCard
                fullName={fullName || 'Your Name'}
                handle={liveHandle}
                instagramHandle={liveHandle.replace(/^@/, '')}
                tagline="8 × 1km · 8 stations. Every split earned."
                city={city || 'Delhi'}
                crew={crew || 'Delhi Hybrid Club'}
                division={division || 'Open Men'}
                discipline={division || 'HYROX Open'}
                themeId={cardTheme}
                races={PREVIEW_RACES}
                earnedBadges={['first', 'sub75', 'duo', 'city']}
                pinnedBadges={['first', 'sub75', 'city']}
              />
            </div>
          </section>

          {/* Right: Sharp Registration & Sign-In Panel */}
          <section className="lg:col-span-6">
            <div className="rounded-sm border border-[#262626] bg-[#0B0B0B] p-5 sm:p-8">
              <h2 className="font-display text-[clamp(1.4rem,4.8vw,1.9rem)] font-black uppercase leading-[1.04] tracking-[-0.02em] text-white">
                {mode === 'signup' ? 'Create your account' : 'Sign in to HYPE'}
              </h2>
              <p className="mt-1 text-sm text-[#A3A3A3]">
                {mode === 'signup'
                  ? 'Sign up free to claim your custom short link, verify finishes, and earn badges.'
                  : 'Welcome back. Sign in to track goals, streaks, and your verified card.'}
              </p>

              {/* Mode Switcher */}
              <div className="mt-6 grid grid-cols-2 gap-1 rounded-[2px] border border-[#242424] bg-black p-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    setFeedback(null);
                  }}
                  className={`min-h-[40px] py-2 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                    mode === 'signup'
                      ? 'bg-white text-black'
                      : 'text-[#A3A3A3] hover:text-white'
                  }`}
                >
                  Sign Up
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setFeedback(null);
                  }}
                  className={`min-h-[40px] py-2 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                    mode === 'login'
                      ? 'bg-white text-black'
                      : 'text-[#A3A3A3] hover:text-white'
                  }`}
                >
                  Sign In
                </button>
              </div>

              {/* Google Sign-In Primary Button */}
              <button
                type="button"
                onClick={handleGoogleAuth}
                disabled={googleLoading}
                className="mt-5 flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-[2px] bg-white px-4 py-3 text-sm font-bold text-black transition-colors hover:bg-[#E5E5E5] disabled:opacity-60 cursor-pointer"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                  />
                </svg>
                {googleLoading ? 'Connecting to Google…' : 'Continue with Google'}
              </button>

              {googleExternalUrl && (
                <a
                  href={googleExternalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2.5 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[2px] border border-[#FFE100] bg-[#FFE100]/10 px-4 py-2.5 text-xs font-bold uppercase tracking-[0.06em] text-[#FFE100] transition-colors hover:bg-[#FFE100] hover:text-black"
                >
                  Open Google Sign-In in New Tab
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                </a>
              )}

              <div className="my-5 flex items-center gap-3 font-mono-tabular text-[10px] uppercase tracking-[0.08em] text-[#666666] sm:text-[11px] sm:tracking-wider">
                <span className="h-px flex-1 bg-[#242424]" />
                <span className="whitespace-nowrap">or continue with email</span>
                <span className="h-px flex-1 bg-[#242424]" />
              </div>

              <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
                {mode === 'signup' && (
                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    <label className="block sm:col-span-2">
                      <span className="text-xs font-semibold text-[#A3A3A3]">Full Name</span>
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        maxLength={60}
                        required
                        placeholder="Aarav Sharma"
                        className="mt-1.5 min-h-[44px] w-full rounded-[2px] border border-[#2C2C2C] bg-black px-3.5 py-2.5 text-base sm:text-sm text-white placeholder-[#555555] focus:border-[#FFE100]"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold text-[#A3A3A3]">City</span>
                      <input
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        maxLength={40}
                        placeholder="Delhi"
                        className="mt-1.5 min-h-[44px] w-full rounded-[2px] border border-[#2C2C2C] bg-black px-3.5 py-2.5 text-base sm:text-sm text-white placeholder-[#555555] focus:border-[#FFE100]"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold text-[#A3A3A3]">Crew / Club</span>
                      <input
                        type="text"
                        value={crew}
                        onChange={(e) => setCrew(e.target.value)}
                        maxLength={50}
                        placeholder="Delhi Hybrid Club"
                        className="mt-1.5 min-h-[44px] w-full rounded-[2px] border border-[#2C2C2C] bg-black px-3.5 py-2.5 text-base sm:text-sm text-white placeholder-[#555555] focus:border-[#FFE100]"
                      />
                    </label>
                    <label className="block sm:col-span-2">
                      <span className="text-xs font-semibold text-[#A3A3A3]">Division</span>
                      <input
                        type="text"
                        value={division}
                        onChange={(e) => setDivision(e.target.value)}
                        maxLength={35}
                        placeholder="Open Men"
                        className="mt-1.5 min-h-[44px] w-full rounded-[2px] border border-[#2C2C2C] bg-black px-3.5 py-2.5 text-base sm:text-sm text-white placeholder-[#555555] focus:border-[#FFE100]"
                      />
                    </label>
                  </div>
                )}

                <label className="block">
                  <span className="text-xs font-semibold text-[#A3A3A3]">Email</span>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoComplete="email"
                    placeholder="athlete@example.com"
                    className="mt-1.5 min-h-[44px] w-full rounded-[2px] border border-[#2C2C2C] bg-black px-3.5 py-2.5 text-base sm:text-sm text-white placeholder-[#555555] focus:border-[#FFE100]"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-semibold text-[#A3A3A3]">Password</span>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={8}
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    placeholder="Minimum 8 characters"
                    className="mt-1.5 min-h-[44px] w-full rounded-[2px] border border-[#2C2C2C] bg-black px-3.5 py-2.5 text-base sm:text-sm text-white placeholder-[#555555] focus:border-[#FFE100]"
                  />
                </label>

                {feedback && (
                  <div
                    role="alert"
                    className={`rounded-[2px] border px-3.5 py-2.5 text-xs leading-relaxed ${
                      feedback.ok
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                        : 'border-red-500/40 bg-red-500/10 text-red-300'
                    }`}
                  >
                    {feedback.text}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="min-h-[48px] w-full rounded-[2px] bg-[#FFE100] px-4 py-3 text-sm font-black uppercase tracking-[0.06em] text-black transition-colors hover:bg-[#E6CA00] disabled:opacity-50 cursor-pointer"
                >
                  {submitting
                    ? 'Please wait…'
                    : mode === 'signup'
                    ? 'Sign Up'
                    : 'Sign In'}
                </button>
              </form>

              <div className="mt-5 border-t border-[#1F1F1F] pt-4 text-center">
                <button
                  type="button"
                  onClick={launchInstant}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A3A3A3] transition-colors hover:text-[#FFE100] cursor-pointer"
                >
                  Preview without an account (Instant Pass)
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </section>
        </div>
      </main>

      {/* Quiet Industrial Footer */}
      <footer className="border-t border-[#242424] bg-black pb-safe">
        <div className="mx-auto flex max-w-[1440px] flex-col items-start justify-between gap-4 px-4 py-7 sm:flex-row sm:flex-wrap sm:items-center sm:px-8 sm:py-8">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-[2px] bg-[#FFE100] font-display text-base font-black leading-none text-black">
              H
            </span>
            <span className="font-display text-xl font-black leading-none tracking-[0.12em] sm:tracking-[0.16em]">
              HYPE
            </span>
            <span className="text-xs text-[#737373]">Hybrid Performance, Earned</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-[#737373]">
            <Trophy className="h-3.5 w-3.5 shrink-0 text-[#FFE100]" />
            Independent athlete card & workout verification platform.
          </div>
        </div>
      </footer>
    </div>
  );
}
