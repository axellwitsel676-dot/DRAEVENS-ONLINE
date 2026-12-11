import type { SpiritId } from '../../data/magicalGamesData';
import { hexToRgba, shiftHex, type CustomColorScheme } from '../../utils/colorUtils';
import { drawSpiritAvatarMedallion } from './spiritCanvasAvatars';

export type CardSizeId = '1:1' | '5:3' | '3:4' | '9:16';
export type CardStyleId =
  | 'decocard-classic'
  | 'obsidian-vip'
  | 'sovereign-dossier'
  | 'arcane-ticket';

export interface CardSizeSpec {
  id: CardSizeId;
  label: string;
  sublabel: string;
  width: number;
  height: number;
  aspectClass: string;
}

export interface CardStyleMeta {
  id: CardStyleId;
  code: string;
  label: string;
  description: string;
}

export interface CardRenderData {
  primaryName: string;
  realName: string;
  callName: string;
  dominionText: string;
  coordText: string;
  sealCode: string;
  faceClaimLabel: string;
  division: string;
  isTrainee: boolean;
  genText: string;
  lineText: string;
  spiritId: SpiritId | null;
  spiritName: string;
  spiritElement: string;
  spiritAccent: string;
  powerName: string;
  powerElement: string;
  powerAccent: string;
}

export interface RenderCardContext {
  ctx: CanvasRenderingContext2D;
  W: number;
  H: number;
  sizeId: CardSizeId;
  styleId: CardStyleId;
  colors: CustomColorScheme;
  data: CardRenderData;
  logoImg: HTMLImageElement | null;
  portraitImg: HTMLImageElement | null;
}

export const CARD_STYLES: CardStyleMeta[] = [
  {
    id: 'decocard-classic',
    code: '01 · DECO CARD',
    label: 'Deco Card Classic',
    description: 'Panel PROFILE bertingkat dengan washi tape, avatar roh, gen/line & cap resmi.',
  },
  {
    id: 'obsidian-vip',
    code: '02 · VIP PASS',
    label: 'Obsidian VIP Pass',
    description: 'Dossier HUD futuristik dengan avatar roh jelas, tag posisi, kekuatan, & barcode.',
  },
  {
    id: 'sovereign-dossier',
    code: '03 · EDITORIAL',
    label: 'Sovereign Editorial',
    description: 'Potret besar menyatu gradasi tebal dengan tipografi raksasa & emblem roh.',
  },
  {
    id: 'arcane-ticket',
    code: '04 · PORTAL PASS',
    label: 'Arcane Portal Ticket',
    description: 'Tiket kolektor mandala bergerigi dengan spektrum, avatar roh, & segel dimensi.',
  },
];

export const CARD_SIZES: CardSizeSpec[] = [
  {
    id: '1:1',
    label: '1 : 1',
    sublabel: 'Square Feed',
    width: 1080,
    height: 1080,
    aspectClass: 'aspect-square w-full max-w-[480px] mx-auto',
  },
  {
    id: '5:3',
    label: '5 : 3',
    sublabel: 'ID Lanskap',
    width: 1200,
    height: 720,
    aspectClass: 'aspect-[5/3] w-full',
  },
  {
    id: '3:4',
    label: '3 : 4',
    sublabel: 'Potret Dossier',
    width: 1080,
    height: 1440,
    aspectClass: 'aspect-[3/4] w-full max-w-[400px] mx-auto',
  },
  {
    id: '9:16',
    label: '9 : 16',
    sublabel: 'Story / Reels',
    width: 1080,
    height: 1920,
    aspectClass: 'aspect-[9/16] w-full max-w-[310px] mx-auto',
  },
];

function clipAndFitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let trimmed = text;
  while (ctx.measureText(`${trimmed}...`).width > maxWidth && trimmed.length > 0) {
    trimmed = trimmed.slice(0, -1);
  }
  return `${trimmed}...`;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawCoverImageInRoundedRect(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  colors: CustomColorScheme
) {
  const tintFactor = Math.max(0, Math.min(1, colors.photoTintStrength / 100));
  const darkTint = shiftHex(colors.bgColor, -0.68);
  const midTint = colors.bgColor;

  ctx.save();
  drawRoundedRectPath(ctx, x, y, w, h, radius);
  ctx.clip();

  if (img) {
    const scale = Math.max(w / img.width, h / img.height);
    const drawW = img.width * scale;
    const drawH = img.height * scale;
    const dx = x + (w - drawW) / 2;
    const dy = y + (h - drawH) * 0.25; // Upper-biased crop keeps faces centered cleanly
    ctx.drawImage(img, dx, dy, drawW, drawH);

    const photoGrad = ctx.createLinearGradient(x, y, x, y + h);
    photoGrad.addColorStop(0, hexToRgba(midTint, 0.25 * tintFactor));
    photoGrad.addColorStop(0.5, hexToRgba(colors.accentColor, 0.08 * tintFactor));
    photoGrad.addColorStop(0.8, hexToRgba(colors.panelColor, 0.42 * tintFactor));
    photoGrad.addColorStop(1, hexToRgba(darkTint, 0.88 * tintFactor));
    ctx.fillStyle = photoGrad;
    ctx.fillRect(x, y, w, h);

    const vignette = ctx.createRadialGradient(
      x + w * 0.5,
      y + h * 0.4,
      w * 0.2,
      x + w * 0.5,
      y + h * 0.45,
      Math.max(w, h) * 0.75
    );
    vignette.addColorStop(0, hexToRgba(midTint, 0));
    vignette.addColorStop(1, hexToRgba(darkTint, 0.55 * tintFactor));
    ctx.fillStyle = vignette;
    ctx.fillRect(x, y, w, h);
  } else {
    const grad = ctx.createLinearGradient(x, y, x, y + h);
    grad.addColorStop(0, colors.panelColor);
    grad.addColorStop(1, darkTint);
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);
  }

  ctx.strokeStyle = hexToRgba(colors.accentColor, 0.72);
  ctx.lineWidth = 2.2;
  const t = 18;
  ctx.beginPath();
  ctx.moveTo(x + 14, y + 14 + t);
  ctx.lineTo(x + 14, y + 14);
  ctx.lineTo(x + 14 + t, y + 14);
  ctx.moveTo(x + w - 14 - t, y + 14);
  ctx.lineTo(x + w - 14, y + 14);
  ctx.lineTo(x + w - 14, y + 14 + t);
  ctx.stroke();

  ctx.restore();
}

function drawSparkleStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string,
  accentGlow: string,
  alpha = 0.88
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy);

  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 1.5);
  glow.addColorStop(0, hexToRgba(accentGlow, 0.72));
  glow.addColorStop(1, hexToRgba(accentGlow, 0));
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 1.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = color;
  ctx.beginPath();
  const inner = radius * 0.22;
  ctx.moveTo(0, -radius);
  ctx.quadraticCurveTo(inner, -inner, radius, 0);
  ctx.quadraticCurveTo(inner, inner, 0, radius);
  ctx.quadraticCurveTo(-inner, inner, -radius, 0);
  ctx.quadraticCurveTo(-inner, -inner, 0, -radius);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawCornerBrackets(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  len: number,
  color: string,
  lineWidth = 2.5
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  ctx.moveTo(x, y + len);
  ctx.lineTo(x, y);
  ctx.lineTo(x + len, y);

  ctx.moveTo(x + w - len, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + len);

  ctx.moveTo(x, y + h - len);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x + len, y + h);

  ctx.moveTo(x + w - len, y + h);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x + w, y + h - len);
  ctx.stroke();
  ctx.restore();
}

function drawArcaneMandala(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string,
  alpha = 0.22
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;

  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.setLineDash([10, 8]);
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.84, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.rotate(Math.PI / 4);
  ctx.strokeRect(-r * 0.56, -r * 0.56, r * 1.12, r * 1.12);
  ctx.restore();
}

