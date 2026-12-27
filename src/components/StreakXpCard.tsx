import { CheckCircle2, Flame, Trophy, Zap } from 'lucide-react';
import type { EngagementSummary } from '../types';

interface StreakXpCardProps {
  summary: EngagementSummary;
  onCheckIn: () => void;
}

export function StreakXpCard({ summary, onCheckIn }: StreakXpCardProps) {
  const days = Array.from({ length: 7 }, (_, i) => {
    const dt = new Date();
    dt.setDate(dt.getDate() - (6 - i));
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const day = String(dt.getDate()).padStart(2, '0');
    const iso = `${y}-${m}-${day}`;
    const label = dt.toLocaleDateString('en-US', { weekday: 'narrow' });
    const active = summary.checkInHistory.includes(iso);
    const isToday = i === 6;
    return { iso, label, active, isToday };
  });

  return (
    <section className="overflow-hidden rounded-sm border border-[#242424] bg-[#0B0B0B]">
      <div className="grid grid-cols-1 divide-y divide-[#242424] md:grid-cols-12 md:divide-x md:divide-y-0">
        {/* Left: XP Level & Progress */}
        <div className="flex min-w-0 flex-col justify-between p-4 sm:p-5 md:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 font-mono-tabular text-[10px] font-bold uppercase tracking-[0.1em] text-[#FFE100]">
                <Zap className="h-3.5 w-3.5 shrink-0" />
                <span>
                  Level {summary.tier.level} · {summary.tier.name}
                </span>
              </div>
              <div className="mt-1 flex flex-wrap items-baseline gap-2">
                <span className="font-display text-[clamp(1.6rem,6vw,2.25rem)] font-black leading-none tabular-nums text-white">
                  {summary.totalXp.toLocaleString()}
                </span>
                <span className="font-mono-tabular text-xs font-semibold uppercase text-[#8C8C8C]">
                  HYPE XP
                </span>
              </div>
            </div>

            {summary.nextTier ? (
              <div className="shrink-0 text-left md:text-right">
                <div className="font-mono-tabular text-[10px] uppercase tracking-wider text-[#737373]">
                  Next: {summary.nextTier.name}
                </div>
                <div className="mt-0.5 font-mono-tabular text-xs font-semibold text-[#D4D4D4]">
                  {summary.xpToNext.toLocaleString()} XP left
                </div>
              </div>
            ) : (
              <div className="inline-flex shrink-0 items-center gap-1 font-mono-tabular text-xs font-semibold text-[#FFE100]">
                <Trophy className="h-3.5 w-3.5" />
                Max Tier
              </div>
            )}
          </div>

          <div className="mt-4">
            <div className="h-2 w-full overflow-hidden rounded-[2px] bg-[#1C1C1C]">
              <div
                className="h-full rounded-[2px] bg-[#FFE100] transition-all duration-300"
                style={{ width: `${summary.progressPct}%` }}
              />
            </div>
            <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono-tabular text-[11px] text-[#8C8C8C]">
              <span>Races +{summary.raceXp}</span>
              <span>Badges +{summary.badgeXp}</span>
              <span>Goals +{summary.goalXp}</span>
              <span>Bonus +{summary.activityXp}</span>
            </div>
          </div>
        </div>

        {/* Right: Daily Streak & Check-In */}
        <div className="flex min-w-0 flex-col justify-between bg-[#080808] p-4 sm:p-5 md:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[2px] border ${
                  summary.currentStreak > 0
                    ? 'border-[#FFE100]/45 bg-[#FFE100]/15 text-[#FFE100]'
                    : 'border-[#262626] bg-[#121212] text-[#737373]'
                }`}
              >
                <Flame className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <div className="font-display text-lg font-black uppercase leading-none text-white">
                  {summary.currentStreak} day{summary.currentStreak === 1 ? '' : 's'}
                </div>
                <div className="mt-0.5 font-mono-tabular text-[10px] text-[#8C8C8C]">
                  Best {summary.longestStreak}d streak
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onCheckIn}
              disabled={summary.checkedInToday}
              className={`inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-[2px] px-3 py-2 text-xs font-bold whitespace-nowrap transition-colors ${
                summary.checkedInToday
                  ? 'border border-emerald-500/35 bg-emerald-500/10 text-emerald-400 cursor-default'
                  : 'bg-[#FFE100] text-black hover:bg-[#E6CA00] cursor-pointer'
              }`}
            >
              {summary.checkedInToday ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Checked In
                </>
              ) : (
                <>
                  <Flame className="h-3.5 w-3.5" />
                  Check In +{summary.nextCheckInReward} XP
                </>
              )}
            </button>
          </div>

          <div className="mt-4 grid grid-cols-7 gap-1.5">
            {days.map((d) => (
              <div key={d.iso} className="flex flex-col items-center gap-1">
                <span
                  className={`flex h-7 w-full items-center justify-center rounded-[2px] border font-mono-tabular text-[10px] font-bold transition-colors ${
                    d.active
                      ? 'border-[#FFE100] bg-[#FFE100] text-black'
                      : d.isToday
                      ? 'border-[#FFE100]/50 bg-[#141414] text-[#FFE100]'
                      : 'border-[#242424] bg-[#111111] text-[#666666]'
                  }`}
                >
                  {d.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
