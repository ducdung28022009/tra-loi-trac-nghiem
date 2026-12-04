import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Minus, Music, Pause, Play, Plus, Volume1, Volume2, VolumeX } from 'lucide-react';

const DEFAULT_VIDEO_ID = '0TylczQfaIY';
const VOLUME_STORAGE_KEY = 'quiz_bgm_volume';

interface YTPlayer {
  playVideo: () => void;
  pauseVideo: () => void;
  mute: () => void;
  unMute: () => void;
  setVolume: (volume: number) => void;
  getPlayerState: () => number;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  destroy: () => void;
}

interface YTPlayerEvent {
  target: YTPlayer;
  data: number;
}

interface YTNamespace {
  Player: new (
    element: HTMLElement | string,
    options: {
      videoId: string;
      width?: number | string;
      height?: number | string;
      playerVars?: Record<string, number | string>;
      events?: {
        onReady?: (event: YTPlayerEvent) => void;
        onStateChange?: (event: YTPlayerEvent) => void;
        onError?: (event: YTPlayerEvent) => void;
      };
    }
  ) => YTPlayer;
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

function readInitialVolume(): number {
  try {
    const raw = localStorage.getItem(VOLUME_STORAGE_KEY);
    if (raw !== null) {
      const parsed = Number(raw);
      if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 100) {
        return Math.round(parsed);
      }
    }
  } catch {
    // ignore storage errors
  }
  return 40;
}

