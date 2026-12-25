import { AnimatePresence, motion } from 'framer-motion';
import type { CountdownState } from '../types';

interface CountdownClockProps {
  countdown: CountdownState;
}

interface TimeUnitProps {
  value: number;
  label: string;
  sublabel: string;
  highlight?: boolean;
}

function TimeUnit({ value, label, sublabel, highlight }: TimeUnitProps) {
  const formatted = String(value).padStart(2, '0');

  return (
    <div className="group relative flex w-full flex-col items-center">
      <div
        className={`glass-festival relative flex aspect-[4/4.3] w-full flex-col items-center justify-center overflow-hidden rounded-2xl transition-transform duration-300 group-hover:-translate-y-0.5 sm:aspect-auto sm:h-[104px] sm:w-[104px] sm:rounded-3xl md:h-[118px] md:w-[122px] ${
          highlight ? 'border-amber-300/45 shadow-[0_0_32px_rgba(251,191,36,0.22)]' : ''
        }`}
      >
        {/* Top metallic sheen */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/10 to-transparent" />
        {/* Center subtle horizon divider line like a luxury flip clock */}
        <div className="pointer-events-none absolute inset-x-2 top-1/2 h-px bg-gradient-to-r from-transparent via-amber-200/25 to-transparent" />

        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={formatted}
            initial={{ y: -14, opacity: 0, scale: 0.92 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 14, opacity: 0, scale: 0.92 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="tabular-nums-strict text-gold-shimmer glow-gold-text relative z-10 text-[clamp(1.65rem,7.8vw,2.5rem)] font-bold tracking-tight sm:text-5xl md:text-[54px]"
          >
            {formatted}
          </motion.span>
        </AnimatePresence>
      </div>

      <span className="mt-2 text-[9px] font-bold tracking-[0.2em] text-amber-200/95 sm:mt-2.5 sm:text-xs sm:tracking-[0.26em]">
        {label}
      </span>
      <span className="text-[9px] text-slate-400/90 sm:text-[11px]">{sublabel}</span>
    </div>
  );
}

export function CountdownClock({ countdown }: CountdownClockProps) {
  return (
    <div
      className="mx-auto grid w-full max-w-[360px] grid-cols-4 items-start gap-2 sm:flex sm:max-w-none sm:items-start sm:justify-center sm:gap-4 md:gap-6"
      role="timer"
      aria-live="polite"
      aria-label="Đồng hồ đếm ngược đến năm mới 2027"
    >
      <TimeUnit value={countdown.days} label="DAYS" sublabel="Ngày" />
      <span className="mt-5 hidden text-2xl font-light text-amber-300/60 sm:mt-8 sm:block sm:text-4xl">
        :
      </span>
      <TimeUnit value={countdown.hours} label="HOURS" sublabel="Giờ" />
      <span className="mt-5 hidden text-2xl font-light text-amber-300/60 sm:mt-8 sm:block sm:text-4xl">
        :
      </span>
      <TimeUnit value={countdown.minutes} label="MINUTES" sublabel="Phút" />
      <span className="mt-5 hidden text-2xl font-light text-amber-300/60 sm:mt-8 sm:block sm:text-4xl">
        :
      </span>
      <TimeUnit value={countdown.seconds} label="SECONDS" sublabel="Giây" highlight />
    </div>
  );
}
