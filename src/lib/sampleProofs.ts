export type SampleProofKind = 'certificate' | 'medal' | 'band' | 'timing' | 'watch';

export interface SampleProofAsset {
  id: SampleProofKind;
  label: string;
  description: string;
  proofHint: string;
  dataUrl: string;
}

function drawCertificateSample(athleteName = 'RAGHAV RANA'): string {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 680;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Warm parchment-meets-arena official certificate frame
  ctx.fillStyle = '#0A0A0A';
  ctx.fillRect(0, 0, 960, 680);

  ctx.fillStyle = '#F5F3ED';
  ctx.fillRect(36, 36, 888, 608);

  // Inner sharp black & racing yellow borders
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 5;
  ctx.strokeRect(56, 56, 848, 568);

  ctx.strokeStyle = '#FFE100';
  ctx.lineWidth = 6;
  ctx.strokeRect(68, 68, 824, 544);

  // Top dark header strip
  ctx.fillStyle = '#000000';
  ctx.fillRect(68, 68, 824, 96);

  ctx.fillStyle = '#FFE100';
  ctx.font = '900 42px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('HYROX', 108, 128);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 18px monospace';
  ctx.textAlign = 'right';
  ctx.fillText('OFFICIAL FINISHER CERTIFICATE  ·  CERT #HX-2026-4819', 852, 122);

  // Main body
  ctx.textAlign = 'center';
  ctx.fillStyle = '#525252';
  ctx.font = '700 18px monospace';
  ctx.fillText('THIS CERTIFIES THAT', 480, 224);

  ctx.fillStyle = '#000000';
  ctx.font = '900 58px sans-serif';
  ctx.fillText(athleteName.toUpperCase().slice(0, 24), 480, 294);

  ctx.fillStyle = '#000000';
  ctx.fillRect(280, 312, 400, 3);

  ctx.fillStyle = '#262626';
  ctx.font = '600 22px sans-serif';
  ctx.fillText('HAS SUCCESSFULLY COMPLETED HYROX DELHI OPEN', 480, 358);

  // Official finish timing box
  ctx.fillStyle = '#000000';
  ctx.fillRect(148, 392, 664, 112);

  ctx.textAlign = 'center';
  const cols = [
    { x: 264, label: 'OFFICIAL TIME', val: '01:08:14', color: '#FFE100' },
    { x: 480, label: 'DIVISION / BIB', val: 'OPEN · #4819', color: '#FFFFFF' },
    { x: 696, label: 'DATE / CITY', val: '2026-11-22', color: '#FFFFFF' },
  ];
  cols.forEach((c) => {
    ctx.fillStyle = '#A3A3A3';
    ctx.font = '700 13px monospace';
    ctx.fillText(c.label, c.x, 428);
    ctx.fillStyle = c.color;
    ctx.font = '800 30px monospace';
    ctx.fillText(c.val, c.x, 474);
  });

  // Left signature + Right Official Seal & QR Verification block
  ctx.textAlign = 'left';
  ctx.fillStyle = '#000000';
  ctx.fillRect(108, 560, 210, 2);
  ctx.font = '700 13px monospace';
  ctx.fillStyle = '#404040';
  ctx.fillText('RACE DIRECTOR · DELHI', 108, 582);

  // Gold/yellow seal circle
  ctx.beginPath();
  ctx.arc(480, 562, 34, 0, Math.PI * 2);
  ctx.fillStyle = '#000000';
  ctx.fill();
  ctx.strokeStyle = '#FFE100';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFE100';
  ctx.font = '800 10px monospace';
  ctx.fillText('VERIFIED', 480, 560);
  ctx.fillText('OFFICIAL', 480, 574);

  // Deterministic QR-style matrix on bottom right
  const qrX = 770;
  const qrY = 524;
  ctx.fillStyle = '#000000';
  for (let r = 0; r < 7; r += 1) {
    for (let c = 0; c < 7; c += 1) {
      if ((r * 3 + c * 5) % 2 === 0 || (r < 2 && c < 2) || (r < 2 && c > 4) || (r > 4 && c < 2)) {
        ctx.fillRect(qrX + c * 9, qrY + r * 9, 8, 8);
      }
    }
  }
  ctx.textAlign = 'right';
  ctx.fillStyle = '#525252';
  ctx.font = '600 11px monospace';
  ctx.fillText('SCAN QR TO VERIFY', 754, 572);

  return canvas.toDataURL('image/png');
}

