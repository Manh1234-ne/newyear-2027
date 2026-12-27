import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Disc3, Music2, Pause, Play, RotateCcw } from 'lucide-react';

// Official YouTube upload: "VIRAL CLIP - MỘT NĂM MỚI BÌNH AN | SƠN TÙNG M-TP"
// Channel: Sơn Tùng M-TP Official (playableInEmbed: true, duration: 4:13)
export const SONG_VIDEO_ID = 'Thf6-faRGI4';
export const VOCAL_START_SECONDS = 15; // "Xuân mang tình yêu muôn nhà..."
export const CHORUS_START_SECONDS = 46; // "Bạn bè vui khoe áo mới..."

interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  setVolume: (volume: number) => void;
  unMute: () => void;
  mute: () => void;
  getPlayerState: () => number;
  destroy: () => void;
}

interface YTNamespace {
  Player: new (
    element: HTMLElement | string,
    options: {
      videoId: string;
      width?: string | number;
      height?: string | number;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (event: { target: YTPlayerInstance }) => void;
        onStateChange?: (event: { data: number; target: YTPlayerInstance }) => void;
        onError?: (event: { data: number }) => void;
      };
    }
  ) => YTPlayerInstance;
  PlayerState: {
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
    BUFFERING: number;
    CUED: number;
  };
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytApiPromise: Promise<YTNamespace> | null = null;

function loadYouTubeIframeAPI(): Promise<YTNamespace> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('No window'));
  }
  if (window.YT?.Player) {
    return Promise.resolve(window.YT);
  }
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise((resolve, reject) => {
    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src="https://www.youtube.com/iframe_api"]'
    );
    const prevCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prevCallback?.();
      if (window.YT?.Player) {
        resolve(window.YT);
      } else {
        reject(new Error('YouTube API failed to initialize'));
      }
    };

    if (!existingScript) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      tag.onerror = () => reject(new Error('Could not load YouTube API'));
      document.head.appendChild(tag);
    }
  });

  return ytApiPromise;
}

export interface MusicPlayerHandle {
  play: (seekSeconds?: number) => void;
  pause: () => void;
  toggle: () => void;
  seekAndPlay: (seconds: number) => void;
  isPlaying: () => boolean;
}

interface MusicPlayerProps {
  visible: boolean;
  onPlayingChange: (playing: boolean) => void;
  onError?: (message: string) => void;
}

