import { useMemo, useState } from 'react';
import { ARENA_IMAGES } from '../lib/images';

interface StationDef {
  idx: string;
  name: string;
  distance: string;
  openShort: string;
  proShort: string;
  openWomen: string;
  openMen: string;
  proWomen: string;
  proMen: string;
  avgSplit: string;
  cue: string;
  imageKey: 'heroArena' | 'sledPush' | 'wallBalls' | 'finisherMedal';
}

const STATIONS: StationDef[] = [
  {
    idx: '01',
    name: 'SkiErg',
    distance: '1,000 m',
    openShort: 'Damper 5–8',
    proShort: 'Damper 6–9',
    openWomen: '5–7',
    openMen: '7–8',
    proWomen: '6–8',
    proMen: '8–9',
    avgSplit: '04:15',
    cue: 'Ease 5 sec off your 1k PR to keep your heart rate steady for Run 2.',
    imageKey: 'heroArena',
  },
  {
    idx: '02',
    name: 'Sled Push',
    distance: '50 m',
    openShort: '102 / 152 kg',
    proShort: '152 / 202 kg',
    openWomen: '102 kg',
    openMen: '152 kg',
    proWomen: '152 kg',
    proMen: '202 kg',
    avgSplit: '02:45',
    cue: 'Short steps, locked elbows. Break each lane into 12.5 m surges.',
    imageKey: 'sledPush',
  },
  {
    idx: '03',
    name: 'Sled Pull',
    distance: '50 m',
    openShort: '78 / 103 kg',
    proShort: '103 / 153 kg',
    openWomen: '78 kg',
    openMen: '103 kg',
    proWomen: '103 kg',
    proMen: '153 kg',
    avgSplit: '04:30',
    cue: 'Use hip drive and backward steps instead of burning out your arms.',
    imageKey: 'sledPush',
  },
  {
    idx: '04',
    name: 'Burpee Broad Jump',
    distance: '80 m',
    openShort: 'Bodyweight',
    proShort: 'Bodyweight',
    openWomen: 'BW',
    openMen: 'BW',
    proWomen: 'BW',
    proMen: 'BW',
    avgSplit: '04:20',
    cue: 'Keep jump distance even and step up smoothly when legs feel heavy.',
    imageKey: 'heroArena',
  },
  {
    idx: '05',
    name: 'Rowing',
    distance: '1,000 m',
    openShort: 'Damper 5–8',
    proShort: 'Damper 6–8',
    openWomen: '5–6',
    openMen: '6–8',
    proWomen: '6–7',
    proMen: '7–8',
    avgSplit: '04:25',
    cue: 'Hold a smooth 24–28 spm to reset your breathing at the halfway mark.',
    imageKey: 'finisherMedal',
  },
  {
    idx: '06',
    name: 'Farmers Carry',
    distance: '200 m',
    openShort: '2×16 / 24 kg',
    proShort: '2×24 / 32 kg',
    openWomen: '2×16 kg',
    openMen: '2×24 kg',
    proWomen: '2×24 kg',
    proMen: '2×32 kg',
    avgSplit: '02:05',
    cue: 'Pack shoulders down and aim for an unbroken carry — avoid extra stops.',
    imageKey: 'heroArena',
  },
  {
    idx: '07',
    name: 'Sandbag Lunges',
    distance: '100 m',
    openShort: '10 / 20 kg',
    proShort: '20 / 30 kg',
    openWomen: '10 kg',
    openMen: '20 kg',
    proWomen: '20 kg',
    proMen: '30 kg',
    avgSplit: '04:40',
    cue: 'Touch the back knee softly every rep and stand tall through the heel.',
    imageKey: 'sledPush',
  },
  {
    idx: '08',
    name: 'Wall Balls',
    distance: '100 reps',
    openShort: '4 / 6 kg',
    proShort: '6 / 9 kg',
    openWomen: '4 kg',
    openMen: '6 kg',
    proWomen: '6 kg',
    proMen: '9 kg',
    avgSplit: '05:15',
    cue: 'Break into quick sets like 30–25–20–15–10 and hit full depth every shot.',
    imageKey: 'wallBalls',
  },
];

