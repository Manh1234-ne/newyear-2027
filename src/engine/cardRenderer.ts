import type { GreetingCardData } from '../types';
import { getCardTheme } from '../utils/cardShare';

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawWillowBurst(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  colors: string[],
  rays: number,
  droop = 0.28
) {
  // Deep luminous halo bloom
  const halo = ctx.createRadialGradient(cx, cy, 2, cx, cy, radius * 1.25);
  halo.addColorStop(0, '#fff9db88');
  halo.addColorStop(0.28, `${colors[0]}55`);
  halo.addColorStop(0.6, `${colors[1] ?? colors[0]}1f`);
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 1.25, 0, Math.PI * 2);
  ctx.fill();

  // Outer drooping willow streaks
  for (let i = 0; i < rays; i++) {
    const angle = (Math.PI * 2 * i) / rays;
    const scale = 0.65 + (i % 3 === 0 ? 0.38 : i % 2 === 0 ? 0.16 : 0);
    const len = radius * scale;
    const ex = cx + Math.cos(angle) * len;
    const ey = cy + Math.sin(angle) * len + radius * droop * (0.45 + 0.55 * scale);
    const cpx = cx + Math.cos(angle) * len * 0.62;
    const cpy = cy + Math.sin(angle) * len * 0.58;
    const color = colors[i % colors.length];

    const grad = ctx.createLinearGradient(cx, cy, ex, ey);
    grad.addColorStop(0, 'rgba(255,255,255,0.06)');
    grad.addColorStop(0.55, `${color}aa`);
    grad.addColorStop(1, color);

    ctx.strokeStyle = grad;
    ctx.lineWidth = i % 3 === 0 ? 2.6 : 1.7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * 8, cy + Math.sin(angle) * 8);
    ctx.quadraticCurveTo(cpx, cpy, ex, ey);
    ctx.stroke();

    // Sparkling tip
    ctx.fillStyle = i % 3 === 0 ? '#ffffff' : color;
    ctx.beginPath();
    ctx.arc(ex, ey, i % 3 === 0 ? 3.2 : 2.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // Inner bright peony core ring
  const innerRays = Math.max(12, Math.floor(rays * 0.55));
  for (let i = 0; i < innerRays; i++) {
    const angle = (Math.PI * 2 * i) / innerRays + 0.12;
    const len = radius * 0.38;
    const ex = cx + Math.cos(angle) * len;
    const ey = cy + Math.sin(angle) * len;
    ctx.strokeStyle = 'rgba(255,248,220,0.72)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * 6, cy + Math.sin(angle) * 6);
    ctx.lineTo(ex, ey);
    ctx.stroke();
  }

  // Core star flash
  const core = ctx.createRadialGradient(cx, cy, 1, cx, cy, 16);
  core.addColorStop(0, '#ffffff');
  core.addColorStop(0.5, `${colors[0]}cc`);
  core.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(cx, cy, 16, 0, Math.PI * 2);
  ctx.fill();
}

