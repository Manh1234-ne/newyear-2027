import type { CardThemeId, GreetingCardData } from '../types';

export interface CardThemeMeta {
  id: CardThemeId;
  name: string;
  subtitle: string;
  bgCss: string;
  borderCss: string;
  titleColor: string;
  accentColor: string;
  dotClass: string;
  canvasStops: [string, string, string];
  burstColors: string[];
  foilColor: string;
  textColor: string;
  mutedColor: string;
}

export const CARD_THEMES: CardThemeMeta[] = [
  {
    id: 'imperial-gold',
    name: 'Đêm Vàng Hoàng Gia',
    subtitle: 'Sang trọng & lấp lánh',
    bgCss:
      'radial-gradient(circle at 75% 22%, rgba(251,191,36,0.28), transparent 46%), radial-gradient(circle at 20% 80%, rgba(168,85,247,0.22), transparent 50%), linear-gradient(145deg, #05081d 0%, #0b1033 52%, #190d36 100%)',
    borderCss: 'border-amber-300/45',
    titleColor: 'text-gold-shimmer',
    accentColor: 'text-amber-300',
    dotClass: 'bg-gradient-to-br from-amber-200 to-amber-500',
    canvasStops: ['#05081d', '#0b1033', '#190d36'],
    burstColors: ['#ffd76a', '#fff5cc', '#ff9f1c', '#f59e0b'],
    foilColor: '#f6d06b',
    textColor: '#fffbeb',
    mutedColor: '#fcd34d',
  },
  {
    id: 'crimson-lantern',
    name: 'Đỏ Son Phú Quý',
    subtitle: 'Ấm áp & may mắn',
    bgCss:
      'radial-gradient(circle at 80% 24%, rgba(251,191,36,0.28), transparent 44%), radial-gradient(circle at 18% 72%, rgba(225,29,72,0.38), transparent 54%), linear-gradient(145deg, #1b050e 0%, #3b0a1a 52%, #1e0717 100%)',
    borderCss: 'border-rose-300/45',
    titleColor: 'text-gold-shimmer',
    accentColor: 'text-rose-200',
    dotClass: 'bg-gradient-to-br from-rose-400 to-amber-400',
    canvasStops: ['#1b050e', '#3b0a1a', '#1e0717'],
    burstColors: ['#ffe066', '#ff6b8b', '#ffb703', '#fff1f2'],
    foilColor: '#ffd166',
    textColor: '#fff1f2',
    mutedColor: '#fda4af',
  },
  {
    id: 'aurora-violet',
    name: 'Cực Quang Huyền Bí',
    subtitle: 'Mơ mộng & rực rỡ',
    bgCss:
      'radial-gradient(circle at 74% 20%, rgba(232,121,249,0.28), transparent 45%), radial-gradient(circle at 22% 78%, rgba(56,189,248,0.24), transparent 52%), linear-gradient(145deg, #07051d 0%, #1b0f47 54%, #10082d 100%)',
    borderCss: 'border-fuchsia-300/45',
    titleColor: 'text-gold-shimmer',
    accentColor: 'text-fuchsia-200',
    dotClass: 'bg-gradient-to-br from-fuchsia-300 to-sky-400',
    canvasStops: ['#07051d', '#1b0f47', '#10082d'],
    burstColors: ['#f0abfc', '#fde047', '#7dd3fc', '#c084fc'],
    foilColor: '#e9d5ff',
    textColor: '#faf5ff',
    mutedColor: '#e879f9',
  },
  {
    id: 'sapphire-star',
    name: 'Sao Đêm Xanh Ngọc',
    subtitle: 'Bình an & hy vọng',
    bgCss:
      'radial-gradient(circle at 78% 22%, rgba(103,232,249,0.26), transparent 44%), radial-gradient(circle at 24% 82%, rgba(250,204,21,0.18), transparent 52%), linear-gradient(145deg, #020817 0%, #0a1f44 52%, #071430 100%)',
    borderCss: 'border-sky-300/45',
    titleColor: 'text-gold-shimmer',
    accentColor: 'text-sky-200',
    dotClass: 'bg-gradient-to-br from-cyan-300 to-blue-500',
    canvasStops: ['#020817', '#0a1f44', '#071430'],
    burstColors: ['#7dd3fc', '#fde68a', '#6ee7b7', '#ffffff'],
    foilColor: '#bae6fd',
    textColor: '#f0f9ff',
    mutedColor: '#7dd3fc',
  },
];

export function getCardTheme(id: CardThemeId): CardThemeMeta {
  return CARD_THEMES.find((t) => t.id === id) ?? CARD_THEMES[0];
}

export function encodeCardToParam(card: Pick<GreetingCardData, 'recipientName' | 'senderName' | 'message' | 'theme'>): string {
  const payload = JSON.stringify({
    r: card.recipientName,
    s: card.senderName,
    m: card.message,
    t: card.theme,
  });
  const bytes = new TextEncoder().encode(payload);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function decodeCardFromParam(encoded: string): GreetingCardData | null {
  try {
    const base64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
    const padLen = (4 - (base64.length % 4)) % 4;
    const padded = base64 + '='.repeat(padLen);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as { r?: string; s?: string; m?: string; t?: CardThemeId };
    if (!parsed.m || typeof parsed.m !== 'string') return null;

    const validTheme = CARD_THEMES.some((th) => th.id === parsed.t)
      ? (parsed.t as CardThemeId)
      : 'imperial-gold';

    return {
      id: `shared-${Date.now()}`,
      recipientName: String(parsed.r || 'Bạn thân mến').slice(0, 60),
      recipientEmail: '',
      senderName: String(parsed.s || 'Một người bạn').slice(0, 60),
      message: String(parsed.m).slice(0, 320),
      theme: validTheme,
      createdAt: Date.now(),
    };
  } catch {
    return null;
  }
}

export function buildCardShareUrl(card: GreetingCardData): string {
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('card', encodeCardToParam(card));
  return url.toString();
}

export function buildEmailSubject(card: GreetingCardData): string {
  return `Chúc Mừng Năm Mới 2027, ${card.recipientName || 'Bạn thân mến'}! – Thiệp từ ${card.senderName || 'Người bạn'}`;
}

export function buildEmailBody(card: GreetingCardData, shareUrl: string): string {
  return [
    `Thân gửi ${card.recipientName || 'bạn'},`,
    '',
    `✨ HAPPY NEW YEAR 2027! ✨`,
    '',
    `"${card.message}"`,
    '',
    `Mở thiệp pháo hoa động dành riêng cho bạn tại đây:`,
    shareUrl,
    '',
    `Thân mến,`,
    card.senderName || 'Người bạn',
  ].join('\n');
}

export function buildMailtoUrl(card: GreetingCardData, shareUrl: string): string {
  const subject = encodeURIComponent(buildEmailSubject(card));
  const body = encodeURIComponent(buildEmailBody(card, shareUrl));
  const to = encodeURIComponent(card.recipientEmail.trim());
  return `mailto:${to}?subject=${subject}&body=${body}`;
}

export function buildGmailComposeUrl(card: GreetingCardData, shareUrl: string): string {
  const params = new URLSearchParams({
    view: 'cm',
    fs: '1',
    to: card.recipientEmail.trim(),
    su: buildEmailSubject(card),
    body: buildEmailBody(card, shareUrl),
  });
  return `https://mail.google.com/mail/?${params.toString()}`;
}
