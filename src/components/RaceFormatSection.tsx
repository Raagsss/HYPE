import { useMemo, useState } from 'react';
import { ARENA_IMAGES } from '../lib/images';

interface StationDef {
  idx: string;
  name: string;
  shortName: string;
  distance: string;
  openWomen: string;
  openMen: string;
  proWomen: string;
  proMen: string;
  avgSplit: string;
  focus: string;
  cue: string;
  imageKey: 'heroArena' | 'sledPush' | 'wallBalls' | 'finisherMedal';
}

const STATIONS: StationDef[] = [
  {
    idx: '01',
    name: 'SkiErg',
    shortName: 'Ski',
    distance: '1,000 m',
    openWomen: 'Damper 5–7',
    openMen: 'Damper 7–8',
    proWomen: 'Damper 6–8',
    proMen: 'Damper 8–9',
    avgSplit: '04:15',
    focus: 'Lats · Triceps · Core',
    cue: 'Set a steady stroke rate early — stay 5 seconds slower than your 1k PR so your heart rate stays controlled into Run 2.',
    imageKey: 'heroArena',
  },
  {
    idx: '02',
    name: 'Sled Push',
    shortName: 'Push',
    distance: '50 m',
    openWomen: '102 kg',
    openMen: '152 kg',
    proWomen: '152 kg',
    proMen: '202 kg',
    avgSplit: '02:45',
    focus: 'Quads · Glutes · Shoulders',
    cue: 'Lock elbows tight or rest forearms on the poles. Break each lane into 12.5 m surges with short, rhythmic steps and deliberate exhales.',
    imageKey: 'sledPush',
  },
  {
    idx: '03',
    name: 'Sled Pull',
    shortName: 'Pull',
    distance: '50 m',
    openWomen: '78 kg',
    openMen: '103 kg',
    proWomen: '103 kg',
    proMen: '153 kg',
    avgSplit: '04:30',
    focus: 'Posterior Chain · Grip',
    cue: 'Stay inside the box. Lean back with straight arms using hip drive and steady backward steps instead of burning out your biceps.',
    imageKey: 'sledPush',
  },
  {
    idx: '04',
    name: 'Burpee Broad Jump',
    shortName: 'BBJ',
    distance: '80 m',
    openWomen: 'Bodyweight',
    openMen: 'Bodyweight',
    proWomen: 'Bodyweight',
    proMen: 'Bodyweight',
    avgSplit: '04:20',
    focus: 'Full Body · Aerobic Power',
    cue: 'Step up instead of snapping both feet forward if your legs feel heavy. Keep jump distance consistent and breathe on every reset.',
    imageKey: 'heroArena',
  },
  {
    idx: '05',
    name: 'Rowing',
    shortName: 'Row',
    distance: '1,000 m',
    openWomen: 'Damper 5–6',
    openMen: 'Damper 6–8',
    proWomen: 'Damper 6–7',
    proMen: 'Damper 7–8',
    avgSplit: '04:25',
    focus: 'Legs · Back · Recovery',
    cue: 'Treat Row as an active breathing reset at the halfway mark. Smooth 24–28 strokes per minute beats erratic sprinting.',
    imageKey: 'finisherMedal',
  },
  {
    idx: '06',
    name: 'Farmers Carry',
    shortName: 'Carry',
    distance: '200 m',
    openWomen: '2 × 16 kg',
    openMen: '2 × 24 kg',
    proWomen: '2 × 24 kg',
    proMen: '2 × 32 kg',
    avgSplit: '02:05',
    focus: 'Grip · Traps · Midline',
    cue: 'Walk fast with shoulders packed down and a tall chest. Aim for an unbroken carry — stopping steals more time than easing pace slightly.',
    imageKey: 'heroArena',
  },
  {
    idx: '07',
    name: 'Sandbag Lunges',
    shortName: 'Lunge',
    distance: '100 m',
    openWomen: '10 kg',
    openMen: '20 kg',
    proWomen: '20 kg',
    proMen: '30 kg',
    avgSplit: '04:40',
    focus: 'Glutes · Quads · Balance',
    cue: 'Kiss the back knee softly to the turf on every rep to avoid no-reps. Stand tall through the front heel before stepping forward.',
    imageKey: 'sledPush',
  },
  {
    idx: '08',
    name: 'Wall Balls',
    shortName: 'WB',
    distance: '100 reps',
    openWomen: '4 kg',
    openMen: '6 kg',
    proWomen: '6 kg',
    proMen: '9 kg',
    avgSplit: '05:15',
    focus: 'Legs · Shoulders · Grit',
    cue: 'Pre-plan sets like 30–25–20–15–10 with quick 5-second breaths. Hit full depth below parallel so every single shot counts.',
    imageKey: 'wallBalls',
  },
];