function drawBokehOrbs(ctx: CanvasRenderingContext2D, w: number, h: number, colors: string[]) {
  const orbs = [
    { x: w * 0.12, y: h * 0.25, r: 120, c: colors[0], a: 0.13 },
    { x: w * 0.88, y: h * 0.22, r: 140, c: colors[1] ?? colors[0], a: 0.14 },
    { x: w * 0.5, y: h * 0.52, r: 190, c: colors[2] ?? colors[0], a: 0.08 },
    { x: w * 0.26, y: h * 0.78, r: 95, c: colors[0], a: 0.09 },
    { x: w * 0.76, y: h * 0.74, r: 105, c: colors[1] ?? colors[0], a: 0.1 },
  ];
  for (const o of orbs) {
    const g = ctx.createRadialGradient(o.x, o.y, 4, o.x, o.y, o.r);
    g.addColorStop(0, `${o.c}${Math.round(o.a * 255).toString(16).padStart(2, '0')}`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawMiniSkyline(
  ctx: CanvasRenderingContext2D,
  w: number,
  horizonY: number,
  foilColor: string
) {
  ctx.save();
  ctx.fillStyle = 'rgba(2, 4, 14, 0.52)';
  let x = 24;
  let idx = 0;
  while (x < w - 24) {
    const bw = 20 + ((idx * 17) % 34);
    const bh = 18 + ((idx * 29) % 52);
    const topY = horizonY - bh;
    ctx.fillRect(x, topY, bw, bh + 4);

    // Subtle tiny lit windows
    ctx.fillStyle = `${foilColor}55`;
    for (let ry = topY + 6; ry < horizonY - 4; ry += 8) {
      for (let rx = x + 4; rx < x + bw - 5; rx += 7) {
        if ((rx + ry + idx) % 3 === 0) {
          ctx.fillRect(rx, ry, 2.2, 3);
        }
      }
    }
    ctx.fillStyle = 'rgba(2, 4, 14, 0.52)';
    x += bw + 3 + ((idx * 7) % 8);
    idx++;
  }

  // Horizon water reflection shimmer
  const rim = ctx.createLinearGradient(0, horizonY - 1, 0, horizonY + 12);
  rim.addColorStop(0, `${foilColor}44`);
  rim.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rim;
  ctx.fillRect(28, horizonY - 1, w - 56, 13);
  ctx.restore();
}

function drawCornerFlourish(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  sx: number,
  sy: number,
  color: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(sx, sy);
  ctx.strokeStyle = `${color}aa`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 34);
  ctx.lineTo(0, 6);
  ctx.quadraticCurveTo(0, 0, 6, 0);
  ctx.lineTo(34, 0);
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -6);
  ctx.lineTo(6, 0);
  ctx.lineTo(0, 6);
  ctx.lineTo(-6, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function renderCardToDataUrl(card: GreetingCardData): string {
  const w = 1200;
  const h = 675;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const theme = getCardTheme(card.theme);

  // Rich night sky gradient
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, theme.canvasStops[0]);
  bg.addColorStop(0.5, theme.canvasStops[1]);
  bg.addColorStop(1, theme.canvasStops[2]);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Warm ambient aurora bokeh orbs
  drawBokehOrbs(ctx, w, h, theme.burstColors);

  // Multi-depth starfield + subtle twinkling cross stars
  for (let i = 0; i < 140; i++) {
    const x = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
    const y = Math.abs(Math.sin(i * 78.233) * 19341.123) % 1;
    const px = x * w;
    const py = y * h * 0.88;
    const r = 0.7 + (i % 3) * 0.65;
    ctx.fillStyle = `rgba(255, 246, 215, ${0.22 + (i % 5) * 0.14})`;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();

    if (i % 19 === 0) {
      ctx.strokeStyle = 'rgba(255,244,200,0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(px - 7, py);
      ctx.lineTo(px + 7, py);
      ctx.moveTo(px, py - 7);
      ctx.lineTo(px, py + 7);
      ctx.stroke();
    }
  }

  // Subtle city skyline & water shimmer along card bottom
  drawMiniSkyline(ctx, w, h - 42, theme.foilColor);

  // Grand multi-layered willow fireworks bursts
  drawWillowBurst(ctx, 165, 165, 138, theme.burstColors, 34, 0.28);
  drawWillowBurst(ctx, 1035, 168, 152, theme.burstColors, 38, 0.32);
  drawWillowBurst(ctx, 965, 505, 86, theme.burstColors, 24, 0.22);
  drawWillowBurst(ctx, 225, 512, 82, theme.burstColors, 22, 0.22);

  // Subtle inner translucent vignette panel so text reads razor-sharp
  ctx.save();
  drawRoundedRect(ctx, 135, 76, w - 270, h - 152, 26);
  const panelGrad = ctx.createLinearGradient(0, 76, 0, h - 76);
  panelGrad.addColorStop(0, 'rgba(6, 9, 28, 0.42)');
  panelGrad.addColorStop(0.5, 'rgba(10, 12, 34, 0.56)');
  panelGrad.addColorStop(1, 'rgba(6, 8, 24, 0.44)');
  ctx.fillStyle = panelGrad;
  ctx.fill();
  ctx.strokeStyle = `${theme.foilColor}2e`;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();

  // Luxury double gold foil outer frame + Art-Deco corners
  drawRoundedRect(ctx, 24, 24, w - 48, h - 48, 22);
  ctx.strokeStyle = `${theme.foilColor}88`;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  drawRoundedRect(ctx, 38, 38, w - 76, h - 76, 16);
  ctx.strokeStyle = `${theme.foilColor}3c`;
  ctx.lineWidth = 1;
  ctx.stroke();

  drawCornerFlourish(ctx, 38, 38, 1, 1, theme.foilColor);
  drawCornerFlourish(ctx, w - 38, 38, -1, 1, theme.foilColor);
  drawCornerFlourish(ctx, 38, h - 38, 1, -1, theme.foilColor);
  drawCornerFlourish(ctx, w - 38, h - 38, -1, -1, theme.foilColor);

  ctx.textAlign = 'center';

  // Top eyebrow pill badge
  const pillW = 356;
  const pillH = 34;
  drawRoundedRect(ctx, w / 2 - pillW / 2, 102, pillW, pillH, 999);
  ctx.fillStyle = 'rgba(255, 220, 120, 0.1)';
  ctx.fill();
  ctx.strokeStyle = `${theme.foilColor}66`;
  ctx.lineWidth = 1.1;
  ctx.stroke();

  ctx.fillStyle = theme.mutedColor;
  ctx.font = '700 14px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.fillText('✦   THIỆP CHÚC MỪNG NĂM MỚI   ✦', w / 2, 124);

  // Shimmering gold display title with soft glow shadow
  ctx.save();
  ctx.shadowColor = `${theme.burstColors[0]}88`;
  ctx.shadowBlur = 24;
  const titleGrad = ctx.createLinearGradient(w * 0.24, 0, w * 0.76, 0);
  titleGrad.addColorStop(0, '#c9881b');
  titleGrad.addColorStop(0.28, '#ffe899');
  titleGrad.addColorStop(0.5, '#fffaf0');
  titleGrad.addColorStop(0.75, '#f5b030');
  titleGrad.addColorStop(1, '#c9881b');

  ctx.fillStyle = titleGrad;
  ctx.font = '900 72px "Playfair Display", Georgia, serif';
  ctx.fillText('HAPPY NEW YEAR', w / 2, 206);
  ctx.font = '900 66px "Playfair Display", Georgia, serif';
  ctx.fillText('2027', w / 2, 272);
  ctx.restore();

  // Elegant ornament divider
  ctx.strokeStyle = `${theme.foilColor}88`;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 180, 298);
  ctx.lineTo(w / 2 - 18, 298);
  ctx.moveTo(w / 2 + 18, 298);
  ctx.lineTo(w / 2 + 180, 298);
  ctx.stroke();

  ctx.fillStyle = theme.foilColor;
  ctx.beginPath();
  ctx.moveTo(w / 2, 290);
  ctx.lineTo(w / 2 + 8, 298);
  ctx.lineTo(w / 2, 306);
  ctx.lineTo(w / 2 - 8, 298);
  ctx.closePath();
  ctx.fill();

  // Recipient line
  ctx.fillStyle = theme.mutedColor;
  ctx.font = '600 22px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.fillText(`Thân gửi: ${card.recipientName || 'Bạn thân mến'}`, w / 2, 344);

  // Message text (crisp wrapped quote)
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 10;
  ctx.fillStyle = theme.textColor;
  ctx.font = 'italic 500 30px "Playfair Display", Georgia, serif';
  const lines = wrapTextLines(ctx, `“${card.message}”`, 790).slice(0, 4);
  const lineHeight = 44;
  const startY = 404 + (lines.length === 1 ? 26 : lines.length === 2 ? 12 : 0);
  lines.forEach((line, idx) => {
    ctx.fillText(line, w / 2, startY + idx * lineHeight);
  });
  ctx.restore();

  // Sender signature seal
  ctx.fillStyle = theme.foilColor;
  ctx.font = '700 22px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.fillText(`— ${card.senderName || 'Một người bạn'} —`, w / 2, 548);

  // Subtle bottom motto
  ctx.fillStyle = 'rgba(255, 244, 214, 0.56)';
  ctx.font = '500 14px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.fillText('Chào năm mới  •  Khởi đầu mới  •  Thành công mới', w / 2, 580);

  return canvas.toDataURL('image/png');
}

export async function renderCardToDataUrlAsync(card: GreetingCardData): Promise<string> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => window.setTimeout(resolve, 1200)),
      ]);
    } catch {
      // Proceed with fallback fonts
    }
  }
  return renderCardToDataUrl(card);
}

export async function downloadCardPng(card: GreetingCardData): Promise<void> {
  const dataUrl = await renderCardToDataUrlAsync(card);
  const a = document.createElement('a');
  const safeName = (card.recipientName || '2027')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase();
  a.href = dataUrl;
  a.download = `thiep-chuc-mung-2027-${safeName || 'ban'}.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
