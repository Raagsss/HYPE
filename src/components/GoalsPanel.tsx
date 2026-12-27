import { useMemo, useState, type FormEvent } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  History,
  Minus,
  Pencil,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import type { FitnessGoal, GoalCategory } from '../types';
import { formatDisplayDate } from '../lib/badges';

interface GoalsPanelProps {
  goals: FitnessGoal[];
  compact?: boolean;
  onAddGoal: (goal: Omit<FitnessGoal, 'id' | 'logs' | 'createdAt'>) => void;
  onLogProgress: (goalId: string, delta: number, note: string, date?: string) => void;
  onSetProgress: (goalId: string, nextValue: number, note: string, date?: string) => void;
  onRemoveLog: (goalId: string, logId: string) => void;
  onUpdateGoal: (goalId: string, updates: Partial<Omit<FitnessGoal, 'id' | 'logs' | 'createdAt'>>) => void;
  onResetGoal: (goalId: string) => void;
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

const QUICK_TEMPLATES: Array<{
  title: string;
  category: GoalCategory;
  target: number;
  unit: string;
  quickStep: number;
}> = [
  { title: '100 km Hybrid Running Block', category: 'distance', target: 100, unit: 'km', quickStep: 5 },
  { title: '16 Conditioning Sessions', category: 'sessions', target: 16, unit: 'sessions', quickStep: 1 },
  { title: '5,000 m SkiErg Volume', category: 'distance', target: 5000, unit: 'm', quickStep: 500 },
  { title: '500 Burpee Broad Jumps', category: 'strength', target: 500, unit: 'reps', quickStep: 25 },
  { title: '1,000 m Heavy Sled Push', category: 'strength', target: 1000, unit: 'm', quickStep: 50 },
  { title: '300 Mins Zone 2 Engine', category: 'race_time', target: 300, unit: 'mins', quickStep: 30 },
];

const NOTE_SUGGESTIONS: Record<GoalCategory, string[]> = {
  distance: ['Zone 2 run', 'Intervals', 'Tempo', 'Race sim'],
  sessions: ['HYROX sim', 'Engine work', 'Strength', 'Recovery'],
  strength: ['Unbroken set', 'Station block', 'EMOM', 'Max effort'],
  race_time: ['Pacing drill', 'Erg block', 'Aerobic base', 'Brick session'],
  custom: ['Daily check', 'Milestone', 'Consistency', 'Extra credit'],
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function formatUnit(amount: number, unit: string): string {
  const clean = unit.trim() || 'units';
  if (Math.abs(amount) === 1 && /sessions$/i.test(clean)) return clean.slice(0, -1);
  if (Math.abs(amount) === 1 && /reps$/i.test(clean)) return clean.slice(0, -1);
  if (Math.abs(amount) === 1 && /mins$/i.test(clean)) return clean.slice(0, -1);
  if (Math.abs(amount) === 1 && /pts$/i.test(clean)) return clean.slice(0, -1);
  if (Math.abs(amount) === 1 && /units$/i.test(clean)) return clean.slice(0, -1);
  return clean;
}

function getPresetDeltas(goal: FitnessGoal): number[] {
  const u = goal.unit.trim().toLowerCase();
  if (u === 'km') return [1, 3, 5, 10, 21.1];
  if (u === 'm') return [100, 250, 500, 1000];
  if (u === 'sessions' || u === 'session') return [1, 2, 3];
  if (u === 'reps' || u === 'rep') return [10, 20, 25, 50, 100];
  if (u === 'mins' || u === 'min') return [15, 30, 45, 60];
  const s = Math.max(0.5, goal.quickStep || 1);
  return Array.from(new Set([s, s * 2, s * 5]));
}

export function GoalsPanel({
  goals,
  compact = false,
  onAddGoal,
  onLogProgress,
  onSetProgress,
  onRemoveLog,
  onUpdateGoal,
  onResetGoal,
  onDeleteGoal,
  onViewAll,
}: GoalsPanelProps) {
  const [filter, setFilter] = useState<'all' | 'active' | 'done'>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | GoalCategory>('all');
  const [showCreator, setShowCreator] = useState(false);

  // Create form state
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<GoalCategory>('distance');
  const [target, setTarget] = useState('100');
  const [current, setCurrent] = useState('0');
  const [unit, setUnit] = useState('km');
  const [quickStep, setQuickStep] = useState('5');
  const [deadline, setDeadline] = useState(() =>
    new Date(Date.now() + 30 * 86400_000).toISOString().slice(0, 10)
  );

  // Expanded goal drawer state
  const [expandedGoalId, setExpandedGoalId] = useState<string | null>(null);
  const [drawerTab, setDrawerTab] = useState<'log' | 'history' | 'edit'>('log');
  const [logMode, setLogMode] = useState<'add' | 'sub' | 'set'>('add');
  const [customAmount, setCustomAmount] = useState('');
  const [customNote, setCustomNote] = useState('');
  const [customDate, setCustomDate] = useState(todayIso());
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmResetId, setConfirmResetId] = useState<string | null>(null);

  // Inline edit goal state
  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] = useState<GoalCategory>('distance');
  const [editTarget, setEditTarget] = useState('');
  const [editUnit, setEditUnit] = useState('');
  const [editStep, setEditStep] = useState('');
  const [editDeadline, setEditDeadline] = useState('');

