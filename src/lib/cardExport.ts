import type { AthleteAccount } from '../types';
import { BADGE_MAP, CARD_THEMES, getBestVerifiedRace, initialsFor } from './badges';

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
  const isLight = theme.id === 'chalk' || theme.id === 'volt';
  const displayName = (account.style.fullNameOverride || account.fullName || 'HYPE Athlete').trim();
  const displayCity = (account.style.cityOverride || account.city || 'Global').trim();
  const displayCrew = (account.style.crewOverride || account.crew || 'Independent').trim();
  const displayDivision = (account.style.divisionOverride || account.division || 'Open').trim();
  const igHandle = (account.style.instagramHandle || '').replace(/^@/, '').trim();
  const verifiedRaces = account.races.filter((r) => r.status === 'verified');
  const bestRace = getBestVerifiedRace(account.races);
  const citiesCount = new Set(
    verifiedRaces.map((r) => String(r.city || '').trim().toLowerCase()).filter(Boolean)
  ).size;

  // Outer studio canvas background
  const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  grad.addColorStop(0, theme.canvasBgStart);
  grad.addColorStop(1, theme.canvasBgEnd);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle vertical track lane hairlines
  ctx.strokeStyle = isLight ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.045)';
  ctx.lineWidth = 1;
  for (let x = 90; x < 1080; x += 180) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }

  // Card vertical offset (Story leaves top safe-zone for IG header & bottom safe-zone for IG Link Sticker)
  const cardTop = isStory ? 190 : 56;
  const cardHeight = 1238;

  // Outer sharp industrial frame border
  ctx.strokeStyle = isLight ? 'rgba(0,0,0,0.22)' : 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 2;
  ctx.strokeRect(56, cardTop, 968, cardHeight);

  // Signature top racing stripe bar
  ctx.fillStyle = theme.canvasAccent;
  ctx.fillRect(56, cardTop, 968, 12);

  const y = (offset: number) => cardTop + offset;

  // Top bar brand
  ctx.fillStyle = theme.canvasAccent;
  ctx.fillRect(104, y(52), 48, 48);
  ctx.fillStyle = theme.id === 'chalk' ? '#FFFFFF' : theme.id === 'volt' ? '#FFE100' : '#000000';
  ctx.font = '900 28px "Archivo", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('H', 128, y(86));

  ctx.textAlign = 'left';
  ctx.fillStyle = theme.canvasInk;
  ctx.font = '900 34px "Archivo", sans-serif';
  ctx.fillText('HYPE', 172, y(88));

  ctx.textAlign = 'right';
  ctx.fillStyle = theme.canvasMuted;
  ctx.font = '600 20px "JetBrains Mono", monospace';
  ctx.fillText('HYROX ATHLETE PASS  ·  8×1KM', 976, y(82));

  // Divider
  ctx.strokeStyle = isLight ? 'rgba(0,0,0,0.15)' : 'rgba(255,255,255,0.12)';
  ctx.beginPath();
  ctx.moveTo(104, y(140));
  ctx.lineTo(976, y(140));
  ctx.stroke();

  // Avatar (sharp square athlete badge)
  const avatarSrc = account.style.customAvatarDataUrl || account.avatarUrl;
  const img = await loadImage(avatarSrc);
  ctx.save();
  ctx.beginPath();
  ctx.rect(104, y(190), 180, 180);
  ctx.closePath();
  ctx.clip();
  if (img) {
    ctx.drawImage(img, 104, y(190), 180, 180);
  } else {
    ctx.fillStyle = isLight ? '#000000' : theme.canvasAccent;
    ctx.fillRect(104, y(190), 180, 180);
    ctx.fillStyle = theme.id === 'volt' ? '#FFE100' : isLight ? '#FFFFFF' : '#000000';
    ctx.font = '800 50px "Archivo", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(initialsFor(displayName), 194, y(298));
  }
  ctx.restore();

  ctx.strokeStyle = theme.canvasAccent;
  ctx.lineWidth = 4;
  ctx.strokeRect(104, y(190), 180, 180);

  // Athlete identity block
  ctx.textAlign = 'left';
  ctx.fillStyle = theme.canvasAccent;
  ctx.font = '600 23px "JetBrains Mono", monospace';
  ctx.fillText(igHandle ? `IG @${igHandle}` : account.style.handle || '@athlete', 320, y(238));

  ctx.fillStyle = theme.canvasInk;
  ctx.font = '900 64px "Archivo", sans-serif';
  ctx.fillText(displayName.toUpperCase().slice(0, 16), 320, y(318));

  ctx.fillStyle = theme.canvasMuted;
  ctx.font = '500 25px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`${displayCrew}  ·  ${displayDivision}  ·  ${displayCity}`, 320, y(366));

  // Tagline
  ctx.fillStyle = theme.canvasInk;
  ctx.font = '500 30px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`"${account.style.tagline || '8 × 1km · 8 stations. Every split earned.'}"`, 104, y(464));

  // Primary Personal Best Highlight (Digital Timing Board)
  ctx.fillStyle = isLight ? '#000000' : 'rgba(0,0,0,0.72)';
  ctx.fillRect(104, y(522), 872, 232);
  ctx.strokeStyle = isLight ? '#000000' : 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 2;
  ctx.strokeRect(104, y(522), 872, 232);

  ctx.fillStyle = '#A3A3A3';
  ctx.font = '600 21px "JetBrains Mono", monospace';
  ctx.fillText('PERSONAL BEST  ·  VERIFIED', 148, y(580));

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 106px "JetBrains Mono", monospace';
  ctx.fillText(bestRace?.time || '--:--:--', 148, y(700));

  ctx.textAlign = 'right';
  ctx.fillStyle = '#FFE100';
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillText(
    bestRace ? bestRace.race.toUpperCase().slice(0, 22) : 'AWAITING FIRST FINISH',
    932,
    y(580)
  );

  // 3 Stats Row
  const stats = [
    { label: 'VERIFIED FINISHES', value: String(verifiedRaces.length).padStart(2, '0') },
    { label: 'BADGES EARNED', value: `${account.earnedBadges.length} / 12` },
    { label: 'HOST CITIES', value: String(citiesCount).padStart(2, '0') },
  ];

  stats.forEach((stat, i) => {
    const x = 104 + i * 300;
    ctx.textAlign = 'left';
    ctx.fillStyle = theme.canvasMuted;
    ctx.font = '600 19px "JetBrains Mono", monospace';
    ctx.fillText(stat.label, x, y(836));

    ctx.fillStyle = theme.canvasInk;
    ctx.font = '900 58px "Archivo", sans-serif';
    ctx.fillText(stat.value, x, y(906));
  });

  // Pinned badges list
  ctx.strokeStyle = isLight ? 'rgba(16,19,24,0.12)' : 'rgba(255,255,255,0.09)';
  ctx.beginPath();
  ctx.moveTo(104, y(968));
  ctx.lineTo(976, y(968));
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = theme.canvasMuted;
  ctx.font = '600 19px "JetBrains Mono", monospace';
  ctx.fillText('PINNED PERFORMANCE BADGES', 104, y(1020));

  const pinned = (
    account.style.pinnedBadges.length > 0
      ? account.style.pinnedBadges
      : account.earnedBadges.slice(0, 3)
  ).slice(0, 3);

  if (pinned.length === 0) {
    ctx.fillStyle = theme.canvasMuted;
    ctx.font = '500 25px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Verify your first workout or medal to pin badges here.', 104, y(1078));
  } else {
    pinned.forEach((badgeId, idx) => {
      const def = BADGE_MAP[badgeId];
      if (!def) return;
      const x = 104 + idx * 296;
      ctx.fillStyle = isLight ? 'rgba(16,19,24,0.055)' : 'rgba(255,255,255,0.045)';
      ctx.beginPath();
      ctx.roundRect(x, y(1046), 276, 98, 14);
      ctx.fill();

      ctx.fillStyle = theme.canvasAccent;
      ctx.font = '700 17px "JetBrains Mono", monospace';
      ctx.fillText(`#${def.index}  VERIFIED`, x + 22, y(1082));

      ctx.fillStyle = theme.canvasInk;
      ctx.font = '800 24px "Archivo", sans-serif';
      ctx.fillText(def.title.toUpperCase(), x + 22, y(1120));
    });
  }

  // Card footer
  ctx.fillStyle = theme.canvasMuted;
  ctx.font = '500 19px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('VERIFIED RACE PROOF', 104, y(1196));
  ctx.textAlign = 'right';
  ctx.fillText(shareLinkDisplay || 'HYPE ATHLETE CARD', 976, y(1196));

  // Instagram Story bottom zone — designed cleanly for IG Link Sticker placement
  if (isStory) {
    ctx.textAlign = 'center';
    ctx.fillStyle = theme.canvasMuted;
    ctx.font = '600 22px "JetBrains Mono", monospace';
    ctx.fillText('TAP LINK STICKER BELOW FOR FULL VERIFIED RECORD', 540, 1520);

    ctx.strokeStyle = isLight ? 'rgba(16,19,24,0.22)' : 'rgba(255,255,255,0.18)';
    ctx.setLineDash([10, 10]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(240, 1565, 600, 118, 22);
    ctx.stroke();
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