function drawMedalSample(): string {
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 680;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const bg = ctx.createRadialGradient(450, 340, 80, 450, 340, 560);
  bg.addColorStop(0, '#262b33');
  bg.addColorStop(1, '#101318');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 900, 680);

  ctx.fillStyle = 'rgba(255,255,255,0.02)';
  for (let i = 0; i < 680; i += 6) {
    ctx.fillRect(0, i, 900, 1);
  }

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(350, 0);
  ctx.lineTo(425, 220);
  ctx.lineTo(475, 220);
  ctx.lineTo(550, 0);
  ctx.closePath();
  const ribbonGrad = ctx.createLinearGradient(350, 0, 550, 220);
  ribbonGrad.addColorStop(0, '#171a21');
  ribbonGrad.addColorStop(0.45, '#FFE100');
  ribbonGrad.addColorStop(0.55, '#FFE100');
  ribbonGrad.addColorStop(1, '#171a21');
  ctx.fillStyle = ribbonGrad;
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HYROX  •  FINISHER  •  2026', 450, 80);

  ctx.strokeStyle = '#c9a35b';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.roundRect(410, 195, 80, 40, 10);
  ctx.stroke();

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 35;
  ctx.shadowOffsetY = 18;
  const medalGrad = ctx.createLinearGradient(280, 230, 620, 570);
  medalGrad.addColorStop(0, '#f0d28c');
  medalGrad.addColorStop(0.35, '#b88b3d');
  medalGrad.addColorStop(0.7, '#e5c171');
  medalGrad.addColorStop(1, '#7d5b23');
  ctx.fillStyle = medalGrad;
  ctx.beginPath();
  ctx.arc(450, 405, 175, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = '#181c22';
  ctx.beginPath();
  ctx.arc(450, 405, 146, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#d9b566';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(450, 405, 134, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#f3d48f';
  ctx.font = '900 50px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HYROX', 450, 355);

  ctx.fillStyle = '#FFE100';
  ctx.font = '800 24px monospace';
  ctx.fillText('BENGALURU 2026', 450, 392);

  ctx.fillStyle = '#f5f5f5';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('FINISHER', 450, 438);

  ctx.fillStyle = '#d9b566';
  ctx.font = '600 18px monospace';
  ctx.fillText('OPEN MEN  •  01:09:22', 450, 476);

  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.font = '600 13px monospace';
  ctx.fillText('8KM RUN + 8 WORKOUT STATIONS', 450, 506);

  return canvas.toDataURL('image/png');
}

