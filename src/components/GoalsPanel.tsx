import { useState, type FormEvent } from 'react';
import { CheckCircle2, Plus, Target, Trash2 } from 'lucide-react';
import type { FitnessGoal, GoalCategory } from '../types';
import { formatDisplayDate } from '../lib/badges';

interface GoalsPanelProps {
  goals: FitnessGoal[];
  compact?: boolean;
  onAddGoal: (goal: Omit<FitnessGoal, 'id' | 'logs' | 'createdAt'>) => void;
  onLogProgress: (goalId: string, delta: number, note: string) => void;
  onDeleteGoal: (goalId: string) => void;
  onViewAll?: () => void;
}

const CATEGORY_PRESETS: Array<{
  id: GoalCategory;
  label: string;
  defaultUnit: string;
  defaultStep: number;
}> = [
  { id: 'distance', label: 'Running Distance', defaultUnit: 'km', defaultStep: 5 },
  { id: 'sessions', label: 'Workout Sessions', defaultUnit: 'sessions', defaultStep: 1 },
  { id: 'strength', label: 'Station / Strength', defaultUnit: 'reps', defaultStep: 10 },
  { id: 'race_time', label: 'Race Prep Volume', defaultUnit: 'mins', defaultStep: 15 },
  { id: 'custom', label: 'Custom Target', defaultUnit: 'pts', defaultStep: 1 },
];