function StationIcon({ idx, active }: { idx: string; active: boolean }) {
  const stroke = active ? '#FFE100' : '#666666';
  return (
    <svg
      width="20"
      height="20"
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
      {idx === '04' && <path d="M3 18h4l4-8 4 4 3-7 3 11" />}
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
    return {
      finishClock: formatClock(totalSec),
      runPerKm: formatClock((totalSec * 0.52) / 8),
      avgStation: formatClock((totalSec * 0.4) / 8),
      roxTotal: formatClock(totalSec * 0.08),
    };
  }, [targetMins]);

  return (
    <section id="format" className="border-y border-[#242424] bg-[#060606]">
      <div className="mx-auto max-w-[1440px] px-4 py-12 sm:px-8 sm:py-16 lg:py-20">
        {/* Clean Minimal Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
          <div>
            <p className="font-mono-tabular text-[11px] font-bold uppercase tracking-[0.16em] text-[#FFE100]">
              The Race Format
            </p>
            <h2 className="mt-1.5 font-display text-[clamp(1.5rem,5.2vw,2.6rem)] font-black uppercase leading-[1.02] tracking-[-0.025em] text-white">
              8 runs. 8 stations.
            </h2>
            <p className="mt-1.5 text-xs text-[#888888] sm:text-sm">
              1 km run before every station. Select any station for split cues.
            </p>
          </div>

          <div
            className="grid w-full grid-cols-2 items-center gap-1 rounded-[2px] border border-[#2A2A2A] bg-black p-1 sm:flex sm:w-auto"
            role="group"
            aria-label="Division standards"
          >
            <button
              type="button"
              onClick={() => setDivisionSpec('open')}
              className={`min-h-[38px] rounded-[2px] px-4 py-1.5 text-xs font-bold uppercase tracking-[0.06em] transition-colors whitespace-nowrap cursor-pointer ${
                divisionSpec === 'open' ? 'bg-[#FFE100] text-black' : 'text-[#A3A3A3] hover:text-white'
              }`}
            >
              Open
            </button>
            <button
              type="button"
              onClick={() => setDivisionSpec('pro')}
              className={`min-h-[38px] rounded-[2px] px-4 py-1.5 text-xs font-bold uppercase tracking-[0.06em] transition-colors whitespace-nowrap cursor-pointer ${
                divisionSpec === 'pro' ? 'bg-[#FFE100] text-black' : 'text-[#A3A3A3] hover:text-white'
              }`}
            >
              Pro
            </button>
          </div>
        </div>

        {/* Crisp, Uncluttered 8-Station Grid */}
        <div className="mt-8 grid grid-cols-1 gap-px border border-[#222222] bg-[#222222] min-[440px]:grid-cols-2 lg:grid-cols-4">
          {STATIONS.map((st) => {
            const active = st.idx === selectedIdx;
            const load = divisionSpec === 'open' ? st.openShort : st.proShort;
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
                    active ? 'bg-[#FFE100]' : 'bg-transparent group-hover:bg-[#FFE100]/40'
                  }`}
                />
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-tabular text-xs font-bold text-[#FFE100]">
                    {st.idx}
                  </span>
                  <StationIcon idx={st.idx} active={active} />
                </div>

                <div className="mt-3 font-display text-lg sm:text-xl font-black uppercase leading-tight tracking-[-0.015em] text-white">
                  {st.name}
                </div>

                <div className="mt-1.5 font-mono-tabular text-xs text-[#9CA3AF]">
                  {st.distance} <span className="text-[#4A4A4A]">·</span> {load}
                </div>
              </button>
            );
          })}
        </div>

        {/* Clean 2-Card Bottom Strip: Selected Spotlight + Compact Split Calculator */}
        <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Spotlight */}
          <article className="relative flex min-h-[220px] flex-col justify-between overflow-hidden rounded-sm border border-[#242424] bg-[#0B0B0B] p-5 sm:p-7 lg:col-span-7">
            <img
              src={ARENA_IMAGES[selected.imageKey]}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-30 contrast-110"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black via-black/80 to-black/55"
            />

            <div className="relative z-10 flex items-start justify-between gap-4">
              <div>
                <p className="font-mono-tabular text-[11px] font-bold uppercase tracking-[0.14em] text-[#FFE100]">
                  Station {selected.idx}
                </p>
                <h3 className="mt-1 font-display text-[clamp(1.4rem,3.4vw,2.1rem)] font-black uppercase leading-none text-white">
                  {selected.name}
                </h3>
              </div>
              <div className="shrink-0 text-right font-mono-tabular">
                <div className="text-[10px] uppercase tracking-wider text-[#9CA3AF]">Avg</div>
                <div className="text-xl sm:text-2xl font-bold text-[#FFE100]">
                  {selected.avgSplit}
                </div>
              </div>
            </div>

            <div className="relative z-10 mt-5 space-y-4">
              <p className="max-w-lg text-sm leading-relaxed text-[#E5E5E5]">
                {selected.cue}
              </p>

              <div className="flex flex-wrap gap-x-8 gap-y-2 border-t border-white/15 pt-3.5 font-mono-tabular text-xs">
                <div>
                  <span className="text-[#888888]">Open </span>
                  <span className="font-semibold text-white">
                    {selected.openWomen} / {selected.openMen}
                  </span>
                </div>
                <div>
                  <span className="text-[#888888]">Pro </span>
                  <span className="font-semibold text-[#FFE100]">
                    {selected.proWomen} / {selected.proMen}
                  </span>
                </div>
              </div>
            </div>
          </article>

          {/* Compact Pace Estimator */}
          <aside className="flex flex-col justify-between rounded-sm border border-[#242424] bg-[#0B0B0B] p-5 sm:p-7 lg:col-span-5">
            <div>
              <div className="flex items-baseline justify-between gap-3">
                <p className="font-mono-tabular text-[11px] font-bold uppercase tracking-[0.14em] text-[#FFE100]">
                  Pace Calculator
                </p>
                <div className="font-mono-tabular text-2xl sm:text-3xl font-bold leading-none text-white">
                  {splits.finishClock}
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {[
                  { label: 'Sub-65', mins: 64 },
                  { label: 'Sub-75', mins: 74 },
                  { label: 'Sub-90', mins: 89 },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setTargetMins(preset.mins)}
                    className={`rounded-[2px] border px-3 py-1 font-mono-tabular text-[11px] font-semibold transition-colors cursor-pointer ${
                      targetMins === preset.mins
                        ? 'border-[#FFE100] bg-[#FFE100] text-black'
                        : 'border-[#2A2A2A] bg-black text-[#A3A3A3] hover:border-[#FFE100]/60 hover:text-white'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <input
                type="range"
                min={55}
                max={120}
                step={1}
                value={targetMins}
                onChange={(e) => setTargetMins(Number(e.target.value))}
                aria-label="Target finish time in minutes"
                className="mt-4 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-[#242424] accent-[#FFE100]"
              />
            </div>

            <div className="mt-6 space-y-3 border-t border-[#1F1F1F] pt-4">
              <div className="grid grid-cols-3 gap-2 font-mono-tabular">
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-[#888888]">Run / km</div>
                  <div className="mt-0.5 text-lg font-bold text-[#FFE100]">{splits.runPerKm}</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-[#888888]">Station</div>
                  <div className="mt-0.5 text-lg font-bold text-white">{splits.avgStation}</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-[#888888]">Roxzone</div>
                  <div className="mt-0.5 text-lg font-bold text-[#A3A3A3]">{splits.roxTotal}</div>
                </div>
              </div>

              <div className="flex h-1.5 w-full overflow-hidden rounded-[2px] bg-[#1A1A1A]" aria-hidden="true">
                <div className="h-full bg-[#FFE100]" style={{ width: '52%' }} />
                <div className="h-full bg-white" style={{ width: '40%' }} />
                <div className="h-full bg-[#525252]" style={{ width: '8%' }} />
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
