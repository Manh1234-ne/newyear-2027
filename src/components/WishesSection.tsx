import { motion } from 'framer-motion';
import { Mail, Send, Sparkles, Star } from 'lucide-react';
import type { WishItem } from '../types';

interface WishesSectionProps {
  wishes: WishItem[];
  onSpotlightWish: (wish: WishItem) => void;
  onOpenWishModal: () => void;
  onOpenCardModal: () => void;
}

const CARD_ACCENT: Record<WishItem['accent'], { border: string; glow: string; badge: string }> = {
  gold: {
    border: 'hover:border-amber-300/50',
    glow: 'from-amber-400/20 via-yellow-300/10 to-transparent',
    badge: 'text-amber-300',
  },
  rose: {
    border: 'hover:border-rose-300/50',
    glow: 'from-rose-400/20 via-pink-300/10 to-transparent',
    badge: 'text-rose-300',
  },
  cyan: {
    border: 'hover:border-sky-300/50',
    glow: 'from-sky-400/20 via-cyan-300/10 to-transparent',
    badge: 'text-sky-300',
  },
  violet: {
    border: 'hover:border-fuchsia-300/50',
    glow: 'from-fuchsia-400/20 via-purple-300/10 to-transparent',
    badge: 'text-fuchsia-300',
  },
};

export function WishesSection({
  wishes,
  onSpotlightWish,
  onOpenWishModal,
  onOpenCardModal,
}: WishesSectionProps) {
  return (
    <section
      id="wishes"
      className="relative z-10 mx-auto max-w-6xl px-4 pb-28 pt-12 sm:px-6 sm:pb-32 sm:pt-20"
    >
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.65 }}
        className="mb-10 text-center"
      >
        <span className="inline-flex items-center gap-2 rounded-full border border-amber-300/25 bg-slate-950/45 px-4 py-1.5 text-[11px] font-semibold tracking-[0.26em] text-amber-200 uppercase backdrop-blur-md">
          <Star className="h-3.5 w-3.5 text-amber-300" />
          Thông điệp bầu trời đêm
        </span>
        <h2 className="font-display text-gold-shimmer glow-gold-text mt-4 text-3xl font-extrabold sm:text-5xl">
          Lời Chúc Năm Mới 2027
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-200/85 sm:text-base">
          Chạm vào bất kỳ lời chúc nào để thắp sáng nó lên bầu trời đêm cùng một chùm pháo hoa rực
          rỡ, hoặc gửi gắm tâm tư của riêng bạn.
        </p>
      </motion.div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:gap-5">
        {wishes.map((wish, idx) => {
          const style = CARD_ACCENT[wish.accent];
          return (
            <motion.button
              key={wish.id}
              type="button"
              initial={{ opacity: 0, y: 22 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.5, delay: Math.min(idx * 0.08, 0.32) }}
              whileHover={{ y: -4 }}
              whileTap={{ scale: 0.99 }}
              onClick={() => onSpotlightWish(wish)}
              className={`glass-festival group relative overflow-hidden rounded-3xl p-6 text-left transition ${style.border}`}
            >
              <div
                className={`pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-gradient-to-br opacity-50 blur-2xl transition-opacity duration-300 group-hover:opacity-90 ${style.glow}`}
              />
              <div className="relative z-10 flex h-full flex-col justify-between gap-4">
                <p className="font-display text-lg font-medium leading-relaxed text-amber-50 sm:text-xl">
                  “{wish.message}”
                </p>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Sparkles className={`h-4 w-4 ${style.badge}`} />
                    <span className={`text-xs font-semibold tracking-[0.16em] uppercase ${style.badge}`}>
                      {wish.author}
                    </span>
                    {wish.isUser && (
                      <span className="rounded-full border border-amber-300/35 bg-amber-300/10 px-2 py-0.5 text-[10px] font-semibold text-amber-200">
                        Của bạn
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-slate-300/70 opacity-0 transition-opacity group-hover:opacity-100">
                    Chiếu lên trời →
                  </span>
                </div>
              </div>
            </motion.button>
          );
        })}
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5, delay: 0.15 }}
        className="mt-10 flex flex-wrap items-center justify-center gap-3.5"
      >
        <button
          type="button"
          onClick={onOpenWishModal}
          className="btn-gold-glow inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-xs font-extrabold tracking-[0.16em] text-slate-950 uppercase sm:text-sm"
        >
          <Send className="h-4 w-4" />
          <span>Gửi lời chúc của bạn</span>
        </button>

        <button
          type="button"
          onClick={onOpenCardModal}
          className="glass-pill inline-flex items-center gap-2 rounded-full border-amber-300/40 px-7 py-3.5 text-xs font-bold tracking-[0.14em] text-amber-100 uppercase transition hover:border-amber-300/75 hover:text-amber-200 sm:text-sm"
        >
          <Mail className="h-4 w-4 text-amber-300" />
          <span>Gửi thiệp qua email</span>
        </button>
      </motion.div>
    </section>
  );
}