function drawBandSample(): string {
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 680;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Matte black table backdrop
  ctx.fillStyle = '#09090B';
  ctx.fillRect(0, 0, 900, 680);

  // Woven fitness band strap (top + bottom)
  ctx.fillStyle = '#1C1C20';
  ctx.fillRect(345, 0, 210, 680);
  ctx.strokeStyle = '#2E2E35';
  ctx.lineWidth = 2;
  for (let y = 16; y < 680; y += 22) {
    ctx.beginPath();
    ctx.moveTo(345, y);
    ctx.lineTo(555, y);
    ctx.stroke();
  }

  // Band pill bezel
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.8)';
  ctx.shadowBlur = 40;
  ctx.fillStyle = '#121215';
  ctx.beginPath();
  ctx.roundRect(290, 96, 320, 488, 64);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#3F3F46';
  ctx.lineWidth = 4;
  ctx.stroke();

  // OLED screen
  ctx.fillStyle = '#000000';
  ctx.beginPath();
  ctx.roundRect(316, 128, 268, 424, 42);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFE100';
  ctx.font = '700 16px monospace';
  ctx.fillText('WHOOP / FITNESS BAND', 450, 178);

  ctx.fillStyle = '#A1A1AA';
  ctx.font = '600 15px sans-serif';
  ctx.fillText('HYBRID CONDITIONING', 450, 212);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 54px monospace';
  ctx.fillText('54:32', 450, 290);

  ctx.fillStyle = '#22C55E';
  ctx.font = '700 16px monospace';
  ctx.fillText('WORKOUT COMPLETED', 450, 324);

  // Metrics
  const rows = [
    { label: 'STRAIN', val: '17.4', color: '#FFE100' },
    { label: 'AVG HR', val: '166 bpm', color: '#F87171' },
    { label: 'CALORIES', val: '784 kcal', color: '#38BDF8' },
    { label: 'DISTANCE', val: '8.0 km', color: '#FFFFFF' },
  ];
  rows.forEach((r, idx) => {
    const ry = 374 + idx * 38;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#71717A';
    ctx.font = '600 14px monospace';
    ctx.fillText(r.label, 344, ry);

    ctx.textAlign = 'right';
    ctx.fillStyle = r.color;
    ctx.font = '700 17px monospace';
    ctx.fillText(r.val, 556, ry);
  });

  ctx.textAlign = 'center';
  ctx.fillStyle = '#52525B';
  ctx.font = '600 12px monospace';
  ctx.fillText('2026-12-20  ·  SYNCED', 450, 526);

  return canvas.toDataURL('image/png');
}

function drawTimingSample(): string {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 680;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Arena gantry background
  ctx.fillStyle = '#050505';
  ctx.fillRect(0, 0, 960, 680);

  // Overhead hazard stripe truss
  ctx.fillStyle = '#FFE100';
  ctx.fillRect(0, 0, 960, 14);
  ctx.fillRect(0, 666, 960, 14);

  // LED timing board enclosure
  ctx.fillStyle = '#0F0F11';
  ctx.fillRect(58, 70, 844, 540);
  ctx.strokeStyle = '#333333';
  ctx.lineWidth = 4;
  ctx.strokeRect(58, 70, 844, 540);

  // Top banner
  ctx.fillStyle = '#FFE100';
  ctx.fillRect(58, 70, 844, 72);
  ctx.fillStyle = '#000000';
  ctx.font = '900 34px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('HYROX OFFICIAL TIMING BOARD', 92, 118);
  ctx.textAlign = 'right';
  ctx.font = '800 20px monospace';
  ctx.fillText('MUMBAI 2026', 868, 114);

  // Big LED Finish Clock
  ctx.fillStyle = '#000000';
  ctx.fillRect(92, 174, 776, 152);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#A3A3A3';
  ctx.font = '700 16px monospace';
  ctx.fillText('CHIP TIME · BIB #4819 · OPEN MEN', 124, 214);

  ctx.fillStyle = '#FFE100';
  ctx.font = '800 94px monospace';
  ctx.fillText('01:11:05', 124, 304);

  // Split columns
  const splits = [
    ['RUN TOTAL (8KM)', '00:34:42'],
    ['WORKOUT STATIONS', '00:31:18'],
    ['ROXZONE', '00:05:05'],
    ['SLED PUSH (50M)', '00:02:24'],
    ['SLED PULL (50M)', '00:03:52'],
    ['WALL BALLS (100)', '00:04:41'],
  ];
  splits.forEach((pair, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = 92 + col * 400;
    const y = 376 + row * 72;

    ctx.fillStyle = '#18181B';
    ctx.fillRect(x, y, 376, 56);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#A3A3A3';
    ctx.font = '600 15px monospace';
    ctx.fillText(pair[0], x + 18, y + 34);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 22px monospace';
    ctx.fillText(pair[1], x + 358, y + 36);
  });

  return canvas.toDataURL('image/png');
}

