import type { GreetingCardData } from '../types';
import { getCardTheme } from '../utils/cardShare';

function drawFireworkBurst(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  colors: string[],
  rays: number
) {
  // Soft center bloom
  const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, radius * 1.15);
  glow.addColorStop(0, `${colors[0]}66`);
  glow.addColorStop(0.5, `${colors[1] ?? colors[0]}22`);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 1.15, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < rays; i++) {
    const angle = (Math.PI * 2 * i) / rays;
    const len = radius * (0.68 + (i % 3 === 0 ? 0.34 : 0.08));
    const ex = cx + Math.cos(angle) * len;
    const ey = cy + Math.sin(angle) * len;
    const color = colors[i % colors.length];

    const lineGrad = ctx.createLinearGradient(cx, cy, ex, ey);
    lineGrad.addColorStop(0, 'rgba(255,255,255,0.05)');
    lineGrad.addColorStop(0.55, `${color}aa`);
    lineGrad.addColorStop(1, color);

    ctx.strokeStyle = lineGrad;
    ctx.lineWidth = i % 3 === 0 ? 2.4 : 1.6;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * 12, cy + Math.sin(angle) * 12);
    ctx.lineTo(ex, ey);
    ctx.stroke();

    ctx.fillStyle = '#fffdf2';
    ctx.beginPath();
    ctx.arc(ex, ey, i % 3 === 0 ? 2.8 : 2, 0, Math.PI * 2);
    ctx.fill();
  }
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

  // Background gradient
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, theme.canvasStops[0]);
  bg.addColorStop(0.52, theme.canvasStops[1]);
  bg.addColorStop(1, theme.canvasStops[2]);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle starfield
  for (let i = 0; i < 110; i++) {
    const sx = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    const sy = (Math.sin(i * 78.233) * 19341.123) % 1;
    const x = Math.abs(sx) * w;
    const y = Math.abs(sy) * h;
    const r = 0.8 + (i % 3) * 0.7;
    ctx.fillStyle = `rgba(255, 245, 210, ${0.22 + (i % 5) * 0.12})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Painted dynamic fireworks bursts
  drawFireworkBurst(ctx, 175, 165, 130, theme.burstColors, 34);
  drawFireworkBurst(ctx, 1020, 170, 145, theme.burstColors, 38);
  drawFireworkBurst(ctx, 920, 495, 92, theme.burstColors, 26);
  drawFireworkBurst(ctx, 245, 515, 86, theme.burstColors, 24);

  // Luxury double foil border frame
  ctx.strokeStyle = `${theme.foilColor}88`;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(30, 30, w - 60, h - 60);

  ctx.strokeStyle = `${theme.foilColor}3d`;
  ctx.lineWidth = 1;
  ctx.strokeRect(44, 44, w - 88, h - 88);

  // Corner diamonds
  const corners = [
    [44, 44],
    [w - 44, 44],
    [44, h - 44],
    [w - 44, h - 44],
  ];
  ctx.fillStyle = theme.foilColor;
  for (const [cx, cy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx, cy - 8);
    ctx.lineTo(cx + 8, cy);
    ctx.lineTo(cx, cy + 8);
    ctx.lineTo(cx - 8, cy);
    ctx.closePath();
    ctx.fill();
  }

  // Top eyebrow
  ctx.textAlign = 'center';
  ctx.fillStyle = theme.mutedColor;
  ctx.font = '700 18px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.fillText('THIỆP CHÚC MỪNG NĂM MỚI • ĐÊM HỘI PHÁO HOA', w / 2, 112);

  // Gold shimmering main title
  const titleGrad = ctx.createLinearGradient(w * 0.25, 0, w * 0.75, 0);
  titleGrad.addColorStop(0, '#c9881b');
  titleGrad.addColorStop(0.32, '#ffe899');
  titleGrad.addColorStop(0.55, '#fff6d6');
  titleGrad.addColorStop(0.8, '#f5b030');
  titleGrad.addColorStop(1, '#c9881b');

  ctx.fillStyle = titleGrad;
  ctx.font = '900 72px "Playfair Display", Georgia, serif';
  ctx.fillText('HAPPY NEW YEAR 2027', w / 2, 204);

  // Divider ornament
  ctx.strokeStyle = `${theme.foilColor}88`;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 190, 236);
  ctx.lineTo(w / 2 - 18, 236);
  ctx.moveTo(w / 2 + 18, 236);
  ctx.lineTo(w / 2 + 190, 236);
  ctx.stroke();

  ctx.fillStyle = theme.foilColor;
  ctx.beginPath();
  ctx.moveTo(w / 2, 228);
  ctx.lineTo(w / 2 + 8, 236);
  ctx.lineTo(w / 2, 244);
  ctx.lineTo(w / 2 - 8, 236);
  ctx.closePath();
  ctx.fill();

  // Recipient line
  ctx.fillStyle = theme.mutedColor;
  ctx.font = '600 22px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.fillText(`Thân gửi: ${card.recipientName || 'Bạn thân mến'}`, w / 2, 294);

  // Message text (cleanly wrapped)
  ctx.fillStyle = theme.textColor;
  ctx.font = 'italic 500 32px "Playfair Display", Georgia, serif';
  const lines = wrapTextLines(ctx, `“${card.message}”`, 860).slice(0, 5);
  const lineHeight = 46;
  const startY = 368 + (lines.length === 1 ? 26 : lines.length === 2 ? 12 : 0);
  lines.forEach((line, idx) => {
    ctx.fillText(line, w / 2, startY + idx * lineHeight);
  });

  // Sender signature
  ctx.fillStyle = theme.foilColor;
  ctx.font = '700 24px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.fillText(`— ${card.senderName || 'Một người bạn'} —`, w / 2, 578);

  // Footer micro-caption
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.font = '500 15px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.fillText('Chào năm mới – Khởi đầu mới – Thành công mới', w / 2, 616);

  return canvas.toDataURL('image/png');
}

export function downloadCardPng(card: GreetingCardData): void {
  const dataUrl = renderCardToDataUrl(card);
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