export function GoalsPanel({
  goals,
  compact = false,
  onAddGoal,
  onLogProgress,
  onDeleteGoal,
  onViewAll,
}: GoalsPanelProps) {
  const [filter, setFilter] = useState<'all' | 'active' | 'done'>('all');
  const [showCreator, setShowCreator] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<GoalCategory>('distance');
  const [target, setTarget] = useState('100');
  const [current, setCurrent] = useState('0');
  const [unit, setUnit] = useState('km');
  const [quickStep, setQuickStep] = useState('5');
  const [deadline, setDeadline] = useState(() =>
    new Date(Date.now() + 30 * 86400_000).toISOString().slice(0, 10)
  );
  const [customLogGoalId, setCustomLogGoalId] = useState<string | null>(null);
  const [customDelta, setCustomDelta] = useState('');
  const [customNote, setCustomNote] = useState('');

  const filtered = goals.filter((g) => {
    const done = g.current >= g.target;
    if (filter === 'active') return !done;
    if (filter === 'done') return done;
    return true;
  });

  const visibleGoals = compact ? filtered.slice(0, 3) : filtered;
  const completedCount = goals.filter((g) => g.current >= g.target).length;
  const avgCompletion =
    goals.length > 0
      ? Math.round(
          goals.reduce((sum, g) => sum + Math.min(100, (g.current / Math.max(1, g.target)) * 100), 0) /
            goals.length
        )
      : 0;

  function handleCategoryChange(next: GoalCategory) {
    setCategory(next);
    const preset = CATEGORY_PRESETS.find((p) => p.id === next);
    if (preset) {
      setUnit(preset.defaultUnit);
      setQuickStep(String(preset.defaultStep));
    }
  }

  function handleCreate(e: FormEvent) {
    e.preventDefault();
    const numericTarget = Number(target);
    const numericCurrent = Math.max(0, Number(current) || 0);
    const numericStep = Math.max(1, Number(quickStep) || 1);
    if (!title.trim() || !Number.isFinite(numericTarget) || numericTarget <= 0) return;

    onAddGoal({
      title: title.trim(),
      category,
      current: numericCurrent,
      target: numericTarget,
      unit: unit.trim() || 'units',
      deadline,
      quickStep: numericStep,
    });
    setTitle('');
    setCurrent('0');
    setShowCreator(false);
  }

  function handleCustomLogSubmit(e: FormEvent, goalId: string) {
    e.preventDefault();
    const val = Number(customDelta);
    if (!Number.isFinite(val) || val <= 0) return;
    onLogProgress(goalId, val, customNote.trim() || 'Manual session log');
    setCustomLogGoalId(null);
    setCustomDelta('');
    setCustomNote('');
  }

  return (
    <section className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h2 className="font-display text-[clamp(1.4rem,4.8vw,2rem)] font-extrabold uppercase leading-tight tracking-tight">
            Fitness goals
          </h2>
          <p className="mt-1 text-xs text-[#A3A3A3]">
            <span className="font-mono-tabular text-white">{completedCount}</span> of{' '}
            <span className="font-mono-tabular text-white">{goals.length}</span> targets reached ·{' '}
            <span className="font-mono-tabular text-white">{avgCompletion}%</span> overall cycle completion
          </p>
        </div>

        <div className="flex w-full flex-wrap items-center justify-between gap-2.5 sm:w-auto sm:justify-end sm:gap-3">
          {!compact && (
            <div className="grid grid-cols-3 items-center gap-1 rounded-[2px] border border-[#242424] bg-[#000000] p-1 sm:flex">
              {(['all', 'active', 'done'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className={`min-h-[34px] rounded-[2px] px-3 py-1.5 text-xs font-medium transition-colors capitalize whitespace-nowrap cursor-pointer ${
                    filter === tab
                      ? 'bg-[#1D2430] text-white'
                      : 'text-[#A3A3A3] hover:text-white'
                  }`}
                >
                  {tab === 'done' ? 'Done' : tab}
                </button>
              ))}
            </div>
          )}

          {compact && onViewAll && (
            <button
              type="button"
              onClick={onViewAll}
              className="text-xs font-semibold text-[#FFE100] hover:underline cursor-pointer"
            >
              Manage all goals
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowCreator((v) => !v)}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[2px] border border-[#262626] bg-[#161B22] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:border-[#4B586E] whitespace-nowrap cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            New Goal
          </button>
        </div>
      </div>

      {/* Inline Goal Creator */}
      {showCreator && (
        <form
          onSubmit={handleCreate}
          className="rounded-sm border border-[#262626] bg-[#0B0B0B] p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-3">
            <h3 className="min-w-0 text-sm font-semibold text-white">Create a training target</h3>
            <button
              type="button"
              onClick={() => setShowCreator(false)}
              className="shrink-0 whitespace-nowrap text-xs text-[#A3A3A3] hover:text-white cursor-pointer"
            >
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block sm:col-span-2">
              <span className="text-xs font-medium text-[#A3A3A3]">Goal Title</span>
              <input
                type="text"
                required
                maxLength={65}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Run 100 km before race day"
                className="mt-1.5 min-h-[42px] w-full rounded-[2px] border border-[#262626] bg-[#000000] px-3 py-2 text-base sm:text-sm text-white placeholder-[#5B6575] focus:border-[#FFE100]"
              />
            </label>

            <label className="block min-w-0">
              <span className="text-xs font-medium text-[#A3A3A3]">Category</span>
              <select
                value={category}
                onChange={(e) => handleCategoryChange(e.target.value as GoalCategory)}
                className="mt-1.5 min-h-[42px] w-full min-w-0 rounded-[2px] border border-[#262626] bg-[#000000] px-3 py-2 text-base sm:text-sm text-white focus:border-[#FFE100]"
              >
                {CATEGORY_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block min-w-0">
              <span className="text-xs font-medium text-[#A3A3A3]">Target Date</span>
              <input
                type="date"
                required
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="mt-1.5 min-h-[42px] w-full min-w-0 appearance-none rounded-[2px] border border-[#262626] bg-[#000000] px-3 py-2 font-mono-tabular text-base sm:text-sm text-white focus:border-[#FFE100]"
              />
            </label>

            <label className="block min-w-0">
              <span className="text-xs font-medium text-[#A3A3A3]">Target Value</span>
              <input
                type="number"
                required
                min={1}
                step="any"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                className="mt-1.5 min-h-[42px] w-full min-w-0 rounded-[2px] border border-[#262626] bg-[#000000] px-3 py-2 font-mono-tabular text-base sm:text-sm text-white focus:border-[#FFE100]"
              />
            </label>

            <label className="block min-w-0">
              <span className="text-xs font-medium text-[#A3A3A3]">Current Progress</span>
              <input
                type="number"
                min={0}
                step="any"
                value={current}
                onChange={(e) => setCurrent(e.target.value)}
                className="mt-1.5 min-h-[42px] w-full min-w-0 rounded-[2px] border border-[#262626] bg-[#000000] px-3 py-2 font-mono-tabular text-base sm:text-sm text-white focus:border-[#FFE100]"
              />
            </label>

            <label className="block min-w-0">
              <span className="text-xs font-medium text-[#A3A3A3]">Unit</span>
              <input
                type="text"
                required
                maxLength={16}
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="km / reps / sessions"
                className="mt-1.5 min-h-[42px] w-full min-w-0 rounded-[2px] border border-[#262626] bg-[#000000] px-3 py-2 text-base sm:text-sm text-white focus:border-[#FFE100]"
              />
            </label>

            <label className="block min-w-0">
              <span className="text-xs font-medium text-[#A3A3A3]">Quick Log Step</span>
              <input
                type="number"
                min={1}
                step="any"
                value={quickStep}
                onChange={(e) => setQuickStep(e.target.value)}
                className="mt-1.5 min-h-[42px] w-full min-w-0 rounded-[2px] border border-[#262626] bg-[#000000] px-3 py-2 font-mono-tabular text-base sm:text-sm text-white focus:border-[#FFE100]"
              />
            </label>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="min-h-[42px] w-full rounded-[2px] bg-[#FFE100] px-5 py-2 text-xs font-bold text-[#000000] transition-colors hover:bg-[#E6CA00] sm:w-auto cursor-pointer"
            >
              Save Goal
            </button>
          </div>
        </form>
      )}

      {/* Goals List */}
      {visibleGoals.length === 0 ? (
        <div className="rounded-sm border border-[#242424] bg-[#0B0B0B] p-8 text-center">
          <Target className="mx-auto h-7 w-7 text-[#A3A3A3]" />
          <p className="mt-3 text-sm font-semibold text-white">No fitness goals in this view</p>
          <p className="mt-1 text-xs text-[#A3A3A3]">
            Add a distance, session, or station goal to start tracking daily momentum.
          </p>
          <button
            type="button"
            onClick={() => setShowCreator(true)}
            className="mt-4 rounded-[2px] bg-[#FFE100] px-4 py-2 text-xs font-bold text-[#000000] hover:bg-[#E6CA00] cursor-pointer"
          >
            Create First Goal
          </button>
        </div>
      ) : (
        <div className="divide-y divide-[#242424] overflow-hidden rounded-sm border border-[#242424] bg-[#0B0B0B]">
          {visibleGoals.map((goal) => {
            const pct = Math.min(100, Math.round((goal.current / Math.max(1, goal.target)) * 100));
            const remaining = Math.max(0, Number((goal.target - goal.current).toFixed(1)));
            const isComplete = goal.current >= goal.target;
            const isLoggingCustom = customLogGoalId === goal.id;

            return (
              <div key={goal.id} className="p-4 sm:p-5 transition-colors hover:bg-white/[0.015]">
                <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between sm:gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="break-words text-sm font-semibold leading-snug text-white">
                        {goal.title}
                      </h3>
                      {isComplete && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Target Met
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-[#A3A3A3]">
                      Due {formatDisplayDate(goal.deadline)} ·{' '}
                      {isComplete
                        ? 'Completed ahead of schedule'
                        : `${remaining} ${goal.unit} remaining`}
                    </p>
                  </div>

                  <div className="flex w-full flex-wrap items-center justify-between gap-2 sm:w-auto sm:justify-end">
                    <div className="sm:mr-2 sm:text-right">
                      <div className="font-mono-tabular text-sm font-bold text-white">
                        {goal.current} / {goal.target}{' '}
                        <span className="font-normal text-[#A3A3A3]">{goal.unit}</span>
                      </div>
                      <div className="font-mono-tabular text-xs text-[#A3A3A3]">{pct}%</div>
                    </div>

                    <div className="flex items-center gap-1.5 sm:gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onLogProgress(goal.id, goal.quickStep, `Quick log (+${goal.quickStep} ${goal.unit})`)
                        }
                        className="min-h-[38px] rounded-[2px] border border-[#262626] bg-[#171A20] px-3 py-1.5 font-mono-tabular text-xs font-semibold text-[#FFFFFF] transition-colors hover:border-[#FFE100] hover:text-[#FFE100] whitespace-nowrap cursor-pointer"
                      >
                        +{goal.quickStep} {goal.unit}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setCustomLogGoalId(isLoggingCustom ? null : goal.id);
                          setCustomDelta(String(goal.quickStep));
                          setCustomNote('');
                        }}
                        className="min-h-[38px] rounded-[2px] border border-[#262626] px-3 py-1.5 text-xs font-medium text-[#A3A3A3] hover:text-[#FFFFFF] cursor-pointer"
                      >
                        Log
                      </button>

                      {!compact && (
                        <button
                          type="button"
                          onClick={() => onDeleteGoal(goal.id)}
                          aria-label={`Delete goal ${goal.title}`}
                          className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-[2px] text-[#666E7A] transition-colors hover:text-red-400 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-[#1F1F1F]">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      isComplete ? 'bg-[#22C55E]' : 'bg-[#FFE100]'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>

                {/* Optional custom log row */}
                {isLoggingCustom && (
                  <form
                    onSubmit={(e) => handleCustomLogSubmit(e, goal.id)}
                    className="mt-3.5 flex flex-col gap-2 border-t border-[#242424] pt-3 sm:flex-row sm:flex-wrap sm:items-center"
                  >
                    <input
                      type="number"
                      step="any"
                      min={0.1}
                      required
                      value={customDelta}
                      onChange={(e) => setCustomDelta(e.target.value)}
                      placeholder={`Amount (${goal.unit})`}
                      className="min-h-[40px] w-full rounded-[2px] border border-[#262626] bg-[#000000] px-3 py-1.5 font-mono-tabular text-base sm:w-28 sm:text-xs text-white focus:border-[#FFE100]"
                    />
                    <input
                      type="text"
                      maxLength={80}
                      value={customNote}
                      onChange={(e) => setCustomNote(e.target.value)}
                      placeholder="Session note (e.g. Track intervals)"
                      className="min-h-[40px] w-full min-w-0 flex-1 rounded-[2px] border border-[#262626] bg-[#000000] px-3 py-1.5 text-base sm:text-xs text-white placeholder-[#5B6575] focus:border-[#FFE100]"
                    />
                    <button
                      type="submit"
                      className="min-h-[40px] w-full rounded-[2px] bg-[#FFE100] px-4 py-1.5 text-xs font-bold text-[#000000] hover:bg-[#E6CA00] sm:w-auto cursor-pointer"
                    >
                      Add Progress
                    </button>
                  </form>
                )}

                {/* Recent log entries in full view */}
                {!compact && goal.logs.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#7D899B]">
                    {goal.logs.slice(0, 3).map((entry) => (
                      <span key={entry.id} className="font-mono-tabular">
                        {formatDisplayDate(entry.date)} · +{entry.delta} {goal.unit} ({entry.note})
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
