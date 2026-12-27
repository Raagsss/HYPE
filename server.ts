import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '16mb' }));

// Graceful malformed JSON handling so API routes always return clean JSON
app.use((err: Error & { status?: number; type?: string }, _req: Request, res: Response, next: NextFunction) => {
  if (err && (err.type === 'entity.parse.failed' || err.status === 400)) {
    res.status(400).json({ error: 'Invalid JSON request payload.' });
    return;
  }
  if (err && err.type === 'entity.too.large') {
    res.status(413).json({ error: 'Image payload exceeds maximum upload size (10 MB).' });
    return;
  }
  next(err);
});

const SUPPORTED_PROOF_TYPES = [
  'official_certificate',
  'finisher_medal',
  'fitness_band',
  'timing_image',
  'watch_screenshot',
  'fitness_app',
  'official_timing',
  'gym_workout',
] as const;

const ALL_PROOF_ENUM = [...SUPPORTED_PROOF_TYPES, 'unrecognized'] as const;

const GEMINI_MODEL = 'gemini-4-hydrogen';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/heic',
  'image/heif',
]);

interface ProofCheckItem {
  label: string;
  status: 'pass' | 'warn' | 'fail';
  detail: string;
}

interface RawGeminiVerification {
  verdict: 'verified' | 'needs_review' | 'rejected';
  proofType: (typeof ALL_PROOF_ENUM)[number];
  confidence: number;
  authenticityScore: number;
  extractedEvent: string;
  extractedTime: string;
  extractedDistanceKm: number;
  extractedCity: string;
  extractedDivision: string;
  extractedDate: string;
  extractedAthleteName: string;
  visualSignals: string[];
  tamperFlags: string[];
  summary: string;
}

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function detectImageMimeFromBytes(buffer: Buffer): string | null {
  if (buffer.length < 12) return null;

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'image/png';
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }

  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }

  // GIF: GIF87a / GIF89a
  const gifSig = buffer.subarray(0, 6).toString('ascii');
  if (gifSig === 'GIF87a' || gifSig === 'GIF89a') {
    return 'image/gif';
  }

  // HEIC / HEIF ISO BMFF container: ....ftypheic / ftypheif / ftypmif1 / ftypmsf1
  if (buffer.subarray(4, 8).toString('ascii') === 'ftyp') {
    const brand = buffer.subarray(8, 12).toString('ascii').toLowerCase();
    if (['heic', 'heix', 'hevc', 'hevx'].includes(brand)) return 'image/heic';
    if (['heif', 'mif1', 'msf1'].includes(brand)) return 'image/heif';
  }

  return null;
}

function normalizeDurationToHHMMSS(raw: string): string {
  const input = raw.trim();
  if (!input) return '';

  // Match "1h 12m 44s" or "42m 15s"
  const hmsWords = input.match(/(?:(\d{1,2})\s*h)?\s*(?:(\d{1,2})\s*m)?\s*(?:(\d{1,2})\s*s)?/i);
  if (hmsWords && /[hms]/i.test(input) && (hmsWords[1] || hmsWords[2] || hmsWords[3])) {
    const hh = Number(hmsWords[1] || 0);
    const mm = Number(hmsWords[2] || 0);
    const ss = Number(hmsWords[3] || 0);
    if (mm < 60 && ss < 60 && (hh > 0 || mm > 0 || ss > 0)) {
      return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
    }
  }

  // Match colon-separated H:MM:SS, HH:MM:SS, MM:SS (strip fractional seconds)
  const cleaned = input.replace(/[^\d:.]/g, '').split('.')[0];
  const parts = cleaned.split(':').filter(Boolean);
  if (parts.length === 2) {
    const mm = Number(parts[0]);
    const ss = Number(parts[1]);
    if (Number.isFinite(mm) && Number.isFinite(ss) && mm >= 0 && ss >= 0 && ss < 60) {
      const totalSeconds = mm * 60 + ss;
      const hh = Math.floor(totalSeconds / 3600);
      const remM = Math.floor((totalSeconds % 3600) / 60);
      const remS = totalSeconds % 60;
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

  return '';
}

function durationToSeconds(hhmmss: string): number {
  const m = hhmmss.match(/^(\d{2}):(\d{2}):(\d{2})$/);
  if (!m) return -1;
  return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
}

function namesLikelyMatch(claimed: string, extracted: string): boolean {
  const tokens = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length >= 2);
  const cTokens = tokens(claimed);
  const eTokens = tokens(extracted);
  if (cTokens.length === 0 || eTokens.length === 0) return true;
  return cTokens.some((ct) => eTokens.some((et) => et === ct || et.startsWith(ct) || ct.startsWith(et)));
}

function makeVerificationId(sha256: string): string {
  const dateStamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const shortHex = sha256.slice(0, 6).toUpperCase();
  return `HYP-${dateStamp}-${shortHex}`;
}

function humanProofLabel(proofType: string): string {
  switch (proofType) {
    case 'official_certificate':
      return 'Official Certificate';
    case 'finisher_medal':
      return 'Finisher Medal';
    case 'fitness_band':
      return 'Fitness Band / Tracker';
    case 'timing_image':
    case 'official_timing':
      return 'Timing Image / Board';
    case 'watch_screenshot':
      return 'Smartwatch Summary';
    case 'fitness_app':
      return 'Fitness App Screen';
    case 'gym_workout':
      return 'Gym / Erg Monitor';
    default:
      return 'Unrecognized';
  }
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 1): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient = /\b(429|500|502|503|504|timeout|ECONNRESET|ETIMEDOUT|overloaded)\b/i.test(msg);
      if (!isTransient || attempt === maxRetries) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 650 * (attempt + 1)));
    }
  }
  throw lastError;
}