export const MusicPlayer = forwardRef<MusicPlayerHandle, MusicPlayerProps>(
  function MusicPlayer({ visible, onPlayingChange, onError }, ref) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const playerRef = useRef<YTPlayerInstance | null>(null);
    const readyRef = useRef(false);
    const pendingPlayRef = useRef<number | null>(null);
    const playingRef = useRef(false);
    const userRequestedPlayRef = useRef(false);
    const hasStartedOnceRef = useRef(false);

    const [isPlaying, setIsPlaying] = useState(false);
    const [expanded, setExpanded] = useState(false);
    const [isReady, setIsReady] = useState(false);

    const updatePlaying = (next: boolean) => {
      playingRef.current = next;
      setIsPlaying(next);
      onPlayingChange(next);
    };

    const startPlayback = (seekSeconds?: number) => {
      userRequestedPlayRef.current = true;
      const target =
        seekSeconds !== undefined
          ? seekSeconds
          : hasStartedOnceRef.current
            ? undefined
            : VOCAL_START_SECONDS;

      if (!readyRef.current || !playerRef.current) {
        pendingPlayRef.current = target ?? VOCAL_START_SECONDS;
        return;
      }

      try {
        playerRef.current.unMute();
        playerRef.current.setVolume(88);
        if (target !== undefined) {
          playerRef.current.seekTo(target, true);
        }
        playerRef.current.playVideo();
        hasStartedOnceRef.current = true;
      } catch {
        // Ignore transient player state error
      }
    };

    const pausePlayback = () => {
      userRequestedPlayRef.current = false;
      pendingPlayRef.current = null;
      try {
        playerRef.current?.pauseVideo();
      } catch {
        // Ignore
      }
      updatePlaying(false);
    };

    useImperativeHandle(ref, () => ({
      play: (seekSeconds) => startPlayback(seekSeconds),
      pause: () => pausePlayback(),
      toggle: () => {
        if (playingRef.current) {
          pausePlayback();
        } else {
          startPlayback();
        }
      },
      seekAndPlay: (seconds) => startPlayback(seconds),
      isPlaying: () => playingRef.current,
    }));

    useEffect(() => {
      let cancelled = false;

      loadYouTubeIframeAPI()
        .then((YT) => {
          if (cancelled || !containerRef.current) return;

          const player = new YT.Player(containerRef.current, {
            videoId: SONG_VIDEO_ID,
            width: '100%',
            height: '100%',
            playerVars: {
              autoplay: 0,
              controls: 1,
              playsinline: 1,
              rel: 0,
              modestbranding: 1,
              start: VOCAL_START_SECONDS,
              origin: window.location.origin,
              enablejsapi: 1,
            },
            events: {
              onReady: (e) => {
                if (cancelled) return;
                playerRef.current = e.target;
                readyRef.current = true;
                setIsReady(true);
                e.target.setVolume(88);

                if (pendingPlayRef.current !== null || userRequestedPlayRef.current) {
                  const target = pendingPlayRef.current ?? VOCAL_START_SECONDS;
                  pendingPlayRef.current = null;
                  e.target.unMute();
                  e.target.seekTo(target, true);
                  e.target.playVideo();
                  hasStartedOnceRef.current = true;
                }
              },
              onStateChange: (e) => {
                if (cancelled) return;
                if (e.data === YT.PlayerState.PLAYING) {
                  hasStartedOnceRef.current = true;
                  updatePlaying(true);
                } else if (e.data === YT.PlayerState.PAUSED) {
                  updatePlaying(false);
                } else if (e.data === YT.PlayerState.ENDED) {
                  // Seamless loop straight back to the first vocal line!
                  e.target.seekTo(VOCAL_START_SECONDS, true);
                  e.target.playVideo();
                }
              },
              onError: () => {
                if (cancelled) return;
                onError?.(
                  'Không thể phát nhạc từ YouTube trên thiết bị này. Vui lòng thử bấm lại hoặc kiểm tra kết nối mạng.'
                );
              },
            },
          });

          playerRef.current = player;
        })
        .catch(() => {
          if (!cancelled) {
            onError?.('Chưa tải được trình phát YouTube. Vui lòng kiểm tra kết nối mạng.');
          }
        });

      return () => {
        cancelled = true;
        readyRef.current = false;
        try {
          playerRef.current?.destroy();
        } catch {
          // Ignore destroy errors
        }
        playerRef.current = null;
      };
    }, []);

    return (
      <div
        data-ui-interactive
        data-music-control
        className={`fixed bottom-[calc(4.6rem+env(safe-area-inset-bottom))] left-3 z-30 transition-opacity duration-300 sm:bottom-5 sm:left-5 ${
          visible ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      >
        <div className="glass-festival overflow-hidden rounded-2xl shadow-[0_14px_38px_rgba(0,0,0,0.55)]">
          {/* Keep YouTube iframe mounted inside viewport (never display:none) for reliable iOS/Android playback */}
          <div
            className={`overflow-hidden bg-slate-950 transition-all duration-300 ${
              expanded
                ? 'relative h-[146px] w-[260px] opacity-100 sm:h-[168px] sm:w-[298px]'
                : 'pointer-events-none fixed bottom-0 left-0 -z-10 h-[112px] w-[200px] opacity-[0.001]'
            }`}
          >
            <div ref={containerRef} className="h-full w-full" />
          </div>

          {expanded && (
            <div className="flex items-center gap-1.5 border-t border-amber-200/15 bg-slate-950/60 px-2.5 py-2">
              <button
                type="button"
                onClick={() => startPlayback(VOCAL_START_SECONDS)}
                className="flex-1 rounded-full border border-amber-300/35 bg-amber-300/12 px-2.5 py-1 text-[10px] font-semibold text-amber-100 transition hover:bg-amber-300/20"
              >
                Vào lời hát (0:15)
              </button>
              <button
                type="button"
                onClick={() => startPlayback(CHORUS_START_SECONDS)}
                className="flex-1 rounded-full border border-white/12 bg-white/5 px-2.5 py-1 text-[10px] font-semibold text-slate-200 transition hover:border-amber-300/40 hover:text-amber-100"
              >
                Điệp khúc (0:46)
              </button>
              <button
                type="button"
                onClick={() => startPlayback(0)}
                title="Phát lại từ đầu"
                aria-label="Phát lại từ đầu"
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-white/12 bg-white/5 text-slate-200 transition hover:border-amber-300/40 hover:text-amber-100"
              >
                <RotateCcw className="h-3 w-3" />
              </button>
            </div>
          )}

          {/* Compact floating Now-Playing Pill */}
          <div className="flex items-center gap-2 px-2.5 py-1.5 sm:px-3 sm:py-2">
            <button
              type="button"
              onClick={() => (isPlaying ? pausePlayback() : startPlayback())}
              aria-label={isPlaying ? 'Tạm dừng nhạc' : 'Phát bài Một Năm Mới Bình An'}
              title={isPlaying ? 'Tạm dừng nhạc' : 'Phát bài Một Năm Mới Bình An'}
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition ${
                isPlaying
                  ? 'bg-gradient-to-br from-amber-300 via-amber-500 to-rose-500 text-slate-950 shadow-[0_0_14px_rgba(251,191,36,0.5)]'
                  : 'border border-amber-300/40 bg-amber-300/12 text-amber-200 hover:bg-amber-300/20'
              }`}
            >
              {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="ml-0.5 h-3.5 w-3.5" />}
            </button>

            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              className="flex min-w-0 items-center gap-2 text-left"
              title="Mở/thu gọn trình phát MV"
            >
              <span className="hidden h-5 w-5 shrink-0 items-center justify-center text-amber-300 sm:flex">
                {isPlaying ? (
                  <Disc3 className="h-4 w-4 animate-spin" style={{ animationDuration: '4s' }} />
                ) : (
                  <Music2 className="h-4 w-4" />
                )}
              </span>
              <span className="min-w-0 leading-tight">
                <span className="block max-w-[125px] truncate text-[11px] font-bold text-amber-100 sm:max-w-[155px] sm:text-xs">
                  Một Năm Mới Bình An
                </span>
                <span className="block max-w-[125px] truncate text-[9px] text-amber-200/75 sm:max-w-[155px] sm:text-[10px]">
                  {isPlaying
                    ? 'Sơn Tùng M-TP • Đang phát'
                    : isReady
                      ? 'Sơn Tùng M-TP • Bắt đầu từ lời hát'
                      : 'Sơn Tùng M-TP • Đang tải...'}
                </span>
              </span>
              {expanded ? (
                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-amber-200/75" />
              ) : (
                <ChevronUp className="h-3.5 w-3.5 shrink-0 text-amber-200/75" />
              )}
            </button>
          </div>
        </div>
      </div>
    );
  }
);