  const filtered = useMemo(() => {
    return goals.filter((g) => {
      const done = g.current >= g.target;
      if (filter === 'active' && done) return false;
      if (filter === 'done' && !done) return false;
      if (!compact && categoryFilter !== 'all' && g.category !== categoryFilter) return false;
      return true;
    });
  }, [goals, filter, categoryFilter, compact]);

  const visibleGoals = compact ? filtered.slice(0, 4) : filtered;
  const completedCount = goals.filter((g) => g.current >= g.target).length;
  const avgCompletion =
    goals.length > 0
      ? Math.round(
          goals.reduce(
            (sum, g) => sum + Math.min(100, (g.current / Math.max(1, g.target)) * 100),
            0
          ) / goals.length
        )
      : 0;

  function openDrawer(goal: FitnessGoal, tab: 'log' | 'history' | 'edit') {
    if (expandedGoalId === goal.id && drawerTab === tab) {
      setExpandedGoalId(null);
      setConfirmDeleteId(null);
      setConfirmResetId(null);
      return;
    }
    setExpandedGoalId(goal.id);
    setDrawerTab(tab);
    setLogMode('add');
    setCustomAmount(String(goal.quickStep));
    setCustomNote('');
    setCustomDate(todayIso());
    setConfirmDeleteId(null);
    setConfirmResetId(null);
    setEditTitle(goal.title);
    setEditCategory(goal.category);
    setEditTarget(String(goal.target));
    setEditUnit(goal.unit);
    setEditStep(String(goal.quickStep));
    setEditDeadline(goal.deadline || todayIso());
  }

  function handleCategoryChange(next: GoalCategory) {
    setCategory(next);
    const preset = CATEGORY_PRESETS.find((p) => p.id === next);
    if (preset) {
      setUnit(preset.defaultUnit);
      setQuickStep(String(preset.defaultStep));
    }
  }

  function applyTemplate(tpl: (typeof QUICK_TEMPLATES)[number]) {
    setTitle(tpl.title);
    setCategory(tpl.category);
    setTarget(String(tpl.target));
    setCurrent('0');
    setUnit(tpl.unit);
    setQuickStep(String(tpl.quickStep));
  }