const VERIFY_SCHEMA = {
  type: 'object',
  properties: {
    verdict: {
      type: 'string',
      enum: ['verified', 'needs_review', 'rejected'],
      description:
        'verified if image clearly shows legitimate race/workout evidence (official certificate, finisher medal, fitness band/smartwatch, timing gantry/board, fitness app, or erg/gym monitor); needs_review if blurry, partially obscured, cropped, or shows minor editing/mismatch anomalies; rejected if unrelated to fitness/racing, blank, stock meme, or blatantly fabricated.',
    },
    proofType: {
      type: 'string',
      enum: [...ALL_PROOF_ENUM],
      description:
        'Classify precisely: official_certificate (finisher certificate/diploma/PDF result with issuer seal/name/bib), finisher_medal (physical medal/ribbon photo), fitness_band (Whoop/Fitbit/Mi Band/Amazfit/Coros/smart band display or strap UI), timing_image (race finish clock/results board/timing slip/split screen), watch_screenshot (smartwatch face/summary), fitness_app (Strava/Garmin Connect/NRC/Apple Fitness screenshot), gym_workout (Concept2 SkiErg/RowErg/treadmill/whiteboard), or unrecognized.',
    },
    confidence: {
      type: 'integer',
      description: 'Confidence score (0-100) in reading and classifying the proof.',
    },
    authenticityScore: {
      type: 'integer',
      description:
        'Authenticity integrity score (0-100). Lower score if fonts appear pasted/misaligned, obvious photoshop artifacts exist, metadata looks tampered, or lighting/perspective looks fake.',
    },
    extractedEvent: {
      type: 'string',
      description: 'Detected race, certificate event, or workout title. Empty string if unreadable.',
    },
    extractedTime: {
      type: 'string',
      description: 'Detected elapsed/finish time normalized to HH:MM:SS (e.g., 01:12:44 or 00:42:15). Empty string if no time is visible.',
    },
    extractedDistanceKm: {
      type: 'number',
      description: 'Detected distance in kilometers (convert miles to km if needed). 0 if not visible.',
    },
    extractedCity: {
      type: 'string',
      description: 'Detected city or venue if visible. Empty string otherwise.',
    },
    extractedDivision: {
      type: 'string',
      description: 'Detected division/category (e.g., Open Men, Pro, Doubles, 10K, Hybrid). Empty string otherwise.',
    },
    extractedDate: {
      type: 'string',
      description: 'Detected date in YYYY-MM-DD format if visible. Empty string otherwise.',
    },
    extractedAthleteName: {
      type: 'string',
      description: 'Athlete name printed on certificate, results board, or app header if visible. Empty string otherwise.',
    },
    visualSignals: {
      type: 'array',
      items: { type: 'string' },
      description: 'Up to 5 concise factual visual observations supporting verification (e.g., official crest, QR/bib code, engraved bezel, heart rate zone chart, finish gantry clock).',
    },
    tamperFlags: {
      type: 'array',
      items: { type: 'string' },
      description: 'Empty array if image looks authentic. Otherwise list specific visual integrity concerns (e.g., mismatched font weight over time, spliced background, screenshot crop hiding key headers, blurry obscured digits).',
    },
    summary: {
      type: 'string',
      description: 'One to two crisp sentences summarizing what was verified or why review is required.',
    },
  },
  required: [
    'verdict',
    'proofType',
    'confidence',
    'authenticityScore',
    'extractedEvent',
    'extractedTime',
    'extractedDistanceKm',
    'extractedCity',
    'extractedDivision',
    'extractedDate',
    'extractedAthleteName',
    'visualSignals',
    'tamperFlags',
    'summary',
  ],
};

