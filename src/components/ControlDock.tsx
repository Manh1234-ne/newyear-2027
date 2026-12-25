import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronUp, Eye, EyeOff, Flame, Heart, Mail, Send, Sparkles } from 'lucide-react';
import { SHAPE_OPTIONS } from '../data/wishes';
import type { FireworkShape } from '../types';

interface ControlDockProps {
  selectedShape: FireworkShape;
  skyOnlyMode: boolean;
  onSelectShape: (shape: FireworkShape) => void;
  onFire: () => void;
  onOpenWishModal: () => void;
  onOpenCardModal: () => void;
  onToggleSkyOnly: () => void;
}

export function ControlDock({
  selectedShape,
  skyOnlyMode,
  onSelectShape,
  onFire,
  onOpenWishModal,
  onOpenCardModal,
  onToggleSkyOnly,
}: ControlDockProps) {
  const [shapeMenuOpen, setShapeMenuOpen] = useState(false);
  const currentOption =
    SHAPE_OPTIONS.find((item) => item.id === selectedShape) ?? SHAPE_OPTIONS[0];

  return (
    <div
      data-ui-interactive
      className="fixed inset-x-0 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 flex flex-col items-center px-2.5 sm:bottom-5 sm:px-3"
    >
      <AnimatePresence>
        {shapeMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            className="glass-festival mb-2.5 flex max-w-[94vw] flex-wrap items-center justify-center gap-1.5 rounded-2xl p-2 sm:max-w-md"
          >
            {SHAPE_OPTIONS.map((opt) => {
              const active = opt.id === selectedShape;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    onSelectShape(opt.id);
                    setShapeMenuOpen(false);
                  }}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                    active
                      ? 'bg-gradient-to-r from-amber-300 to-amber-500 text-slate-950 shadow-[0_0_16px_rgba(251,191,36,0.45)]'
                      : 'border border-white/10 bg-white/5 text-slate-200 hover:border-amber-300/40 hover:text-amber-100'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="glass-festival flex max-w-[calc(100vw-1rem)] flex-nowrap items-center justify-center gap-1.5 rounded-full px-2 py-1.5 sm:gap-2.5 sm:px-3.5 sm:py-2">
        {/* Shape selector pill */}
        <button
          type="button"
          onClick={() => setShapeMenuOpen((prev) => !prev)}
          className="flex h-9 shrink-0 items-center gap-1 rounded-full border border-white/12 bg-white/5 px-2.5 text-[11px] font-medium text-amber-100/95 transition hover:border-amber-300/40 hover:bg-white/10 sm:h-auto sm:gap-1.5 sm:px-3 sm:py-2 sm:text-xs"
          title="Chọn kiểu pháo hoa"
        >
          {selectedShape === 'heart' ? (
            <Heart className="h-3.5 w-3.5 text-rose-400" />
          ) : (
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
          )}
          <span className="hidden sm:inline">{currentOption.label}</span>
          <ChevronUp
            className={`h-3.5 w-3.5 text-amber-200/75 transition-transform ${
              shapeMenuOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        {/* Primary Fire Button */}
        <button
          type="button"
          onClick={onFire}
          className="btn-gold-glow flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-4 text-[11px] font-extrabold tracking-[0.09em] text-slate-950 uppercase sm:h-auto sm:gap-2 sm:px-6 sm:py-2.5 sm:text-[13px] sm:tracking-[0.12em]"
        >
          <Flame className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          <span>BẮN PHÁO HOA</span>
        </button>

        {/* Open Wish Modal */}
        <button
          type="button"
          onClick={onOpenWishModal}
          title="Gửi lời chúc"
          aria-label="Gửi lời chúc"
          className="flex h-9 w-9 shrink-0 items-center justify-center gap-1.5 rounded-full border border-amber-300/35 bg-gradient-to-r from-violet-600/45 to-fuchsia-600/35 text-[11px] font-semibold text-amber-100 transition hover:border-amber-300/70 hover:brightness-110 sm:h-auto sm:w-auto sm:px-4 sm:py-2 sm:text-xs"
        >
          <Send className="h-3.5 w-3.5 text-amber-200" />
          <span className="hidden sm:inline">GỬI LỜI CHÚC</span>
        </button>

        {/* Open Email Greeting Card Modal */}
        <button
          type="button"
          onClick={onOpenCardModal}
          title="Gửi thiệp chúc mừng qua email"
          aria-label="Gửi thiệp chúc mừng qua email"
          className="flex h-9 w-9 shrink-0 items-center justify-center gap-1.5 rounded-full border border-amber-300/35 bg-white/8 text-[11px] font-semibold text-amber-100 transition hover:border-amber-300/70 hover:bg-white/12 sm:h-auto sm:w-auto sm:px-3.5 sm:py-2 sm:text-xs"
        >
          <Mail className="h-3.5 w-3.5 text-amber-300" />
          <span className="hidden md:inline">THIỆP EMAIL</span>
        </button>

        {/* Sky-only cinematic toggle */}
        <button
          type="button"
          onClick={onToggleSkyOnly}
          title={skyOnlyMode ? 'Hiện lại bảng điều khiển' : 'Ngắm trọn bầu trời pháo hoa'}
          aria-label={skyOnlyMode ? 'Hiện lại bảng điều khiển' : 'Ngắm trọn bầu trời pháo hoa'}
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition ${
            skyOnlyMode
              ? 'border-amber-300/60 bg-amber-400/20 text-amber-200'
              : 'border-white/12 bg-white/5 text-slate-200 hover:border-amber-300/40 hover:text-amber-100'
          }`}
        >
          {skyOnlyMode ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
}