  function handleCreate(e: FormEvent) {
    e.preventDefault();
    const numericTarget = Number(target);
    const numericCurrent = Math.max(0, Number(current) || 0);
    const numericStep = Math.max(0.5, Number(quickStep) || 1);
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

  function handleLogSubmit(e: FormEvent, goal: FitnessGoal) {
    e.preventDefault();
    const val = Number(customAmount);
    if (!Number.isFinite(val)) return;

    const noteFallback =
      logMode === 'add'
        ? `Logged +${val} ${formatUnit(val, goal.unit)}`
        : logMode === 'sub'
          ? `Removed −${val} ${formatUnit(val, goal.unit)}`
          : `Adjusted total to ${val} ${formatUnit(val, goal.unit)}`;
    const note = customNote.trim() || noteFallback;

    if (logMode === 'set') {
      if (val < 0) return;
      onSetProgress(goal.id, val, note, customDate || todayIso());
    } else if (logMode === 'sub') {
      if (val <= 0) return;
      onLogProgress(goal.id, -val, note, customDate || todayIso());
    } else {
      if (val <= 0) return;
      onLogProgress(goal.id, val, note, customDate || todayIso());
    }

    setCustomNote('');
    if (logMode !== 'set') {
      setCustomAmount(String(goal.quickStep));
    }
  }

  function handleSaveEdit(e: FormEvent, goalId: string) {
    e.preventDefault();
    const numTarget = Number(editTarget);
    const numStep = Math.max(0.5, Number(editStep) || 1);
    if (!editTitle.trim() || !Number.isFinite(numTarget) || numTarget <= 0) return;

    onUpdateGoal(goalId, {
      title: editTitle.trim(),
      category: editCategory,
      target: numTarget,
      unit: editUnit.trim() || 'units',
      quickStep: numStep,
      deadline: editDeadline,
    });
    setDrawerTab('log');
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
            <>
              <div className="grid grid-cols-3 items-center gap-1 rounded-[2px] border border-[#242424] bg-[#000000] p-1 sm:flex">
                {(['all', 'active', 'done'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setFilter(tab)}
                    className={`min-h-[34px] rounded-[2px] px-3 py-1.5 text-xs font-medium capitalize transition-colors whitespace-nowrap cursor-pointer ${
                      filter === tab
                        ? 'bg-[#1D2430] text-white'
                        : 'text-[#A3A3A3] hover:text-white'
                    }`}
                  >
                    {tab === 'done' ? 'Done' : tab}
                  </button>
                ))}
              </div>
              <select
                aria-label="Filter goals by category"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as 'all' | GoalCategory)}
                className="min-h-[38px] rounded-[2px] border border-[#242424] bg-[#000000] px-2.5 py-1.5 text-xs text-[#D4D4D4] focus:border-[#FFE100]"
              >
                <option value="all">All types</option>
                {CATEGORY_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </>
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
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[2px] border border-[#262626] bg-[#161B22] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:border-[#FFE100] hover:text-[#FFE100] whitespace-nowrap cursor-pointer"
          >
            {showCreator ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
            {showCreator ? 'Close' : 'New Goal'}
          </button>
        </div>
      </div>

      {/* Inline Goal Creator + One-Tap Templates */}
      {showCreator && (
        <form
          onSubmit={handleCreate}
          className="space-y-4 rounded-sm border border-[#262626] bg-[#0B0B0B] p-4 sm:p-5"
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

          {/* Quick Templates */}
          <div className="space-y-2">
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#7D899B]">
              Quick templates
            </p>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.title}
                  type="button"
                  onClick={() => applyTemplate(tpl)}
                  className="rounded-[2px] border border-[#262626] bg-[#000000] px-2.5 py-1.5 text-[11px] font-medium text-[#D4D4D4] transition-colors hover:border-[#FFE100] hover:text-[#FFE100] cursor-pointer"
                >
                  {tpl.title}
                </button>
              ))}
            </div>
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
                min={0.5}
                step="any"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                className="mt-1.5 min-h-[42px] w-full min-w-0 rounded-[2px] border border-[#262626] bg-[#000000] px-3 py-2 font-mono-tabular text-base sm:text-sm text-white focus:border-[#FFE100]"
              />
            </label>

            <label className="block min-w-0">
              <span className="text-xs font-medium text-[#A3A3A3]">Starting Progress</span>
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
                min={0.5}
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
              className="min-h-[42px] w-full rounded-[2px] bg-[#FFE100] px-5 py-2 text-xs font-bold uppercase tracking-wider text-[#000000] transition-colors hover:bg-[#E6CA00] sm:w-auto cursor-pointer"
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
            const remaining = Math.max(0, Number((goal.target - goal.current).toFixed(2)));
            const isComplete = goal.current >= goal.target;
            const isExpanded = expandedGoalId === goal.id;
            const presetDeltas = getPresetDeltas(goal);
            const suggestions = NOTE_SUGGESTIONS[goal.category] || NOTE_SUGGESTIONS.custom;
            const canSubtract = goal.current > 0;

            return (
              <div key={goal.id} className="p-4 sm:p-5 transition-colors hover:bg-white/[0.015]">
                {/* Top Summary + Action Controls */}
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
                        : `${remaining} ${formatUnit(remaining, goal.unit)} remaining`}
                      {goal.logs.length > 0 && (
                        <span className="ml-1.5 text-[#7D899B]">
                          · {goal.logs.length} {goal.logs.length === 1 ? 'log' : 'logs'}
                        </span>
                      )}
                    </p>
                  </div>

                  {/* Numbers + Quick -/+ + More Controls */}
                  <div className="flex w-full flex-wrap items-center justify-between gap-2 sm:w-auto sm:justify-end">
                    <div className="sm:mr-2 sm:text-right">
                      <div className="font-mono-tabular text-sm font-bold text-white">
                        {goal.current} / {goal.target}{' '}
                        <span className="font-normal text-[#A3A3A3]">
                          {formatUnit(goal.target, goal.unit)}
                        </span>
                      </div>
                      <div className="font-mono-tabular text-xs text-[#A3A3A3]">{pct}%</div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={!canSubtract}
                        onClick={() =>
                          onLogProgress(
                            goal.id,
                            -goal.quickStep,
                            `Quick remove (−${goal.quickStep} ${formatUnit(goal.quickStep, goal.unit)})`
                          )
                        }
                        aria-label={`Subtract ${goal.quickStep} ${goal.unit} from ${goal.title}`}
                        title={`Remove ${goal.quickStep} ${formatUnit(goal.quickStep, goal.unit)}`}
                        className="inline-flex h-[38px] w-[36px] shrink-0 items-center justify-center rounded-[2px] border border-[#262626] bg-[#101216] text-[#D4D4D4] transition-colors hover:border-red-400/70 hover:text-red-300 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onLogProgress(
                            goal.id,
                            goal.quickStep,
                            `Quick log (+${goal.quickStep} ${formatUnit(goal.quickStep, goal.unit)})`
                          )
                        }
                        className="min-h-[38px] rounded-[2px] border border-[#262626] bg-[#171A20] px-2.5 sm:px-3 py-1.5 font-mono-tabular text-xs font-semibold text-[#FFFFFF] transition-colors hover:border-[#FFE100] hover:text-[#FFE100] whitespace-nowrap cursor-pointer"
                      >
                        +{goal.quickStep} {formatUnit(goal.quickStep, goal.unit)}
                      </button>

                      <button
                        type="button"
                        onClick={() => openDrawer(goal, 'log')}
                        className={`inline-flex min-h-[38px] items-center gap-1 rounded-[2px] border px-2.5 sm:px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          isExpanded
                            ? 'border-[#FFE100] bg-[#FFE100]/10 text-[#FFE100]'
                            : 'border-[#262626] text-[#A3A3A3] hover:border-[#4B586E] hover:text-[#FFFFFF]'
                        }`}
                      >
                        <SlidersHorizontal className="h-3 w-3" />
                        <span>More</span>
                        {isExpanded ? (
                          <ChevronUp className="h-3 w-3" />
                        ) : (
                          <ChevronDown className="h-3 w-3" />
                        )}
                      </button>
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

                {/* Rich Expanded Drawer: Log / History / Edit & Remove */}
                {isExpanded && (
                  <div className="mt-4 space-y-4 rounded-[2px] border border-[#242424] bg-[#050505] p-3.5 sm:p-4">
                    {/* Drawer Tabs */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E1E1E] pb-3">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setDrawerTab('log')}
                          className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-[2px] px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                            drawerTab === 'log'
                              ? 'bg-[#FFE100] text-black'
                              : 'text-[#A3A3A3] hover:bg-[#141414] hover:text-white'
                          }`}
                        >
                          <Plus className="h-3 w-3" />
                          Log / Adjust
                        </button>
                        <button
                          type="button"
                          onClick={() => setDrawerTab('history')}
                          className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-[2px] px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                            drawerTab === 'history'
                              ? 'bg-[#FFE100] text-black'
                              : 'text-[#A3A3A3] hover:bg-[#141414] hover:text-white'
                          }`}
                        >
                          <History className="h-3 w-3" />
                          History ({goal.logs.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => setDrawerTab('edit')}
                          className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-[2px] px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                            drawerTab === 'edit'
                              ? 'bg-[#FFE100] text-black'
                              : 'text-[#A3A3A3] hover:bg-[#141414] hover:text-white'
                          }`}
                        >
                          <Pencil className="h-3 w-3" />
                          Edit Goal
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => setExpandedGoalId(null)}
                        aria-label="Close goal drawer"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-[2px] text-[#7D899B] hover:bg-[#141414] hover:text-white cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    {/* TAB 1: Log / Subtract / Set Total */}
                    {drawerTab === 'log' && (
                      <form onSubmit={(e) => handleLogSubmit(e, goal)} className="space-y-3.5">
                        {/* Add / Subtract / Set Total Mode Switcher */}
                        <div className="grid grid-cols-3 gap-1 rounded-[2px] border border-[#242424] bg-[#0B0B0B] p-1">
                          <button
                            type="button"
                            onClick={() => {
                              setLogMode('add');
                              setCustomAmount(String(goal.quickStep));
                            }}
                            className={`inline-flex min-h-[34px] items-center justify-center gap-1 rounded-[2px] px-2 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                              logMode === 'add'
                                ? 'bg-[#1D2430] text-[#FFE100]'
                                : 'text-[#A3A3A3] hover:text-white'
                            }`}
                          >
                            <Plus className="h-3 w-3" />
                            Add
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setLogMode('sub');
                              setCustomAmount(String(goal.quickStep));
                            }}
                            className={`inline-flex min-h-[34px] items-center justify-center gap-1 rounded-[2px] px-2 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                              logMode === 'sub'
                                ? 'bg-red-500/15 text-red-300'
                                : 'text-[#A3A3A3] hover:text-white'
                            }`}
                          >
                            <Minus className="h-3 w-3" />
                            Remove
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setLogMode('set');
                              setCustomAmount(String(goal.current));
                            }}
                            className={`inline-flex min-h-[34px] items-center justify-center gap-1 rounded-[2px] px-2 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                              logMode === 'set'
                                ? 'bg-[#1D2430] text-white'
                                : 'text-[#A3A3A3] hover:text-white'
                            }`}
                          >
                            = Set Total
                          </button>
                        </div>

                        {/* One-Tap Amount Presets */}
                        {logMode !== 'set' && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="mr-1 text-[11px] text-[#7D899B]">Quick:</span>
                            {presetDeltas.map((amt) => (
                              <button
                                key={amt}
                                type="button"
                                onClick={() => setCustomAmount(String(amt))}
                                className={`min-h-[30px] rounded-[2px] border px-2.5 py-1 font-mono-tabular text-[11px] font-semibold transition-colors cursor-pointer ${
                                  Number(customAmount) === amt
                                    ? logMode === 'sub'
                                      ? 'border-red-400 bg-red-500/15 text-red-200'
                                      : 'border-[#FFE100] bg-[#FFE100]/15 text-[#FFE100]'
                                    : 'border-[#242424] bg-[#0B0B0B] text-[#D4D4D4] hover:border-[#4B586E]'
                                }`}
                              >
                                {logMode === 'sub' ? '−' : '+'}
                                {amt} {formatUnit(amt, goal.unit)}
                              </button>
                            ))}
                            {!isComplete && logMode === 'add' && (
                              <button
                                type="button"
                                onClick={() => setCustomAmount(String(remaining))}
                                className="min-h-[30px] rounded-[2px] border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 font-mono-tabular text-[11px] font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/20 cursor-pointer"
                              >
                                Finish (+{remaining})
                              </button>
                            )}
                          </div>
                        )}

                        {/* Amount + Date + Note Inputs */}
                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
                          <label className="block sm:col-span-3">
                            <span className="text-[11px] text-[#7D899B]">
                              {logMode === 'set'
                                ? `New total (${goal.unit})`
                                : `Amount (${goal.unit})`}
                            </span>
                            <input
                              type="number"
                              step="any"
                              min={logMode === 'set' ? 0 : 0.1}
                              required
                              value={customAmount}
                              onChange={(e) => setCustomAmount(e.target.value)}
                              className="mt-1 min-h-[40px] w-full rounded-[2px] border border-[#262626] bg-[#0B0B0B] px-3 py-1.5 font-mono-tabular text-base sm:text-xs text-white focus:border-[#FFE100]"
                            />
                          </label>

                          <label className="block sm:col-span-4">
                            <span className="text-[11px] text-[#7D899B]">Session date</span>
                            <input
                              type="date"
                              value={customDate}
                              onChange={(e) => setCustomDate(e.target.value)}
                              className="mt-1 min-h-[40px] w-full appearance-none rounded-[2px] border border-[#262626] bg-[#0B0B0B] px-3 py-1.5 font-mono-tabular text-base sm:text-xs text-white focus:border-[#FFE100]"
                            />
                          </label>

                          <label className="block sm:col-span-5">
                            <span className="text-[11px] text-[#7D899B]">Note (optional)</span>
                            <input
                              type="text"
                              maxLength={80}
                              value={customNote}
                              onChange={(e) => setCustomNote(e.target.value)}
                              placeholder="e.g. Track intervals"
                              className="mt-1 min-h-[40px] w-full rounded-[2px] border border-[#262626] bg-[#0B0B0B] px-3 py-1.5 text-base sm:text-xs text-white placeholder-[#5B6575] focus:border-[#FFE100]"
                            />
                          </label>
                        </div>

                        {/* Quick Note Buttons + Submit */}
                        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-0.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {suggestions.map((tag) => (
                              <button
                                key={tag}
                                type="button"
                                onClick={() => setCustomNote(tag)}
                                className="rounded-[2px] border border-[#202020] bg-[#0B0B0B] px-2 py-1 text-[11px] text-[#9CA3AF] hover:border-[#3F3F46] hover:text-white cursor-pointer"
                              >
                                {tag}
                              </button>
                            ))}
                          </div>

                          <button
                            type="submit"
                            className={`min-h-[38px] w-full rounded-[2px] px-4 py-1.5 text-xs font-bold uppercase tracking-wider transition-colors sm:w-auto cursor-pointer ${
                              logMode === 'sub'
                                ? 'bg-red-500 text-white hover:bg-red-400'
                                : 'bg-[#FFE100] text-black hover:bg-[#E6CA00]'
                            }`}
                          >
                            {logMode === 'add'
                              ? 'Add Progress'
                              : logMode === 'sub'
                                ? 'Remove Progress'
                                : 'Update Total'}
                          </button>
                        </div>

                        {/* Secondary Goal Actions: Complete / Reset / Delete */}
                        <div className="flex flex-wrap items-center gap-2 border-t border-[#1A1A1A] pt-3">
                          {!isComplete && (
                            <button
                              type="button"
                              onClick={() =>
                                onSetProgress(goal.id, goal.target, 'Marked complete')
                              }
                              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-[2px] border border-emerald-500/35 px-2.5 py-1 text-xs font-medium text-emerald-300 hover:bg-emerald-500/10 cursor-pointer"
                            >
                              <Check className="h-3.5 w-3.5" />
                              Mark Complete
                            </button>
                          )}

                          {goal.current > 0 &&
                            (confirmResetId === goal.id ? (
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    onResetGoal(goal.id);
                                    setConfirmResetId(null);
                                  }}
                                  className="min-h-[34px] rounded-[2px] bg-amber-500 px-2.5 py-1 text-xs font-bold text-black hover:bg-amber-400 cursor-pointer"
                                >
                                  Confirm Reset
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmResetId(null)}
                                  className="min-h-[34px] px-2 py-1 text-xs text-[#A3A3A3] hover:text-white cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmResetId(goal.id)}
                                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-[2px] border border-[#262626] px-2.5 py-1 text-xs font-medium text-[#A3A3A3] hover:border-amber-400/50 hover:text-amber-300 cursor-pointer"
                              >
                                <RotateCcw className="h-3 w-3" />
                                Reset to 0
                              </button>
                            ))}

                          {confirmDeleteId === goal.id ? (
                            <div className="ml-auto inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteGoal(goal.id);
                                  setConfirmDeleteId(null);
                                  setExpandedGoalId(null);
                                }}
                                className="min-h-[34px] rounded-[2px] bg-red-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-red-500 cursor-pointer"
                              >
                                Confirm Delete
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="min-h-[34px] px-2 py-1 text-xs text-[#A3A3A3] hover:text-white cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(goal.id)}
                              className="ml-auto inline-flex min-h-[34px] items-center gap-1.5 rounded-[2px] border border-[#262626] px-2.5 py-1 text-xs font-medium text-[#A3A3A3] hover:border-red-500/50 hover:text-red-300 cursor-pointer"
                            >
                              <Trash2 className="h-3 w-3" />
                              Delete Goal
                            </button>
                          )}
                        </div>
                      </form>
                    )}

                    {/* TAB 2: History with Undo / Remove Entry */}
                    {drawerTab === 'history' && (
                      <div className="space-y-2">
                        {goal.logs.length === 0 ? (
                          <p className="py-3 text-center text-xs text-[#7D899B]">
                            No entries logged yet. Use <strong>Log / Adjust</strong> to record progress.
                          </p>
                        ) : (
                          <div className="divide-y divide-[#1C1C1C] rounded-[2px] border border-[#202020] bg-[#0B0B0B]">
                            {goal.logs.map((entry) => {
                              const isNeg = entry.delta < 0;
                              return (
                                <div
                                  key={entry.id}
                                  className="flex items-center justify-between gap-3 px-3 py-2.5 text-xs"
                                >
                                  <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                      <span
                                        className={`font-mono-tabular font-bold ${
                                          isNeg ? 'text-red-300' : 'text-[#FFE100]'
                                        }`}
                                      >
                                        {isNeg ? '' : '+'}
                                        {entry.delta} {formatUnit(entry.delta, goal.unit)}
                                      </span>
                                      <span className="font-mono-tabular text-[11px] text-[#7D899B]">
                                        {formatDisplayDate(entry.date)}
                                      </span>
                                    </div>
                                    <p className="mt-0.5 break-words text-[#C7CDD6]">
                                      {entry.note}
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => onRemoveLog(goal.id, entry.id)}
                                    title="Undo & remove this log entry"
                                    aria-label="Remove log entry"
                                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[2px] text-[#666E7A] transition-colors hover:bg-red-500/10 hover:text-red-300 cursor-pointer"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}

                    {/* TAB 3: Edit Goal Details */}
                    {drawerTab === 'edit' && (
                      <form onSubmit={(e) => handleSaveEdit(e, goal.id)} className="space-y-3">
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <label className="block sm:col-span-2">
                            <span className="text-[11px] text-[#7D899B]">Goal Title</span>
                            <input
                              type="text"
                              required
                              maxLength={65}
                              value={editTitle}
                              onChange={(e) => setEditTitle(e.target.value)}
                              className="mt-1 min-h-[40px] w-full rounded-[2px] border border-[#262626] bg-[#0B0B0B] px-3 py-1.5 text-base sm:text-xs text-white focus:border-[#FFE100]"
                            />
                          </label>
                          <label className="block">
                            <span className="text-[11px] text-[#7D899B]">Category</span>
                            <select
                              value={editCategory}
                              onChange={(e) => setEditCategory(e.target.value as GoalCategory)}
                              className="mt-1 min-h-[40px] w-full rounded-[2px] border border-[#262626] bg-[#0B0B0B] px-3 py-1.5 text-base sm:text-xs text-white focus:border-[#FFE100]"
                            >
                              {CATEGORY_PRESETS.map((p) => (
                                <option key={p.id} value={p.id}>
                                  {p.label}
                                </option>
                              ))}
                            </select>
                          </label>
                          <label className="block">
                            <span className="text-[11px] text-[#7D899B]">Target Date</span>
                            <input
                              type="date"
                              required
                              value={editDeadline}
                              onChange={(e) => setEditDeadline(e.target.value)}
                              className="mt-1 min-h-[40px] w-full appearance-none rounded-[2px] border border-[#262626] bg-[#0B0B0B] px-3 py-1.5 font-mono-tabular text-base sm:text-xs text-white focus:border-[#FFE100]"
                            />
                          </label>
                          <label className="block">
                            <span className="text-[11px] text-[#7D899B]">Target Value</span>
                            <input
                              type="number"
                              required
                              min={0.5}
                              step="any"
                              value={editTarget}
                              onChange={(e) => setEditTarget(e.target.value)}
                              className="mt-1 min-h-[40px] w-full rounded-[2px] border border-[#262626] bg-[#0B0B0B] px-3 py-1.5 font-mono-tabular text-base sm:text-xs text-white focus:border-[#FFE100]"
                            />
                          </label>
                          <div className="grid grid-cols-2 gap-2.5">
                            <label className="block">
                              <span className="text-[11px] text-[#7D899B]">Unit</span>
                              <input
                                type="text"
                                required
                                maxLength={16}
                                value={editUnit}
                                onChange={(e) => setEditUnit(e.target.value)}
                                className="mt-1 min-h-[40px] w-full rounded-[2px] border border-[#262626] bg-[#0B0B0B] px-3 py-1.5 text-base sm:text-xs text-white focus:border-[#FFE100]"
                              />
                            </label>
                            <label className="block">
                              <span className="text-[11px] text-[#7D899B]">Quick Step</span>
                              <input
                                type="number"
                                min={0.5}
                                step="any"
                                value={editStep}
                                onChange={(e) => setEditStep(e.target.value)}
                                className="mt-1 min-h-[40px] w-full rounded-[2px] border border-[#262626] bg-[#0B0B0B] px-3 py-1.5 font-mono-tabular text-base sm:text-xs text-white focus:border-[#FFE100]"
                              />
                            </label>
                          </div>
                        </div>
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setDrawerTab('log')}
                            className="min-h-[38px] rounded-[2px] border border-[#262626] px-3.5 py-1.5 text-xs text-[#A3A3A3] hover:text-white cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="min-h-[38px] rounded-[2px] bg-[#FFE100] px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-black hover:bg-[#E6CA00] cursor-pointer"
                          >
                            Save Changes
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                )}

                {/* Compact preview of last 2 logs in full view when collapsed */}
                {!compact && !isExpanded && goal.logs.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#7D899B]">
                    {goal.logs.slice(0, 2).map((entry) => (
                      <span key={entry.id} className="font-mono-tabular">
                        {formatDisplayDate(entry.date)} · {entry.delta < 0 ? '' : '+'}
                        {entry.delta} {formatUnit(entry.delta, goal.unit)} ({entry.note})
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
