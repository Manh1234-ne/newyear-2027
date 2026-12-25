import { AnimatePresence, motion } from 'framer-motion';
import { Download, Mail, Sparkles, X } from 'lucide-react';
import { downloadCardPng } from '../engine/cardRenderer';
import type { GreetingCardData } from '../types';
import { getCardTheme } from '../utils/cardShare';

interface ReceivedCardOverlayProps {
  card: GreetingCardData | null;
  onClose: () => void;
  onReplyWithCard: () => void;
}

export function ReceivedCardOverlay({
  card,
  onClose,
  onReplyWithCard,
}: ReceivedCardOverlayProps) {
  return (
    <AnimatePresence>
      {card && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Thiệp chúc mừng năm mới 2027 gửi đến bạn"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-md"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.78, rotateX: 16, y: 30 }}
            animate={{ opacity: 1, scale: 1, rotateX: 0, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ type: 'spring', stiffness: 120, damping: 16 }}
            onClick={(e) => e.stopPropagation()}
            style={{ background: getCardTheme(card.theme).bgCss }}
            className={`relative max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-3xl border p-6 text-center shadow-[0_28px_80px_rgba(0,0,0,0.75)] sm:p-10 ${getCardTheme(card.theme).borderCss}`}
          >
            <div className="pointer-events-none absolute inset-3 rounded-2xl border border-amber-200/25" />

            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng thiệp"
              className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-slate-950/45 text-slate-200 transition hover:border-amber-300/50 hover:text-amber-200"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="relative z-10 space-y-5">
              <div className="inline-flex items-center gap-2 rounded-full border border-amber-300/35 bg-slate-950/40 px-4 py-1.5 text-[11px] font-bold tracking-[0.24em] text-amber-200 uppercase">
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                <span>Bạn nhận được một tấm thiệp</span>
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              </div>

              <h2 className="font-display text-gold-shimmer glow-gold-text text-3xl font-black sm:text-5xl">
                HAPPY NEW YEAR 2027
              </h2>

              <p className={`text-sm font-semibold sm:text-base ${getCardTheme(card.theme).accentColor}`}>
                Thân gửi: {card.recipientName}
              </p>

              <p className="font-display mx-auto max-w-xl text-lg italic leading-relaxed text-amber-50 sm:text-2xl">
                “{card.message}”
              </p>

              <p className="text-sm font-bold tracking-[0.16em] text-amber-200 uppercase">
                — {card.senderName} —
              </p>

              <div className="flex flex-col items-stretch justify-center gap-2.5 pt-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
                <button
                  type="button"
                  onClick={onReplyWithCard}
                  className="btn-gold-glow inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-xs font-extrabold tracking-[0.12em] text-slate-950 uppercase sm:text-sm"
                >
                  <Mail className="h-4 w-4" />
                  <span>Gửi thiệp đáp lại</span>
                </button>

                <button
                  type="button"
                  onClick={() => downloadCardPng(card)}
                  className="glass-pill inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-xs font-semibold text-amber-100 transition hover:border-amber-300/50 sm:text-sm"
                >
                  <Download className="h-4 w-4 text-amber-300" />
                  <span>Lưu ảnh thiệp</span>
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
