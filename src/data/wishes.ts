import type { FireworkShape, WishItem } from '../types';

export const DEFAULT_WISHES: WishItem[] = [
  {
    id: 'wish-1',
    author: 'Đêm Hội 2027',
    message: 'Chúc bạn một năm mới bình an và hạnh phúc.',
    createdAt: 1798170000000,
    accent: 'gold',
  },
  {
    id: 'wish-2',
    author: 'Lời Chúc Vàng',
    message: 'Vạn sự như ý – Thành công rực rỡ.',
    createdAt: 1798170100000,
    accent: 'rose',
  },
  {
    id: 'wish-3',
    author: 'Ánh Sao Đêm',
    message: 'Mong mọi ước mơ đều trở thành hiện thực.',
    createdAt: 1798170200000,
    accent: 'cyan',
  },
  {
    id: 'wish-4',
    author: 'Khởi Đầu Mới',
    message: 'Một năm mới, một hành trình mới, nhiều điều tuyệt vời mới.',
    createdAt: 1798170300000,
    accent: 'violet',
  },
];

export const TEXT_FIREWORK_WORDS = [
  '2027',
  'HAPPY',
  'NEW YEAR',
  'AN KHANG',
  'PHÚ QUÝ',
  'LOVE',
  'THỊNH VƯỢNG',
];

export const SHAPE_OPTIONS: { id: FireworkShape; label: string; short: string }[] = [
  { id: 'random', label: 'Ngẫu nhiên', short: 'Đa dạng' },
  { id: 'willow', label: 'Liễu rủ vàng', short: 'Liễu rủ' },
  { id: 'circle', label: 'Hình tròn', short: 'Tròn' },
  { id: 'heart', label: 'Trái tim', short: 'Tim' },
  { id: 'star', label: 'Ngôi sao', short: 'Sao' },
  { id: 'spiral', label: 'Vòng xoắn', short: 'Xoắn ốc' },
  { id: 'text', label: 'Hình chữ 2027', short: 'Chữ' },
];

export const FIREWORK_PALETTES: string[][] = [
  ['#ffd76a', '#ffaa2b', '#fff5cc', '#ff8c1a'], // Royal Gold
  ['#ff4d6d', '#ff85a1', '#ffe066', '#ff2a5f'], // Crimson & Gold
  ['#4cc9f0', '#4361ee', '#a5f3fc', '#ffd166'], // Sapphire Electric
  ['#c77dff', '#e0aaff', '#ff70a6', '#ffd6a5'], // Amethyst Aurora
  ['#34d399', '#6ee7b7', '#fde68a', '#38bdf8'], // Emerald Starlight
  ['#ff9f1c', '#ffbf69', '#ffffff', '#ff595e'], // Festival Flame
  ['#f472b6', '#c084fc', '#fde047', '#fff1f2'], // Rose Quartz
];
