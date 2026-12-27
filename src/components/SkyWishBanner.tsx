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
      className={`pointer-events-none fixed inset-x-0 z-20 flex justify-center px-3 sm:px-4 ${
        compact
          ? 'top-[calc(62px+env(safe-area-inset-top))] sm:top-24'
          : 'top-[calc(58px+env(safe-area-inset-top))] sm:top-[84px]'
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
            className="max-w-[92vw] rounded-2xl border border-amber-200/20 bg-slate-950/60 px-4 py-2 text-center shadow-[0_0_24px_rgba(251,191,36,0.14)] backdrop-blur-sm sm:max-w-2xl sm:rounded-full sm:bg-slate-950/40 sm:px-7 sm:py-2.5 sm:shadow-[0_0_40px_rgba(251,191,36,0.18)] md:backdrop-blur-md"
          >
            <p className="wish-sky-glow line-clamp-2 flex items-center justify-center gap-1.5 text-[11px] font-medium leading-snug text-amber-50 sm:gap-2 sm:text-sm sm:leading-relaxed md:text-[15px]">
              <Sparkles className="h-3 w-3 shrink-0 text-amber-300 sm:h-3.5 sm:w-3.5" />
              <span>“{wish.message}”</span>
              <Sparkles className="h-3 w-3 shrink-0 text-amber-300 sm:h-3.5 sm:w-3.5" />
            </p>
            <span
              className={`mt-0.5 block bg-gradient-to-r bg-clip-text text-[9px] font-semibold tracking-[0.2em] text-transparent uppercase sm:text-[10px] sm:tracking-[0.22em] ${ACCENT_RING[wish.accent]}`}
            >
              — {wish.author}
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