function drawDottedHalftonePatch(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  cols: number,
  rows: number,
  gap: number,
  color: string
) {
  ctx.save();
  ctx.fillStyle = color;
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      ctx.beginPath();
      ctx.arc(x + c * gap, y + r * gap, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawStarburstSticker(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  label: string,
  colors: CustomColorScheme
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(0.14);
  const points = 16;
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const rad = i % 2 === 0 ? r : r * 0.78;
    const ang = (Math.PI * i) / points;
    const px = Math.cos(ang) * rad;
    const py = Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = '#F0F5F1';
  ctx.fill();
  ctx.strokeStyle = shiftHex(colors.panelColor, -0.4);
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
  ctx.strokeStyle = colors.bgColor;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  ctx.fillStyle = shiftHex(colors.panelColor, -0.45);
  ctx.font = `900 ${Math.max(9, Math.round(r * 0.27))}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(label, 0, r * 0.1);
  ctx.restore();
}

function drawWashiTape(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  angleRad: number,
  w: number,
  h: number,
  colors: CustomColorScheme
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angleRad);
  ctx.fillStyle = hexToRgba(colors.accentColor, 0.36);
  ctx.strokeStyle = 'rgba(240, 245, 241, 0.55)';
  ctx.lineWidth = 1.4;
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.strokeRect(-w / 2, -h / 2, w, h);

  ctx.strokeStyle = hexToRgba(colors.panelColor, 0.42);
  ctx.lineWidth = 2;
  for (let x = -w / 2 + 10; x < w / 2; x += 14) {
    ctx.beginPath();
    ctx.moveTo(x, -h / 2);
    ctx.lineTo(x - 8, h / 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCollectorBarcode(
  ctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  bw: number,
  bh: number,
  codeText: string,
  colors: CustomColorScheme
) {
  const darkInk = shiftHex(colors.panelColor, -0.55);
  ctx.save();
  drawRoundedRectPath(ctx, bx, by, bw, bh, 8);
  ctx.fillStyle = 'rgba(240, 245, 241, 0.95)';
  ctx.fill();
  ctx.strokeStyle = darkInk;
  ctx.lineWidth = 2;
  ctx.stroke();

  const innerPadX = 10;
  const barTop = by + 7;
  const barH = bh - 24;
  const usableW = bw - innerPadX * 2;

  let seed = 17;
  for (let i = 0; i < codeText.length; i++) {
    seed = (seed * 31 + codeText.charCodeAt(i)) % 997;
  }

  let cursor = bx + innerPadX;
  let idx = 0;
  ctx.fillStyle = darkInk;
  while (cursor < bx + innerPadX + usableW - 2) {
    const barW = ((seed + idx * 7) % 3) + 1.5;
    const gapW = ((seed + idx * 11) % 3) + 1.6;
    if (cursor + barW <= bx + innerPadX + usableW) {
      ctx.fillRect(cursor, barTop, barW, barH);
    }
    cursor += barW + gapW;
    idx++;
  }

  ctx.fillStyle = darkInk;
  ctx.font = '700 11px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`* ${codeText} *`, bx + bw / 2, by + bh - 5);
  ctx.restore();
}

function drawDraevenSealCircle(
  ctx: CanvasRenderingContext2D,
  logoImg: HTMLImageElement | null,
  cx: number,
  cy: number,
  r: number,
  colors: CustomColorScheme
) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
  ctx.fillStyle = shiftHex(colors.panelColor, -0.5);
  ctx.fill();
  ctx.strokeStyle = colors.accentColor;
  ctx.lineWidth = 2.4;
  ctx.stroke();

  if (logoImg) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r - 2, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(logoImg, cx - (r - 2), cy - (r - 2), (r - 2) * 2, (r - 2) * 2);
    ctx.restore();
  }
  ctx.restore();
}

function drawSpiritPowerBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  data: CardRenderData,
  colors: CustomColorScheme,
  compact = false
) {
  const panelDark = shiftHex(colors.panelColor, -0.52);
  const spiritAccent = data.spiritAccent || colors.accentColor;
  const powerAccent = data.powerAccent || colors.accentColor;

  ctx.save();
  drawRoundedRectPath(ctx, x, y, w, h, 14);
  ctx.fillStyle = hexToRgba(panelDark, 0.9);
  ctx.fill();
  ctx.strokeStyle = hexToRgba(spiritAccent, 0.72);
  ctx.lineWidth = 2;
  ctx.stroke();

  const avR = Math.min(h * 0.38, compact ? 30 : 40);
  const avX = x + avR + (compact ? 14 : 18);
  const avY = y + h / 2;

  drawSpiritAvatarMedallion(ctx, data.spiritId, avX, avY, avR, spiritAccent, panelDark);

  const tx = avX + avR + (compact ? 14 : 18);
  const tw = Math.max(80, x + w - tx - 14);

  ctx.textAlign = 'left';
  ctx.fillStyle = spiritAccent;
  ctx.font = `700 ${compact ? 11 : 13}px monospace`;
  ctx.fillText(clipAndFitText(ctx, 'ROH PELINDUNG & KEKUATAN', tw), tx, y + h * 0.25);

  ctx.fillStyle = '#F0F5F1';
  ctx.font = `800 ${compact ? 17 : 22}px Georgia, serif`;
  ctx.fillText(clipAndFitText(ctx, data.spiritName, tw), tx, y + h * 0.52);

  // Power pill bar inside bottom of Spirit box
  const pillY = y + h * 0.63;
  const pillH = Math.max(22, h * 0.25);
  drawRoundedRectPath(ctx, tx, pillY, tw, pillH, 8);
  ctx.fillStyle = hexToRgba(powerAccent, 0.16);
  ctx.fill();
  ctx.strokeStyle = hexToRgba(powerAccent, 0.6);
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.fillStyle = powerAccent;
  ctx.font = `700 ${compact ? 12 : 14}px sans-serif`;
  ctx.fillText(
    clipAndFitText(ctx, `⚡ ${data.powerName}`, tw - 16),
    tx + 10,
    pillY + pillH * 0.68
  );

  ctx.restore();
}

function drawBaseCardBackdrop(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  colors: CustomColorScheme,
  logoImg: HTMLImageElement | null
) {
  const bgDeep = shiftHex(colors.bgColor, -0.62);
  const bgMid = colors.bgColor;
  const bgBright = shiftHex(colors.bgColor, 0.16);

  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, bgDeep);
  bgGrad.addColorStop(0.5, bgMid);
  bgGrad.addColorStop(1, bgBright);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  const bloom1 = ctx.createRadialGradient(W * 0.22, H * 0.2, 10, W * 0.22, H * 0.2, W * 0.58);
  bloom1.addColorStop(0, hexToRgba(colors.accentColor, 0.26));
  bloom1.addColorStop(1, hexToRgba(bgDeep, 0));
  ctx.fillStyle = bloom1;
  ctx.fillRect(0, 0, W, H);

  // Subtle geometric dot texture
  ctx.save();
  ctx.fillStyle = 'rgba(231, 236, 232, 0.08)';
  for (let gx = 40; gx < W; gx += 38) {
    for (let gy = 52; gy < H; gy += 38) {
      ctx.fillRect(gx, gy, 2, 2);
    }
  }
  ctx.restore();

  // Diagonal holographic foil bands
  ctx.save();
  const foilGrad = ctx.createLinearGradient(0, 0, W, H);
  foilGrad.addColorStop(0.18, hexToRgba(colors.accentColor, 0));
  foilGrad.addColorStop(0.25, hexToRgba(colors.accentColor, 0.14));
  foilGrad.addColorStop(0.32, 'rgba(231, 236, 232, 0.08)');
  foilGrad.addColorStop(0.4, hexToRgba(colors.accentColor, 0));
  ctx.fillStyle = foilGrad;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  // Repeated subtle anti-theft DRAEVEN'S watermark
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.rotate(-Math.PI / 8);
  ctx.fillStyle = 'rgba(240, 245, 241, 0.05)';
  ctx.font = `800 ${Math.round(Math.min(W, H) * 0.03)}px Georgia, serif`;
  ctx.textAlign = 'center';
  for (let wx = -W; wx <= W; wx += 420) {
    for (let wy = -H; wy <= H; wy += 210) {
      ctx.fillText("DRAEVEN'S ENTERTAINMENT", wx, wy);
    }
  }
  ctx.restore();

  if (logoImg) {
    ctx.save();
    ctx.globalAlpha = 0.11;
    const wmSize = Math.round(Math.min(W, H) * 0.26);
    ctx.beginPath();
    ctx.arc(W - wmSize * 0.65, H - wmSize * 0.65, wmSize / 2, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(logoImg, W - wmSize * 1.15, H - wmSize * 1.15, wmSize, wmSize);
    ctx.restore();
  }
}

// ============================================================================
// STYLE 01: DECO CARD CLASSIC
// ============================================================================
function renderDecoClassicCard({
  ctx,
  W,
  H,
  sizeId,
  colors,
  data,
  logoImg,
  portraitImg,
}: RenderCardContext) {
  drawBaseCardBackdrop(ctx, W, H, colors, logoImg);

  const panelMain = colors.panelColor;
  const panelDark = shiftHex(colors.panelColor, -0.45);
  const valueBarColor = shiftHex(colors.bgColor, 0.16);
  const darkText = shiftHex(colors.panelColor, -0.5);

  const topBarH = 44;
  ctx.fillStyle = panelDark;
  ctx.fillRect(0, 0, W, topBarH);
  ctx.fillStyle = '#E7ECE8';
  ctx.font = '600 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText("✦  ALL RIGHTS RESERVED BY DRAEVEN'S ENTERTAINMENT  ✦", W / 2, 28);
  ctx.textAlign = 'left';

  const drawProfileBlock = (
    px: number,
    py: number,
    pw: number,
    ph: number,
    rows: Array<{ label: string; value: string; isPrimary?: boolean }>,
    compactMode: boolean
  ) => {
    drawRoundedRectPath(ctx, px, py, pw, ph, 20);
    ctx.fillStyle = panelMain;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#E7ECE8';
    ctx.stroke();

    const headerPillW = Math.min(pw - 32, compactMode ? 280 : 320);
    const headerPillH = compactMode ? 42 : 50;
    const headerPillX = px + (pw - headerPillW) / 2;
    const headerPillY = py - headerPillH * 0.45;
    drawRoundedRectPath(ctx, headerPillX, headerPillY, headerPillW, headerPillH, headerPillH / 2);
    ctx.fillStyle = '#F0F5F1';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = darkText;
    ctx.stroke();

    ctx.fillStyle = darkText;
    ctx.font = compactMode ? '800 22px sans-serif' : '800 27px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PROFILE', px + pw / 2, headerPillY + headerPillH * 0.7);

    const startY = py + (compactMode ? 34 : 42);
    const availH = ph - (compactMode ? 42 : 52);
    const totalWeight = rows.reduce((acc, r) => acc + (r.isPrimary ? 1.28 : 1), 0);
    const unitH = availH / totalWeight;
    const padX = Math.max(18, pw * 0.07);
    const labelW = pw - padX * 2;
    const valueW = pw - padX * 1.25;
    const valueX = px + (pw - valueW) / 2;

    let currentY = startY;
    rows.forEach((row) => {
      const slotH = unitH * (row.isPrimary ? 1.28 : 1);
      const labelH = Math.min(compactMode ? 22 : 27, slotH * 0.34);
      const valH = Math.min(
        row.isPrimary ? (compactMode ? 42 : 52) : compactMode ? 28 : 36,
        slotH * (row.isPrimary ? 0.56 : 0.48)
      );

      ctx.fillStyle = row.isPrimary ? colors.accentColor : '#EEF3EF';
      ctx.fillRect(px + padX, currentY, labelW, labelH);

      ctx.fillStyle = darkText;
      ctx.font = `800 ${Math.max(11, Math.round(labelH * 0.58))}px sans-serif`;
      ctx.fillText(
        clipAndFitText(ctx, row.label, labelW - 14),
        px + pw / 2,
        currentY + labelH * 0.72
      );

      const valY = currentY + labelH + 3;
      ctx.fillStyle = row.isPrimary ? panelDark : valueBarColor;
      ctx.fillRect(valueX, valY, valueW, valH);

      ctx.fillStyle = '#FFFFFF';
      const fontMult = row.isPrimary ? 0.68 : 0.52;
      ctx.font = `${row.isPrimary ? '900' : '700'} ${Math.max(
        14,
        Math.round(valH * fontMult)
      )}px sans-serif`;
      ctx.fillText(clipAndFitText(ctx, row.value, valueW - 18), px + pw / 2, valY + valH * 0.7);
      currentY += slotH;
    });
    ctx.textAlign = 'left';
  };

  const drawOfficialStampWithSpirit = (sx: number, sy: number, sw: number, sh: number) => {
    drawRoundedRectPath(ctx, sx, sy, sw, sh, 14);
    ctx.fillStyle = panelDark;
    ctx.fill();
    ctx.strokeStyle = hexToRgba(colors.accentColor, 0.55);
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Spirit Avatar on the Left of Stamp Box
    const spR = Math.min(34, sh * 0.28);
    const spX = sx + spR + 16;
    const spY = sy + sh * 0.42;
    drawSpiritAvatarMedallion(
      ctx,
      data.spiritId,
      spX,
      spY,
      spR,
      data.spiritAccent || colors.accentColor,
      panelDark
    );

    ctx.textAlign = 'center';
    ctx.fillStyle = data.spiritAccent || colors.accentColor;
    ctx.font = '700 11px monospace';
    ctx.fillText(clipAndFitText(ctx, data.spiritName, spR * 2.4), spX, sy + sh - 12);
    ctx.textAlign = 'left';

    const bcW = Math.min(182, Math.max(134, sw * 0.34));
    const bcH = Math.min(52, sh * 0.34);
    const bcX = sx + sw - bcW - 16;
    const bcY = sy + sh - bcH - 12;

    if (logoImg) {
      const logoSz = Math.min(44, Math.max(30, sh * 0.26));
      const brandY = sy + 14;
      ctx.save();
      ctx.beginPath();
      ctx.arc(bcX + logoSz / 2, brandY + logoSz / 2, logoSz / 2, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(logoImg, bcX, brandY, logoSz, logoSz);
      ctx.restore();
      ctx.fillStyle = '#E7ECE8';
      ctx.font = '700 13px Georgia, serif';
      ctx.fillText("DRAEVEN'S", bcX + logoSz + 8, brandY + logoSz * 0.44);
      ctx.fillStyle = colors.accentColor;
      ctx.font = '600 10px monospace';
      ctx.fillText('RVN AGENCY', bcX + logoSz + 8, brandY + logoSz * 0.78);
    }

    drawCollectorBarcode(ctx, bcX, bcY, bcW, bcH, data.sealCode, colors);

    const midX = spX + spR + 18;
    const midMaxW = Math.max(80, bcX - midX - 10);
    ctx.fillStyle = '#F0F5F1';
    const fontSize = Math.min(34, Math.round(sh * 0.2));
    ctx.font = `800 ${fontSize}px sans-serif`;
    const lineStep = fontSize * 1.05;
    const firstLineY = sy + (sh - lineStep * 2.1) / 2 + fontSize * 0.55;
    ctx.fillText(clipAndFitText(ctx, 'Official', midMaxW), midX, firstLineY);
    ctx.fillText(clipAndFitText(ctx, 'Identity', midMaxW), midX, firstLineY + lineStep);
    ctx.fillText(clipAndFitText(ctx, 'Card', midMaxW), midX, firstLineY + lineStep * 2);
  };

  const baseRows: Array<{ label: string; value: string; isPrimary?: boolean }> = [
    { label: 'NAMA', value: data.primaryName, isPrimary: true },
    { label: 'FANTASY NAME', value: data.callName },
    {
      label: data.isTrainee ? 'POSISI · GEN · LINE' : 'POSISI / DIVISI',
      value: data.isTrainee
        ? `${data.division} · ${data.genText} · ${data.lineText}`
        : data.division,
    },
    { label: 'KEKUATAN JIWA', value: data.powerName },
    { label: 'WILAYAH · SEAL ID', value: `${data.dominionText} · ${data.sealCode}` },
  ];

  if (sizeId === '1:1' || sizeId === '5:3') {
    const isLandscape = sizeId === '5:3';
    const photoX = 44;
    const photoY = topBarH + (isLandscape ? 28 : 48);
    const photoW = isLandscape ? 420 : 510;
    const photoH = H - photoY - (isLandscape ? 38 : 48);

    drawRoundedRectPath(ctx, photoX, photoY, photoW, photoH, 16);
    ctx.fillStyle = '#E7ECE8';
    ctx.fill();
    drawCoverImageInRoundedRect(
      ctx,
      portraitImg,
      photoX + 12,
      photoY + 12,
      photoW - 24,
      photoH - 24,
      10,
      colors
    );

    drawWashiTape(ctx, photoX + photoW - 22, photoY + 14, 0.62, 118, 28, colors);
    drawWashiTape(ctx, photoX + 26, photoY + photoH - 22, -0.58, 98, 24, colors);
    drawStarburstSticker(
      ctx,
      photoX + photoW - 44,
      photoY + 76,
      isLandscape ? 26 : 32,
      'OFFICIAL',
      colors
    );

    const pillW = Math.min(photoW - 44, isLandscape ? 310 : 380);
    const pillH = isLandscape ? 48 : 58;
    const pillX = photoX + (photoW - pillW) / 2;
    const pillY = photoY + photoH - pillH * 0.56;
    drawRoundedRectPath(ctx, pillX, pillY, pillW, pillH, pillH / 2);
    ctx.fillStyle = '#F0F5F1';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = darkText;
    ctx.stroke();

    ctx.fillStyle = darkText;
    ctx.font = isLandscape ? '800 22px sans-serif' : '800 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      clipAndFitText(ctx, data.faceClaimLabel, pillW - 32),
      pillX + pillW / 2,
      pillY + pillH * 0.67
    );
    ctx.textAlign = 'left';

    const rightX = photoX + photoW + 22;
    const rightW = W - rightX - 34;
    const stampH = isLandscape ? 148 : 206;
    const profileH = photoH - stampH - 16;

    drawProfileBlock(rightX, photoY, rightW, profileH, baseRows, isLandscape);
    drawOfficialStampWithSpirit(rightX, photoY + profileH + 16, rightW, stampH);
  } else {
    const isStory = sizeId === '9:16';
    const padX = 52;
    const contentW = W - padX * 2;
    const photoY = topBarH + (isStory ? 56 : 44);
    const photoH = isStory ? 680 : 490;

    drawRoundedRectPath(ctx, padX, photoY, contentW, photoH, 20);
    ctx.fillStyle = '#E7ECE8';
    ctx.fill();
    drawCoverImageInRoundedRect(
      ctx,
      portraitImg,
      padX + 14,
      photoY + 14,
      contentW - 28,
      photoH - 28,
      12,
      colors
    );

    drawWashiTape(ctx, padX + contentW - 26, photoY + 18, 0.62, 132, 32, colors);
    drawStarburstSticker(ctx, padX + contentW - 52, photoY + 90, 34, 'OFFICIAL', colors);

    const pillW = Math.min(contentW - 80, 480);
    const pillH = 62;
    const pillX = padX + (contentW - pillW) / 2;
    const pillY = photoY + photoH - pillH * 0.56;
    drawRoundedRectPath(ctx, pillX, pillY, pillW, pillH, pillH / 2);
    ctx.fillStyle = '#F0F5F1';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = darkText;
    ctx.stroke();

    ctx.fillStyle = darkText;
    ctx.font = '800 30px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      clipAndFitText(ctx, data.faceClaimLabel, pillW - 36),
      pillX + pillW / 2,
      pillY + pillH * 0.67
    );
    ctx.textAlign = 'left';

    const profileY = photoY + photoH + (isStory ? 60 : 44);
    const stampH = isStory ? 210 : 172;
    const profileH = H - profileY - stampH - (isStory ? 74 : 58);
    const rows = isStory
      ? [...baseRows, { label: 'KOORDINAT AKURAT', value: data.coordText }]
      : baseRows;
    drawProfileBlock(padX, profileY, contentW, profileH, rows, false);
    drawOfficialStampWithSpirit(padX, profileY + profileH + 20, contentW, stampH);
  }
}

// ============================================================================
// STYLE 02: OBSIDIAN VIP PASS (Full-Element Futuristic Dossier + Spirit Showcase)
// ============================================================================
function renderObsidianVipCard({
  ctx,
  W,
  H,
  sizeId,
  colors,
  data,
  logoImg,
  portraitImg,
}: RenderCardContext) {
  drawBaseCardBackdrop(ctx, W, H, colors, logoImg);

  const panelDark = shiftHex(colors.panelColor, -0.58);
  const accent = colors.accentColor;

  // Outer Double Metallic Card Shell
  const m = 22;
  drawRoundedRectPath(ctx, m, m, W - m * 2, H - m * 2, 24);
  ctx.fillStyle = hexToRgba(panelDark, 0.9);
  ctx.fill();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = hexToRgba(accent, 0.78);
  ctx.stroke();

  drawRoundedRectPath(ctx, m + 10, m + 10, W - (m + 10) * 2, H - (m + 10) * 2, 18);
  ctx.strokeStyle = 'rgba(231, 236, 232, 0.24)';
  ctx.lineWidth = 1.3;
  ctx.stroke();

  // Full Graphic Elements: Halftone dots + Corner Tech Brackets + Sparkles + Arcane Mandala
  drawArcaneMandala(ctx, W * 0.5, H * 0.48, Math.min(W, H) * 0.36, accent, 0.14);
  drawDottedHalftonePatch(ctx, m + 28, m + 28, 7, 4, 10, hexToRgba(accent, 0.32));
  drawDottedHalftonePatch(ctx, W - m - 98, H - m - 64, 7, 4, 10, hexToRgba(accent, 0.32));
  drawCornerBrackets(ctx, m + 18, m + 18, W - (m + 18) * 2, H - (m + 18) * 2, 26, accent, 2.5);
  drawSparkleStar(ctx, m + 26, H * 0.5, 11, '#F0F5F1', accent, 0.9);
  drawSparkleStar(ctx, W - m - 26, H * 0.5, 11, accent, accent, 0.9);

  // Top Header Strip: Lanyard Slot + Top-Right Role/Gen-Line Tags
  const slotW = 128;
  const slotH = 20;
  drawRoundedRectPath(ctx, W / 2 - slotW / 2, m + 18, slotW, slotH, slotH / 2);
  ctx.fillStyle = '#050806';
  ctx.fill();
  ctx.strokeStyle = hexToRgba(accent, 0.75);
  ctx.lineWidth = 2;
  ctx.stroke();

  const pad = m + 32;
  const headerY = m + 64;

  // Left: Agency Tag; Right: Division + Gen/Line Tag Pill (inspired by image_044e6772.png)
  ctx.fillStyle = accent;
  ctx.font = '700 14px monospace';
  ctx.textAlign = 'left';
  ctx.fillText("DRAEVEN'S ENTERTAINMENT  ·  VIP CREDENTIAL", pad, headerY);

  const topTagText = data.isTrainee
    ? `TRAINEE  |  ${data.genText}  |  ${data.lineText}`
    : `${data.division.toUpperCase()}  |  VERIFIED`;
  ctx.font = '700 13px monospace';
  const topTagW = Math.min(W * 0.44, ctx.measureText(topTagText).width + 28);
  drawRoundedRectPath(ctx, W - pad - topTagW, headerY - 20, topTagW, 28, 6);
  ctx.fillStyle = hexToRgba(accent, 0.18);
  ctx.fill();
  ctx.strokeStyle = hexToRgba(accent, 0.65);
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = '#F0F5F1';
  ctx.textAlign = 'center';
  ctx.fillText(clipAndFitText(ctx, topTagText, topTagW - 16), W - pad - topTagW / 2, headerY - 1);
  ctx.textAlign = 'left';

  const contentTop = headerY + 22;

  if (sizeId === '1:1') {
    // --- 1:1 SQUARE VIP DOSSIER: Large Readable Fonts + Full Elements ---
    const topSplitH = 490;
    const photoW = 430;
    const photoH = topSplitH;

    // Left Arched Portrait with metallic halo
    drawRoundedRectPath(ctx, pad - 5, contentTop - 5, photoW + 10, photoH + 10, 34);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.8;
    ctx.stroke();
    drawCoverImageInRoundedRect(ctx, portraitImg, pad, contentTop, photoW, photoH, 30, colors);
    drawStarburstSticker(ctx, pad + 42, contentTop + 42, 28, 'VIP', colors);
    drawDraevenSealCircle(ctx, logoImg, pad + photoW - 38, contentTop + photoH - 38, 38, colors);

    // Right Column: Big Identity + Gen/Line Pills + Spirit Guardian Box
    const rightX = pad + photoW + 28;
    const rightW = W - rightX - pad;

    ctx.fillStyle = accent;
    ctx.font = '700 14px monospace';
    ctx.fillText(`VERIFIED IDENTITY  ·  ${data.sealCode}`, rightX, contentTop + 20);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 58px Georgia, serif';
    ctx.fillText(clipAndFitText(ctx, data.primaryName, rightW), rightX, contentTop + 74);

    ctx.fillStyle = '#E7ECE8';
    ctx.font = '700 20px sans-serif';
    ctx.fillText(
      clipAndFitText(
        ctx,
        `FC: ${data.faceClaimLabel}  ·  FANTASY: ${data.callName}`,
        rightW
      ),
      rightX,
      contentTop + 106
    );

    // Trainee Gen & Line Badges (or Division Banner)
    let spiritBoxY = contentTop + 132;
    if (data.isTrainee) {
      const badgeW = (rightW - 12) / 2;
      [
        { k: 'GENERASI', v: data.genText },
        { k: 'BIRTH LINE', v: data.lineText },
      ].forEach((b, idx) => {
        const bx = rightX + idx * (badgeW + 12);
        drawRoundedRectPath(ctx, bx, spiritBoxY, badgeW, 64, 12);
        ctx.fillStyle = hexToRgba(colors.panelColor, 0.85);
        ctx.fill();
        ctx.strokeStyle = hexToRgba(accent, 0.6);
        ctx.lineWidth = 1.6;
        ctx.stroke();

        ctx.fillStyle = accent;
        ctx.font = '700 12px monospace';
        ctx.fillText(b.k, bx + 14, spiritBoxY + 22);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 22px sans-serif';
        ctx.fillText(clipAndFitText(ctx, b.v, badgeW - 24), bx + 14, spiritBoxY + 50);
      });
      spiritBoxY += 80;
    } else {
      drawRoundedRectPath(ctx, rightX, spiritBoxY, rightW, 64, 12);
      ctx.fillStyle = hexToRgba(colors.panelColor, 0.85);
      ctx.fill();
      ctx.strokeStyle = hexToRgba(accent, 0.6);
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.font = '700 12px monospace';
      ctx.fillText('DIVISI RESMI', rightX + 14, spiritBoxY + 22);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 22px sans-serif';
      ctx.fillText(clipAndFitText(ctx, data.division, rightW - 28), rightX + 14, spiritBoxY + 50);
      spiritBoxY += 80;
    }

    // Dedicated Guardian Spirit Avatar + Power Showcase Card
    const spiritBoxH = contentTop + topSplitH - spiritBoxY;
    drawSpiritPowerBox(ctx, rightX, spiritBoxY, rightW, spiritBoxH, data, colors, false);

    // Bottom Full-Width 2-Column Dossier Grid + Barcode
    const gridY = contentTop + topSplitH + 26;
    const footerH = 78;
    const gridH = H - pad - footerH - 18 - gridY;
    const colW = (W - pad * 2 - 20) / 2;
    const cellH = (gridH - 14) / 2;

    const cells = [
      { k: 'WILAYAH & SEKTOR', v: data.dominionText },
      { k: 'POSISI / DIVISI', v: data.division },
      { k: 'FANTASY NAME', v: data.callName },
      { k: 'KOORDINAT DIMENSI', v: data.coordText },
    ];
    cells.forEach((c, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const cx = pad + col * (colW + 20);
      const cy = gridY + row * (cellH + 14);
      drawRoundedRectPath(ctx, cx, cy, colW, cellH, 12);
      ctx.fillStyle = 'rgba(255,255,255,0.04)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(231, 236, 232, 0.16)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.fillStyle = accent;
      ctx.font = '700 13px monospace';
      ctx.fillText(c.k, cx + 18, cy + 28);

      ctx.fillStyle = '#F5FAF6';
      ctx.font = '700 24px sans-serif';
      ctx.fillText(clipAndFitText(ctx, c.v, colW - 36), cx + 18, cy + 62);
    });

    const botY = H - pad - footerH;
    drawCollectorBarcode(ctx, pad, botY, 300, footerH, data.sealCode, colors);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#F0F5F1';
    ctx.font = '700 16px Georgia, serif';
    ctx.fillText("DRAEVEN'S ENTERTAINMENT · OFFICIAL DOSSIER", W - pad, botY + 34);
    ctx.fillStyle = accent;
    ctx.font = '700 13px monospace';
    ctx.fillText('THE WORLD BENEATH · ALL RIGHTS RESERVED', W - pad, botY + 58);
    ctx.textAlign = 'left';
  } else if (sizeId === '5:3') {
    const contentH = H - contentTop - pad;
    const photoW = 340;
    const photoH = contentH;

    drawRoundedRectPath(ctx, pad - 4, contentTop - 4, photoW + 8, photoH + 8, 28);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    drawCoverImageInRoundedRect(ctx, portraitImg, pad, contentTop, photoW, photoH, 24, colors);
    drawDraevenSealCircle(ctx, logoImg, pad + photoW - 34, contentTop + photoH - 34, 34, colors);

    const rightX = pad + photoW + 26;
    const rightW = W - rightX - pad;

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 46px Georgia, serif';
    ctx.fillText(clipAndFitText(ctx, data.primaryName, rightW - 20), rightX, contentTop + 40);

    ctx.fillStyle = accent;
    ctx.font = '700 14px monospace';
    ctx.fillText(
      clipAndFitText(ctx, `FC: ${data.faceClaimLabel}  ·  ${data.sealCode}`, rightW),
      rightX,
      contentTop + 66
    );

    // Spirit & Power card top-right
    drawSpiritPowerBox(ctx, rightX, contentTop + 80, rightW, 132, data, colors, true);

    const gridTop = contentTop + 228;
    const bcH = 62;
    const gridH = contentH - 228 - bcH - 14;
    const rows = [
      { k: 'FANTASY NAME', v: data.callName },
      {
        k: data.isTrainee ? 'POSISI · GEN · LINE' : 'DIVISI RESMI',
        v: data.isTrainee
          ? `${data.division} · ${data.genText} · ${data.lineText}`
          : data.division,
      },
      { k: 'WILAYAH · KOORDINAT', v: `${data.dominionText} · ${data.coordText}` },
    ];
    const rowH = gridH / rows.length;
    rows.forEach((r, idx) => {
      const ry = gridTop + idx * rowH;
      ctx.strokeStyle = 'rgba(231, 236, 232, 0.16)';
      ctx.beginPath();
      ctx.moveTo(rightX, ry + rowH - 3);
      ctx.lineTo(rightX + rightW, ry + rowH - 3);
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.font = '700 12px monospace';
      ctx.fillText(r.k, rightX, ry + 18);
      ctx.fillStyle = '#F0F5F1';
      ctx.font = '700 19px sans-serif';
      ctx.fillText(clipAndFitText(ctx, r.v, rightW), rightX, ry + 45);
    });

    drawCollectorBarcode(ctx, rightX, contentTop + contentH - bcH, rightW, bcH, data.sealCode, colors);
  } else {
    // 3:4 & 9:16 Portrait VIP
    const isStory = sizeId === '9:16';
    const contentW = W - pad * 2;
    const photoW = isStory ? 540 : 450;
    const photoH = isStory ? 600 : 440;
    const photoX = W / 2 - photoW / 2;

    drawRoundedRectPath(ctx, photoX - 5, contentTop - 5, photoW + 10, photoH + 10, 36);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.8;
    ctx.stroke();
    drawCoverImageInRoundedRect(ctx, portraitImg, photoX, contentTop, photoW, photoH, 32, colors);
    drawDraevenSealCircle(ctx, logoImg, photoX + photoW - 36, contentTop + photoH - 36, 42, colors);

    const nameY = contentTop + photoH + (isStory ? 58 : 48);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 ${isStory ? 62 : 52}px Georgia, serif`;
    ctx.fillText(clipAndFitText(ctx, data.primaryName, contentW), W / 2, nameY);

    ctx.fillStyle = accent;
    ctx.font = '700 16px monospace';
    ctx.fillText(
      clipAndFitText(ctx, `FACE CLAIM: ${data.faceClaimLabel}  ·  ${data.sealCode}`, contentW),
      W / 2,
      nameY + 30
    );
    ctx.textAlign = 'left';

    const spY = nameY + 50;
    const spH = isStory ? 156 : 134;
    drawSpiritPowerBox(ctx, pad, spY, contentW, spH, data, colors, false);

    const gridTop = spY + spH + 18;
    const bcH = 74;
    const gridH = H - pad - bcH - 18 - gridTop;
    const rows = [
      { k: 'FANTASY NAME', v: data.callName },
      {
        k: data.isTrainee ? 'DIVISI · GEN · LINE' : 'DIVISI RESMI',
        v: data.isTrainee
          ? `${data.division} · ${data.genText} · ${data.lineText}`
          : data.division,
      },
      { k: 'WILAYAH · KOORDINAT', v: `${data.dominionText} · ${data.coordText}` },
    ];
    const rowH = gridH / rows.length;
    rows.forEach((row, idx) => {
      const ry = gridTop + idx * rowH;
      ctx.strokeStyle = 'rgba(231, 236, 232, 0.16)';
      ctx.beginPath();
      ctx.moveTo(pad, ry + rowH - 4);
      ctx.lineTo(pad + contentW, ry + rowH - 4);
      ctx.stroke();

      ctx.fillStyle = accent;
      ctx.font = '700 13px monospace';
      ctx.fillText(row.k, pad, ry + 22);
      ctx.fillStyle = '#F0F5F1';
      ctx.font = `700 ${isStory ? 25 : 22}px sans-serif`;
      ctx.fillText(clipAndFitText(ctx, row.v, contentW), pad, ry + 54);
    });

    drawCollectorBarcode(ctx, pad, H - pad - bcH, contentW, bcH, data.sealCode, colors);
  }
}

// ============================================================================
// STYLE 03: SOVEREIGN EDITORIAL DOSSIER (Seamless Thick Fade + Full Elements)
// ============================================================================
function renderSovereignEditorialCard({
  ctx,
  W,
  H,
  sizeId,
  colors,
  data,
  logoImg,
  portraitImg,
}: RenderCardContext) {
  const bgDeep = shiftHex(colors.bgColor, -0.74);
  const panelDark = shiftHex(colors.panelColor, -0.54);
  const accent = colors.accentColor;
  const tintFactor = Math.max(0, Math.min(1, colors.photoTintStrength / 100));

  ctx.fillStyle = bgDeep;
  ctx.fillRect(0, 0, W, H);

  const isWide = sizeId === '5:3' || sizeId === '1:1';

  // Full/dominant bleed portrait with STRICT clipping & THICK multi-stop fade so ZERO edges cut!
  if (portraitImg) {
    const imgBoxW = isWide ? Math.round(W * 0.68) : W;
    const imgBoxH = isWide ? H : Math.round(H * 0.66);

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, imgBoxW, imgBoxH);
    ctx.clip();

    const s = Math.max(imgBoxW / portraitImg.width, imgBoxH / portraitImg.height);
    const dw = portraitImg.width * s;
    const dh = portraitImg.height * s;
    const dx = (imgBoxW - dw) / 2;
    const dy = (imgBoxH - dh) * 0.22; // Keep face high and uncropped
    ctx.drawImage(portraitImg, dx, dy, dw, dh);

    // Tint wash
    ctx.fillStyle = hexToRgba(colors.bgColor, 0.28 * tintFactor);
    ctx.fillRect(0, 0, imgBoxW, imgBoxH);

    // THICK Seamless Gradient Fade into bgDeep (reaches 100% solid bgDeep WELL before edge!)
    const fadeGrad = ctx.createLinearGradient(0, 0, isWide ? imgBoxW : 0, isWide ? 0 : imgBoxH);
    fadeGrad.addColorStop(0, hexToRgba(bgDeep, 0.18 * tintFactor));
    fadeGrad.addColorStop(0.32, hexToRgba(colors.panelColor, 0.22 * tintFactor));
    fadeGrad.addColorStop(0.56, hexToRgba(bgDeep, 0.62));
    fadeGrad.addColorStop(0.76, hexToRgba(bgDeep, 0.92));
    fadeGrad.addColorStop(0.89, bgDeep);
    fadeGrad.addColorStop(1, bgDeep);
    ctx.fillStyle = fadeGrad;
    ctx.fillRect(0, 0, imgBoxW, imgBoxH);

    // Extra bottom & side edge feather so no bottom seam ever appears in wide mode
    const vertEdge = ctx.createLinearGradient(0, imgBoxH * 0.68, 0, imgBoxH);
    vertEdge.addColorStop(0, 'rgba(0,0,0,0)');
    vertEdge.addColorStop(0.75, hexToRgba(bgDeep, 0.72));
    vertEdge.addColorStop(1, bgDeep);
    ctx.fillStyle = vertEdge;
    ctx.fillRect(0, imgBoxH * 0.68, imgBoxW, imgBoxH * 0.32);

    ctx.restore();
  } else {
    drawBaseCardBackdrop(ctx, W, H, colors, logoImg);
  }

  // Giant Ghost Editorial Backdrop Text + Full Elements (inspired by image_bf2e40b4.png)
  ctx.save();
  ctx.fillStyle = hexToRgba(accent, 0.08);
  ctx.font = `900 ${Math.round(Math.min(W, H) * 0.22)}px Georgia, serif`;
  ctx.textAlign = 'right';
  ctx.fillText(clipAndFitText(ctx, data.primaryName, W * 0.9), W - 26, H * 0.34);
  ctx.restore();

  drawDottedHalftonePatch(ctx, 34, 68, 6, 4, 10, hexToRgba('#FFFFFF', 0.22));
  drawDottedHalftonePatch(ctx, W - 104, H - 72, 6, 4, 10, hexToRgba(accent, 0.35));

  // Editorial Double Hairline Border + Sparkles + Corner Brackets
  ctx.save();
  ctx.strokeStyle = hexToRgba(accent, 0.55);
  ctx.lineWidth = 1.8;
  ctx.strokeRect(20, 20, W - 40, H - 40);
  drawCornerBrackets(ctx, 20, 20, W - 40, H - 40, 28, '#F0F5F1', 2.8);
  drawSparkleStar(ctx, 40, 40, 12, accent, accent, 0.95);
  drawSparkleStar(ctx, W - 40, 40, 12, '#F0F5F1', accent, 0.95);
  drawSparkleStar(ctx, W - 44, H * 0.45, 16, '#FFFFFF', accent, 0.85);
  ctx.restore();

  // Top Editorial Masthead
  ctx.fillStyle = '#F0F5F1';
  ctx.font = '700 14px monospace';
  ctx.fillText("DRAEVEN'S ENTERTAINMENT  ·  SOVEREIGN EDITION", 44, 52);
  ctx.textAlign = 'right';
  ctx.fillStyle = accent;
  ctx.fillText(`SERIES ${data.sealCode}`, W - 44, 52);
  ctx.textAlign = 'left';

  if (isWide) {
    const is53 = sizeId === '5:3';
    const rightX = Math.round(W * (is53 ? 0.41 : 0.38));
    const rightW = W - rightX - 42;

    // Giant overlapping serif display headline (Nama Asli / Utama)
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.82)';
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 ${is53 ? 74 : 88}px Georgia, serif`;
    ctx.fillText(clipAndFitText(ctx, data.primaryName, rightW), rightX, H * 0.195);
    ctx.restore();

    // Angled Ribbon Tag for Face Claim (inspired by image_bf2e40b4.png)
    const ribbonY = H * 0.218;
    const ribbonW = Math.min(rightW, 380);
    drawRoundedRectPath(ctx, rightX, ribbonY, ribbonW, 36, 8);
    ctx.fillStyle = accent;
    ctx.fill();
    ctx.fillStyle = panelDark;
    ctx.font = '800 17px sans-serif';
    ctx.fillText(clipAndFitText(ctx, `FC · ${data.faceClaimLabel}`, ribbonW - 24), rightX + 14, ribbonY + 24);

    // Trainee Gen & Line Pills right under ribbon
    let cardY = ribbonY + 50;
    if (data.isTrainee) {
      const pillGap = 12;
      const pillW = (rightW - pillGap) / 2;
      [
        { l: 'GENERASI', v: data.genText },
        { l: 'BIRTH LINE', v: data.lineText },
      ].forEach((p, idx) => {
        const px = rightX + idx * (pillW + pillGap);
        drawRoundedRectPath(ctx, px, cardY, pillW, 46, 10);
        ctx.fillStyle = hexToRgba(panelDark, 0.9);
        ctx.fill();
        ctx.strokeStyle = hexToRgba(accent, 0.65);
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.fillStyle = accent;
        ctx.font = '700 11px monospace';
        ctx.fillText(p.l, px + 12, cardY + 17);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 18px sans-serif';
        ctx.fillText(clipAndFitText(ctx, p.v, pillW - 24), px + 12, cardY + 38);
      });
      cardY += 58;
    }

    // Translucent Obsidian Dossier Card
    const cardH = H - cardY - 40;
    drawRoundedRectPath(ctx, rightX, cardY, rightW, cardH, 18);
    ctx.fillStyle = hexToRgba(panelDark, 0.92);
    ctx.fill();
    ctx.strokeStyle = hexToRgba(accent, 0.65);
    ctx.lineWidth = 2;
    ctx.stroke();

    // Spirit + Power Box inside top of dossier card
    const spH = is53 ? 108 : 138;
    drawSpiritPowerBox(ctx, rightX + 16, cardY + 16, rightW - 32, spH, data, colors, is53);

    const rows = [
      { l: 'FANTASY NAME', v: data.callName },
      { l: 'POSISI / DIVISI', v: data.division },
      { l: 'WILAYAH · KOORDINAT', v: `${data.dominionText} · ${data.coordText}` },
    ];
    const bcH = is53 ? 46 : 58;
    const rowsTop = cardY + spH + 28;
    const rowsAvail = cardY + cardH - bcH - 20 - rowsTop;
    const rowStep = rowsAvail / rows.length;
    rows.forEach((r, idx) => {
      const ry = rowsTop + idx * rowStep;
      ctx.fillStyle = accent;
      ctx.font = `700 ${is53 ? 12 : 14}px monospace`;
      ctx.fillText(r.l, rightX + 20, ry + 14);
      ctx.fillStyle = '#F5FAF6';
      ctx.font = `700 ${is53 ? 18 : 24}px sans-serif`;
      ctx.fillText(clipAndFitText(ctx, r.v, rightW - 40), rightX + 20, ry + (is53 ? 38 : 44));
    });

    drawDraevenSealCircle(ctx, logoImg, 78, H - 76, 36, colors);
    drawCollectorBarcode(
      ctx,
      rightX + 20,
      cardY + cardH - bcH - 14,
      rightW - 40,
      bcH,
      data.sealCode,
      colors
    );
  } else {
    const isStory = sizeId === '9:16';
    const padX = 44;
    const contentW = W - padX * 2;
    const titleY = H * (isStory ? 0.46 : 0.42);

    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.85)';
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 ${isStory ? 96 : 82}px Georgia, serif`;
    ctx.fillText(clipAndFitText(ctx, data.primaryName, contentW), padX, titleY);
    ctx.restore();

    // Ribbon tag for Face Claim
    const ribY = titleY + 18;
    const ribW = Math.min(contentW, 480);
    drawRoundedRectPath(ctx, padX, ribY, ribW, 42, 10);
    ctx.fillStyle = accent;
    ctx.fill();
    ctx.fillStyle = panelDark;
    ctx.font = '800 20px sans-serif';
    ctx.fillText(clipAndFitText(ctx, `FC · ${data.faceClaimLabel}`, ribW - 28), padX + 16, ribY + 28);

    const cardY = ribY + 60;
    const cardH = H - cardY - 40;
    drawRoundedRectPath(ctx, padX, cardY, contentW, cardH, 22);
    ctx.fillStyle = hexToRgba(panelDark, 0.92);
    ctx.fill();
    ctx.strokeStyle = hexToRgba(accent, 0.65);
    ctx.lineWidth = 2.2;
    ctx.stroke();

    const spH = isStory ? 150 : 126;
    drawSpiritPowerBox(ctx, padX + 20, cardY + 20, contentW - 40, spH, data, colors, false);

    const rows = [
      { l: 'FANTASY NAME', v: data.callName },
      {
        l: data.isTrainee ? 'POSISI · GEN · LINE' : 'POSISI / DIVISI',
        v: data.isTrainee
          ? `${data.division} · ${data.genText} · ${data.lineText}`
          : data.division,
      },
      { l: 'WILAYAH & SEKTOR', v: data.dominionText },
      { l: 'KOORDINAT DIMENSI', v: data.coordText },
    ];
    const bcH = 66;
    const rowsTop = cardY + spH + 34;
    const rowsAvail = cardY + cardH - bcH - 28 - rowsTop;
    const rowStep = rowsAvail / rows.length;
    rows.forEach((r, idx) => {
      const ry = rowsTop + idx * rowStep;
      ctx.fillStyle = accent;
      ctx.font = '700 14px monospace';
      ctx.fillText(r.l, padX + 24, ry + 16);
      ctx.fillStyle = '#F5FAF6';
      ctx.font = `700 ${isStory ? 26 : 23}px sans-serif`;
      ctx.fillText(clipAndFitText(ctx, r.v, contentW - 48), padX + 24, ry + 48);
    });

    drawDraevenSealCircle(ctx, logoImg, padX + 52, cardY + cardH - 50, 36, colors);
    drawCollectorBarcode(
      ctx,
      padX + 108,
      cardY + cardH - 82,
      contentW - 132,
      64,
      data.sealCode,
      colors
    );
  }
}

