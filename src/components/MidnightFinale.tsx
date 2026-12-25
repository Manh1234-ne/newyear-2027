import { AnimatePresence, motion } from 'framer-motion';
import { Flame, PartyPopper, RotateCcw, Sparkles } from 'lucide-react';

interface MidnightFinaleProps {
  active: boolean;
  isRealMidnight: boolean;
  onReplayBarrage: () => void;
  onExit: () => void;
}

export function MidnightFinale({
  active,
  isRealMidnight,
  onReplayBarrage,
  onExit,
}: MidnightFinaleProps) {
  return (
    <AnimatePresence>
      {active && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6 }}
          className="pointer-events-none fixed inset-0 z-30 flex flex-col items-center justify-center overflow-hidden px-4 text-center"
        >
          {/* Rotating radiant golden light rays */}
          <div className="midnight-rays pointer-events-none absolute left-1/2 top-1/2 h-[140vmax] w-[140vmax] -translate-x-1/2 -translate-y-1/2 opacity-60 [mask-image:radial-gradient(circle,white_12%,transparent_62%)]" />

          {/* Soft golden flash aura */}
          <motion.div
            initial={{ opacity: 0.85, scale: 0.6 }}
            animate={{ opacity: 0, scale: 2.2 }}
            transition={{ duration: 1.6, ease: 'easeOut' }}
            className="pointer-events-none absolute h-96 w-96 rounded-full bg-amber-300/60 blur-3xl"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.72, y: 26 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: -20 }}
            transition={{ type: 'spring', stiffness: 120, damping: 14, delay: 0.12 }}
            className="relative z-10 max-w-4xl"
          >
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-amber-200/45 bg-slate-950/45 px-5 py-2 text-xs font-bold tracking-[0.28em] text-amber-200 uppercase backdrop-blur-md">
              <PartyPopper className="h-4 w-4 text-amber-300" />
              <span>{isRealMidnight ? 'Khoảnh khắc giao thừa thiêng liêng' : 'Trình diễn đêm giao thừa'}</span>
              <Sparkles className="h-4 w-4 text-amber-300" />
            </div>

            <h1 className="font-display text-gold-shimmer glow-gold-text text-5xl font-black leading-[1.05] tracking-tight sm:text-7xl md:text-8xl">
              HAPPY NEW YEAR
              <span className="mt-2 block text-6xl tracking-[0.06em] sm:text-8xl md:text-[108px]">
                2027
              </span>
            </h1>

            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.55, duration: 0.7 }}
              className="mx-auto mt-5 max-w-2xl text-base font-medium leading-relaxed text-amber-50/95 drop-shadow-[0_2px_18px_rgba(0,0,0,0.85)] sm:text-xl"
            >
              Chúc mừng năm mới! Chúc bạn và những người thương yêu một năm 2027 rực rỡ, bình an,
              vạn sự như ý và tràn đầy những khởi đầu diệu kỳ.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.85, duration: 0.5 }}
              className="pointer-events-auto mt-8 flex flex-wrap items-center justify-center gap-3"
            >
              <button
                type="button"
                onClick={onReplayBarrage}
                className="btn-gold-glow inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-xs font-extrabold tracking-[0.14em] text-slate-950 uppercase sm:text-sm"
              >
                <Flame className="h-4 w-4" />
                <span>Bùng nổ thêm pháo hoa</span>
              </button>

              <button
                type="button"
                onClick={onExit}
                className="glass-pill inline-flex items-center gap-2 rounded-full px-5 py-3 text-xs font-semibold text-amber-100 transition hover:border-amber-300/50 sm:text-sm"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Quay lại đêm hội</span>
              </button>
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
