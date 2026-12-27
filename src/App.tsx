import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown, MousePointerClick, PartyPopper, Sparkles } from 'lucide-react';
import { ControlDock } from './components/ControlDock';
import { CountdownClock } from './components/CountdownClock';
import { FireworksCanvas, type FireworksCanvasHandle } from './components/FireworksCanvas';
import { GreetingCardModal } from './components/GreetingCardModal';
import { MidnightFinale } from './components/MidnightFinale';
import { MusicPlayer, type MusicPlayerHandle, VOCAL_START_SECONDS } from './components/MusicPlayer';
import { ReceivedCardOverlay } from './components/ReceivedCardOverlay';
import { SkyWishBanner } from './components/SkyWishBanner';
import { TopBar } from './components/TopBar';
import { WishesSection } from './components/WishesSection';
import { WishModal } from './components/WishModal';
import { DEFAULT_WISHES } from './data/wishes';
import { NewYearAudioEngine } from './engine/audioEngine';
import { useCountdown } from './hooks/useCountdown';
import type { FireworkShape, GreetingCardData, WishItem } from './types';
import { decodeCardFromParam } from './utils/cardShare';

const STORAGE_KEY = 'newyear_2027_user_wishes_v1';
const SENT_CARDS_KEY = 'newyear_2027_sent_cards_v1';