app.post('/api/verify-proof', async (req: Request, res: Response) => {
  try {
    const body = (req.body ?? {}) as {
      imageBase64?: unknown;
      mimeType?: unknown;
      proofHint?: unknown;
      claimedRace?: unknown;
      claimedTime?: unknown;
      claimedCity?: unknown;
      athleteName?: unknown;
      existingProofHashes?: unknown;
    };

    const rawBase64 = typeof body.imageBase64 === 'string' ? body.imageBase64.trim() : '';
    if (!rawBase64 || rawBase64.length < 100) {
      res.status(400).json({ error: 'Please upload a clear certificate, medal photo, fitness band, or timing image.' });
      return;
    }

    let declaredMime =
      typeof body.mimeType === 'string' && ALLOWED_MIME_TYPES.has(body.mimeType.toLowerCase())
        ? body.mimeType.toLowerCase() === 'image/jpg'
          ? 'image/jpeg'
          : body.mimeType.toLowerCase()
        : '';

    let cleanBase64 = rawBase64;
    const dataUriMatch = rawBase64.match(/^data:([^;]+);base64,(.+)$/s);
    if (dataUriMatch) {
      const uriMime = dataUriMatch[1].toLowerCase();
      if (ALLOWED_MIME_TYPES.has(uriMime)) {
        declaredMime = uriMime === 'image/jpg' ? 'image/jpeg' : uriMime;
      }
      cleanBase64 = dataUriMatch[2].trim();
    } else if (rawBase64.includes(',')) {
      cleanBase64 = rawBase64.split(',')[1].trim();
    }

    if (cleanBase64.length > 14_500_000) {
      res.status(413).json({ error: 'Image is too large. Please keep uploads under 10 MB.' });
      return;
    }

    // Strict base64 validation + byte signature check
    const sanitizedBase64 = cleanBase64.replace(/\s+/g, '');
    if (!/^[A-Za-z0-9+/]+={0,2}$/.test(sanitizedBase64)) {
      res.status(400).json({ error: 'Uploaded file is corrupted or not a valid base64 image.' });
      return;
    }

    const imageBuffer = Buffer.from(sanitizedBase64, 'base64');
    if (imageBuffer.length < 64) {
      res.status(400).json({ error: 'Uploaded image file is too small or empty.' });
      return;
    }

    const sniffedMime = detectImageMimeFromBytes(imageBuffer);
    if (!sniffedMime) {
      res.status(400).json({
        error: 'Unsupported or invalid image bytes. Upload a real PNG, JPEG, WebP, GIF, or HEIC photo.',
      });
      return;
    }

    const verifiedMime = sniffedMime || declaredMime || 'image/png';

    // Compute real SHA-256 fingerprint for anti-duplicate verification & receipt
    const imageSha256 = crypto.createHash('sha256').update(imageBuffer).digest('hex');
    const existingHashes = Array.isArray(body.existingProofHashes)
      ? body.existingProofHashes
          .filter((h): h is string => typeof h === 'string' && /^[a-f0-9]{64}$/i.test(h))
          .map((h) => h.toLowerCase())
      : [];

    if (existingHashes.includes(imageSha256)) {
      res.status(409).json({
        error: 'Duplicate proof blocked: this exact image has already been verified on another finish in your record.',
        duplicateDetected: true,
        imageSha256,
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Verification service is missing GEMINI_API_KEY. Configure it in Settings > Secrets to enable AI authentication.',
      });
      return;
    }

    const proofHint = typeof body.proofHint === 'string' ? body.proofHint.trim().slice(0, 80) : '';
    const claimedRace = typeof body.claimedRace === 'string' ? body.claimedRace.trim().slice(0, 100) : '';
    const claimedTimeRaw = typeof body.claimedTime === 'string' ? body.claimedTime.trim().slice(0, 30) : '';
    const claimedTimeNorm = normalizeDurationToHHMMSS(claimedTimeRaw);
    const claimedCity = typeof body.claimedCity === 'string' ? body.claimedCity.trim().slice(0, 60) : '';
    const athleteName = typeof body.athleteName === 'string' ? body.athleteName.trim().slice(0, 80) : '';

    const promptLines = [
      'Perform a thorough athletic proof authentication on this image submitted to HYPE.',
      proofHint ? `Athlete-selected proof category: ${proofHint}.` : '',
      athleteName ? `Account athlete name: ${athleteName}.` : '',
      claimedRace ? `Athlete-claimed event/workout: ${claimedRace}.` : '',
      claimedTimeNorm ? `Athlete-claimed finish time: ${claimedTimeNorm}.` : claimedTimeRaw ? `Athlete-claimed finish time: ${claimedTimeRaw}.` : '',
      claimedCity ? `Athlete-claimed city: ${claimedCity}.` : '',
      '',
      'Category-specific authentication checklist:',
      '1. OFFICIAL CERTIFICATE (official_certificate): Verify issuer/event branding, finisher title, athlete name, bib/chip number, official seal/QR/barcode/signature, date, and elapsed time. Extract athlete name if readable.',
      '2. FINISHER MEDAL (finisher_medal): Inspect embossed/engraved event text, year, division/city, woven lanyard/ribbon, metallic reflections, and real physical context.',
      '3. FITNESS BAND / TRACKER (fitness_band): Recognize Whoop, Fitbit, Mi Band, Amazfit, Coros Pace/Band, Samsung Fit, or OLED fitness band screen/app showing workout duration, distance, calories, or heart rate.',
      '4. TIMING IMAGE / RESULTS BOARD (timing_image): Inspect finish-line gantry clock, official results kiosk/screen, split board, chip-timing PDF/slip, or leaderboard row showing elapsed time and/or station splits.',
      '5. WATCH SCREENSHOT / FITNESS APP (watch_screenshot / fitness_app): Inspect Garmin, Apple Watch, Strava, Nike Run Club, Polar Flow, or Apple Fitness summary cards, pace/HR graphs, and map/split telemetry.',
      '6. GYM / ERG WORKOUT (gym_workout): Inspect Concept2 SkiErg/RowErg monitor, assault bike, treadmill summary, or clearly written WOD board.',
      '',
      'Anti-tamper & integrity rules:',
      '- Inspect closely for overlaid text patches, mismatched font sharpness/aliasing around numbers, broken borders, obscured finish digits, or unrelated stock/meme imagery.',
      '- List any specific suspicious artifacts in tamperFlags (return [] if clean).',
      '- Set authenticityScore honestly (85-100 clean authentic evidence, 60-84 partial/compressed/hard-to-verify, 0-59 suspicious/edited/unrelated).',
      '- Normalize extractedTime strictly to HH:MM:SS (e.g., 42:18 -> 00:42:18, 1:08:14 -> 01:08:14). Return empty string if no time is visible.',
    ]
      .filter((line) => line !== undefined)
      .join('\n');

    const interaction = await withRetry(
      () =>
        ai.interactions.create({
          model: GEMINI_MODEL,
          system_instruction:
            'You are the HYPE cryptographic athletic proof adjudicator. Examine certificates, medals, fitness bands, timing boards, watches, and workout logs rigorously. Return strictly valid JSON matching the schema with grounded observations and honest tamper checks.',
          input: [
            {
              type: 'image',
              mime_type: verifiedMime,
              data: sanitizedBase64,
            },
            {
              type: 'text',
              text: promptLines,
            },
          ],
          generation_config: {
            thinking_level: 'low',
          },
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: VERIFY_SCHEMA,
          },
          store: false,
        }),
      1
    );

    const outputText = interaction.output_text?.trim();
    if (!outputText) {
      res.status(502).json({ error: 'Verification model returned an empty response. Please retry.' });
      return;
    }

    let rawParsed: RawGeminiVerification;
    try {
      rawParsed = JSON.parse(outputText) as RawGeminiVerification;
    } catch {
      res.status(502).json({ error: 'Verification model returned malformed JSON. Please retry.' });
      return;
    }

    // Clamp & normalize server-side fields deterministically
    const confidence = Math.max(0, Math.min(100, Math.round(Number(rawParsed.confidence) || 0)));
    const authenticityScore = Math.max(
      0,
      Math.min(100, Math.round(Number(rawParsed.authenticityScore ?? confidence) || 0))
    );
    const proofType = ALL_PROOF_ENUM.includes(rawParsed.proofType)
      ? rawParsed.proofType
      : 'unrecognized';
    const extractedTime = normalizeDurationToHHMMSS(String(rawParsed.extractedTime || ''));
    const extractedEvent = String(rawParsed.extractedEvent || '').trim().slice(0, 120);
    const extractedCity = String(rawParsed.extractedCity || '').trim().slice(0, 60);
    const extractedDivision = String(rawParsed.extractedDivision || '').trim().slice(0, 50);
    const extractedDate = /^\d{4}-\d{2}-\d{2}$/.test(String(rawParsed.extractedDate || '').trim())
      ? String(rawParsed.extractedDate).trim()
      : '';
    const extractedAthleteName = String(rawParsed.extractedAthleteName || '').trim().slice(0, 80);
    const extractedDistanceKm = Number.isFinite(Number(rawParsed.extractedDistanceKm))
      ? Math.max(0, Math.min(500, Number(rawParsed.extractedDistanceKm)))
      : 0;
    const visualSignals = Array.isArray(rawParsed.visualSignals)
      ? rawParsed.visualSignals.filter((s): s is string => typeof s === 'string' && s.trim().length > 0).slice(0, 6)
      : [];
    const tamperFlags = Array.isArray(rawParsed.tamperFlags)
      ? rawParsed.tamperFlags.filter((s): s is string => typeof s === 'string' && s.trim().length > 0).slice(0, 6)
      : [];

    // Deterministic server-side cross-checks & adjudication guardrails
    let verdict: 'verified' | 'needs_review' | 'rejected' =
      rawParsed.verdict === 'verified' ||
      rawParsed.verdict === 'needs_review' ||
      rawParsed.verdict === 'rejected'
        ? rawParsed.verdict
        : 'needs_review';

    const mismatchNotes: string[] = [];
    const checks: ProofCheckItem[] = [];

    checks.push({
      label: 'File Integrity & Uniqueness',
      status: 'pass',
      detail: `${verifiedMime.replace('image/', '').toUpperCase()} signature valid · SHA-256 ${imageSha256.slice(0, 10)}… unique`,
    });

    if (proofType === 'unrecognized') {
      verdict = 'rejected';
      checks.push({
        label: 'Proof Classification',
        status: 'fail',
        detail: 'No valid certificate, medal, fitness band, watch, timing board, or workout evidence detected.',
      });
    } else {
      checks.push({
        label: 'Proof Classification',
        status: confidence >= 70 ? 'pass' : 'warn',
        detail: `${humanProofLabel(proofType)} (${confidence}% match)`,
      });
    }

    if (tamperFlags.length > 0 || authenticityScore < 65) {
      checks.push({
        label: 'Authenticity & Tamper Scan',
        status: authenticityScore < 40 ? 'fail' : 'warn',
        detail:
          tamperFlags.length > 0
            ? tamperFlags[0]
            : `Low visual authenticity score (${authenticityScore}%).`,
      });
      if (authenticityScore < 35) {
        verdict = 'rejected';
      } else if (verdict === 'verified') {
        verdict = 'needs_review';
      }
      if (tamperFlags.length > 0) {
        mismatchNotes.push(`Integrity concern: ${tamperFlags.join('; ')}`);
      }
    } else {
      checks.push({
        label: 'Authenticity & Tamper Scan',
        status: 'pass',
        detail: `No editing artifacts detected (${authenticityScore}% integrity).`,
      });
    }

    if (claimedTimeNorm && extractedTime) {
      const claimedSec = durationToSeconds(claimedTimeNorm);
      const extractedSec = durationToSeconds(extractedTime);
      const diffSec = Math.abs(claimedSec - extractedSec);
      if (diffSec <= 120) {
        checks.push({
          label: 'Finish Time Cross-Check',
          status: 'pass',
          detail: `Claimed ${claimedTimeNorm} matches image readout ${extractedTime}.`,
        });
      } else {
        const msg = `Time mismatch: you entered ${claimedTimeNorm}, but image shows ${extractedTime}.`;
        mismatchNotes.push(msg);
        checks.push({
          label: 'Finish Time Cross-Check',
          status: 'warn',
          detail: msg,
        });
        if (verdict === 'verified') {
          verdict = 'needs_review';
        }
      }
    } else if (extractedTime) {
      checks.push({
        label: 'Finish Time Readout',
        status: 'pass',
        detail: `Extracted official time ${extractedTime} from proof.`,
      });
    } else if (proofType !== 'unrecognized') {
      checks.push({
        label: 'Finish Time Readout',
        status: 'warn',
        detail: 'No numeric finish time printed on image; enter manually or add timing board.',
      });
    }

    if (athleteName && extractedAthleteName) {
      if (namesLikelyMatch(athleteName, extractedAthleteName)) {
        checks.push({
          label: 'Athlete Name Match',
          status: 'pass',
          detail: `Document name "${extractedAthleteName}" matches your profile.`,
        });
      } else {
        const msg = `Name mismatch: proof displays "${extractedAthleteName}" instead of "${athleteName}".`;
        mismatchNotes.push(msg);
        checks.push({
          label: 'Athlete Name Match',
          status: 'warn',
          detail: msg,
        });
        if (verdict === 'verified') {
          verdict = 'needs_review';
        }
      }
    }

    const verifiedAt = new Date().toISOString();
    const verificationId = makeVerificationId(imageSha256);

    const summaryBase = String(rawParsed.summary || '').trim();
    const summary =
      mismatchNotes.length > 0 && !summaryBase.includes('mismatch')
        ? `${summaryBase} ${mismatchNotes[0]}`.trim()
        : summaryBase || `${humanProofLabel(proofType)} inspected (${confidence}% confidence).`;

    res.json({
      result: {
        verdict,
        proofType,
        confidence,
        authenticityScore,
        extractedEvent,
        extractedTime,
        extractedDistanceKm,
        extractedCity,
        extractedDivision,
        extractedDate,
        extractedAthleteName,
        visualSignals,
        tamperFlags,
        mismatchNotes,
        checks,
        summary,
        verificationId,
        verifiedAt,
        imageSha256,
        duplicateDetected: false,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected verification error';
    console.error('[verify-proof] error:', message);
    const isQuota = /\b(429|quota|rate limit)\b/i.test(message);
    res.status(isQuota ? 429 : 500).json({
      error: isQuota
        ? 'Verification rate limit reached momentarily. Please wait a few seconds and retry.'
        : `Could not verify proof image: ${message}`,
    });
  }
});

// ---------------------------------------------------------------------------
// Persistent Short Custom Profile Links (data/profiles.json)
// ---------------------------------------------------------------------------
const PROFILES_DIR = path.resolve(__dirname, 'data');
const PROFILES_FILE = path.join(PROFILES_DIR, 'profiles.json');

const RESERVED_SLUGS = new Set([
  'api',
  'admin',
  'assets',
  'auth',
  'badges',
  'dashboard',
  'fs',
  'goals',
  'health',
  'hype',
  'id',
  'login',
  'logout',
  'me',
  'p',
  'privacy',
  'profile',
  'profiles',
  'races',
  'register',
  'settings',
  'share',
  'signup',
  'src',
  'studio',
  'terms',
  'u',
  'verify',
  'vite',
]);

interface StoredShortProfile {
  slug: string;
  ownerKeyHash: string;
  updatedAt: string;
  publicPayload: {
    full_name: string;
    avatar_url?: string;
    city?: string;
    crew?: string;
    division?: string;
    handle?: string;
    shortSlug: string;
    instagramHandle?: string;
    tagline?: string;
    discipline?: string;
    cardTheme?: string;
    pinnedBadges?: string[];
    earnedBadges?: string[];
    xp?: number;
    levelName?: string;
    streak?: number;
    verified_races: Array<{
      race: string;
      city: string;
      division: string;
      date: string;
      time: string;
      status: string;
      proofType?: string;
    }>;
  };
}

function normalizeSlug(raw: unknown): string {
  return String(raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/^@+/, '')
    .replace(/[^a-z0-9._-]/g, '')
    .replace(/^[._-]+|[._-]+$/g, '')
    .replace(/[._-]{2,}/g, '-')
    .slice(0, 24);
}

function validateSlug(slug: string): { valid: boolean; reason?: string } {
  if (!slug || slug.length < 3) {
    return { valid: false, reason: 'Use at least 3 letters or numbers.' };
  }
  if (slug.length > 24) {
    return { valid: false, reason: 'Keep link handle under 24 characters.' };
  }
  if (!/^[a-z0-9][a-z0-9._-]*[a-z0-9]$/.test(slug)) {
    return { valid: false, reason: 'Start and end with a letter or number.' };
  }
  if (RESERVED_SLUGS.has(slug)) {
    return { valid: false, reason: 'That name is reserved. Pick another.' };
  }
  return { valid: true };
}

function hashOwnerKey(raw: string): string {
  return crypto.createHash('sha256').update(`hype-owner:${raw}`).digest('hex');
}

function readProfilesStore(): Record<string, StoredShortProfile> {
  try {
    if (!fs.existsSync(PROFILES_FILE)) return {};
    const raw = fs.readFileSync(PROFILES_FILE, 'utf8');
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, StoredShortProfile>) : {};
  } catch {
    return {};
  }
}

function writeProfilesStore(store: Record<string, StoredShortProfile>): void {
  fs.mkdirSync(PROFILES_DIR, { recursive: true });
  const tmpFile = `${PROFILES_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpFile, PROFILES_FILE);
}

function cleanStr(value: unknown, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

app.get('/api/profiles/check/:slug', (req: Request, res: Response) => {
  const slug = normalizeSlug(req.params.slug);
  const check = validateSlug(slug);
  if (!check.valid) {
    res.json({ slug, valid: false, available: false, reason: check.reason });
    return;
  }
  const ownerKey = cleanStr(req.query.ownerKey, 160);
  const ownerHash = ownerKey ? hashOwnerKey(ownerKey) : '';
  const store = readProfilesStore();
  const existing = store[slug];
  if (!existing) {
    res.json({ slug, valid: true, available: true, ownedByYou: false, reason: 'Available' });
    return;
  }
  if (ownerHash && existing.ownerKeyHash === ownerHash) {
    res.json({ slug, valid: true, available: true, ownedByYou: true, reason: 'Your current link' });
    return;
  }
  res.json({ slug, valid: true, available: false, ownedByYou: false, reason: 'Already claimed' });
});

app.post('/api/profiles/publish', (req: Request, res: Response) => {
  try {
    const body = (req.body ?? {}) as {
      slug?: unknown;
      ownerKey?: unknown;
      profile?: Record<string, unknown>;
    };
    const slug = normalizeSlug(body.slug);
    const check = validateSlug(slug);
    if (!check.valid) {
      res.status(400).json({ error: check.reason || 'Invalid custom link handle.' });
      return;
    }

    const ownerKey = cleanStr(body.ownerKey, 160);
    if (!ownerKey || ownerKey.length < 4) {
      res.status(400).json({ error: 'Missing athlete owner identifier.' });
      return;
    }

    const ownerKeyHash = hashOwnerKey(ownerKey);
    const store = readProfilesStore();
    const existing = store[slug];
    if (existing && existing.ownerKeyHash !== ownerKeyHash) {
      res.status(409).json({ error: 'That custom link is already taken. Try another handle.' });
      return;
    }

    // Remove previous slug owned by the same user when they rename to a fresh short link
    for (const key of Object.keys(store)) {
      if (key !== slug && store[key]?.ownerKeyHash === ownerKeyHash) {
        delete store[key];
      }
    }

    const p = body.profile && typeof body.profile === 'object' ? body.profile : {};
    const fullName = cleanStr(p.full_name, 60) || 'HYPE Athlete';
    const rawAvatar = typeof p.avatar_url === 'string' ? p.avatar_url.trim() : '';
    const safeAvatar =
      rawAvatar.length > 0 &&
      rawAvatar.length <= 350_000 &&
      (rawAvatar.startsWith('https://') ||
        rawAvatar.startsWith('http://') ||
        rawAvatar.startsWith('data:image/jpeg;base64,') ||
        rawAvatar.startsWith('data:image/png;base64,') ||
        rawAvatar.startsWith('data:image/webp;base64,'))
        ? rawAvatar
        : undefined;

    const allowedThemes = new Set(['obsidian', 'volt', 'chalk', 'copper', 'cobalt']);
    const rawTheme = cleanStr(p.cardTheme, 20);
    const cardTheme = allowedThemes.has(rawTheme) ? rawTheme : 'obsidian';

    const verifiedRaces = Array.isArray(p.verified_races)
      ? p.verified_races
          .slice(0, 30)
          .filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object'))
          .map((r) => ({
            race: cleanStr(r.race, 90) || 'Verified Workout',
            city: cleanStr(r.city, 50) || 'Global',
            division: cleanStr(r.division, 40) || 'Open',
            date: /^\d{4}-\d{2}-\d{2}/.test(String(r.date || ''))
              ? String(r.date).slice(0, 10)
              : new Date().toISOString().slice(0, 10),
            time: normalizeDurationToHHMMSS(cleanStr(r.time, 20)) || '00:00:00',
            status: 'verified',
            proofType: cleanStr(r.proofType, 40) || undefined,
          }))
      : [];

    const pinnedBadges = Array.isArray(p.pinnedBadges)
      ? p.pinnedBadges.filter((b): b is string => typeof b === 'string' && /^[a-zA-Z0-9]+$/.test(b)).slice(0, 3)
      : [];
    const earnedBadges = Array.isArray(p.earnedBadges)
      ? p.earnedBadges.filter((b): b is string => typeof b === 'string' && /^[a-zA-Z0-9]+$/.test(b)).slice(0, 30)
      : [];

    const xp = Number.isFinite(Number(p.xp)) ? Math.max(0, Math.min(1_000_000, Math.round(Number(p.xp)))) : 0;
    const streak = Number.isFinite(Number(p.streak))
      ? Math.max(0, Math.min(10_000, Math.round(Number(p.streak))))
      : 0;

    const record: StoredShortProfile = {
      slug,
      ownerKeyHash,
      updatedAt: new Date().toISOString(),
      publicPayload: {
        full_name: fullName,
        avatar_url: safeAvatar,
        city: cleanStr(p.city, 40) || undefined,
        crew: cleanStr(p.crew, 50) || undefined,
        division: cleanStr(p.division, 40) || undefined,
        handle: `@${slug}`,
        shortSlug: slug,
        instagramHandle: cleanStr(p.instagramHandle, 30).replace(/^@/, '') || undefined,
        tagline: cleanStr(p.tagline, 90) || undefined,
        discipline: cleanStr(p.discipline, 40) || undefined,
        cardTheme,
        pinnedBadges,
        earnedBadges,
        xp,
        levelName: cleanStr(p.levelName, 24) || undefined,
        streak,
        verified_races: verifiedRaces,
      },
    };

    store[slug] = record;
    writeProfilesStore(store);

    res.json({
      slug,
      shortPath: `/u/${slug}`,
      updatedAt: record.updatedAt,
      profile: record.publicPayload,
    });
  } catch (err) {
    console.error('[profiles/publish] error:', err);
    res.status(500).json({ error: 'Could not publish your custom short link right now.' });
  }
});

app.get('/api/profiles/:slug', (req: Request, res: Response) => {
  const slug = normalizeSlug(req.params.slug);
  const store = readProfilesStore();
  const record = store[slug];
  if (!record) {
    res.status(404).json({ error: 'This custom profile link could not be found.' });
    return;
  }
  res.json({ profile: record.publicPayload, updatedAt: record.updatedAt });
});

app.get('/api/leaderboard', (_req: Request, res: Response) => {
  const store = readProfilesStore();
  const entries = Object.values(store)
    .map((entry) => {
      const p = entry.publicPayload;
      const bestRace = p.verified_races
        .filter((r) => durationToSeconds(r.time) > 0)
        .sort((a, b) => durationToSeconds(a.time) - durationToSeconds(b.time))[0];
      return {
        slug: entry.slug,
        name: p.full_name,
        crew: p.crew || 'Independent',
        time: bestRace?.time || '--:--:--',
        xp: p.xp || 0,
        streak: p.streak || 0,
      };
    })
    .sort((a, b) => b.xp - a.xp)
    .slice(0, 20);
  res.json({ entries });
});

// Clean redirect for /@handle -> /u/handle without touching Vite's reserved /@* paths
app.get(/^\/@([a-zA-Z0-9._-]+)$/, (req: Request, res: Response, next: NextFunction) => {
  const raw = String(req.params[0] || '').toLowerCase();
  if (['vite', 'fs', 'id', 'react-refresh'].includes(raw)) {
    next();
    return;
  }
  const slug = normalizeSlug(raw);
  if (!slug || !validateSlug(slug).valid) {
    next();
    return;
  }
  res.redirect(302, `/u/${encodeURIComponent(slug)}`);
});

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    verificationReady: Boolean(process.env.GEMINI_API_KEY),
    model: GEMINI_MODEL,
    supportedProofTypes: SUPPORTED_PROOF_TYPES,
  });
});

async function startServer() {
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`HYPE server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start HYPE server:', err);
  process.exit(1);
});