function StationIcon({ idx, active }: { idx: string; active: boolean }) {
  const stroke = active ? '#FFE100' : '#737373';
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke={stroke}
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0 transition-colors"
    >
      {idx === '01' && (
        <>
          <line x1="6" y1="3" x2="6" y2="21" />
          <line x1="18" y1="3" x2="18" y2="21" />
          <path d="M6 7l6 6 6-6" />
          <line x1="12" y1="13" x2="12" y2="20" />
        </>
      )}
      {idx === '02' && (
        <>
          <line x1="3" y1="18" x2="21" y2="18" />
          <rect x="7" y="12" width="10" height="6" />
          <line x1="16" y1="12" x2="19" y2="6" />
        </>
      )}
      {idx === '03' && (
        <>
          <rect x="13" y="12" width="8" height="6" />
          <line x1="3" y1="15" x2="13" y2="15" />
          <polyline points="6 12 3 15 6 18" />
        </>
      )}
      {idx === '04' && (
        <>
          <path d="M3 18h4l4-8 4 4 3-7 3 11" />
        </>
      )}
      {idx === '05' && (
        <>
          <line x1="3" y1="17" x2="21" y2="17" />
          <circle cx="8" cy="11" r="3" />
          <line x1="11" y1="12" x2="19" y2="12" />
        </>
      )}
      {idx === '06' && (
        <>
          <rect x="4" y="11" width="6" height="8" rx="1" />
          <rect x="14" y="11" width="6" height="8" rx="1" />
          <path d="M5.5 11V8.5a1.5 1.5 0 0 1 3 0V11" />
          <path d="M15.5 11V8.5a1.5 1.5 0 0 1 3 0V11" />
        </>
      )}
      {idx === '07' && (
        <>
          <rect x="5" y="6" width="14" height="5" rx="2.5" />
          <path d="M8 14l2 5" />
          <path d="M16 14l-2 5" />
        </>
      )}
      {idx === '08' && (
        <>
          <circle cx="12" cy="7" r="4" />
          <line x1="4" y1="16" x2="20" y2="16" />
          <polyline points="9 19 12 16 15 19" />
        </>
      )}
    </svg>
  );
}

