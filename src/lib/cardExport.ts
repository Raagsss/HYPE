import type { AthleteAccount } from '../types';
import {
  BADGE_DEFINITIONS,
  BADGE_MAP,
  CARD_THEMES,
  getBestVerifiedRace,
  initialsFor,
  timeInSeconds,
} from './badges';
import { ARENA_IMAGES } from './images';

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function formatAvgPace(timeStr: string | undefined, distanceKm = 8): string {
  const totalSec = timeInSeconds(timeStr);
  if (!Number.isFinite(totalSec) || totalSec <= 0 || distanceKm <= 0) return '--:-- / KM';
  const perKm = Math.round(totalSec / distanceKm);
  const mins = Math.floor(perKm / 60);
  const secs = perKm % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')} / KM`;
}

function buildBarcodeBars(seed: number): number[] {
  const bars: number[] = [];
  let state = seed + 1337;
  for (let i = 0; i < 32; i += 1) {
    state = (state * 1103515245 + 12345) & 0x7fffffff;
    bars.push((state % 3) + 1);
  }
  return bars;
}

const RARITY_HEX: Record<string, string> = {
  legend: '#FFE100',
  epic: '#F59E0B',
  rare: '#60A5FA',
  common: '#525252',
};

export type CardExportFormat = 'story' | 'post';

