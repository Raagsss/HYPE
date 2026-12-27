import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
} from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  FileBadge2,
  Fingerprint,
  Loader2,
  Medal,
  ShieldCheck,
  Timer,
  Upload,
  Watch,
  X,
  XCircle,
} from 'lucide-react';
import type { FitnessGoal, ProofVerificationResult, RaceRecord } from '../types';
import { generateSampleProof, type SampleProofKind } from '../lib/sampleProofs';

interface VerifyProofModalProps {
  open: boolean;
  defaultCity: string;
  defaultDivision: string;
  athleteName?: string;
  existingProofHashes?: string[];
  goals: FitnessGoal[];
  onClose: () => void;
  onSaveFinish: (payload: {
    race: string;
    city: string;
    division: string;
    date: string;
    time: string;
    distanceKm?: number;
    proofImage?: string;
    verification?: ProofVerificationResult;
    linkedGoalId?: string;
  }) => Promise<void>;
}

const PROOF_CATEGORIES = [
  { id: 'Official Finisher Certificate', label: 'Cert', icon: FileBadge2 },
  { id: 'Finisher Medal Photo', label: 'Medal', icon: Medal },
  { id: 'Fitness Band / Smart Tracker Photo', label: 'Band', icon: Activity },
  { id: 'Timing Image / Results Board', label: 'Timing', icon: Timer },
  { id: 'Watch / Fitness App Screenshot', label: 'Watch', icon: Watch },
];

const SAMPLE_BUTTONS: Array<{ kind: SampleProofKind; label: string }> = [
  { kind: 'certificate', label: 'Certificate' },
  { kind: 'medal', label: 'Medal' },
  { kind: 'band', label: 'Band' },
  { kind: 'timing', label: 'Timing' },
  { kind: 'watch', label: 'Watch' },
];

function normalizeTimeInput(raw: string): string {
  const input = raw.trim();
  if (!input) return '';
  const cleaned = input.replace(/[^\d:.]/g, '').split('.')[0];
  const parts = cleaned.split(':').filter(Boolean);
  if (parts.length === 2) {
    const mm = Number(parts[0]);
    const ss = Number(parts[1]);
    if (Number.isFinite(mm) && Number.isFinite(ss) && mm >= 0 && ss >= 0 && ss < 60) {
      const total = mm * 60 + ss;
      const hh = Math.floor(total / 3600);
      const remM = Math.floor((total % 3600) / 60);
      const remS = total % 60;
      return `${String(hh).padStart(2, '0')}:${String(remM).padStart(2, '0')}:${String(remS).padStart(2, '0')}`;
    }
  }
  if (parts.length === 3) {
    const hh = Number(parts[0]);
    const mm = Number(parts[1]);
    const ss = Number(parts[2]);
    if (
      Number.isFinite(hh) &&
      Number.isFinite(mm) &&
      Number.isFinite(ss) &&
      hh >= 0 &&
      hh < 99 &&
      mm >= 0 &&
      mm < 60 &&
      ss >= 0 &&
      ss < 60
    ) {
      return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
    }
  }
  return input;
}