function drawWatchSample(): string {
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 680;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.fillStyle = '#0c0f14';
  ctx.fillRect(0, 0, 900, 680);

  ctx.fillStyle = '#141922';
  ctx.beginPath();
  ctx.roundRect(140, 44, 620, 592, 32);
  ctx.fill();
  ctx.strokeStyle = '#283140';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#FFE100';
  ctx.font = '700 16px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('GARMIN CONNECT  •  VERIFIED GPS ACTIVITY', 188, 102);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 40px sans-serif';
  ctx.fillText('HYROX Mumbai Simulation 10K', 188, 156);

  ctx.fillStyle = '#9aa6b5';
  ctx.font = '500 18px monospace';
  ctx.fillText('Mumbai, IN   •   2026-12-12   •   Open Men', 188, 192);

  ctx.fillStyle = '#1c2330';
  ctx.beginPath();
  ctx.roundRect(188, 224, 524, 134, 16);
  ctx.fill();

  ctx.fillStyle = '#8b98a9';
  ctx.font = '600 15px monospace';
  ctx.fillText('TOTAL ELAPSED TIME', 216, 260);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 68px monospace';
  ctx.fillText('01:04:18', 216, 332);

  const metrics = [
    { label: 'DISTANCE', value: '10.2 km' },
    { label: 'AVG PACE', value: '4:38 /km' },
    { label: 'AVG HR', value: '169 bpm' },
  ];
  metrics.forEach((m, idx) => {
    const x = 188 + idx * 180;
    ctx.fillStyle = '#1c2330';
    ctx.beginPath();
    ctx.roundRect(x, 380, 164, 104, 14);
    ctx.fill();

    ctx.fillStyle = '#8b98a9';
    ctx.font = '600 13px monospace';
    ctx.fillText(m.label, x + 18, 412);

    ctx.fillStyle = '#22c55e';
    ctx.font = '700 28px monospace';
    ctx.fillText(m.value, x + 18, 456);
  });

  ctx.fillStyle = '#8b98a9';
  ctx.font = '600 13px monospace';
  ctx.fillText('STATION & LAP SPLITS (KM 1 – 10)', 188, 522);

  const heights = [48, 56, 64, 58, 72, 68, 76, 82, 74, 88];
  heights.forEach((h, i) => {
    ctx.fillStyle = i >= 7 ? '#FFE100' : '#38bdf8';
    ctx.beginPath();
    ctx.roundRect(188 + i * 52, 610 - h, 36, h, 6);
    ctx.fill();
  });

  return canvas.toDataURL('image/png');
}

export function generateSampleProof(kind: SampleProofKind, athleteName?: string): SampleProofAsset {
  switch (kind) {
    case 'certificate':
      return {
        id: 'certificate',
        label: 'Official Certificate',
        description: 'Official HYROX Delhi finisher certificate with QR & seal (01:08:14)',
        proofHint: 'Official Finisher Certificate',
        dataUrl: drawCertificateSample(athleteName || 'RAGHAV RANA'),
      };
    case 'band':
      return {
        id: 'band',
        label: 'Fitness Band',
        description: 'Whoop / smart band workout summary (54:32, 8.0 km, 166 bpm)',
        proofHint: 'Fitness Band / Smart Tracker Photo',
        dataUrl: drawBandSample(),
      };
    case 'timing':
      return {
        id: 'timing',
        label: 'Timing Board',
        description: 'Official race timing gantry LED screen with splits (01:11:05)',
        proofHint: 'Timing Image / Results Board',
        dataUrl: drawTimingSample(),
      };
    case 'medal':
      return {
        id: 'medal',
        label: 'Finisher Medal',
        description: 'Engraved HYROX Bengaluru 2026 brass medal (01:09:22)',
        proofHint: 'Finisher Medal Photo',
        dataUrl: drawMedalSample(),
      };
    case 'watch':
    default:
      return {
        id: 'watch',
        label: 'Watch / App',
        description: 'Garmin 10.2 km hybrid simulation readout (01:04:18)',
        proofHint: 'Watch / Fitness App Screenshot',
        dataUrl: drawWatchSample(),
      };
  }
}