// ============================================================================
// STYLE 04: ARCANE PORTAL TICKET (Full Elements + Large 1:1 Fonts + Spirit Medallion)
// ============================================================================
function renderArcaneTicketCard({
  ctx,
  W,
  H,
  sizeId,
  colors,
  data,
  logoImg,
  portraitImg,
}: RenderCardContext) {
  drawBaseCardBackdrop(ctx, W, H, colors, logoImg);

  const panelDark = shiftHex(colors.panelColor, -0.56);
  const accent = colors.accentColor;
  const isWide = sizeId === '5:3' || sizeId === '1:1';

  const pad = 26;
  drawRoundedRectPath(ctx, pad, pad, W - pad * 2, H - pad * 2, 22);
  ctx.fillStyle = hexToRgba(panelDark, 0.92);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.6;
  ctx.stroke();

  // Full Graphic Layer inside ticket
  drawArcaneMandala(ctx, W * 0.45, H * 0.5, Math.min(W, H) * 0.38, accent, 0.16);
  drawCornerBrackets(ctx, pad + 12, pad + 12, W - (pad + 12) * 2, H - (pad + 12) * 2, 22, accent, 2);
  drawSparkleStar(ctx, pad + 26, pad + 26, 10, '#F0F5F1', accent, 0.9);
  drawSparkleStar(ctx, W - pad - 26, H - pad - 26, 10, accent, accent, 0.9);

  if (isWide) {
    const is53 = sizeId === '5:3';
    // Vertical Perforation Line at 72% width
    const perfX = Math.round(W * 0.72);
    ctx.save();
    ctx.strokeStyle = hexToRgba(accent, 0.6);
    ctx.lineWidth = 2.2;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(perfX, pad + 18);
    ctx.lineTo(perfX, H - pad - 18);
    ctx.stroke();
    ctx.restore();

    [pad, H - pad].forEach((ny) => {
      ctx.beginPath();
      ctx.arc(perfX, ny, 15, 0, Math.PI * 2);
      ctx.fillStyle = shiftHex(colors.bgColor, -0.62);
      ctx.fill();
    });

    if (sizeId === '1:1') {
      // --- 1:1 TICKET: Top Portrait + Info Split, Bottom Spirit/Power Showcase inside Main Ticket ---
      const innerPad = pad + 24;
      const bodyW = perfX - innerPad - 22;
      const topH = 490;
      const photoW = 340;

      drawCoverImageInRoundedRect(ctx, portraitImg, innerPad, innerPad, photoW, topH, 16, colors);
      drawStarburstSticker(ctx, innerPad + 38, innerPad + 38, 26, 'PASS', colors);

      const infoX = innerPad + photoW + 22;
      const infoW = bodyW - photoW - 22;

      ctx.fillStyle = accent;
      ctx.font = '700 13px monospace';
      ctx.fillText('PORTAL BOARDING PASS', infoX, innerPad + 20);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 50px Georgia, serif';
      ctx.fillText(clipAndFitText(ctx, data.primaryName, infoW), infoX, innerPad + 72);

      ctx.fillStyle = '#E7ECE8';
      ctx.font = '700 19px sans-serif';
      ctx.fillText(clipAndFitText(ctx, `FC: ${data.faceClaimLabel}`, infoW), infoX, innerPad + 104);

      const fields = [
        { l: 'FANTASY NAME', v: data.callName },
        { l: 'POSISI / DIVISI', v: data.division },
        ...(data.isTrainee ? [{ l: 'GEN · LINE', v: `${data.genText} · ${data.lineText}` }] : []),
        { l: 'WILAYAH & SEKTOR', v: data.dominionText },
        { l: 'KOORDINAT', v: data.coordText },
      ];
      const startY = innerPad + 132;
      const stepY = (topH - 132) / fields.length;
      fields.forEach((f, idx) => {
        const fy = startY + idx * stepY;
        ctx.fillStyle = accent;
        ctx.font = '700 13px monospace';
        ctx.fillText(f.l, infoX, fy + 10);
        ctx.fillStyle = '#F5FAF6';
        ctx.font = '700 22px sans-serif';
        ctx.fillText(clipAndFitText(ctx, f.v, infoW), infoX, fy + 36);
      });

      // Bottom Full-Width Spirit Guardian & Power Card inside Main Ticket
      const spY = innerPad + topH + 24;
      const spH = H - innerPad - spY;
      drawSpiritPowerBox(ctx, innerPad, spY, bodyW, spH, data, colors, false);
    } else {
      // 5:3 Wide Ticket
      const leftPad = pad + 24;
      const photoW = 240;
      const photoH = H - pad * 2 - 48;
      drawCoverImageInRoundedRect(ctx, portraitImg, leftPad, pad + 24, photoW, photoH, 16, colors);
      drawStarburstSticker(ctx, leftPad + 34, pad + 58, 24, 'PASS', colors);

      const infoX = leftPad + photoW + 22;
      const infoW = perfX - infoX - 20;

      ctx.fillStyle = accent;
      ctx.font = '700 13px monospace';
      ctx.fillText('PORTAL BOARDING PASS  ·  RVN', infoX, pad + 44);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 42px Georgia, serif';
      ctx.fillText(clipAndFitText(ctx, data.primaryName, infoW), infoX, pad + 88);

      ctx.fillStyle = '#E7ECE8';
      ctx.font = '700 16px sans-serif';
      ctx.fillText(clipAndFitText(ctx, `FC: ${data.faceClaimLabel}`, infoW), infoX, pad + 114);

      const fields = [
        { l: 'FANTASY NAME', v: data.callName },
        {
          l: data.isTrainee ? 'DIVISI · GEN · LINE' : 'POSISI / DIVISI',
          v: data.isTrainee
            ? `${data.division} · ${data.genText} · ${data.lineText}`
            : data.division,
        },
        { l: 'WILAYAH · KOORDINAT', v: `${data.dominionText} · ${data.coordText}` },
      ];
      const startY = pad + 140;
      const spH = 114;
      const stepY = (H - pad - 24 - spH - 12 - startY) / fields.length;
      fields.forEach((f, idx) => {
        const fy = startY + idx * stepY;
        ctx.fillStyle = accent;
        ctx.font = '700 12px monospace';
        ctx.fillText(f.l, infoX, fy + 10);
        ctx.fillStyle = '#F5FAF6';
        ctx.font = '700 19px sans-serif';
        ctx.fillText(clipAndFitText(ctx, f.v, infoW), infoX, fy + 34);
      });

      drawSpiritPowerBox(ctx, infoX, H - pad - 24 - spH, infoW, spH, data, colors, true);
    }

    // Right Ticket Stub (28%) — with DRAEVEN Seal, Spirit Medallion, Spectrum & Barcode
    const stubX = perfX + 20;
    const stubW = W - pad - 20 - stubX;
    const stubCenterX = stubX + stubW / 2;

    drawDraevenSealCircle(ctx, logoImg, stubCenterX, pad + 84, 42, colors);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#F0F5F1';
    ctx.font = '800 19px Georgia, serif';
    ctx.fillText("DRAEVEN'S", stubCenterX, pad + 150);
    ctx.fillStyle = accent;
    ctx.font = '700 13px monospace';
    ctx.fillText(data.sealCode, stubCenterX, pad + 172);

    // Spirit Avatar Medallion in Stub
    const spStubY = is53 ? pad + 266 : pad + 316;
    const spStubR = is53 ? 44 : 56;
    drawSpiritAvatarMedallion(
      ctx,
      data.spiritId,
      stubCenterX,
      spStubY,
      spStubR,
      data.spiritAccent || accent,
      panelDark
    );
    ctx.fillStyle = '#F0F5F1';
    ctx.font = `700 ${is53 ? 13 : 16}px Georgia, serif`;
    ctx.fillText(clipAndFitText(ctx, data.spiritName, stubW - 10), stubCenterX, spStubY + spStubR + 24);
    ctx.fillStyle = data.powerAccent || accent;
    ctx.font = `700 ${is53 ? 11 : 12}px monospace`;
    ctx.fillText(
      clipAndFitText(ctx, data.powerName, stubW - 10),
      stubCenterX,
      spStubY + spStubR + 44
    );

    if (!is53) {
      // Resonance Spectrum Bars inside Stub
      const specY = spStubY + spStubR + 72;
      const bars = [16, 30, 46, 24, 52, 36, 20, 44, 28, 18];
      const barGap = stubW / (bars.length + 1);
      ctx.fillStyle = accent;
      bars.forEach((bh, i) => {
        ctx.fillRect(stubX + barGap * (i + 0.7), specY + (52 - bh) / 2, 6, bh);
      });
    }

    ctx.textAlign = 'left';
    drawCollectorBarcode(ctx, stubX, H - pad - 82, stubW, 60, data.sealCode, colors);
  } else {
    // Portrait Ticket (3:4 & 9:16): Horizontal Perforation Stub at Bottom
    const isStory = sizeId === '9:16';
    const perfY = Math.round(H * 0.79);
    ctx.save();
    ctx.strokeStyle = hexToRgba(accent, 0.58);
    ctx.lineWidth = 2.2;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(pad + 18, perfY);
    ctx.lineTo(W - pad - 18, perfY);
    ctx.stroke();
    ctx.restore();

    [pad, W - pad].forEach((nx) => {
      ctx.beginPath();
      ctx.arc(nx, perfY, 15, 0, Math.PI * 2);
      ctx.fillStyle = shiftHex(colors.bgColor, -0.62);
      ctx.fill();
    });

    const innerPad = pad + 28;
    const innerW = W - innerPad * 2;
    const photoH = isStory ? 620 : 440;

    drawCoverImageInRoundedRect(ctx, portraitImg, innerPad, innerPad, innerW, photoH, 20, colors);
    drawStarburstSticker(ctx, innerPad + innerW - 44, innerPad + 48, 32, 'PASS', colors);

    const textTop = innerPad + photoH + 42;
    ctx.fillStyle = accent;
    ctx.font = '700 15px monospace';
    ctx.fillText("DRAEVEN'S PORTAL TICKET  ·  OFFICIAL ID", innerPad, textTop);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 ${isStory ? 60 : 50}px Georgia, serif`;
    ctx.fillText(clipAndFitText(ctx, data.primaryName, innerW), innerPad, textTop + 52);

    const spY = textTop + 72;
    const spH = isStory ? 148 : 126;
    drawSpiritPowerBox(ctx, innerPad, spY, innerW, spH, data, colors, false);

    const rows = [
      { l: 'FACE CLAIM', v: data.faceClaimLabel },
      { l: 'FANTASY NAME', v: data.callName },
      {
        l: data.isTrainee ? 'POSISI · GEN · LINE' : 'POSISI / DIVISI',
        v: data.isTrainee
          ? `${data.division} · ${data.genText} · ${data.lineText}`
          : data.division,
      },
      { l: 'WILAYAH · KOORDINAT', v: `${data.dominionText} · ${data.coordText}` },
    ];
    const rowStart = spY + spH + 20;
    const rowStep = (perfY - 16 - rowStart) / rows.length;
    rows.forEach((r, idx) => {
      const ry = rowStart + idx * rowStep;
      ctx.fillStyle = accent;
      ctx.font = '700 13px monospace';
      ctx.fillText(r.l, innerPad, ry + 14);
      ctx.fillStyle = '#F5FAF6';
      ctx.font = `700 ${isStory ? 24 : 21}px sans-serif`;
      ctx.fillText(clipAndFitText(ctx, r.v, innerW), innerPad, ry + 44);
    });

    // Bottom Collector Ticket Stub
    const stubH = H - pad - perfY;
    drawDraevenSealCircle(ctx, logoImg, innerPad + 46, perfY + stubH / 2, 42, colors);
    ctx.fillStyle = '#F0F5F1';
    ctx.font = '800 22px Georgia, serif';
    ctx.fillText("DRAEVEN'S", innerPad + 104, perfY + stubH * 0.44);
    ctx.fillStyle = accent;
    ctx.font = '700 14px monospace';
    ctx.fillText(data.sealCode, innerPad + 104, perfY + stubH * 0.66);

    drawCollectorBarcode(ctx, W - innerPad - 280, perfY + stubH / 2 - 36, 280, 72, data.sealCode, colors);
  }
}

export function renderIdentityCardTemplate(rc: RenderCardContext) {
  rc.ctx.clearRect(0, 0, rc.W, rc.H);
  switch (rc.styleId) {
    case 'obsidian-vip':
      renderObsidianVipCard(rc);
      break;
    case 'sovereign-dossier':
      renderSovereignEditorialCard(rc);
      break;
    case 'arcane-ticket':
      renderArcaneTicketCard(rc);
      break;
    case 'decocard-classic':
    default:
      renderDecoClassicCard(rc);
      break;
  }
}
