import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  Mail,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { DEFAULT_WISHES } from '../data/wishes';
import { downloadCardPng, renderCardToDataUrlAsync } from '../engine/cardRenderer';
import type { CardThemeId, GreetingCardData } from '../types';
import {
  buildCardShareUrl,
  buildGmailComposeUrl,
  buildMailtoUrl,
  CARD_THEMES,
  getCardTheme,
} from '../utils/cardShare';

interface GreetingCardModalProps {
  open: boolean;
  sentCards: GreetingCardData[];
  onClose: () => void;
  onCardSaved: (card: GreetingCardData) => void;
  onDeleteCard: (id: string) => void;
  onNotify: (msg: string) => void;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EMAIL_API_BASE = (import.meta.env.VITE_EMAIL_API_URL || '').replace(/\/+$/, '');

export function GreetingCardModal({
  open,
  sentCards,
  onClose,
  onCardSaved,
  onDeleteCard,
  onNotify,
}: GreetingCardModalProps) {
  const [tab, setTab] = useState<'compose' | 'history'>('compose');
  const [recipientName, setRecipientName] = useState('');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [senderName, setSenderName] = useState('');
  const [message, setMessage] = useState(DEFAULT_WISHES[0].message);
  const [themeId, setThemeId] = useState<CardThemeId>('imperial-gold');
  const [error, setError] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [sendingSmtp, setSendingSmtp] = useState(false);
  const [smtpNotice, setSmtpNotice] = useState('');

  useEffect(() => {
    if (!open) {
      setError('');
      setCopiedLink(false);
      setSmtpNotice('');
      setSendingSmtp(false);
    }
  }, [open]);

  const previewCard: GreetingCardData = useMemo(
    () => ({
      id: `card-${Date.now()}`,
      recipientName: recipientName.trim() || 'Bạn thân mến',
      recipientEmail: recipientEmail.trim(),
      senderName: senderName.trim() || 'Người bạn',
      message: message.trim() || DEFAULT_WISHES[0].message,
      theme: themeId,
      createdAt: Date.now(),
    }),
    [recipientName, recipientEmail, senderName, message, themeId]
  );

  const activeTheme = getCardTheme(themeId);

  const validateForEmail = (): boolean => {
    const email = recipientEmail.trim();
    if (!EMAIL_RE.test(email)) {
      setError('Vui lòng nhập địa chỉ email người nhận hợp lệ (ví dụ: ten@gmail.com).');
      return false;
    }
    if (message.trim().length < 4) {
      setError('Vui lòng nhập lời chúc trên thiệp (tối thiểu 4 ký tự).');
      return false;
    }
    setError('');
    return true;
  };

  const persistCard = (): GreetingCardData => {
    const saved: GreetingCardData = {
      ...previewCard,
      id: `card-${Date.now()}`,
      createdAt: Date.now(),
    };
    onCardSaved(saved);
    return saved;
  };

  const handleSendDirectSmtp = async () => {
    if (!validateForEmail()) return;
    setSendingSmtp(true);
    setSmtpNotice('');
    setError('');

    const saved = persistCard();
    const shareUrl = buildCardShareUrl(saved);
    const imageDataUrl = await renderCardToDataUrlAsync(saved);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 16000);

    try {
      const resp = await fetch(`${EMAIL_API_BASE}/api/send-card`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          recipientName: saved.recipientName,
          recipientEmail: saved.recipientEmail,
          senderName: saved.senderName,
          message: saved.message,
          theme: saved.theme,
          shareUrl,
          imageDataUrl,
        }),
      });
      const data = (await resp.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!resp.ok || !data.ok) {
        throw new Error(data.error || `Lỗi máy chủ (${resp.status}).`);
      }
      setSmtpNotice(`Đã gửi thiệp trực tiếp tới ${saved.recipientEmail} thành công!`);
      onNotify(`Đã gửi thiệp năm mới 2027 tới ${saved.recipientEmail}!`);
    } catch (err) {
      const isTimeout = err instanceof DOMException && err.name === 'AbortError';
      const rawMsg = err instanceof Error ? err.message : '';
      const isStaticHost =
        window.location.hostname.endsWith('github.io') && !EMAIL_API_BASE;
      setError(
        isTimeout
          ? 'Máy chủ gửi email phản hồi quá lâu (cổng SMTP có thể bị nhà mạng/Railway chặn). Vui lòng dùng nút "Gửi qua Gmail" bên dưới!'
          : isStaticHost
            ? 'GitHub Pages chỉ chạy web tĩnh nên chưa có server gửi mail. Hãy dùng nút "Gửi qua Gmail" bên dưới!'
            : rawMsg || 'Không kết nối được server gửi email. Hãy thử lại hoặc dùng nút "Gửi qua Gmail".'
      );
    } finally {
      window.clearTimeout(timeoutId);
      setSendingSmtp(false);
    }
  };

  const handleSendGmail = () => {
    if (!validateForEmail()) return;
    const saved = persistCard();
    const shareUrl = buildCardShareUrl(saved);
    window.open(buildGmailComposeUrl(saved, shareUrl), '_blank', 'noopener,noreferrer');
    onNotify('Đã mở Gmail với nội dung & link thiệp 2027 sẵn sàng!');
  };

  const handleSendMailto = () => {
    if (!validateForEmail()) return;
    const saved = persistCard();
    const shareUrl = buildCardShareUrl(saved);
    window.location.href = buildMailtoUrl(saved, shareUrl);
    onNotify('Đang mở ứng dụng Email mặc định với thiệp chúc mừng 2027...');
  };

  const handleDownloadPng = () => {
    downloadCardPng(previewCard);
    onNotify('Đã tải ảnh thiệp PNG (1200×675) để đính kèm vào email!');
  };

  const handleCopyShareLink = async () => {
    const shareUrl = buildCardShareUrl(previewCard);
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2200);
      onNotify('Đã sao chép đường dẫn mở thiệp động!');
    } catch {
      onNotify('Không thể sao chép tự động, vui lòng thử lại.');
    }
  };

  const handleReuseHistory = (card: GreetingCardData) => {
    setRecipientName(card.recipientName);
    setRecipientEmail(card.recipientEmail);
    setSenderName(card.senderName);
    setMessage(card.message);
    setThemeId(card.theme);
    setTab('compose');
    setError('');
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="email-card-modal-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/82 p-0 backdrop-blur-md sm:items-center sm:overflow-y-auto sm:p-5"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.93, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="glass-festival relative my-auto max-h-[92dvh] w-full max-w-5xl overflow-y-auto rounded-t-3xl p-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:rounded-3xl sm:p-6 md:p-7"
          >
            {/* Top metallic accent line */}
            <div className="pointer-events-none absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-amber-300/80 to-transparent" />

            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng hộp thoại gửi thiệp qua email"
              className="absolute right-3.5 top-3.5 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-white/12 bg-slate-950/50 text-slate-300 transition hover:border-amber-300/45 hover:text-amber-200 sm:right-5 sm:top-5"
            >
              <X className="h-4 w-4" />
            </button>

            {/* Header + Tabs */}
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 pr-10">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-300 via-amber-500 to-rose-500 text-slate-950 shadow-[0_0_24px_rgba(251,191,36,0.45)]">
                  <Mail className="h-5 w-5" />
                </div>
                <div>
                  <h2
                    id="email-card-modal-title"
                    className="font-display text-xl font-bold text-amber-100 sm:text-2xl"
                  >
                    Gửi Thiệp Năm Mới 2027 Qua Email
                  </h2>
                  <p className="text-xs text-slate-300/85">
                    Thiết kế thiệp đẹp mắt, gửi qua Gmail/Email kèm link mở thiệp pháo hoa động & tải ảnh PNG.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 rounded-full border border-white/10 bg-slate-950/50 p-1">
                <button
                  type="button"
                  onClick={() => setTab('compose')}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    tab === 'compose'
                      ? 'bg-amber-300 text-slate-950 shadow'
                      : 'text-slate-300 hover:text-amber-100'
                  }`}
                >
                  Soạn thiệp
                </button>
                <button
                  type="button"
                  onClick={() => setTab('history')}
                  className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    tab === 'history'
                      ? 'bg-amber-300 text-slate-950 shadow'
                      : 'text-slate-300 hover:text-amber-100'
                  }`}
                >
                  <Clock className="h-3.5 w-3.5" />
                  <span>Đã gửi ({sentCards.length})</span>
                </button>
              </div>
            </div>

            {tab === 'history' ? (
              <div className="max-h-[60vh] space-y-3 overflow-y-auto pr-1">
                {sentCards.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-amber-200/20 bg-slate-950/35 px-6 py-12 text-center">
                    <Mail className="mb-3 h-8 w-8 text-amber-300/60" />
                    <p className="text-sm font-medium text-slate-200">
                      Bạn chưa gửi tấm thiệp nào.
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      Hãy chuyển sang tab “Soạn thiệp” để tạo tấm thiệp năm mới đầu tiên nhé!
                    </p>
                  </div>
                ) : (
                  sentCards.map((item) => {
                    const th = getCardTheme(item.theme);
                    return (
                      <div
                        key={item.id}
                        className="flex flex-col justify-between gap-3 rounded-2xl border border-white/10 bg-slate-950/50 p-4 sm:flex-row sm:items-center"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={`h-2.5 w-2.5 rounded-full ${th.dotClass}`} />
                            <span className="truncate text-sm font-semibold text-amber-100">
                              Gửi tới: {item.recipientName}
                            </span>
                            {item.recipientEmail && (
                              <span className="truncate rounded-full bg-white/5 px-2.5 py-0.5 text-[11px] text-slate-300">
                                {item.recipientEmail}
                              </span>
                            )}
                          </div>
                          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-300">
                            “{item.message}”
                          </p>
                          <p className="mt-1 text-[10px] text-slate-400">
                            Từ: {item.senderName} •{' '}
                            {new Date(item.createdAt).toLocaleString('vi-VN')}
                          </p>
                        </div>

                        <div className="flex shrink-0 flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleReuseHistory(item)}
                            className="rounded-full border border-amber-300/35 bg-amber-300/10 px-3 py-1.5 text-xs font-medium text-amber-200 transition hover:bg-amber-300/20"
                          >
                            Dùng lại
                          </button>
                          <button
                            type="button"
                            onClick={() => downloadCardPng(item)}
                            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/12 bg-white/5 text-slate-200 transition hover:border-amber-300/40 hover:text-amber-200"
                            title="Tải ảnh PNG"
                          >
                            <Download className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteCard(item.id)}
                            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/12 bg-white/5 text-slate-400 transition hover:border-rose-400/50 hover:text-rose-300"
                            title="Xóa khỏi lịch sử"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                {/* Live Card Preview */}
                <div className="flex flex-col gap-3 lg:col-span-6">
                  <div
                    style={{ background: activeTheme.bgCss }}
                    className={`relative aspect-[16/9] w-full overflow-hidden rounded-2xl border p-5 shadow-[0_20px_50px_rgba(0,0,0,0.55)] transition-all duration-300 sm:p-7 ${activeTheme.borderCss}`}
                  >
                    {/* Inner foil frame */}
                    <div className="pointer-events-none absolute inset-2.5 rounded-xl border border-amber-200/25" />

                    {/* Decorative glowing sparks */}
                    <div className="pointer-events-none absolute -left-8 -top-8 h-32 w-32 rounded-full bg-amber-300/25 blur-2xl" />
                    <div className="pointer-events-none absolute -bottom-10 -right-8 h-36 w-36 rounded-full bg-fuchsia-400/25 blur-2xl" />
                    <Sparkles className="pointer-events-none absolute left-5 top-5 h-5 w-5 text-amber-200/75" />
                    <Sparkles className="pointer-events-none absolute right-5 top-5 h-4 w-4 text-amber-200/75" />

                    <div className="relative z-10 flex h-full flex-col items-center justify-between text-center">
                      <div>
                        <span
                          className={`text-[9px] font-bold tracking-[0.26em] uppercase sm:text-[10px] ${activeTheme.accentColor}`}
                        >
                          Thiệp Chúc Mừng Năm Mới
                        </span>
                        <h3
                          className={`font-display mt-1 text-xl font-black tracking-wide sm:text-3xl ${activeTheme.titleColor}`}
                        >
                          HAPPY NEW YEAR 2027
                        </h3>
                      </div>

                      <div className="my-auto max-w-md space-y-2 py-2">
                        <p className={`text-xs font-semibold sm:text-sm ${activeTheme.accentColor}`}>
                          Thân gửi: {previewCard.recipientName}
                        </p>
                        <p className="font-display line-clamp-3 text-sm italic leading-relaxed text-amber-50 sm:text-lg">
                          “{previewCard.message}”
                        </p>
                      </div>

                      <div className="space-y-0.5">
                        <p className="text-[11px] font-semibold tracking-wider text-amber-200/95 sm:text-xs">
                          — {previewCard.senderName} —
                        </p>
                        <p className="text-[9px] tracking-[0.14em] text-slate-300/65 uppercase">
                          Đêm Hội Pháo Hoa 2027
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Theme picker */}
                  <div>
                    <span className="mb-2 block text-[11px] font-semibold tracking-[0.18em] text-amber-200/85 uppercase">
                      Chọn mẫu thiệp
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      {CARD_THEMES.map((th) => {
                        const selected = th.id === themeId;
                        return (
                          <button
                            key={th.id}
                            type="button"
                            onClick={() => setThemeId(th.id)}
                            className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition ${
                              selected
                                ? 'border-amber-300/70 bg-amber-300/12 text-amber-100'
                                : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/25'
                            }`}
                          >
                            <span className={`h-3.5 w-3.5 shrink-0 rounded-full ${th.dotClass}`} />
                            <span className="min-w-0 leading-tight">
                              <span className="block truncate text-xs font-semibold">{th.name}</span>
                              <span className="block truncate text-[10px] text-slate-400">
                                {th.subtitle}
                              </span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Form & Send Actions */}
                <div className="flex flex-col justify-between gap-3.5 lg:col-span-6">
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="card-recipient-name"
                          className="mb-1 block text-[11px] font-semibold tracking-wider text-amber-200/90 uppercase"
                        >
                          Tên người nhận
                        </label>
                        <input
                          id="card-recipient-name"
                          type="text"
                          maxLength={50}
                          value={recipientName}
                          onChange={(e) => setRecipientName(e.target.value)}
                          placeholder="Ví dụ: Gia đình, Minh Thư..."
                          className="w-full rounded-xl border border-amber-200/20 bg-slate-950/60 px-3.5 py-2.5 text-base text-slate-50 placeholder-slate-400/70 outline-none transition focus:border-amber-300/60 focus:ring-2 focus:ring-amber-300/20 sm:py-2 sm:text-sm"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="card-sender-name"
                          className="mb-1 block text-[11px] font-semibold tracking-wider text-amber-200/90 uppercase"
                        >
                          Tên của bạn
                        </label>
                        <input
                          id="card-sender-name"
                          type="text"
                          maxLength={50}
                          value={senderName}
                          onChange={(e) => setSenderName(e.target.value)}
                          placeholder="Ví dụ: Anh Khoa..."
                          className="w-full rounded-xl border border-amber-200/20 bg-slate-950/60 px-3.5 py-2.5 text-base text-slate-50 placeholder-slate-400/70 outline-none transition focus:border-amber-300/60 focus:ring-2 focus:ring-amber-300/20 sm:py-2 sm:text-sm"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="card-recipient-email"
                        className="mb-1 block text-[11px] font-semibold tracking-wider text-amber-200/90 uppercase"
                      >
                        Email người nhận *
                      </label>
                      <input
                        id="card-recipient-email"
                        type="email"
                        value={recipientEmail}
                        onChange={(e) => {
                          setRecipientEmail(e.target.value);
                          if (error) setError('');
                        }}
                        placeholder="nguoinhan@gmail.com"
                        className="w-full rounded-xl border border-amber-200/20 bg-slate-950/60 px-3.5 py-2.5 text-base text-slate-50 placeholder-slate-400/70 outline-none transition focus:border-amber-300/60 focus:ring-2 focus:ring-amber-300/20 sm:py-2 sm:text-sm"
                      />
                    </div>

                    <div>
                      <div className="mb-1 flex items-center justify-between">
                        <label
                          htmlFor="card-message"
                          className="text-[11px] font-semibold tracking-wider text-amber-200/90 uppercase"
                        >
                          Lời chúc trên thiệp
                        </label>
                        <span className="text-[10px] text-slate-400">{message.length}/240</span>
                      </div>
                      <textarea
                        id="card-message"
                        rows={3}
                        maxLength={240}
                        value={message}
                        onChange={(e) => {
                          setMessage(e.target.value);
                          if (error) setError('');
                        }}
                        className="w-full resize-none rounded-xl border border-amber-200/20 bg-slate-950/60 px-3.5 py-2.5 text-base leading-relaxed text-slate-50 placeholder-slate-400/70 outline-none transition focus:border-amber-300/60 focus:ring-2 focus:ring-amber-300/20 sm:text-sm"
                      />

                      {/* Quick-fill wish chips */}
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {DEFAULT_WISHES.map((w, idx) => (
                          <button
                            key={w.id}
                            type="button"
                            onClick={() => setMessage(w.message)}
                            className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] text-slate-200 transition hover:border-amber-300/45 hover:text-amber-100"
                          >
                            Gợi ý {idx + 1}
                          </button>
                        ))}
                      </div>
                    </div>

                    {error && (
                      <p className="rounded-xl border border-rose-400/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                        {error}
                      </p>
                    )}
                    {smtpNotice && (
                      <p className="rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">
                        {smtpNotice}
                      </p>
                    )}
                  </div>

                  {/* Real working SMTP + Gmail + Mailto + PNG + Share Link actions */}
                  <div className="space-y-2 pt-1">
                    <button
                      type="button"
                      disabled={sendingSmtp}
                      onClick={handleSendDirectSmtp}
                      className="btn-gold-glow flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-xs font-extrabold tracking-[0.12em] text-slate-950 uppercase disabled:cursor-not-allowed disabled:opacity-75"
                    >
                      {sendingSmtp ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Mail className="h-4 w-4" />
                      )}
                      <span>
                        {sendingSmtp ? 'Đang gửi email...' : 'Gửi Email trực tiếp'}
                      </span>
                    </button>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={handleSendGmail}
                        className="flex items-center justify-center gap-2 rounded-full border border-amber-300/40 bg-white/8 px-5 py-2.5 text-xs font-bold tracking-[0.08em] text-amber-100 uppercase transition hover:border-amber-300/70 hover:bg-white/12"
                      >
                        <ExternalLink className="h-3.5 w-3.5 text-amber-300" />
                        <span>Gửi qua Gmail</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleSendMailto}
                        className="flex items-center justify-center gap-2 rounded-full border border-white/15 bg-white/5 px-5 py-2.5 text-xs font-bold tracking-[0.08em] text-slate-200 uppercase transition hover:border-amber-300/50 hover:text-amber-100"
                      >
                        <Send className="h-3.5 w-3.5 text-amber-300" />
                        <span>App Email mặc định</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={handleDownloadPng}
                        className="flex items-center justify-center gap-1.5 rounded-full border border-white/12 bg-slate-950/50 px-4 py-2.5 text-xs font-medium text-slate-200 transition hover:border-amber-300/45 hover:text-amber-100"
                      >
                        <Download className="h-3.5 w-3.5 text-amber-300" />
                        <span>Tải ảnh PNG</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleCopyShareLink}
                        className="flex items-center justify-center gap-1.5 rounded-full border border-white/12 bg-slate-950/50 px-4 py-2.5 text-xs font-medium text-slate-200 transition hover:border-amber-300/45 hover:text-amber-100"
                      >
                        {copiedLink ? (
                          <Check className="h-3.5 w-3.5 text-emerald-300" />
                        ) : (
                          <Copy className="h-3.5 w-3.5 text-amber-300" />
                        )}
                        <span>{copiedLink ? 'Đã sao chép link' : 'Sao chép link thiệp'}</span>
                      </button>
                    </div>

                    <p className="text-center text-[10px] leading-relaxed text-slate-400">
                      Mẹo: Email sẽ tự đính kèm đường dẫn mở thiệp pháo hoa động này. Bạn có thể tải
                      thêm ảnh PNG để gửi đính kèm cho thêm phần trang trọng.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