function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.round(totalSeconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function RaceFormatSection() {
  const [divisionSpec, setDivisionSpec] = useState<'open' | 'pro'>('open');
  const [selectedIdx, setSelectedIdx] = useState('02');
  const [targetMins, setTargetMins] = useState(75);

  const selected = STATIONS.find((s) => s.idx === selectedIdx) || STATIONS[0];

  const splits = useMemo(() => {
    const totalSec = targetMins * 60;
    const runTotal = totalSec * 0.52;
    const stationTotal = totalSec * 0.4;
    const roxTotal = totalSec * 0.08;
    return {
      finishClock: formatClock(totalSec),
      runPerKm: formatClock(runTotal / 8),
      runTotal: formatClock(runTotal),
      avgStation: formatClock(stationTotal / 8),
      stationTotal: formatClock(stationTotal),
      roxTotal: formatClock(roxTotal),
    };
  }, [targetMins]);

  return (
    <section id="format" className="border-y border-[#242424] bg-[#060606]">
      <div className="mx-auto max-w-[1440px] px-4 py-12 sm:px-8 sm:py-16 lg:py-20">
        {/* Header + Standards Switcher */}
        <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
          <div>
            <p className="font-mono-tabular text-[10px] font-bold uppercase tracking-[0.12em] text-[#FFE100] sm:text-xs sm:tracking-[0.18em]">
              The Race Format · 8 × 1km Run + 8 Stations
            </p>
            <h2 className="mt-1.5 font-display text-[clamp(1.5rem,5.2vw,2.65rem)] font-black uppercase leading-[1.02] tracking-[-0.025em] text-white">
              8 runs. 8 workout stations.
            </h2>
          </div>

          <div
            className="grid w-full grid-cols-2 items-center gap-1 rounded-[2px] border border-[#2A2A2A] bg-black p-1 sm:flex sm:w-auto"
            role="group"
            aria-label="Division standards"
          >
            <button
              type="button"
              onClick={() => setDivisionSpec('open')}
              className={`min-h-[38px] rounded-[2px] px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.06em] transition-colors whitespace-nowrap sm:px-4 sm:text-xs cursor-pointer ${
                divisionSpec === 'open' ? 'bg-[#FFE100] text-black' : 'text-[#A3A3A3] hover:text-white'
              }`}
            >
              Open Standards
            </button>
            <button
              type="button"
              onClick={() => setDivisionSpec('pro')}
              className={`min-h-[38px] rounded-[2px] px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.06em] transition-colors whitespace-nowrap sm:px-4 sm:text-xs cursor-pointer ${
                divisionSpec === 'pro' ? 'bg-[#FFE100] text-black' : 'text-[#A3A3A3] hover:text-white'
              }`}
            >
              Pro Standards
            </button>
          </div>
        </div>

        {/* Interactive Race-Course Sequence Strip */}
        <div className="mt-7 overflow-x-auto pb-2">
          <div className="flex min-w-[680px] items-center justify-between gap-1 rounded-[2px] border border-[#1E1E1E] bg-[#0B0B0B] px-3 py-2.5">
            <span className="font-mono-tabular text-[10px] font-bold tracking-wider text-[#FFE100]">
              START
            </span>
            {STATIONS.map((st) => {
              const active = st.idx === selectedIdx;
              return (
                <div key={st.idx} className="flex flex-1 items-center gap-1">
                  <span className="h-px flex-1 bg-[#262626]" />
                  <span className="font-mono-tabular text-[9px] text-[#666666]">1K</span>
                  <span className="h-px flex-1 bg-[#262626]" />
                  <button
                    type="button"
                    onClick={() => setSelectedIdx(st.idx)}
                    className={`rounded-[2px] border px-2 py-1 font-mono-tabular text-[10px] font-bold transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'border-[#FFE100] bg-[#FFE100] text-black'
                        : 'border-[#2A2A2A] bg-black text-[#A3A3A3] hover:border-[#FFE100]/60 hover:text-white'
                    }`}
                  >
                    {st.idx} {st.shortName}
                  </button>
                </div>
              );
            })}
            <span className="h-px w-4 bg-[#262626]" />
            <span className="font-mono-tabular text-[10px] font-bold tracking-wider text-white">
              FINISH
            </span>
          </div>
        </div>

        {/* Enriched Interactive 8-Station Grid */}
        <div className="mt-4 grid grid-cols-1 gap-px border border-[#222222] bg-[#222222] min-[440px]:grid-cols-2 lg:grid-cols-4">
          {STATIONS.map((st) => {
            const active = st.idx === selectedIdx;
            const weights =
              divisionSpec === 'open'
                ? `${st.openWomen} / ${st.openMen}`
                : `${st.proWomen} / ${st.proMen}`;
            return (
              <button
                key={st.idx}
                type="button"
                onClick={() => setSelectedIdx(st.idx)}
                className={`group relative flex flex-col justify-between p-4 sm:p-5 text-left transition-colors cursor-pointer ${
                  active ? 'bg-[#141414]' : 'bg-[#0B0B0B] hover:bg-[#111111]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 top-0 h-[2px] transition-colors ${
                    active ? 'bg-[#FFE100]' : 'bg-transparent group-hover:bg-[#FFE100]/45'
                  }`}
                />

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tabular text-[11px] font-bold text-[#FFE100]">
                      {st.idx} · <span className="text-[#737373]">RUN 1KM →</span>
                    </span>
                    <StationIcon idx={st.idx} active={active} />
                  </div>

                  <div className="mt-3 font-display text-lg sm:text-xl font-black uppercase leading-tight tracking-[-0.015em] text-white">
                    {st.name}
                  </div>

                  <div className="mt-1.5 font-mono-tabular text-xs text-[#C7C7C7]">
                    {st.distance} <span className="text-[#555555]">·</span>{' '}
                    <span className="text-[#9CA3AF]">{weights}</span>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#1D1D1D] pt-2.5 font-mono-tabular text-[11px]">
                  <span className="truncate text-[#737373]">{st.focus}</span>
                  <span className={`shrink-0 font-semibold ${active ? 'text-[#FFE100]' : 'text-[#A3A3A3]'}`}>
                    ~{st.avgSplit}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Live Station Spotlight + Interactive Target-Finish Split Calculator */}
        <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left: Selected Station Deep Dive */}
          <article className="relative flex min-h-[260px] flex-col justify-between overflow-hidden rounded-sm border border-[#242424] bg-[#0B0B0B] p-5 sm:p-7 lg:col-span-7">
            <img
              src={ARENA_IMAGES[selected.imageKey]}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-25 contrast-110"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black via-black/85 to-black/65"
            />

            <div className="relative z-10 flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-mono-tabular text-[10px] font-bold uppercase tracking-[0.14em] text-[#FFE100] sm:text-xs">
                  Station {selected.idx} Spotlight · {selected.focus}
                </p>
                <h3 className="mt-1 font-display text-[clamp(1.45rem,3.6vw,2.25rem)] font-black uppercase leading-none text-white">
                  {selected.name}
                </h3>
              </div>
              <div className="text-left sm:text-right font-mono-tabular">
                <div className="text-[10px] uppercase tracking-wider text-[#888888]">Avg Split</div>
                <div className="text-xl sm:text-2xl font-bold text-[#FFE100]">{selected.avgSplit}</div>
              </div>
            </div>

            <div className="relative z-10 mt-5 space-y-4">
              <p className="max-w-xl text-xs sm:text-sm leading-relaxed text-[#E5E5E5]">
                <span className="font-semibold text-white">Pro cue:</span> {selected.cue}
              </p>

              <div className="grid grid-cols-2 gap-3 border-t border-white/15 pt-4 sm:grid-cols-4">
                <div>
                  <div className="font-mono-tabular text-[10px] uppercase tracking-wider text-[#888888]">
                    Distance
                  </div>
                  <div className="mt-0.5 font-mono-tabular text-sm font-bold text-white">
                    {selected.distance}
                  </div>
                </div>
                <div>
                  <div className="font-mono-tabular text-[10px] uppercase tracking-wider text-[#888888]">
                    Open (W / M)
                  </div>
                  <div className="mt-0.5 font-mono-tabular text-sm font-bold text-white">
                    {selected.openWomen} / {selected.openMen}
                  </div>
                </div>
                <div>
                  <div className="font-mono-tabular text-[10px] uppercase tracking-wider text-[#888888]">
                    Pro (W / M)
                  </div>
                  <div className="mt-0.5 font-mono-tabular text-sm font-bold text-[#FFE100]">
                    {selected.proWomen} / {selected.proMen}
                  </div>
                </div>
                <div>
                  <div className="font-mono-tabular text-[10px] uppercase tracking-wider text-[#888888]">
                    Lead-In
                  </div>
                  <div className="mt-0.5 font-mono-tabular text-sm font-bold text-white">
                    1,000 m run
                  </div>
                </div>
              </div>
            </div>
          </article>

          {/* Right: Interactive Target Finish Pace Calculator */}
          <aside className="flex flex-col justify-between rounded-sm border border-[#242424] bg-[#0B0B0B] p-5 sm:p-7 lg:col-span-5">
            <div>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-mono-tabular text-[10px] font-bold uppercase tracking-[0.14em] text-[#FFE100] sm:text-xs">
                    Split Estimator
                  </p>
                  <h3 className="mt-1 font-display text-lg sm:text-xl font-black uppercase leading-tight text-white">
                    Target finish pace
                  </h3>
                </div>
                <div className="font-mono-tabular text-2xl sm:text-3xl font-bold leading-none text-white">
                  {splits.finishClock}
                </div>
              </div>

              {/* Quick Goal Presets */}
              <div className="mt-4 flex flex-wrap gap-1.5">
                {[
                  { label: 'Sub-65', mins: 64 },
                  { label: 'Sub-75', mins: 74 },
                  { label: 'Sub-90', mins: 89 },
                  { label: '1:45 Goal', mins: 105 },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setTargetMins(preset.mins)}
                    className={`rounded-[2px] border px-2.5 py-1 font-mono-tabular text-[11px] font-semibold transition-colors cursor-pointer ${
                      targetMins === preset.mins
                        ? 'border-[#FFE100] bg-[#FFE100] text-black'
                        : 'border-[#2A2A2A] bg-black text-[#A3A3A3] hover:border-[#FFE100]/60 hover:text-white'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              {/* Slider */}
              <div className="mt-4">
                <input
                  type="range"
                  min={55}
                  max={120}
                  step={1}
                  value={targetMins}
                  onChange={(e) => setTargetMins(Number(e.target.value))}
                  aria-label="Target finish time in minutes"
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-[#242424] accent-[#FFE100]"
                />
                <div className="mt-1.5 flex justify-between font-mono-tabular text-[10px] text-[#666666]">
                  <span>55 min</span>
                  <span>85 min</span>
                  <span>120 min</span>
                </div>
              </div>
            </div>

            {/* Calculated Split Breakdown */}
            <div className="mt-5 space-y-3 border-t border-[#1F1F1F] pt-4">
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <div className="font-mono-tabular text-[10px] uppercase tracking-wider text-[#888888]">
                    Run / km
                  </div>
                  <div className="mt-0.5 font-mono-tabular text-base sm:text-lg font-bold text-[#FFE100]">
                    {splits.runPerKm}
                  </div>
                  <div className="font-mono-tabular text-[10px] text-[#666666]">
                    {splits.runTotal} total
                  </div>
                </div>
                <div>
                  <div className="font-mono-tabular text-[10px] uppercase tracking-wider text-[#888888]">
                    Per Station
                  </div>
                  <div className="mt-0.5 font-mono-tabular text-base sm:text-lg font-bold text-white">
                    {splits.avgStation}
                  </div>
                  <div className="font-mono-tabular text-[10px] text-[#666666]">
                    {splits.stationTotal} total
                  </div>
                </div>
                <div>
                  <div className="font-mono-tabular text-[10px] uppercase tracking-wider text-[#888888]">
                    Roxzone
                  </div>
                  <div className="mt-0.5 font-mono-tabular text-base sm:text-lg font-bold text-[#D4D4D4]">
                    {splits.roxTotal}
                  </div>
                  <div className="font-mono-tabular text-[10px] text-[#666666]">
                    8 transitions
                  </div>
                </div>
              </div>

              {/* Clean proportional time bar */}
              <div className="flex h-2 w-full overflow-hidden rounded-[2px] bg-[#1A1A1A]" aria-hidden="true">
                <div className="h-full bg-[#FFE100]" style={{ width: '52%' }} />
                <div className="h-full bg-white" style={{ width: '40%' }} />
                <div className="h-full bg-[#525252]" style={{ width: '8%' }} />
              </div>
              <div className="flex items-center justify-between font-mono-tabular text-[10px] text-[#737373]">
                <span>52% Running</span>
                <span>40% Stations</span>
                <span>8% Transitions</span>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
