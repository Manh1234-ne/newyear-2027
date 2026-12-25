import { useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Send, Sparkles, X } from 'lucide-react';
import type { WishItem } from '../types';

interface WishModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (author: string, message: string, accent: WishItem['accent']) => void;
}

const ACCENT_CHOICES: { id: WishItem['accent']; label: string; dot: string }[] = [
  { id: 'gold', label: 'Vàng kim', dot: 'bg-amber-300 shadow-[0_0_12px_rgba(252,211,77,0.8)]' },
  { id: 'rose', label: 'Hồng ngọc', dot: 'bg-rose-400 shadow-[0_0_12px_rgba(251,113,133,0.8)]' },
  { id: 'cyan', label: 'Xanh sao', dot: 'bg-sky-300 shadow-[0_0_12px_rgba(125,211,252,0.8)]' },
  { id: 'violet', label: 'Tím huyền', dot: 'bg-fuchsia-400 shadow-[0_0_12px_rgba(232,121,249,0.8)]' },
];

export function WishModal({ open, onClose, onSubmit }: WishModalProps) {
  const [author, setAuthor] = useState('');
  const [message, setMessage] = useState('');
  const [accent, setAccent] = useState<WishItem['accent']>('gold');
  const [error, setError] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanMessage = message.trim();
    const cleanAuthor = author.trim() || 'Người gửi ẩn danh';
    if (cleanMessage.length < 4) {
      setError('Vui lòng nhập lời chúc ý nghĩa hơn một chút nhé (tối thiểu 4 ký tự).');
      return;
    }
    setError('');
    onSubmit(cleanAuthor, cleanMessage, accent);
    setAuthor('');
    setMessage('');
    setAccent('gold');
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="wish-modal-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/75 p-0 backdrop-blur-md sm:items-center sm:p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="glass-festival relative max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:rounded-3xl sm:p-8"
          >
            {/* Top radiant border glow */}
            <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-amber-300/80 to-transparent" />

            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng hộp thoại gửi lời chúc"
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/5 text-slate-300 transition hover:border-amber-300/40 hover:text-amber-200"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-300 via-amber-500 to-rose-500 text-slate-950 shadow-[0_0_24px_rgba(251,191,36,0.5)]">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <h2 id="wish-modal-title" className="font-display text-2xl font-bold text-amber-100">
                  Gửi Lời Chúc 2027
                </h2>
                <p className="text-xs text-slate-300/85">
                  Lời chúc của bạn sẽ bay lên rực sáng cùng pháo hoa trên bầu trời đêm.
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="wish-author"
                  className="mb-1.5 block text-xs font-semibold tracking-wider text-amber-200/90 uppercase"
                >
                  Tên của bạn
                </label>
                <input
                  id="wish-author"
                  type="text"
                  maxLength={40}
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  placeholder="Ví dụ: Minh Anh, Gia đình bạn..."
                  className="w-full rounded-xl border border-amber-200/20 bg-slate-950/60 px-4 py-2.5 text-base text-slate-50 placeholder-slate-400/70 outline-none transition focus:border-amber-300/60 focus:ring-2 focus:ring-amber-300/20 sm:text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="wish-message"
                  className="mb-1.5 block text-xs font-semibold tracking-wider text-amber-200/90 uppercase"
                >
                  Lời chúc năm mới
                </label>
                <textarea
                  id="wish-message"
                  rows={3}
                  maxLength={180}
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="Chúc mọi người năm mới 2027 bình an, mạnh khỏe và tràn ngập hạnh phúc..."
                  className="w-full resize-none rounded-xl border border-amber-200/20 bg-slate-950/60 px-4 py-3 text-base leading-relaxed text-slate-50 placeholder-slate-400/70 outline-none transition focus:border-amber-300/60 focus:ring-2 focus:ring-amber-300/20 sm:text-sm"
                />
                <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400">
                  <span>{error ? <span className="text-rose-300">{error}</span> : ' '}</span>
                  <span>{message.length}/180</span>
                </div>
              </div>

              <div>
                <span className="mb-2 block text-xs font-semibold tracking-wider text-amber-200/90 uppercase">
                  Ánh sáng lời chúc
                </span>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {ACCENT_CHOICES.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setAccent(item.id)}
                      className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition ${
                        accent === item.id
                          ? 'border-amber-300/70 bg-amber-300/15 text-amber-100'
                          : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      <span className={`h-2.5 w-2.5 rounded-full ${item.dot}`} />
                      <span>{item.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="btn-gold-glow mt-2 flex w-full items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-extrabold tracking-[0.12em] text-slate-950 uppercase"
              >
                <Send className="h-4 w-4" />
                <span>Thả lời chúc lên bầu trời</span>
              </button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
