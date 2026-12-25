import { AnimatePresence, motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import type { WishItem } from '../types';

interface SkyWishBannerProps {
  wish: WishItem | null;
  compact?: boolean;
}

const ACCENT_RING: Record<WishItem['accent'], string> = {
  gold: 'from-amber-200 via-yellow-300 to-amber-400',
  rose: 'from-rose-200 via-pink-300 to-amber-200',
  cyan: 'from-cyan-200 via-sky-300 to-indigo-200',
  violet: 'from-fuchsia-200 via-purple-300 to-amber-200',
};

export function SkyWishBanner({ wish, compact }: SkyWishBannerProps) {
  return (
    <div
      className={`pointer-events-none fixed inset-x-0 z-20 flex justify-center px-4 ${
        compact ? 'top-20 sm:top-24' : 'top-[72px] sm:top-[84px]'
      }`}
    >
      <AnimatePresence mode="wait">
        {wish && (
          <motion.div
            key={`${wish.id}-${wish.createdAt}`}
            initial={{ opacity: 0, y: 18, scale: 0.94, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -16, scale: 0.97, filter: 'blur(4px)' }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-2xl rounded-full border border-amber-200/20 bg-slate-950/35 px-5 py-2.5 text-center shadow-[0_0_40px_rgba(251,191,36,0.18)] backdrop-blur-md sm:px-7"
          >
            <p className="wish-sky-glow flex items-center justify-center gap-2 text-xs font-medium leading-relaxed text-amber-50 sm:text-sm md:text-[15px]">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-300" />
              <span>“{wish.message}”</span>
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-300" />
            </p>
            <span
              className={`mt-0.5 block bg-gradient-to-r bg-clip-text text-[10px] font-semibold tracking-[0.22em] text-transparent uppercase ${ACCENT_RING[wish.accent]}`}
            >
              — {wish.author}
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