export async function exportAthleteCardPng(
  account: AthleteAccount,
  format: CardExportFormat = 'story',
  shareLinkDisplay?: string
): Promise<boolean> {
  const canvas = document.createElement('canvas');
  const isStory = format === 'story';
  canvas.width = 1080;
  canvas.height = isStory ? 1920 : 1350;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;

  const theme = CARD_THEMES[account.style.cardTheme] || CARD_THEMES.obsidian;
  const isLight = theme.isLight;
  const displayName = (account.style.fullNameOverride || account.fullName || 'HYPE Athlete').trim();
  const displayCity = (account.style.cityOverride || account.city || 'Global').trim();
  const displayCrew = (account.style.crewOverride || account.crew || 'Independent').trim();
  const displayDivision = (account.style.divisionOverride || account.division || 'Open').trim();
  const igHandle = (account.style.instagramHandle || '').replace(/^@/, '').trim();
  const safeHandle = account.style.handle || '@athlete';
  const verifiedRaces = account.races.filter((r) => r.status === 'verified');
  const bestRace = getBestVerifiedRace(account.races);
  const citiesCount = new Set(
    verifiedRaces.map((r) => String(r.city || '').trim().toLowerCase()).filter(Boolean)
  ).size;
  const bibSeed = Array.from(`${displayName}${safeHandle}`).reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const bibNumber = String((bibSeed % 8999) + 1000);
  const barcodeBars = buildBarcodeBars(bibSeed);
  const avgPace = bestRace ? formatAvgPace(bestRace.time, bestRace.distanceKm || 8) : '--:-- / KM';
  const accentBar = theme.canvasAccent;

  // Outer studio canvas background
  const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  grad.addColorStop(0, theme.canvasBgStart);
  grad.addColorStop(1, theme.canvasBgEnd);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Ambient spotlight glow behind card for dark finishes
  if (!isLight) {
    const glow = ctx.createRadialGradient(540, isStory ? 800 : 675, 40, 540, isStory ? 800 : 675, 680);
    glow.addColorStop(0, theme.glowColor);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  // Subtle vertical track lane hairlines
  ctx.strokeStyle = isLight ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.045)';
  ctx.lineWidth = 1;
  for (let x = 90; x < 1080; x += 180) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }

  // Card dimensions (Story leaves top safe-zone for IG header & bottom safe-zone for IG Link Sticker)
  const cardLeft = 56;
  const cardTop = isStory ? 190 : 56;
  const cardWidth = 968;
  const cardHeight = 1238;
  const y = (offset: number) => cardTop + offset;

  // Composite photographic surface finish inside the card frame
  const bgImg = await loadImage(ARENA_IMAGES[theme.bgImageKey]);
  ctx.save();
  ctx.beginPath();
  ctx.rect(cardLeft, cardTop, cardWidth, cardHeight);
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = theme.canvasBgStart;
  ctx.fillRect(cardLeft, cardTop, cardWidth, cardHeight);
  if (bgImg) {
    const scale = Math.max(cardWidth / bgImg.width, cardHeight / bgImg.height);
    const drawW = bgImg.width * scale;
    const drawH = bgImg.height * scale;
    const drawX = cardLeft + (cardWidth - drawW) / 2;
    const drawY = cardTop + (cardHeight - drawH) / 2;
    ctx.globalAlpha = isLight ? 0.88 : theme.id === 'copper' ? 0.65 : theme.id === 'cobalt' ? 0.6 : 0.52;
    ctx.drawImage(bgImg, drawX, drawY, drawW, drawH);
    ctx.globalAlpha = 1;
  }
  const glaze = ctx.createLinearGradient(cardLeft, cardTop, cardLeft, cardTop + cardHeight);
  if (isLight) {
    glaze.addColorStop(0, 'rgba(247,245,240,0.68)');
    glaze.addColorStop(0.55, 'rgba(238,235,228,0.62)');
    glaze.addColorStop(1, 'rgba(226,222,213,0.82)');
  } else {
    glaze.addColorStop(0, 'rgba(0,0,0,0.58)');
    glaze.addColorStop(0.52, 'rgba(0,0,0,0.78)');
    glaze.addColorStop(1, 'rgba(0,0,0,0.95)');
  }
  ctx.fillStyle = glaze;
  ctx.fillRect(cardLeft, cardTop, cardWidth, cardHeight);
  ctx.restore();

  // Outer frame border
  ctx.strokeStyle = isLight ? 'rgba(0,0,0,0.24)' : 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(cardLeft, cardTop, cardWidth, cardHeight);

  // Top racing band + lanyard cutout slot
  ctx.fillStyle = accentBar;
  ctx.fillRect(cardLeft, cardTop, cardWidth, 12);
  ctx.fillStyle = isLight ? 'rgba(0,0,0,0.16)' : '#000000';
  ctx.fillRect(540 - 64, cardTop + 12, 128, 16);

  // Corner registration crosshairs
  ctx.strokeStyle = isLight ? 'rgba(0,0,0,0.45)' : theme.canvasAccent;
  ctx.lineWidth = 3;
  const tick = 22;
  const pad = 16;
  // TL
  ctx.beginPath();
  ctx.moveTo(cardLeft + pad, cardTop + pad + 14 + tick);
  ctx.lineTo(cardLeft + pad, cardTop + pad + 14);
  ctx.lineTo(cardLeft + pad + tick, cardTop + pad + 14);
  ctx.stroke();
  // TR
  ctx.beginPath();
  ctx.moveTo(cardLeft + cardWidth - pad - tick, cardTop + pad + 14);
  ctx.lineTo(cardLeft + cardWidth - pad, cardTop + pad + 14);
  ctx.lineTo(cardLeft + cardWidth - pad, cardTop + pad + 14 + tick);
  ctx.stroke();
  // BL
  ctx.beginPath();
  ctx.moveTo(cardLeft + pad, cardTop + cardHeight - pad - tick);
  ctx.lineTo(cardLeft + pad, cardTop + cardHeight - pad);
  ctx.lineTo(cardLeft + pad + tick, cardTop + cardHeight - pad);
  ctx.stroke();
  // BR
  ctx.beginPath();
  ctx.moveTo(cardLeft + cardWidth - pad - tick, cardTop + cardHeight - pad);
  ctx.lineTo(cardLeft + cardWidth - pad, cardTop + cardHeight - pad);
  ctx.lineTo(cardLeft + cardWidth - pad, cardTop + cardHeight - pad - tick);
  ctx.stroke();

  // Top bar brand
  ctx.fillStyle = accentBar;
  ctx.fillRect(104, y(58), 48, 48);
  ctx.fillStyle = isLight ? '#FFFFFF' : '#000000';
  ctx.font = '900 28px "Archivo", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('H', 128, y(92));

  ctx.textAlign = 'left';
  ctx.fillStyle = theme.canvasInk;
  ctx.font = '900 34px "Archivo", sans-serif';
  ctx.fillText('HYPE', 172, y(94));

  ctx.fillStyle = theme.canvasMuted;
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillText('· OFFICIAL PASS', 284, y(88));

  ctx.textAlign = 'right';
  ctx.fillStyle = theme.canvasMuted;
  ctx.font = '700 20px "JetBrains Mono", monospace';
  ctx.fillText(
    `BIB #${bibNumber}  ·  ${(account.style.discipline || 'HYROX OPEN').toUpperCase()}`,
    976,
    y(88)
  );

  // Divider
  ctx.strokeStyle = isLight ? 'rgba(0,0,0,0.15)' : 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(104, y(142));
  ctx.lineTo(976, y(142));
  ctx.stroke();

  // Avatar (sharp square athlete badge)
  const avatarSrc = account.style.customAvatarDataUrl || account.avatarUrl;
  const img = await loadImage(avatarSrc);
  ctx.save();
  ctx.beginPath();
  ctx.rect(104, y(190), 184, 184);
  ctx.closePath();
  ctx.clip();
  if (img) {
    ctx.drawImage(img, 104, y(190), 184, 184);
  } else {
    ctx.fillStyle = isLight ? '#000000' : '#141414';
    ctx.fillRect(104, y(190), 184, 184);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 54px "Archivo", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(initialsFor(displayName), 196, y(300));
  }
  ctx.restore();

  ctx.strokeStyle = accentBar;
  ctx.lineWidth = 4;
  ctx.strokeRect(104, y(190), 184, 184);

  // Athlete identity block
  ctx.textAlign = 'left';
  ctx.fillStyle = theme.canvasAccent;
  ctx.font = '700 23px "JetBrains Mono", monospace';
  ctx.fillText(igHandle ? `IG @${igHandle}` : safeHandle, 324, y(236));

  ctx.fillStyle = theme.canvasInk;
  const upperName = displayName.toUpperCase().slice(0, 24);
  let nameFontPx = 54;
  ctx.font = `900 ${nameFontPx}px "Archivo", sans-serif`;
  while (nameFontPx > 32 && ctx.measureText(upperName).width > 648) {
    nameFontPx -= 2;
    ctx.font = `900 ${nameFontPx}px "Archivo", sans-serif`;
  }
  ctx.fillText(upperName, 324, y(316));

  ctx.fillStyle = theme.canvasMuted;
  ctx.font = '500 25px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`${displayCrew}  ·  ${displayDivision}  ·  ${displayCity}`, 324, y(368));

  // Tagline
  ctx.fillStyle = theme.canvasInk;
  ctx.font = '500 29px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`“${account.style.tagline || '8 × 1km · 8 stations. Every split earned.'}”`, 104, y(458));

  // Primary Personal Best Highlight (Stadium Timing Board)
  ctx.fillStyle = isLight ? '#070707' : 'rgba(5,5,5,0.88)';
  ctx.fillRect(104, y(512), 872, 240);
  ctx.strokeStyle = isLight ? '#000000' : 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 2;
  ctx.strokeRect(104, y(512), 872, 240);
  ctx.fillStyle = theme.id === 'copper' ? '#EAB308' : '#FFE100';
  ctx.fillRect(104, y(512), 620, 4);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#9CA3AF';
  ctx.font = '600 20px "JetBrains Mono", monospace';
  ctx.fillText('PERSONAL BEST  ·  VERIFIED', 148, y(572));

  ctx.textAlign = 'right';
  ctx.fillStyle = theme.id === 'copper' ? '#EAB308' : '#FFE100';
  ctx.font = '700 21px "JetBrains Mono", monospace';
  ctx.fillText(
    bestRace ? bestRace.race.toUpperCase().slice(0, 24) : 'AWAITING FIRST FINISH',
    932,
    y(572)
  );

  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 108px "JetBrains Mono", monospace';
  ctx.fillText(bestRace?.time || '--:--:--', 148, y(698));

  ctx.textAlign = 'right';
  ctx.fillStyle = '#737373';
  ctx.font = '600 17px "JetBrains Mono", monospace';
  ctx.fillText('AVG 8KM PACE', 932, y(652));
  ctx.fillStyle = theme.id === 'copper' ? '#EAB308' : '#FFE100';
  ctx.font = '700 28px "JetBrains Mono", monospace';
  ctx.fillText(avgPace, 932, y(692));

  // 3 Stats Row
  const stats = [
    { label: 'VERIFIED FINISHES', value: String(verifiedRaces.length).padStart(2, '0') },
    {
      label: 'BADGES EARNED',
      value: `${account.earnedBadges.length} / ${BADGE_DEFINITIONS.length}`,
    },
    { label: 'HOST CITIES', value: String(citiesCount).padStart(2, '0') },
  ];

  stats.forEach((stat, i) => {
    const x = 104 + i * 300;
    ctx.textAlign = 'left';
    ctx.fillStyle = theme.canvasMuted;
    ctx.font = '600 18px "JetBrains Mono", monospace';
    ctx.fillText(stat.label, x, y(828));

    ctx.fillStyle = theme.canvasInk;
    ctx.font = '900 58px "Archivo", sans-serif';
    ctx.fillText(stat.value, x, y(898));
  });

  // Pinned badges strip
  ctx.strokeStyle = isLight ? 'rgba(16,19,24,0.14)' : 'rgba(255,255,255,0.1)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(104, y(950));
  ctx.lineTo(976, y(950));
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = theme.canvasMuted;
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillText('PINNED PERFORMANCE BADGES', 104, y(998));

  const pinned = (
    account.style.pinnedBadges.length > 0
      ? account.style.pinnedBadges
      : account.earnedBadges.slice(0, 3)
  ).slice(0, 3);

  if (pinned.length === 0) {
    ctx.fillStyle = theme.canvasMuted;
    ctx.font = '500 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Verify your first workout or medal to pin badges here.', 104, y(1062));
  } else {
    pinned.forEach((badgeId, idx) => {
      const def = BADGE_MAP[badgeId];
      if (!def) return;
      const x = 104 + idx * 296;
      ctx.fillStyle = isLight ? 'rgba(16,19,24,0.06)' : 'rgba(255,255,255,0.045)';
      ctx.fillRect(x, y(1024), 276, 102);
      ctx.strokeStyle = isLight ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.1)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x, y(1024), 276, 102);

      // Rarity top hairline
      ctx.fillStyle = isLight ? '#000000' : RARITY_HEX[def.rarity] || '#FFE100';
      ctx.fillRect(x, y(1024), 276, 4);

      ctx.fillStyle = theme.canvasAccent;
      ctx.font = '700 16px "JetBrains Mono", monospace';
      ctx.fillText(`#${def.index}  ·  ${def.rarity.toUpperCase()}`, x + 20, y(1064));

      ctx.fillStyle = theme.canvasInk;
      ctx.font = '800 22px "Archivo", sans-serif';
      ctx.fillText(def.title.toUpperCase().slice(0, 18), x + 20, y(1102));
    });
  }

  // Footer barcode + credential code
  ctx.strokeStyle = isLight ? 'rgba(16,19,24,0.14)' : 'rgba(255,255,255,0.1)';
  ctx.beginPath();
  ctx.moveTo(104, y(1152));
  ctx.lineTo(976, y(1152));
  ctx.stroke();

  let bx = 104;
  barcodeBars.forEach((w, idx) => {
    const bw = w === 3 ? 6 : w === 2 ? 4 : 2;
    ctx.fillStyle = isLight ? 'rgba(0,0,0,0.75)' : `rgba(255,255,255,${idx % 4 === 0 ? 0.85 : 0.55})`;
    ctx.fillRect(bx, y(1174), bw, 36);
    bx += bw + 4;
  });

  ctx.fillStyle = theme.canvasMuted;
  ctx.font = '600 19px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText(shareLinkDisplay || `HYPE-${bibNumber}  ·  VERIFIED`, 976, y(1200));

  // Instagram Story bottom zone — designed cleanly for IG Link Sticker placement
  if (isStory) {
    ctx.textAlign = 'center';
    ctx.fillStyle = theme.canvasMuted;
    ctx.font = '600 22px "JetBrains Mono", monospace';
    ctx.fillText('TAP LINK STICKER BELOW FOR FULL VERIFIED RECORD', 540, 1520);

    ctx.strokeStyle = isLight ? 'rgba(16,19,24,0.22)' : 'rgba(255,255,255,0.18)';
    ctx.setLineDash([10, 10]);
    ctx.lineWidth = 2;
    ctx.strokeRect(240, 1565, 600, 118);
    ctx.setLineDash([]);

    ctx.fillStyle = theme.canvasAccent;
    ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Place Instagram Link Sticker Here', 540, 1632);
  }

  const link = document.createElement('a');
  const safeName = displayName.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'athlete';
  link.download = `hype-hyrox-${format}-${safeName}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
  return true;
}
