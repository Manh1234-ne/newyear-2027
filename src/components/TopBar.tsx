import { Mail, Maximize2, Minimize2, Share2, Sparkles, Volume2, VolumeX } from 'lucide-react';

interface TopBarProps {
  audioEnabled: boolean;
  isFullscreen: boolean;
  onToggleAudio: () => void;
  onToggleFullscreen: () => void;
  onShare: () => void;
  onOpenCardModal: () => void;
  onScrollTop: () => void;
}

export function TopBar({
  audioEnabled,
  isFullscreen,
  onToggleAudio,
  onToggleFullscreen,
  onShare,
  onOpenCardModal,
  onScrollTop,
}: TopBarProps) {
  return (
    <header className="fixed inset-x-0 top-0 z-40 px-3 py-3 sm:px-6 sm:py-4">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2">
        <button
          type="button"
          onClick={onScrollTop}
          className="glass-pill group flex items-center gap-2 rounded-full px-3.5 py-2 text-left transition hover:border-amber-300/45 sm:gap-2.5 sm:px-4"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-amber-300 via-amber-500 to-rose-500 text-slate-950 shadow-[0_0_16px_rgba(251,191,36,0.55)]">
            <Sparkles className="h-4 w-4 transition-transform duration-300 group-hover:rotate-12" />
          </span>
          <span className="leading-tight">
            <span className="block text-[11px] font-bold tracking-[0.2em] text-amber-200/95 sm:text-xs">
              NEW YEAR 2027
            </span>
            <span className="hidden text-[10px] tracking-[0.12em] text-slate-300/80 sm:block">
              Đêm Hội Pháo Hoa
            </span>
          </span>
        </button>

        <nav className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onOpenCardModal}
            title="Gửi thiệp chúc mừng qua email"
            aria-label="Gửi thiệp chúc mừng qua email"
            className="glass-pill flex items-center gap-1.5 rounded-full border-amber-300/35 px-3 py-2 text-xs font-semibold text-amber-100 transition hover:border-amber-300/65 hover:text-amber-200 sm:px-3.5"
          >
            <Mail className="h-4 w-4 text-amber-300" />
            <span className="hidden lg:inline">Gửi thiệp Email</span>
          </button>

          <button
            type="button"
            onClick={onToggleAudio}
            title={audioEnabled ? 'Tắt nhạc nền' : 'Bật nhạc nền năm mới'}
            aria-label={audioEnabled ? 'Tắt nhạc nền' : 'Bật nhạc nền năm mới'}
            className={`glass-pill flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium transition sm:px-3.5 ${
              audioEnabled
                ? 'border-amber-300/50 text-amber-200 shadow-[0_0_18px_rgba(251,191,36,0.28)]'
                : 'text-slate-200 hover:border-amber-300/35 hover:text-amber-100'
            }`}
          >
            {audioEnabled ? (
              <Volume2 className="h-4 w-4 text-amber-300" />
            ) : (
              <VolumeX className="h-4 w-4 text-slate-300" />
            )}
            <span className="hidden md:inline">{audioEnabled ? 'Nhạc đang bật' : 'Nhạc nền'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleFullscreen}
            title={isFullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
            aria-label={isFullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
            className="glass-pill flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-amber-300/35 hover:text-amber-100 sm:px-3.5"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            <span className="hidden md:inline">{isFullscreen ? 'Thu nhỏ' : 'Toàn màn hình'}</span>
          </button>

          <button
            type="button"
            onClick={onShare}
            title="Chia sẻ website"
            aria-label="Chia sẻ website"
            className="glass-pill flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-amber-300/35 hover:text-amber-100 sm:px-3.5"
          >
            <Share2 className="h-4 w-4" />
            <span className="hidden sm:inline">Chia sẻ</span>
          </button>
        </nav>
      </div>
    </header>
  );
}