export const BackgroundMusicControl: React.FC = () => {
  const [volume, setVolume] = useState<number>(readInitialVolume);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [wantPlay, setWantPlay] = useState<boolean>(true);
  const [isReady, setIsReady] = useState<boolean>(false);
  const [hasError, setHasError] = useState<boolean>(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const lastNonZeroVolumeRef = useRef<number>(volume > 0 ? volume : 40);
  const wantPlayRef = useRef<boolean>(wantPlay);
  const volumeRef = useRef<number>(volume);
  const isPlayingRef = useRef<boolean>(isPlaying);

  wantPlayRef.current = wantPlay;
  volumeRef.current = volume;
  isPlayingRef.current = isPlaying;

  const applyVolumeToPlayer = useCallback((player: YTPlayer, vol: number) => {
    try {
      player.setVolume(vol);
      if (vol <= 0) {
        player.mute();
      } else {
        player.unMute();
      }
    } catch {
      // ignore player timing errors
    }
  }, []);

  const tryStartPlayback = useCallback(() => {
    const player = playerRef.current;
    if (!player || !wantPlayRef.current) return;
    try {
      applyVolumeToPlayer(player, volumeRef.current);
      player.playVideo();
    } catch {
      // ignore autoplay block
    }
  }, [applyVolumeToPlayer]);

  // Initialize YouTube IFrame Player
  useEffect(() => {
    let cancelled = false;
    let mountTarget: HTMLDivElement | null = null;

    const initPlayer = () => {
      if (cancelled || !containerRef.current || !window.YT?.Player || playerRef.current) {
        return;
      }

      mountTarget = document.createElement('div');
      containerRef.current.innerHTML = '';
      containerRef.current.appendChild(mountTarget);

      playerRef.current = new window.YT.Player(mountTarget, {
        videoId: DEFAULT_VIDEO_ID,
        width: 200,
        height: 200,
        playerVars: {
          autoplay: 1,
          controls: 0,
          disablekb: 1,
          fs: 0,
          loop: 1,
          playlist: DEFAULT_VIDEO_ID,
          modestbranding: 1,
          playsinline: 1,
          rel: 0,
          origin: window.location.origin,
        },
        events: {
          onReady: (event) => {
            if (cancelled) return;
            setIsReady(true);
            setHasError(false);
            applyVolumeToPlayer(event.target, volumeRef.current);
            if (wantPlayRef.current) {
              try {
                event.target.playVideo();
              } catch {
                // will start on first user gesture
              }
            }
          },
          onStateChange: (event) => {
            if (cancelled) return;
            const state = event.data;
            if (state === 1) {
              setIsPlaying(true);
            } else if (state === 2) {
              setIsPlaying(false);
            } else if (state === 0) {
              // Ensure continuous looping
              try {
                event.target.seekTo(0, true);
                if (wantPlayRef.current) {
                  event.target.playVideo();
                }
              } catch {
                setIsPlaying(false);
              }
            }
          },
          onError: () => {
            if (cancelled) return;
            setHasError(true);
            setIsPlaying(false);
          },
        },
      });
    };

    if (window.YT?.Player) {
      initPlayer();
    } else {
      const prevReady = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        prevReady?.();
        initPlayer();
      };

      const existingScript = document.querySelector(
        'script[src="https://www.youtube.com/iframe_api"]'
      );
      if (!existingScript) {
        const script = document.createElement('script');
        script.src = 'https://www.youtube.com/iframe_api';
        script.async = true;
        document.head.appendChild(script);
      }
    }

    return () => {
      cancelled = true;
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {
          // ignore destroy errors
        }
        playerRef.current = null;
      }
      setIsReady(false);
      setIsPlaying(false);
    };
  }, [applyVolumeToPlayer]);

  // Browser autoplay unlock: start playback on first user gesture if user hasn't paused
  useEffect(() => {
    const unlockOnGesture = () => {
      if (!wantPlayRef.current || isPlayingRef.current) return;
      tryStartPlayback();
    };

    window.addEventListener('pointerdown', unlockOnGesture, { passive: true });
    window.addEventListener('keydown', unlockOnGesture, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlockOnGesture);
      window.removeEventListener('keydown', unlockOnGesture);
    };
  }, [tryStartPlayback]);

  const updateVolume = (nextRaw: number) => {
    const next = Math.max(0, Math.min(100, Math.round(nextRaw)));
    setVolume(next);
    if (next > 0) {
      lastNonZeroVolumeRef.current = next;
    }
    try {
      localStorage.setItem(VOLUME_STORAGE_KEY, String(next));
    } catch {
      // ignore storage errors
    }
    if (playerRef.current && isReady) {
      applyVolumeToPlayer(playerRef.current, next);
    }
  };

  const handleTogglePlay = () => {
    if (!playerRef.current || !isReady) {
      setWantPlay((prev) => !prev);
      return;
    }

    if (isPlaying) {
      setWantPlay(false);
      setIsPlaying(false);
      try {
        playerRef.current.pauseVideo();
      } catch {
        // ignore
      }
    } else {
      setWantPlay(true);
      try {
        applyVolumeToPlayer(playerRef.current, volumeRef.current);
        playerRef.current.playVideo();
      } catch {
        // ignore
      }
    }
  };

  const handleToggleMute = () => {
    if (volume > 0) {
      lastNonZeroVolumeRef.current = volume;
      updateVolume(0);
    } else {
      updateVolume(lastNonZeroVolumeRef.current || 40);
    }
  };

  const VolumeIcon = volume === 0 ? VolumeX : volume < 50 ? Volume1 : Volume2;

  return (
    <div
      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#131E3D] border border-indigo-400/30 text-xs text-slate-200"
      title={
        hasError
          ? 'Không thể tải nhạc nền YouTube'
          : 'Nhạc nền: Nhạc không lời vui tươi'
      }
    >
      {/* Hidden non-zero YouTube IFrame container */}
      <div
        ref={containerRef}
        aria-hidden="true"
        className="fixed -left-[9999px] -top-[9999px] w-[200px] h-[200px] opacity-0 pointer-events-none"
      />

      <button
        type="button"
        onClick={handleTogglePlay}
        className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
          isPlaying
            ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/40'
            : 'bg-[#1B2A52] hover:bg-[#233666] text-slate-200 border border-indigo-400/20'
        }`}
        aria-label={isPlaying ? 'Tạm dừng nhạc nền' : 'Phát nhạc nền'}
      >
        {isPlaying ? (
          <Pause className="w-3.5 h-3.5 text-cyan-300" />
        ) : (
          <Play className="w-3.5 h-3.5 text-cyan-300" />
        )}
        <Music className="w-3.5 h-3.5 text-violet-300 hidden sm:inline" />
        <span className="hidden lg:inline">
          {isPlaying ? 'Nhạc nền' : wantPlay && !isReady ? 'Đang tải' : 'Nhạc nền'}
        </span>
      </button>

      <button
        type="button"
        onClick={handleToggleMute}
        className="p-1 rounded-md hover:bg-[#1E2E5A] text-slate-300 hover:text-cyan-300 transition-colors cursor-pointer shrink-0"
        aria-label={volume === 0 ? 'Bật tiếng nhạc nền' : 'Tắt tiếng nhạc nền'}
      >
        <VolumeIcon className={`w-3.5 h-3.5 ${volume === 0 ? 'text-rose-400' : 'text-cyan-400'}`} />
      </button>

      <button
        type="button"
        onClick={() => updateVolume(volume - 10)}
        disabled={volume <= 0}
        className="p-1 rounded-md hover:bg-[#1E2E5A] disabled:opacity-35 text-slate-300 hover:text-white transition-colors cursor-pointer shrink-0"
        aria-label="Giảm âm lượng nhạc nền"
        title="Giảm âm lượng"
      >
        <Minus className="w-3 h-3" />
      </button>

      <input
        type="range"
        min={0}
        max={100}
        step={5}
        value={volume}
        onChange={(e) => updateVolume(Number(e.target.value))}
        aria-label="Âm lượng nhạc nền"
        className="w-14 sm:w-20 h-1.5 accent-cyan-400 cursor-pointer bg-slate-700 rounded-lg"
      />

      <button
        type="button"
        onClick={() => updateVolume(volume + 10)}
        disabled={volume >= 100}
        className="p-1 rounded-md hover:bg-[#1E2E5A] disabled:opacity-35 text-slate-300 hover:text-white transition-colors cursor-pointer shrink-0"
        aria-label="Tăng âm lượng nhạc nền"
        title="Tăng âm lượng"
      >
        <Plus className="w-3 h-3" />
      </button>

      <span className="font-mono text-[11px] font-semibold text-cyan-300 tabular-nums w-8 text-right shrink-0">
        {volume}%
      </span>
    </div>
  );
};