export function VerifyProofModal({
  open,
  defaultCity,
  defaultDivision,
  athleteName,
  existingProofHashes = [],
  goals,
  onClose,
  onSaveFinish,
}: VerifyProofModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [proofHint, setProofHint] = useState(PROOF_CATEGORIES[0].id);
  const [imageDataUrl, setImageDataUrl] = useState<string>('');
  const [imageMimeType, setImageMimeType] = useState<string>('image/png');
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string>('');
  const [verification, setVerification] = useState<ProofVerificationResult | null>(null);

  const [raceName, setRaceName] = useState('');
  const [city, setCity] = useState(defaultCity || 'Delhi');
  const [division, setDivision] = useState(defaultDivision || 'Open Men');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [finishTime, setFinishTime] = useState('');
  const [distanceKm, setDistanceKm] = useState('');
  const [linkedGoalId, setLinkedGoalId] = useState<string>(goals[0]?.id || '');
  const [saving, setSaving] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  // Reset cleanly whenever dialog opens fresh
  useEffect(() => {
    if (!open) return;
    setProofHint(PROOF_CATEGORIES[0].id);
    setImageDataUrl('');
    setImageMimeType('image/png');
    setAnalyzing(false);
    setAnalysisError('');
    setVerification(null);
    setRaceName('');
    setCity(defaultCity || 'Delhi');
    setDivision(defaultDivision || 'Open Men');
    setDate(new Date().toISOString().slice(0, 10));
    setFinishTime('');
    setDistanceKm('');
    setLinkedGoalId(goals[0]?.id || '');
    setSaving(false);
    setIsDragging(false);
  }, [open, defaultCity, defaultDivision, goals]);

  if (!open) return null;

  function resetImage() {
    setImageDataUrl('');
    setVerification(null);
    setAnalysisError('');
  }

  function handleFile(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setAnalysisError('Please choose an image file (PNG, JPG, WebP, GIF, or HEIC).');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setAnalysisError('Image exceeds 10 MB. Please choose a smaller photo.');
      return;
    }
    setAnalysisError('');
    setVerification(null);
    setImageMimeType(file.type || 'image/jpeg');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageDataUrl(reader.result);
      }
    };
    reader.onerror = () => {
      setAnalysisError('Could not read the selected image file. Please try again.');
    };
    reader.readAsDataURL(file);
  }

  function onFileInputChange(e: ChangeEvent<HTMLInputElement>) {
    handleFile(e.target.files?.[0]);
    e.target.value = '';
  }

  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    handleFile(e.dataTransfer.files?.[0]);
  }

  function loadSample(kind: SampleProofKind) {
    const sample = generateSampleProof(kind, athleteName);
    setProofHint(sample.proofHint);
    setImageDataUrl(sample.dataUrl);
    setImageMimeType('image/png');
    setVerification(null);
    setAnalysisError('');
  }

  async function runVerification() {
    if (!imageDataUrl) {
      setAnalysisError('Upload a certificate, medal photo, fitness band, or timing image first.');
      return;
    }
    const normalizedClaimedTime = normalizeTimeInput(finishTime);
    if (normalizedClaimedTime && normalizedClaimedTime !== finishTime) {
      setFinishTime(normalizedClaimedTime);
    }

    setAnalyzing(true);
    setAnalysisError('');
    try {
      const response = await fetch('/api/verify-proof', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: imageDataUrl,
          mimeType: imageMimeType,
          proofHint,
          claimedRace: raceName,
          claimedTime: normalizedClaimedTime,
          claimedCity: city,
          athleteName: athleteName || '',
          existingProofHashes,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setAnalysisError(data.error || 'Could not authenticate proof image.');
        return;
      }

      const result = data.result as ProofVerificationResult;
      setVerification(result);

      if (result.extractedEvent && !raceName.trim()) {
        setRaceName(result.extractedEvent);
      }
      if (result.extractedTime && !normalizedClaimedTime) {
        setFinishTime(result.extractedTime);
      }
      if (result.extractedCity) {
        setCity(result.extractedCity);
      }
      if (result.extractedDivision) {
        setDivision(result.extractedDivision);
      }
      if (result.extractedDate && /^\d{4}-\d{2}-\d{2}$/.test(result.extractedDate)) {
        setDate(result.extractedDate);
      }
      if (result.extractedDistanceKm > 0) {
        setDistanceKm(String(result.extractedDistanceKm));
      }
    } catch (err) {
      setAnalysisError(
        err instanceof Error ? err.message : 'Network error while contacting verification server.'
      );
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const cleanTime = normalizeTimeInput(finishTime);
    if (!/^\d{2}:\d{2}:\d{2}$/.test(cleanTime)) {
      setAnalysisError('Enter finish time as MM:SS, H:MM:SS, or HH:MM:SS (e.g. 01:12:44).');
      return;
    }
    setFinishTime(cleanTime);

    if (!raceName.trim()) {
      setAnalysisError('Please enter a race or workout name.');
      return;
    }

    setSaving(true);
    setAnalysisError('');
    try {
      await onSaveFinish({
        race: raceName.trim(),
        city: city.trim() || 'Global',
        division: division.trim() || 'Open',
        date: date || new Date().toISOString().slice(0, 10),
        time: cleanTime,
        distanceKm: distanceKm ? Number(distanceKm) : undefined,
        proofImage: imageDataUrl || undefined,
        verification: verification || undefined,
        linkedGoalId: linkedGoalId || undefined,
      });
      onClose();
    } catch (err) {
      setAnalysisError(err instanceof Error ? err.message : 'Could not save finish.');
    } finally {
      setSaving(false);
    }
  }

  const verdictStyle =
    verification?.verdict === 'verified'
      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
      : verification?.verdict === 'needs_review'
      ? 'border-amber-500/40 bg-amber-500/10 text-amber-100'
      : 'border-red-500/40 bg-red-500/10 text-red-200';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/85 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="verify-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[96svh] w-full max-w-4xl overflow-y-auto rounded-t-md border border-[#262626] bg-[#0B0B0B] p-4 pb-safe sm:max-h-[92vh] sm:rounded-sm sm:p-7">
        <div className="flex items-start justify-between gap-3 border-b border-[#242424] pb-4">
          <div className="min-w-0">
            <p className="font-mono-tabular text-[10px] font-bold uppercase leading-snug tracking-[0.08em] text-[#FFE100] sm:text-[11px] sm:tracking-[0.16em]">
              Certificate · Medal · Band · Timing · Watch
            </p>
            <h2
              id="verify-modal-title"
              className="mt-1 font-display text-[clamp(1.3rem,4.8vw,1.95rem)] font-black uppercase leading-[1.04] tracking-[-0.02em]"
            >
              Verify workout or race proof
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close verification dialog"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[2px] text-[#A3A3A3] transition-colors hover:bg-[#1B212C] hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-6 sm:mt-6 lg:grid-cols-12">
          {/* Left column: Image Upload & AI Authenticity Scanner */}
          <div className="lg:col-span-6">
            <div className="no-scrollbar mb-3 flex gap-1 overflow-x-auto rounded-[2px] border border-[#242424] bg-[#000000] p-1 sm:grid sm:grid-cols-5">
              {PROOF_CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                const active = proofHint === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setProofHint(cat.id)}
                    className={`flex min-h-[44px] min-w-[60px] shrink-0 flex-col items-center justify-center gap-1 rounded-[2px] px-2 py-2 text-[10px] font-semibold transition-colors whitespace-nowrap cursor-pointer sm:min-w-0 sm:px-1 ${
                      active
                        ? 'bg-[#FFE100] text-black'
                        : 'text-[#A3A3A3] hover:bg-[#161616] hover:text-white'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="max-w-full truncate">{cat.label}</span>
                  </button>
                );
              })}
            </div>

            {!imageDataUrl ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={onDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`flex min-h-[180px] sm:min-h-[210px] flex-col items-center justify-center rounded-sm border border-dashed p-5 sm:p-6 text-center transition-colors cursor-pointer ${
                  isDragging
                    ? 'border-[#FFE100] bg-[#FFE100]/10'
                    : 'border-[#2D333F] bg-[#060606] hover:border-[#4D5566]'
                }`}
              >
                <Upload className="h-7 w-7 text-[#FFE100]" />
                <p className="mt-3 text-sm font-semibold text-white">
                  Drop certificate, medal, band or timing image
                </p>
                <p className="mt-1 text-xs text-[#A3A3A3]">
                  Verifies SHA-256 uniqueness, tamper signals, athlete name & finish time
                </p>
                <span className="mt-4 rounded-[2px] border border-[#2D333F] bg-[#121212] px-3.5 py-2 text-xs font-semibold text-white">
                  Browse Device
                </span>
              </div>
            ) : (
              <div className="relative overflow-hidden rounded-sm border border-[#262626] bg-black">
                <img
                  src={imageDataUrl}
                  alt="Uploaded workout or race proof"
                  referrerPolicy="no-referrer"
                  className="max-h-[230px] w-full bg-black object-contain"
                />
                <button
                  type="button"
                  onClick={resetImage}
                  className="absolute top-2.5 right-2.5 rounded-[2px] bg-black/80 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-black cursor-pointer"
                >
                  Change photo
                </button>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={onFileInputChange}
              className="hidden"
            />

            {/* Realistic Test Proof Generators */}
            <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1.5 text-[11px] text-[#A3A3A3]">
              <span>Test proof:</span>
              {SAMPLE_BUTTONS.map((btn, idx) => (
                <span key={btn.kind} className="inline-flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => loadSample(btn.kind)}
                    className="font-semibold text-[#FFE100] hover:underline cursor-pointer"
                  >
                    {btn.label}
                  </button>
                  {idx < SAMPLE_BUTTONS.length - 1 && <span aria-hidden="true">·</span>}
                </span>
              ))}
            </div>

            <button
              type="button"
              onClick={runVerification}
              disabled={!imageDataUrl || analyzing}
              className="mt-4 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[2px] bg-[#FFE100] px-4 py-2.5 text-xs font-black uppercase tracking-[0.08em] text-black transition-colors hover:bg-[#E6CA00] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
            >
              {analyzing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Running authenticity & tamper checks…
                </>
              ) : (
                <>
                  <ShieldCheck className="h-4 w-4" />
                  Authenticate Proof Image
                </>
              )}
            </button>

            {/* Full Structured Verification Receipt */}
            {verification && (
              <div className={`mt-4 rounded-sm border p-4 ${verdictStyle}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider">
                    {verification.verdict === 'verified' ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    ) : verification.verdict === 'needs_review' ? (
                      <AlertTriangle className="h-4 w-4 text-amber-300" />
                    ) : (
                      <XCircle className="h-4 w-4 text-red-400" />
                    )}
                    <span>
                      {verification.verdict === 'verified'
                        ? 'Authenticated & Verified'
                        : verification.verdict === 'needs_review'
                        ? 'Queued for Manual Review'
                        : 'Proof Rejected'}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 font-mono-tabular text-[11px] font-semibold">
                    <span>{verification.confidence}% match</span>
                    <span>·</span>
                    <span>{verification.authenticityScore}% integrity</span>
                  </div>
                </div>

                <p className="mt-2 text-xs leading-relaxed opacity-90">{verification.summary}</p>

                {verification.checks && verification.checks.length > 0 && (
                  <ul className="mt-3 space-y-1.5 border-t border-current/15 pt-2.5">
                    {verification.checks.map((chk, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-[11px] leading-snug">
                        {chk.status === 'pass' ? (
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                        ) : chk.status === 'warn' ? (
                          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
                        ) : (
                          <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-400" />
                        )}
                        <span>
                          <strong className="font-semibold">{chk.label}:</strong> {chk.detail}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}

                {verification.verificationId && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-current/15 pt-2 font-mono-tabular text-[10px] opacity-80">
                    <span className="inline-flex min-w-0 items-center gap-1 break-all">
                      <Fingerprint className="h-3 w-3 shrink-0" />
                      <span>{verification.verificationId}</span>
                    </span>
                    {verification.imageSha256 && (
                      <span className="break-all">SHA-256 {verification.imageSha256.slice(0, 12)}…</span>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right column: Race / Workout Telemetry Form */}
          <form onSubmit={handleSubmit} className="space-y-3.5 lg:col-span-6">
            <label className="block">
              <span className="text-xs font-medium text-[#A3A3A3]">Event or Workout Name</span>
              <input
                type="text"
                required
                maxLength={70}
                value={raceName}
                onChange={(e) => setRaceName(e.target.value)}
                placeholder="e.g. HYROX Delhi Open or 10K Threshold"
                className="mt-1.5 min-h-[44px] w-full rounded-[2px] border border-[#262626] bg-black px-3.5 py-2.5 text-base sm:text-sm text-white placeholder-[#5B6575] focus:border-[#FFE100]"
              />
            </label>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="text-xs font-medium text-[#A3A3A3]">City</span>
                <input
                  type="text"
                  required
                  maxLength={40}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Delhi"
                  className="mt-1.5 min-h-[44px] w-full rounded-[2px] border border-[#262626] bg-black px-3.5 py-2.5 text-base sm:text-sm text-white placeholder-[#5B6575] focus:border-[#FFE100]"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-[#A3A3A3]">Division</span>
                <input
                  type="text"
                  required
                  maxLength={35}
                  value={division}
                  onChange={(e) => setDivision(e.target.value)}
                  placeholder="Open Men"
                  className="mt-1.5 min-h-[44px] w-full rounded-[2px] border border-[#262626] bg-black px-3.5 py-2.5 text-base sm:text-sm text-white placeholder-[#5B6575] focus:border-[#FFE100]"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block min-w-0">
                <span className="text-xs font-medium text-[#A3A3A3]">Date</span>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full min-w-0 appearance-none rounded-[2px] border border-[#262626] bg-black px-3.5 py-2.5 font-mono-tabular text-base sm:text-sm text-white focus:border-[#FFE100]"
                />
              </label>

              <label className="block min-w-0">
                <span className="text-xs font-medium text-[#A3A3A3]">Finish Time</span>
                <input
                  type="text"
                  required
                  value={finishTime}
                  onChange={(e) => setFinishTime(e.target.value)}
                  onBlur={() => setFinishTime((prev) => normalizeTimeInput(prev))}
                  placeholder="1:12:44 or 42:18"
                  className="mt-1.5 min-h-[44px] w-full min-w-0 rounded-[2px] border border-[#262626] bg-black px-3.5 py-2.5 font-mono-tabular text-base sm:text-sm text-white placeholder-[#5B6575] focus:border-[#FFE100]"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block min-w-0">
                <span className="text-xs font-medium text-[#A3A3A3]">Distance (km, optional)</span>
                <input
                  type="number"
                  min={0}
                  max={250}
                  step="0.1"
                  value={distanceKm}
                  onChange={(e) => setDistanceKm(e.target.value)}
                  placeholder="8.0"
                  className="mt-1.5 min-h-[44px] w-full min-w-0 rounded-[2px] border border-[#262626] bg-black px-3.5 py-2.5 font-mono-tabular text-base sm:text-sm text-white placeholder-[#5B6575] focus:border-[#FFE100]"
                />
              </label>

              <label className="block min-w-0">
                <span className="text-xs font-medium text-[#A3A3A3]">Auto-credit Goal</span>
                <select
                  value={linkedGoalId}
                  onChange={(e) => setLinkedGoalId(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full min-w-0 rounded-[2px] border border-[#262626] bg-black px-3 py-2.5 text-base sm:text-sm text-white focus:border-[#FFE100]"
                >
                  <option value="">None</option>
                  {goals.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.title}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {verification && verification.mismatchNotes?.length > 0 && (
              <div className="rounded-[2px] border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
                {verification.mismatchNotes.map((note, idx) => (
                  <p key={idx}>{note}</p>
                ))}
              </div>
            )}

            {verification && verification.visualSignals.length > 0 && (
              <div className="rounded-[2px] border border-[#242424] bg-[#080808] p-3 text-xs text-[#B4BCC8]">
                <p className="mb-1.5 font-mono-tabular text-[10px] font-bold uppercase tracking-wider text-[#FFE100]">
                  Detected Visual Evidence
                </p>
                <ul className="space-y-1">
                  {verification.visualSignals.map((sig, i) => (
                    <li key={i}>• {sig}</li>
                  ))}
                </ul>
              </div>
            )}

            {analysisError && (
              <div
                role="alert"
                className="rounded-[2px] border border-red-500/35 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300"
              >
                {analysisError}
              </div>
            )}

            <div className="border-t border-[#242424] pt-4">
              <button
                type="submit"
                disabled={saving || verification?.verdict === 'rejected'}
                className="min-h-[46px] w-full rounded-[2px] bg-[#22C55E] px-4 py-3 text-xs font-black uppercase tracking-[0.08em] text-[#051209] transition-colors hover:bg-[#1EB054] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
              >
                {saving
                  ? 'Saving to your record…'
                  : verification?.verdict === 'verified'
                  ? 'Save Verified Finish & Issue Receipt'
                  : 'Submit Finish for Review'}
              </button>
              <p className="mt-2 text-center text-[11px] text-[#A3A3A3]">
                {verification?.verdict === 'verified'
                  ? 'Authenticated proof unlocks badges, updates your card PB, and stores its SHA-256 receipt.'
                  : 'Authenticate a certificate, medal, band, timing image, or watch photo for instant unlock.'}
              </p>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export function formatProofLabel(type: RaceRecord['proofType']): string {
  switch (type) {
    case 'official_certificate':
      return 'Official Certificate';
    case 'finisher_medal':
      return 'Medal Proof';
    case 'fitness_band':
      return 'Fitness Band';
    case 'timing_image':
    case 'official_timing':
      return 'Timing Image';
    case 'watch_screenshot':
      return 'Watch Summary';
    case 'fitness_app':
      return 'App Telemetry';
    case 'gym_workout':
      return 'Workout Photo';
    default:
      return 'Submitted Result';
  }
}