function loadSentCards(): GreetingCardData[] {
  try {
    const raw = localStorage.getItem(SENT_CARDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as GreetingCardData[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadUserWishes(): WishItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as WishItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const countdown = useCountdown();
  const canvasRef = useRef<FireworksCanvasHandle | null>(null);
  const audioRef = useRef<NewYearAudioEngine | null>(null);
  const musicRef = useRef<MusicPlayerHandle | null>(null);
  const userMutedMusicRef = useRef(false);
  const autoUnlockedRef = useRef(false);
  const shakeTimeoutRef = useRef<number | null>(null);
  const toastTimeoutRef = useRef<number | null>(null);
  const realMidnightTriggeredRef = useRef(false);

  const [audioEnabled, setAudioEnabled] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [festivalStarted, setFestivalStarted] = useState(false);
  const [selectedShape, setSelectedShape] = useState<FireworkShape>('random');
  const [skyOnlyMode, setSkyOnlyMode] = useState(false);
  const [wishModalOpen, setWishModalOpen] = useState(false);
  const [cardModalOpen, setCardModalOpen] = useState(false);
  const [sentCards, setSentCards] = useState<GreetingCardData[]>(() => loadSentCards());
  const [receivedCard, setReceivedCard] = useState<GreetingCardData | null>(() => {
    const param = new URLSearchParams(window.location.search).get('card');
    return param ? decodeCardFromParam(param) : null;
  });
  const [finalePreview, setFinalePreview] = useState(false);
  const [userWishes, setUserWishes] = useState<WishItem[]>(() => loadUserWishes());
  const [activeWishIdx, setActiveWishIdx] = useState(0);
  const [spotlightWish, setSpotlightWish] = useState<WishItem | null>(null);
  const [shakeOffset, setShakeOffset] = useState({ x: 0, y: 0 });
  const [toast, setToast] = useState<string | null>(null);

  const allWishes = useMemo(() => [...userWishes, ...DEFAULT_WISHES], [userWishes]);
  const showFinale = finalePreview || (countdown.isNewYear && realMidnightTriggeredRef.current);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimeoutRef.current !== null) {
      window.clearTimeout(toastTimeoutRef.current);
    }
    toastTimeoutRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  // Initialize fireworks SFX engine once (real song plays via MusicPlayer)
  useEffect(() => {
    const engine = new NewYearAudioEngine();
    engine.setUseSynthMusic(false);
    audioRef.current = engine;
    return () => {
      audioRef.current?.destroy();
      audioRef.current = null;
      if (shakeTimeoutRef.current !== null) window.clearTimeout(shakeTimeoutRef.current);
      if (toastTimeoutRef.current !== null) window.clearTimeout(toastTimeoutRef.current);
    };
  }, []);

  // Automatically start "Một Năm Mới Bình An" (from vocal entry 0:15) on the user's very first interaction
  useEffect(() => {
    const unlockOnce = (e: Event) => {
      if (autoUnlockedRef.current || userMutedMusicRef.current) return;
      const target = e.target as HTMLElement | null;
      // If user explicitly clicked the audio toggle or player buttons, let those handlers manage state
      if (
        target?.closest(
          '[data-music-control], button[aria-label*="nhạc"], button[title*="nhạc"]'
        )
      ) {
        autoUnlockedRef.current = true;
        return;
      }
      autoUnlockedRef.current = true;
      audioRef.current?.setEnabled(true);
      musicRef.current?.play(VOCAL_START_SECONDS);
    };
    window.addEventListener('pointerdown', unlockOnce, { once: true });
    return () => window.removeEventListener('pointerdown', unlockOnce);
  }, []);

  // Track fullscreen changes
  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Celebrate automatically if visitor arrived via a shared greeting card link (?card=...)
  useEffect(() => {
    if (!receivedCard) return;
    const timer = window.setTimeout(() => {
      canvasRef.current?.spawnConfettiBurst(85);
      canvasRef.current?.celebrateWish();
    }, 550);
    return () => window.clearTimeout(timer);
  }, [receivedCard]);

  // Trigger dramatic Midnight Finale automatically the instant countdown reaches 0
  useEffect(() => {
    if (countdown.isNewYear && !realMidnightTriggeredRef.current) {
      realMidnightTriggeredRef.current = true;
      setFestivalStarted(true);
      setFinalePreview(true);
      audioRef.current?.playMidnightFanfare();
      if (!userMutedMusicRef.current) {
        musicRef.current?.play(VOCAL_START_SECONDS);
      }
      setAudioEnabled(true);
      canvasRef.current?.triggerMidnightBarrage();
    }
  }, [countdown.isNewYear]);

  // Cycle glowing sky wishes every 6.5 seconds
  useEffect(() => {
    const timer = window.setInterval(() => {
      setSpotlightWish(null);
      setActiveWishIdx((prev) => (prev + 1) % allWishes.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [allWishes.length]);

  const currentSkyWish = spotlightWish ?? allWishes[activeWishIdx % allWishes.length] ?? null;

  const triggerShake = useCallback((amount: number) => {
    const dx = (Math.random() - 0.5) * amount * 2;
    const dy = (Math.random() - 0.5) * amount * 1.6;
    setShakeOffset({ x: dx, y: dy });
    if (shakeTimeoutRef.current !== null) {
      window.clearTimeout(shakeTimeoutRef.current);
    }
    shakeTimeoutRef.current = window.setTimeout(() => {
      setShakeOffset({ x: 0, y: 0 });
    }, 110);
  }, []);

  const fireworksCallbacks = useMemo(
    () => ({
      onLaunch: (intensity: number) => audioRef.current?.playLaunch(intensity),
      onExplode: (intensity: number, isFinale: boolean) =>
        audioRef.current?.playExplosion(intensity, isFinale),
      onShake: (amount: number) => triggerShake(amount),
    }),
    [triggerShake]
  );

  const handleToggleAudio = () => {
    const next = !audioEnabled;
    autoUnlockedRef.current = true;
    userMutedMusicRef.current = !next;
    audioRef.current?.setEnabled(next);
    if (next) {
      musicRef.current?.play();
    } else {
      musicRef.current?.pause();
    }
    setAudioEnabled(next);
    showToast(
      next
        ? 'Đang phát: Một Năm Mới Bình An – Sơn Tùng M-TP (vào lời hát)'
        : 'Đã tắt nhạc nền & âm thanh pháo hoa'
    );
  };

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      showToast('Trình duyệt không hỗ trợ chế độ toàn màn hình.');
    }
  };

  const handleShare = async () => {
    const shareData = {
      title: 'HAPPY NEW YEAR 2027 – Đêm Hội Pháo Hoa',
      text: 'Cùng ngắm pháo hoa rực rỡ, đếm ngược giao thừa 2027 và gửi lời chúc năm mới!',
      url: window.location.href,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch {
        // User canceled share dialog
        return;
      }
    }

    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast('Đã sao chép đường dẫn để chia sẻ với bạn bè!');
    } catch {
      showToast('Hãy sao chép địa chỉ trình duyệt để chia sẻ nhé!');
    }
  };

  const handleStartFestival = () => {
    setFestivalStarted(true);
    setSkyOnlyMode(false);
    autoUnlockedRef.current = true;
    userMutedMusicRef.current = false;
    audioRef.current?.setEnabled(true);
    musicRef.current?.play(VOCAL_START_SECONDS);
    setAudioEnabled(true);
    canvasRef.current?.triggerOpeningSalvo();
    showToast('Đêm hội bắt đầu • Đang phát Một Năm Mới Bình An – Sơn Tùng M-TP!');
  };

  const handleFireButton = () => {
    canvasRef.current?.launchVolley(selectedShape === 'text' ? 1 : 3, selectedShape);
    if (selectedShape === 'willow') {
      canvasRef.current?.launchFountainFan(0.5, 5);
    }
  };

  const handleAddWish = (author: string, message: string, accent: WishItem['accent']) => {
    const newWish: WishItem = {
      id: `user-${Date.now()}`,
      author,
      message,
      accent,
      createdAt: Date.now(),
      isUser: true,
    };
    const next = [newWish, ...userWishes].slice(0, 20);
    setUserWishes(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota errors
    }
    setSpotlightWish(newWish);
    canvasRef.current?.celebrateWish();
    canvasRef.current?.spawnConfettiBurst(40);
    showToast('Lời chúc của bạn đã tỏa sáng trên bầu trời đêm!');
  };

  const handleCardSaved = (card: GreetingCardData) => {
    const next = [card, ...sentCards].slice(0, 12);
    setSentCards(next);
    try {
      localStorage.setItem(SENT_CARDS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
    canvasRef.current?.celebrateWish();
  };

  const handleDeleteCard = (id: string) => {
    const next = sentCards.filter((c) => c.id !== id);
    setSentCards(next);
    try {
      localStorage.setItem(SENT_CARDS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
    showToast('Đã xóa thiệp khỏi lịch sử.');
  };

  const handleSpotlightWish = (wish: WishItem) => {
    setSpotlightWish({ ...wish, createdAt: Date.now() });
    canvasRef.current?.celebrateWish();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePreviewMidnight = () => {
    setFestivalStarted(true);
    setFinalePreview(true);
    setSkyOnlyMode(false);
    autoUnlockedRef.current = true;
    userMutedMusicRef.current = false;
    audioRef.current?.playMidnightFanfare();
    musicRef.current?.play(VOCAL_START_SECONDS);
    setAudioEnabled(true);
    canvasRef.current?.triggerMidnightBarrage();
  };

  const handleReplayBarrage = () => {
    canvasRef.current?.triggerMidnightBarrage();
    audioRef.current?.playMidnightFanfare();
  };

  const handleExitFinale = () => {
    setFinalePreview(false);
    if (countdown.isNewYear) {
      realMidnightTriggeredRef.current = false;
    }
  };

  return (
    <div
      className="relative min-h-screen w-full overflow-x-clip text-slate-50"
      style={{
        transform:
          shakeOffset.x === 0 && shakeOffset.y === 0
            ? undefined
            : `translate3d(${shakeOffset.x}px, ${shakeOffset.y}px, 0)`,
        transition: shakeOffset.x === 0 && shakeOffset.y === 0 ? 'transform 120ms ease-out' : 'none',
      }}
    >
      {/* Dynamic HTML5 Canvas Fireworks + Starfield + City Skyline + Water Reflections */}
      <FireworksCanvas
        ref={canvasRef}
        preferredShape={selectedShape}
        festivalActive={festivalStarted}
        finaleActive={showFinale}
        callbacks={fireworksCallbacks}
      />

      {/* Soft cinematic aurora light beams (no expensive full-screen blur filter on mobile) */}
      <div
        className="aurora-beam pointer-events-none fixed left-[-12%] top-[-14%] z-[1] h-[48vh] w-[58vw] rounded-full md:blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(99,102,241,0.28) 0%, rgba(192,38,211,0.14) 42%, transparent 72%)',
        }}
      />
      <div
        className="aurora-beam pointer-events-none fixed right-[-14%] top-[8%] z-[1] h-[44vh] w-[52vw] rounded-full md:blur-3xl"
        style={{
          background:
            'radial-gradient(circle, rgba(245,158,11,0.18) 0%, rgba(147,51,234,0.14) 45%, transparent 74%)',
        }}
      />

      {/* Top Glass Header */}
      <TopBar
        audioEnabled={audioEnabled}
        isFullscreen={isFullscreen}
        onToggleAudio={handleToggleAudio}
        onToggleFullscreen={handleToggleFullscreen}
        onShare={handleShare}
        onOpenCardModal={() => setCardModalOpen(true)}
        onScrollTop={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      />

      {/* Glowing Sky Wish Banner */}
      {!showFinale && <SkyWishBanner wish={currentSkyWish} compact={skyOnlyMode} />}

      {/* Main Content (Hero + Wishes Wall) */}
      <main
        className={`relative z-10 transition-opacity duration-500 ${
          skyOnlyMode || showFinale ? 'pointer-events-none opacity-0' : 'opacity-100'
        }`}
      >
        {/* Hero Section */}
        <section className="flex min-h-[100dvh] flex-col items-center justify-center px-4 pb-28 pt-32 text-center sm:px-6 sm:pb-28 sm:pt-40">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            className="mb-3.5 inline-flex items-center gap-1.5 rounded-full border border-amber-300/30 bg-slate-950/45 px-3.5 py-1.5 text-[10px] font-bold tracking-[0.2em] text-amber-200/95 uppercase backdrop-blur-md sm:mb-4 sm:gap-2 sm:px-4 sm:text-xs sm:tracking-[0.28em]"
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            <span>Đêm Hội Pháo Hoa 2027</span>
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 26, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.9, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            className="font-display text-gold-shimmer glow-gold-text max-w-5xl text-[36px] font-black leading-[1.08] tracking-tight sm:text-6xl sm:leading-[1.06] md:text-7xl lg:text-[84px]"
          >
            HAPPY NEW YEAR 2027!
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.24 }}
            className="mt-3 max-w-2xl text-[13px] font-medium tracking-wide text-amber-50/90 drop-shadow-[0_2px_16px_rgba(0,0,0,0.85)] sm:mt-4 sm:text-lg md:text-xl"
          >
            Chào năm mới – Khởi đầu mới – Thành công mới
          </motion.p>

          {/* Real-time Countdown Timer */}
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.38 }}
            className="mt-6 w-full sm:mt-10"
          >
            <CountdownClock countdown={countdown} />
            <p className="mt-3 text-[11px] font-medium tracking-[0.2em] text-amber-200/75 uppercase">
              Đếm ngược đến 01/01/2027 • 00:00:00
            </p>
          </motion.div>

          {/* Primary CTA Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.52 }}
            className="mt-8 flex flex-wrap items-center justify-center gap-3.5 sm:mt-10"
          >
            <div className="relative">
              <div className="cta-halo pointer-events-none absolute -inset-1 rounded-full bg-gradient-to-r from-amber-300 via-yellow-200 to-rose-400 md:blur-md" />
              <button
                type="button"
                onClick={handleStartFestival}
                className="btn-gold-glow relative inline-flex items-center gap-2.5 rounded-full px-8 py-4 text-xs font-extrabold tracking-[0.18em] text-slate-950 uppercase sm:px-10 sm:text-sm"
              >
                <Sparkles className="h-4 w-4 sm:h-5 sm:w-5" />
                <span>{festivalStarted ? 'TIẾP TỤC ĐÊM HỘI' : 'BẮT ĐẦU ĐÊM HỘI'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handlePreviewMidnight}
              className="glass-pill inline-flex items-center gap-2 rounded-full px-5 py-3.5 text-xs font-semibold tracking-wider text-amber-100 uppercase transition hover:border-amber-300/50 hover:text-amber-200"
            >
              <PartyPopper className="h-4 w-4 text-amber-300" />
              <span>Khoảnh khắc giao thừa</span>
            </button>
          </motion.div>

          {/* Interactive hint */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.85, duration: 0.7 }}
            className="mt-6 flex flex-col items-center gap-3 text-xs text-slate-200/75"
          >
            <span className="inline-flex items-center gap-1.5 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
              <MousePointerClick className="h-3.5 w-3.5 text-amber-300" />
              Chạm vào bất kỳ vị trí nào trên bầu trời để bắn pháo hoa
            </span>
            <a
              href="#wishes"
              className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-slate-950/35 px-3.5 py-1 text-[11px] font-medium text-amber-200/85 backdrop-blur-sm transition hover:border-amber-300/40"
            >
              <span>Xem lời chúc năm mới</span>
              <ChevronDown className="h-3.5 w-3.5 animate-bounce" />
            </a>
          </motion.div>
        </section>

        {/* New Year Wishes Section */}
        <WishesSection
          wishes={allWishes}
          onSpotlightWish={handleSpotlightWish}
          onOpenWishModal={() => setWishModalOpen(true)}
          onOpenCardModal={() => setCardModalOpen(true)}
        />
      </main>

      {/* Midnight Celebration Overlay */}
      <MidnightFinale
        active={showFinale}
        isRealMidnight={countdown.isNewYear}
        onReplayBarrage={handleReplayBarrage}
        onExit={handleExitFinale}
      />

      {/* Official YouTube Music Player: Một Năm Mới Bình An – Sơn Tùng M-TP (starts at vocals 0:15) */}
      <MusicPlayer
        ref={musicRef}
        visible={!skyOnlyMode}
        onPlayingChange={(playing) => {
          setAudioEnabled(playing);
          if (playing) {
            audioRef.current?.setEnabled(true);
          }
        }}
        onError={(msg) => showToast(msg)}
      />

      {/* Persistent Interactive Bottom Dock */}
      {!showFinale && (
        <ControlDock
          selectedShape={selectedShape}
          skyOnlyMode={skyOnlyMode}
          onSelectShape={setSelectedShape}
          onFire={handleFireButton}
          onOpenWishModal={() => setWishModalOpen(true)}
          onOpenCardModal={() => setCardModalOpen(true)}
          onToggleSkyOnly={() => setSkyOnlyMode((prev) => !prev)}
        />
      )}

      {/* Send Wish Modal */}
      <WishModal
        open={wishModalOpen}
        onClose={() => setWishModalOpen(false)}
        onSubmit={handleAddWish}
      />

      {/* Email Greeting Card Studio Modal */}
      <GreetingCardModal
        open={cardModalOpen}
        sentCards={sentCards}
        onClose={() => setCardModalOpen(false)}
        onCardSaved={handleCardSaved}
        onDeleteCard={handleDeleteCard}
        onNotify={showToast}
      />

      {/* Shared Card Reveal Overlay (when opened via ?card= link from email) */}
      <ReceivedCardOverlay
        card={receivedCard}
        onClose={() => {
          setReceivedCard(null);
          const cleanUrl = new URL(window.location.href);
          cleanUrl.searchParams.delete('card');
          window.history.replaceState({}, '', cleanUrl.toString());
        }}
        onReplyWithCard={() => {
          setReceivedCard(null);
          setCardModalOpen(true);
        }}
      />

      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className="glass-festival fixed bottom-20 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full px-4 py-2 text-xs font-medium text-amber-100 shadow-xl sm:bottom-24 sm:px-5 sm:text-sm"
          >
            <Check className="h-4 w-4 shrink-0 text-amber-300" />
            <span className="whitespace-nowrap">{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
