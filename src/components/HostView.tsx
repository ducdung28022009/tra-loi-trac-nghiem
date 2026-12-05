import React, { useEffect, useMemo, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import confetti from 'canvas-confetti';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Crown,
  ExternalLink,
  FileSpreadsheet,
  Link2,
  Play,
  RotateCcw,
  Trophy,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { DEFAULT_QUESTIONS } from '../shared/defaultQuestions';
import { OPTION_THEMES } from '../shared/optionMeta';
import type { ClientToServerMessage, QuizQuestion, RoomSnapshot } from '../shared/quizTypes';
import { playBeep, playLeaderboardFanfare, playRevealChime } from '../utils/soundFx';
import { BackgroundMusicControl } from './BackgroundMusicControl';
import { CartoonAvatar } from './CartoonAvatar';
import { QuestionBankModal } from './QuestionBankModal';

interface HostViewProps {
  snapshot: RoomSnapshot | null;
  connected: boolean;
  sendMessage: (msg: ClientToServerMessage) => void;
  onSwitchToPlayer: () => void;
}

const ROSTER_ACCENTS = [
  'border-cyan-500/40 bg-gradient-to-b from-cyan-500/12 to-[#141D38]',
  'border-violet-500/40 bg-gradient-to-b from-violet-500/12 to-[#141D38]',
  'border-amber-500/40 bg-gradient-to-b from-amber-500/12 to-[#141D38]',
  'border-rose-500/40 bg-gradient-to-b from-rose-500/12 to-[#141D38]',
  'border-emerald-500/40 bg-gradient-to-b from-emerald-500/12 to-[#141D38]',
];

const ShapeIcon: React.FC<{ shape: 'triangle' | 'diamond' | 'circle' | 'square' }> = ({ shape }) => {
  if (shape === 'triangle') {
    return (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
        <polygon points="8,2 15,14 1,14" />
      </svg>
    );
  }
  if (shape === 'diamond') {
    return (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
        <polygon points="8,1 15,8 8,15 1,8" />
      </svg>
    );
  }
  if (shape === 'circle') {
    return (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
        <circle cx="8" cy="8" r="6" />
      </svg>
    );
  }
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <rect x="2.5" y="2.5" width="11" height="11" rx="1.5" />
    </svg>
  );
};

const SAVED_QUESTIONS_KEY = 'quiz_saved_questions_v1';
const SAVED_DURATION_KEY = 'quiz_default_duration_v1';
const QUICK_DURATION_OPTIONS = [10, 15, 20, 30, 45, 60] as const;

function loadSavedQuestions(): QuizQuestion[] {
  try {
    const raw = localStorage.getItem(SAVED_QUESTIONS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed as QuizQuestion[];
      }
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_QUESTIONS;
}

function loadSavedDuration(): number {
  try {
    const raw = localStorage.getItem(SAVED_DURATION_KEY);
    if (raw) {
      const n = Number(raw);
      if (Number.isFinite(n) && n >= 5 && n <= 300) {
        return Math.round(n);
      }
    }
  } catch {
    // ignore
  }
  return 15;
}

export const HostView: React.FC<HostViewProps> = ({
  snapshot,
  connected,
  sendMessage,
  onSwitchToPlayer,
}) => {
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [copiedLink, setCopiedLink] = useState(false);
  const [isBankOpen, setIsBankOpen] = useState(false);
  const [localQuestions, setLocalQuestions] = useState<QuizQuestion[]>(loadSavedQuestions);
  const [localDefaultDuration, setLocalDefaultDuration] = useState<number>(loadSavedDuration);
  const [secondsLeft, setSecondsLeft] = useState(15);
  const [customBaseUrl, setCustomBaseUrl] = useState(() => {
    return localStorage.getItem('quiz_public_base_url') ?? '';
  });
  const [showLinkEditor, setShowLinkEditor] = useState(false);

  const prevPhaseRef = useRef<string | null>(null);
  const lastBeepSecRef = useRef<number | null>(null);
  const syncedSavedRef = useRef<string | null>(null);

  const isPrivateDevPreview =
    typeof window !== 'undefined' && window.location.hostname.includes('ais-dev-');

  const joinUrl = useMemo(() => {
    if (!snapshot) return '';
    if (customBaseUrl.trim()) {
      return `${customBaseUrl.trim().replace(/\/+$/, '')}/?join=${snapshot.roomCode}`;
    }
    const cleanPath = window.location.pathname.replace(/index\.html$/, '');
    const normalizedPath = cleanPath.endsWith('/') ? cleanPath : `${cleanPath}/`;
    return `${window.location.origin}${normalizedPath}?join=${snapshot.roomCode}`;
  }, [snapshot, customBaseUrl]);

  // Drift-compensated countdown timer synced with serverNow & questionEndsAt
  useEffect(() => {
    if (!snapshot || snapshot.phase !== 'QUESTION_ACTIVE' || !snapshot.questionEndsAt) {
      setSecondsLeft(snapshot?.questionDurationSec ?? 15);
      lastBeepSecRef.current = null;
      return;
    }

    const clientOffset = snapshot.serverNow - Date.now();
    const updateTimer = () => {
      const serverEstimatedNow = Date.now() + clientOffset;
      const remainingMs = Math.max(0, (snapshot.questionEndsAt ?? 0) - serverEstimatedNow);
      const secs = Math.ceil(remainingMs / 1000);
      setSecondsLeft(secs);

      if (soundEnabled && secs > 0 && secs <= 3 && lastBeepSecRef.current !== secs) {
        lastBeepSecRef.current = secs;
        playBeep(secs === 1 ? 880 : 660, 100, 0.07);
      }
    };

    updateTimer();
    const id = setInterval(updateTimer, 100);
    return () => clearInterval(id);
  }, [
    snapshot?.phase,
    snapshot?.questionEndsAt,
    snapshot?.serverNow,
    snapshot?.questionDurationSec,
    soundEnabled,
  ]);

  // Sound & confetti on phase transitions
  useEffect(() => {
    if (!snapshot) return;
    if (prevPhaseRef.current !== snapshot.phase) {
      if (snapshot.phase === 'QUESTION_REVEAL' && soundEnabled) {
        playRevealChime();
      } else if (snapshot.phase === 'LEADERBOARD' && soundEnabled) {
        playLeaderboardFanfare();
      } else if (snapshot.phase === 'FINAL_PODIUM') {
        if (soundEnabled) playLeaderboardFanfare();
        confetti({
          particleCount: 120,
          spread: 85,
          origin: { y: 0.55 },
        });
      }
      prevPhaseRef.current = snapshot.phase;
    }
  }, [snapshot?.phase, soundEnabled, snapshot]);

  // Sync locally saved custom questions/duration once when room initializes
  useEffect(() => {
    if (!snapshot || syncedSavedRef.current === snapshot.roomCode) return;
    syncedSavedRef.current = snapshot.roomCode;
    const hasSavedQuestions = Boolean(localStorage.getItem(SAVED_QUESTIONS_KEY));
    const hasSavedDuration = Boolean(localStorage.getItem(SAVED_DURATION_KEY));
    if (hasSavedQuestions || hasSavedDuration) {
      sendMessage({
        type: 'HOST_SET_QUESTIONS',
        questions: localQuestions,
        defaultDurationSec: localDefaultDuration,
      });
    }
  }, [snapshot, localQuestions, localDefaultDuration, sendMessage]);

  const handleCopyLink = async () => {
    if (!joinUrl) return;
    try {
      await navigator.clipboard.writeText(joinUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleSaveQuestions = (next: QuizQuestion[], nextDefaultDurationSec: number) => {
    setLocalQuestions(next);
    setLocalDefaultDuration(nextDefaultDurationSec);
    try {
      localStorage.setItem(SAVED_QUESTIONS_KEY, JSON.stringify(next));
      localStorage.setItem(SAVED_DURATION_KEY, String(nextDefaultDurationSec));
    } catch {
      // ignore storage errors
    }
    sendMessage({
      type: 'HOST_SET_QUESTIONS',
      questions: next,
      defaultDurationSec: nextDefaultDurationSec,
    });
  };

  const handleQuickDurationChange = (sec: number) => {
    const updatedQuestions = localQuestions.map((q) => {
      const copy = { ...q };
      delete copy.timeLimitSec;
      return copy;
    });
    setLocalDefaultDuration(sec);
    setLocalQuestions(updatedQuestions);
    try {
      localStorage.setItem(SAVED_DURATION_KEY, String(sec));
      localStorage.setItem(SAVED_QUESTIONS_KEY, JSON.stringify(updatedQuestions));
    } catch {
      // ignore
    }
    sendMessage({ type: 'HOST_SET_DURATION', durationSec: sec, applyToAll: true });
  };

  const handleBaseUrlChange = (val: string) => {
    setCustomBaseUrl(val);
    localStorage.setItem('quiz_public_base_url', val);
  };

  if (!snapshot) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0A1024] p-6">
        <div className="bg-[#111B36] border border-indigo-500/30 rounded-3xl px-8 py-6 text-center">
          <p className="font-display text-lg font-bold text-white tracking-wide">
            Đang khởi tạo phòng thi quản trò...
          </p>
          <p className="text-sm text-slate-300 mt-1">
            {connected ? 'Đang đồng bộ dữ liệu máy chủ' : 'Đang kết nối WebSocket'}
          </p>
        </div>
      </div>
    );
  }

  const players = snapshot.players;
  const readyCount = players.filter((p) => p.isReady).length;
  const answeredCount = players.filter((p) => p.hasAnsweredCurrent).length;
  const totalVotes = snapshot.optionCounts.reduce((a, b) => a + b, 0);
  const currentNum = snapshot.currentQuestionIndex + 1;
  const isCheckpoint5 = currentNum % 5 === 0 && currentNum < snapshot.questionsCount;
  const isFinalQuestion = currentNum >= snapshot.questionsCount;
  const isQuestionScreen =
    snapshot.phase === 'QUESTION_ACTIVE' || snapshot.phase === 'QUESTION_REVEAL';

  const timerRatio = Math.max(0, Math.min(1, secondsLeft / snapshot.questionDurationSec));
  const ringCircumference = 2 * Math.PI * 20;
  const ringStrokeDashoffset = ringCircumference * (1 - timerRatio);
  const timerColor =
    secondsLeft <= 4 ? '#FB7185' : secondsLeft <= 8 ? '#FBBF24' : '#22D3EE';

  const topThree = players.slice(0, 3);
  const podiumOrder =
    topThree.length === 3
      ? [
          {
            player: topThree[1],
            rank: 2,
            heightClass: 'h-28',
            accent:
              'border-cyan-400/55 bg-gradient-to-b from-cyan-400/20 to-[#141E3A]',
          },
          {
            player: topThree[0],
            rank: 1,
            heightClass: 'h-36',
            accent:
              'border-amber-400/80 bg-gradient-to-b from-amber-400/30 to-amber-950/35',
          },
          {
            player: topThree[2],
            rank: 3,
            heightClass: 'h-24',
            accent:
              'border-rose-400/55 bg-gradient-to-b from-rose-500/20 to-[#141E3A]',
          },
        ]
      : topThree.map((p, i) => ({
          player: p,
          rank: i + 1,
          heightClass: i === 0 ? 'h-32' : 'h-24',
          accent:
            i === 0
              ? 'border-amber-400/80 bg-gradient-to-b from-amber-400/30 to-amber-950/35'
              : 'border-cyan-400/50 bg-gradient-to-b from-cyan-400/20 to-[#141E3A]',
        }));

  return (
    <div
      className={`${
        isQuestionScreen ? 'h-dvh overflow-hidden' : 'min-h-screen'
      } flex flex-col bg-[#0A1024] text-slate-100`}
      style={{
        backgroundImage:
          'radial-gradient(ellipse 65% 45% at 15% 0%, rgba(6, 182, 212, 0.2), transparent), radial-gradient(ellipse 60% 45% at 85% 0%, rgba(139, 92, 246, 0.22), transparent), radial-gradient(ellipse 50% 40% at 50% 100%, rgba(37, 99, 235, 0.14), transparent)',
      }}
    >
      {/* Top Spectrum Hairline */}
      <div className="h-[3px] w-full bg-gradient-to-r from-cyan-400 via-blue-500 to-violet-500 shrink-0" />

      {/* Strict 3-Zone Top Bar */}
      <header className="bg-[#0D152E]/90 backdrop-blur-md border-b border-indigo-500/20 sticky top-0 z-30 shrink-0">
        <div
          className={`max-w-7xl mx-auto px-6 ${
            isQuestionScreen ? 'h-14' : 'h-16'
          } flex items-center justify-between gap-8`}
        >
          <span className="font-display text-xl font-extrabold tracking-tight bg-gradient-to-r from-cyan-300 via-white to-violet-300 bg-clip-text text-transparent whitespace-nowrap shrink-0">
            Đấu Trường Trắc Nghiệm
          </span>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
            <button
              type="button"
              onClick={() => setIsBankOpen(true)}
              disabled={snapshot.phase !== 'LOBBY_QR' && snapshot.phase !== 'READY_CHECK'}
              className="hover:text-cyan-300 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Bộ câu hỏi ({snapshot.questionsCount})
            </button>
            <button
              type="button"
              onClick={onSwitchToPlayer}
              className="hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Giao diện người chơi
            </button>
            <button
              type="button"
              onClick={() => setSoundEnabled((v) => !v)}
              className="inline-flex items-center gap-1.5 hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-cyan-400" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-500" />
              )}
              {soundEnabled ? 'Hiệu ứng: Bật' : 'Hiệu ứng: Tắt'}
            </button>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <BackgroundMusicControl />
            <button
              type="button"
              onClick={() => sendMessage({ type: 'HOST_RESET_GAME' })}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#162244] hover:bg-[#1E2D59] border border-indigo-400/30 text-slate-100 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 text-cyan-400" />
              <span className="hidden sm:inline">Về màn hình QR</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Stage */}
      <main
        className={`flex-1 w-full mx-auto ${
          isQuestionScreen
            ? 'min-h-0 max-w-6xl px-6 py-4 flex flex-col justify-between gap-3'
            : 'max-w-7xl px-6 py-8'
        }`}
      >
        {/* PHASE 1: LOBBY_QR */}
        {snapshot.phase === 'LOBBY_QR' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* Left Column: QR Code & Room Info */}
            <div className="lg:col-span-5 bg-gradient-to-b from-[#162347] via-[#111B36] to-[#0D152B] border border-cyan-500/30 rounded-3xl p-8 flex flex-col justify-between shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)]">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-cyan-300">
                  <span>Máy quản trò</span>
                  <span aria-hidden="true">·</span>
                  <span>Vào chơi ngay không cần tài khoản</span>
                </div>
                <h1 className="font-display text-3xl font-extrabold text-white tracking-wide mt-2">
                  Quét mã để vào phòng thi
                </h1>
                <p className="text-slate-300 text-sm mt-2 leading-relaxed">
                  Các đội quét mã QR bằng camera điện thoại, nhập tên đội và thiết kế nhân vật hoạt hình để tham gia ngay.
                </p>

                <div className="mt-6 flex flex-col items-center bg-gradient-to-b from-[#101A38] to-[#0A1126] border border-indigo-400/35 rounded-2xl p-6">
                  <div className="bg-white p-4 rounded-2xl shadow-xl shadow-cyan-500/15 ring-4 ring-cyan-400/20">
                    <QRCodeSVG value={joinUrl} size={212} level="M" includeMargin={false} />
                  </div>
                  <div className="mt-4 text-center">
                    <p className="text-xs font-medium text-slate-400">Mã phòng tham gia</p>
                    <p className="font-mono text-3xl font-bold tracking-widest bg-gradient-to-r from-cyan-300 via-white to-violet-300 bg-clip-text text-transparent tabular-nums mt-0.5">
                      {snapshot.roomCode}
                    </p>
                  </div>
                </div>

                {(isPrivateDevPreview || showLinkEditor) && (
                  <div className="mt-4 p-3.5 rounded-2xl bg-amber-500/15 border border-amber-400/40 text-xs text-amber-100 space-y-2">
                    <p className="leading-relaxed">
                      {isPrivateDevPreview && !customBaseUrl
                        ? 'Bạn đang ở liên kết nháp riêng tư. Để điện thoại quét QR vào thẳng không bị hỏi đăng nhập Google, hãy mở bản Chia sẻ công khai hoặc dán link công khai vào đây:'
                        : 'Đang tùy chỉnh tên miền liên kết QR công khai:'}
                    </p>
                    <input
                      type="url"
                      value={customBaseUrl}
                      onChange={(e) => handleBaseUrlChange(e.target.value)}
                      placeholder="https://ais-pre-..."
                      className="w-full px-3 py-2 rounded-lg bg-[#080D1A] border border-slate-700 font-mono text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-400"
                    />
                  </div>
                )}
              </div>

              <div className="mt-6 space-y-2.5">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-indigo-400/30 bg-[#172447] hover:bg-[#1E2E5A] text-slate-100 text-sm font-semibold transition-colors cursor-pointer"
                  >
                    {copiedLink ? (
                      <Check className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <Copy className="w-4 h-4 text-cyan-400" />
                    )}
                    {copiedLink ? 'Đã sao chép liên kết' : 'Sao chép liên kết'}
                  </button>
                  <a
                    href={joinUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-indigo-400/30 bg-[#172447] hover:bg-[#1E2E5A] text-slate-100 text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                  >
                    <ExternalLink className="w-4 h-4 text-violet-300" />
                    Mở tab thử
                  </a>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsBankOpen(true)}
                    className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#172447] hover:bg-[#1E2E5A] border border-indigo-400/30 text-slate-100 text-sm font-semibold transition-colors cursor-pointer"
                  >
                    <FileSpreadsheet className="w-4 h-4 text-amber-400" />
                    Sửa câu hỏi, đáp án & thời gian ({snapshot.questionsCount} câu)
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowLinkEditor((v) => !v)}
                    title="Chỉnh link QR công khai"
                    className="min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#172447] hover:bg-[#1E2E5A] border border-indigo-400/30 text-slate-200 hover:text-white text-sm font-semibold transition-colors cursor-pointer shrink-0"
                  >
                    <Link2 className="w-4 h-4 text-cyan-400" />
                  </button>
                </div>
              </div>
            </div>

            {/* Right Column: Live Joined Players */}
            <div className="lg:col-span-7 bg-gradient-to-b from-[#162347] via-[#111B36] to-[#0D152B] border border-violet-500/30 rounded-3xl p-8 flex flex-col justify-between shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)]">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-indigo-500/20">
                  <div>
                    <h2 className="font-display text-2xl font-bold text-white tracking-wide">
                      Các đội đã tham gia
                    </h2>
                    <p className="text-sm text-slate-300 mt-0.5 tabular-nums">
                      {players.length} đội trong phòng chờ · {snapshot.questionsCount} câu hỏi ·{' '}
                      {snapshot.hasCustomQuestionTimes
                        ? 'Thời gian riêng từng câu'
                        : `${snapshot.defaultDurationSec ?? snapshot.questionDurationSec} giây/câu`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-sm font-semibold text-cyan-300 tabular-nums">
                    <Users className="w-4 h-4" />
                    <span>{players.length} đội</span>
                  </div>
                </div>

                {/* Quick Time Per Question Selector */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 bg-[#0F1833] border border-indigo-400/25 rounded-2xl px-4 py-2.5">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300">
                    <Clock className="w-3.5 h-3.5" />
                    Thời gian mỗi câu:
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {QUICK_DURATION_OPTIONS.map((sec) => {
                      const active =
                        !snapshot.hasCustomQuestionTimes &&
                        (snapshot.defaultDurationSec ?? snapshot.questionDurationSec) === sec;
                      return (
                        <button
                          key={sec}
                          type="button"
                          onClick={() => handleQuickDurationChange(sec)}
                          className={`px-2.5 py-1 rounded-lg font-mono text-xs font-bold transition-colors cursor-pointer ${
                            active
                              ? 'bg-cyan-500 text-slate-950'
                              : 'bg-[#18264C] text-slate-200 hover:bg-[#223466]'
                          }`}
                        >
                          {sec}s
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => setIsBankOpen(true)}
                      className="px-2.5 py-1 rounded-lg bg-[#18264C] hover:bg-[#223466] border border-indigo-400/30 text-amber-300 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      {snapshot.hasCustomQuestionTimes ? 'Đang tùy chỉnh từng câu' : 'Tùy chỉnh từng câu'}
                    </button>
                  </div>
                </div>

                {players.length === 0 ? (
                  <div className="py-20 text-center">
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-violet-500/20 border border-cyan-400/30 text-cyan-300 flex items-center justify-center mx-auto mb-4">
                      <Users className="w-8 h-8" />
                    </div>
                    <p className="font-display text-lg font-bold text-white">
                      Đang chờ các đội quét mã QR...
                    </p>
                    <p className="text-sm text-slate-300 max-w-md mx-auto mt-1.5">
                      Khi người chơi quét mã QR, nhập tên đội và tạo nhân vật hoạt hình, tên và hình đại diện sẽ hiện lần lượt tại đây.
                    </p>
                  </div>
                ) : (
                  <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 max-h-[430px] overflow-y-auto pr-1">
                    {players.map((p, idx) => (
                      <motion.div
                        key={p.id}
                        initial={{ opacity: 0, scale: 0.92 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.2 }}
                        className={`flex flex-col items-center text-center p-3.5 rounded-2xl border ${
                          ROSTER_ACCENTS[idx % ROSTER_ACCENTS.length]
                        }`}
                      >
                        <CartoonAvatar avatar={p.avatar} size={76} />
                        <p className="mt-2.5 text-sm font-bold text-white truncate w-full">
                          {p.name}
                        </p>
                        <p className="text-xs text-slate-300 mt-0.5 tabular-nums">
                          #{idx + 1} · {p.connected ? 'Trực tuyến' : 'Mất kết nối'}
                        </p>
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-8 pt-6 border-t border-indigo-500/20 flex flex-wrap items-center justify-between gap-4">
                <p className="text-sm text-slate-300">
                  Khi các đội đã vào đủ, bấm để chuyển sang trang chuẩn bị.
                </p>
                <button
                  type="button"
                  onClick={() => sendMessage({ type: 'HOST_GO_READY' })}
                  className="min-h-[52px] inline-flex items-center gap-2.5 px-7 py-3 rounded-2xl bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 hover:from-cyan-400 hover:via-blue-500 hover:to-indigo-500 text-white font-display text-base font-bold shadow-lg shadow-blue-600/30 transition-all whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Bắt đầu — Tới trang chuẩn bị
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* PHASE 2: READY_CHECK (Trang chuẩn bị) */}
        {snapshot.phase === 'READY_CHECK' && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22 }}
            className="bg-gradient-to-b from-[#162347] via-[#111B36] to-[#0D152B] border border-indigo-400/35 rounded-3xl p-8 max-w-5xl mx-auto shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)]"
          >
            <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-indigo-500/20">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-cyan-300">
                  <span>Trang chuẩn bị</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{snapshot.questionsCount} câu hỏi</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {snapshot.hasCustomQuestionTimes
                      ? 'Thời gian theo từng câu'
                      : `${snapshot.defaultDurationSec ?? snapshot.questionDurationSec} giây mỗi câu`}
                  </span>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => setIsBankOpen(true)}
                    className="underline decoration-cyan-400/50 hover:text-white cursor-pointer"
                  >
                    Sửa câu hỏi & thời gian
                  </button>
                </div>
                <h1 className="font-display text-3xl font-extrabold text-white tracking-wide mt-2">
                  Các đội đang chuẩn bị vào thi
                </h1>
              </div>

              <div className="text-right tabular-nums">
                <p className="text-xs font-medium text-slate-300">Trạng thái sẵn sàng</p>
                <p className="font-mono text-2xl font-bold text-emerald-400">
                  {readyCount} / {players.length} đội
                </p>
              </div>
            </div>

            {players.length === 0 ? (
              <div className="py-12 text-center text-slate-300">
                Chưa có đội nào trong phòng. Bạn có thể quay lại màn hình QR hoặc bắt đầu ngay.
              </div>
            ) : (
              <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {players.map((p) => (
                  <div
                    key={p.id}
                    className={`flex flex-col items-center p-4 rounded-2xl border transition-colors ${
                      p.isReady
                        ? 'border-emerald-400/75 bg-gradient-to-b from-emerald-500/25 to-emerald-950/35'
                        : 'border-indigo-400/30 bg-[#162244]'
                    }`}
                  >
                    <CartoonAvatar avatar={p.avatar} size={72} />
                    <p className="mt-2.5 text-sm font-bold text-white truncate w-full text-center">
                      {p.name}
                    </p>
                    <span
                      className={`mt-1 inline-flex items-center gap-1 text-xs font-semibold ${
                        p.isReady ? 'text-emerald-300' : 'text-slate-300'
                      }`}
                    >
                      {p.isReady && <CheckCircle2 className="w-3.5 h-3.5" />}
                      {p.isReady ? 'Đã sẵn sàng' : 'Đang chuẩn bị'}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-8 pt-6 border-t border-indigo-500/20 flex flex-wrap items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => sendMessage({ type: 'HOST_RESET_GAME' })}
                className="min-h-[48px] px-5 py-2.5 rounded-xl border border-indigo-400/30 bg-[#162244] hover:bg-[#1E2E5A] text-slate-100 text-sm font-semibold cursor-pointer"
              >
                Quay lại mã QR
              </button>

              <button
                type="button"
                onClick={() => sendMessage({ type: 'HOST_START_QUESTION' })}
                className="min-h-[52px] inline-flex items-center gap-2.5 px-8 py-3 rounded-2xl bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 hover:from-cyan-400 hover:via-blue-500 hover:to-indigo-500 text-white font-display text-base font-bold shadow-lg shadow-blue-600/30 transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="w-5 h-5 fill-current" />
                Vào trang câu hỏi (Câu 1)
              </button>
            </div>
          </motion.div>
        )}

        {/* PHASE 3 & 4: QUESTION_ACTIVE & QUESTION_REVEAL (Strictly Fits Inside 1 Page) */}
        {isQuestionScreen && snapshot.currentQuestion && (
          <>
            {/* Top Telemetry + Progress Bar */}
            <div className="shrink-0 space-y-2">
              <div className="bg-gradient-to-r from-[#162347] via-[#131F40] to-[#1A2147] border border-indigo-400/30 rounded-2xl px-5 py-2.5 flex items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-3 text-sm font-semibold text-slate-300 tabular-nums">
                  <span className="text-cyan-300 font-bold">
                    Câu {currentNum} / {snapshot.questionsCount}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Chặng {Math.floor(snapshot.currentQuestionIndex / 5) + 1}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-violet-300">
                    Đã trả lời: {answeredCount}/{players.length}
                  </span>
                </div>

                {snapshot.phase === 'QUESTION_ACTIVE' ? (
                  <div className="relative w-12 h-12 flex items-center justify-center shrink-0">
                    <svg className="w-12 h-12 -rotate-90" viewBox="0 0 48 48">
                      <circle
                        cx="24"
                        cy="24"
                        r="20"
                        fill="none"
                        stroke="rgba(148,163,184,0.2)"
                        strokeWidth="4"
                      />
                      <circle
                        cx="24"
                        cy="24"
                        r="20"
                        fill="none"
                        stroke={timerColor}
                        strokeWidth="4"
                        strokeLinecap="round"
                        strokeDasharray={ringCircumference}
                        strokeDashoffset={ringStrokeDashoffset}
                        style={{ transition: 'stroke-dashoffset 0.15s linear, stroke 0.2s ease' }}
                      />
                    </svg>
                    <span
                      className={`absolute font-mono text-base font-bold tabular-nums ${
                        secondsLeft <= 4
                          ? 'text-rose-400'
                          : secondsLeft <= 8
                            ? 'text-amber-300'
                            : 'text-cyan-300'
                      }`}
                    >
                      {secondsLeft}
                    </span>
                  </div>
                ) : (
                  <div className="inline-flex items-center gap-2 text-emerald-400 font-semibold text-sm shrink-0">
                    <CheckCircle2 className="w-5 h-5" />
                    Hết giờ · Đã công bố đáp án đúng
                  </div>
                )}
              </div>

              {snapshot.phase === 'QUESTION_ACTIVE' && (
                <div className="h-2 w-full bg-slate-800/90 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-200 ${
                      secondsLeft <= 4
                        ? 'bg-gradient-to-r from-rose-500 to-pink-500'
                        : secondsLeft <= 8
                          ? 'bg-gradient-to-r from-amber-400 to-orange-500'
                          : 'bg-gradient-to-r from-cyan-400 via-blue-500 to-violet-500'
                    }`}
                    style={{
                      width: `${Math.max(0, Math.min(100, (secondsLeft / snapshot.questionDurationSec) * 100))}%`,
                    }}
                  />
                </div>
              )}
            </div>

            {/* Question Prompt (Adaptive Clamp Size) */}
            <motion.div
              key={snapshot.currentQuestion.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className="shrink-0 bg-gradient-to-br from-[#1B2A54] via-[#142042] to-[#101834] border border-cyan-400/35 rounded-3xl px-7 py-5 text-center shadow-[inset_0_1px_0_0_rgba(255,255,255,0.1)]"
            >
              <h1 className="font-display text-[clamp(1.2rem,2.1vw,2rem)] font-extrabold text-white leading-snug tracking-wide">
                {snapshot.currentQuestion.question}
              </h1>
            </motion.div>

            {/* 4 Answer Cards (Fills Remaining Viewport Height Evenly) */}
            <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {snapshot.currentQuestion.options.map((optText, idx) => {
                const theme = OPTION_THEMES[idx];
                const isReveal = snapshot.phase === 'QUESTION_REVEAL';
                const isCorrect = snapshot.currentQuestion?.correctIndex === idx;
                const votes = snapshot.optionCounts[idx] ?? 0;
                const pct = totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 0;

                return (
                  <div
                    key={idx}
                    className={`h-full min-h-0 rounded-2xl border px-5 py-3.5 flex flex-col justify-center transition-all ${
                      isReveal
                        ? isCorrect
                          ? 'border-emerald-400 bg-gradient-to-br from-emerald-500/35 via-teal-900/40 to-[#0E2026] ring-2 ring-emerald-400/40'
                          : 'border-slate-800 bg-[#0F172A]/80 opacity-45'
                        : theme.cardSurface
                    }`}
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <span
                          className={`w-11 h-11 rounded-xl flex items-center justify-center font-display font-bold text-lg shrink-0 ${
                            isReveal && isCorrect
                              ? 'bg-gradient-to-br from-emerald-400 to-teal-600 text-slate-950 shadow-lg shadow-emerald-500/35'
                              : theme.badgeBg
                          }`}
                        >
                          <ShapeIcon shape={theme.shape} />
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
                            <span>Đáp án {theme.letter}</span>
                            {isReveal && isCorrect && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-emerald-300 font-bold">Đáp án đúng</span>
                              </>
                            )}
                          </div>
                          <p className="text-[clamp(0.95rem,1.25vw,1.25rem)] font-bold text-white mt-0.5 leading-snug">
                            {optText}
                          </p>
                        </div>
                      </div>

                      {isReveal && (
                        <div className="text-right font-mono tabular-nums shrink-0">
                          <span className="text-lg font-bold text-white">{votes}</span>
                          <p className="text-xs text-slate-300">{pct}%</p>
                        </div>
                      )}
                    </div>

                    {isReveal && (
                      <div className="mt-2.5 h-2 w-full bg-slate-900/80 rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all duration-300 ${
                            isCorrect ? 'bg-emerald-400' : theme.barFill
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Host Next Action Bar (Always Pinned Inside Single Page) */}
            <div className="shrink-0 flex items-center justify-between pt-1">
              {snapshot.phase === 'QUESTION_ACTIVE' ? (
                <>
                  <p className="text-sm text-slate-300 tabular-nums">
                    Hết {snapshot.questionDurationSec} giây hệ thống sẽ tự động hiện đáp án.
                  </p>
                  <button
                    type="button"
                    onClick={() => sendMessage({ type: 'HOST_REVEAL_NOW' })}
                    className="min-h-[44px] px-5 py-2 rounded-xl border border-indigo-400/35 bg-[#162244] hover:bg-[#1E2E5A] text-slate-100 text-sm font-semibold cursor-pointer"
                  >
                    Hiện đáp án sớm
                  </button>
                </>
              ) : (
                <div className="w-full flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() => sendMessage({ type: 'HOST_NEXT_STEP' })}
                    className="min-h-[48px] inline-flex items-center gap-2.5 px-8 py-2.5 rounded-2xl bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 hover:from-cyan-400 hover:via-blue-500 hover:to-indigo-500 text-white font-display text-base font-bold shadow-lg shadow-blue-600/30 transition-all whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {isFinalQuestion
                      ? 'Xem bảng xếp hạng chung cuộc'
                      : isCheckpoint5
                        ? `Xem bảng xếp hạng (Sau câu ${currentNum})`
                        : `Câu tiếp theo (Câu ${currentNum + 1})`}
                    <ArrowRight className="w-5 h-5" />
                  </button>
                </div>
              )}
            </div>
          </>
        )}

        {/* PHASE 5 & 6: LEADERBOARD (Mỗi 5 câu) & FINAL_PODIUM */}
        {(snapshot.phase === 'LEADERBOARD' || snapshot.phase === 'FINAL_PODIUM') && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="max-w-5xl mx-auto bg-gradient-to-b from-[#162347] via-[#111B36] to-[#0D152B] border border-amber-400/30 rounded-3xl p-8 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)]"
          >
            <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-indigo-500/20">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
                  <span>
                    {snapshot.phase === 'FINAL_PODIUM'
                      ? 'Kết thúc trò chơi'
                      : `Bảng xếp hạng sau câu ${currentNum}`}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums text-cyan-300">{players.length} đội tham gia</span>
                </div>
                <h1 className="font-display text-3xl font-extrabold text-white tracking-wide mt-2 flex items-center gap-3">
                  <Trophy className="w-8 h-8 text-amber-400 shrink-0" />
                  {snapshot.phase === 'FINAL_PODIUM'
                    ? 'Bảng xếp hạng chung cuộc các đội'
                    : `Bảng xếp hạng chặng ${Math.ceil(currentNum / 5)}`}
                </h1>
              </div>

              {snapshot.phase === 'LEADERBOARD' ? (
                <button
                  type="button"
                  onClick={() => sendMessage({ type: 'HOST_NEXT_STEP' })}
                  className="min-h-[52px] inline-flex items-center gap-2 px-7 py-3 rounded-2xl bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 hover:from-cyan-400 hover:via-blue-500 hover:to-indigo-500 text-white font-display text-base font-bold shadow-lg shadow-blue-600/30 transition-all whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Tiếp tục câu {currentNum + 1}
                  <ArrowRight className="w-5 h-5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => sendMessage({ type: 'HOST_RESET_GAME' })}
                  className="min-h-[52px] inline-flex items-center gap-2 px-7 py-3 rounded-2xl bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 hover:from-cyan-400 hover:via-blue-500 hover:to-indigo-500 text-white font-display text-base font-bold shadow-lg shadow-blue-600/30 transition-all whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-5 h-5" />
                  Chơi lại ván mới
                </button>
              )}
            </div>

            {players.length === 0 ? (
              <div className="py-16 text-center text-slate-300">
                Chưa có đội nào ghi điểm.
              </div>
            ) : (
              <div className="mt-8 space-y-8">
                {/* Podium Showcase on FINAL_PODIUM */}
                {snapshot.phase === 'FINAL_PODIUM' && topThree.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end pt-4 pb-2">
                    {podiumOrder.map((entry) => (
                      <motion.div
                        key={entry.player.id}
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.25, delay: entry.rank * 0.06 }}
                        className="flex flex-col items-center text-center"
                      >
                        <div className="relative mb-3">
                          {entry.rank === 1 && (
                            <Crown className="w-8 h-8 text-amber-400 mx-auto mb-1" />
                          )}
                          <CartoonAvatar
                            avatar={entry.player.avatar}
                            size={entry.rank === 1 ? 104 : 84}
                          />
                        </div>
                        <p className="font-display text-lg font-bold text-white truncate max-w-full">
                          {entry.player.name}
                        </p>
                        <p className="font-mono text-sm font-bold text-amber-300 tabular-nums mt-0.5 mb-3">
                          {entry.player.score.toLocaleString('vi-VN')} điểm
                        </p>
                        <div
                          className={`w-full rounded-t-2xl border-t border-x flex flex-col items-center justify-center ${entry.heightClass} ${entry.accent}`}
                        >
                          <div className="flex items-center gap-1.5 font-display text-2xl font-extrabold text-white tabular-nums">
                            <Award
                              className={`w-5 h-5 ${
                                entry.rank === 1
                                  ? 'text-amber-400'
                                  : entry.rank === 2
                                    ? 'text-cyan-300'
                                    : 'text-rose-400'
                              }`}
                            />
                            Hạng {entry.rank}
                          </div>
                          <p className="text-xs text-slate-200 mt-1 tabular-nums">
                            Đúng {entry.player.correctCount}/{snapshot.questionsCount} câu
                          </p>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}

                {/* Full Ranked List */}
                <div className="space-y-3">
                  {players.map((p, idx) => {
                    const rank = idx + 1;
                    const isTop3 = rank <= 3;
                    return (
                      <div
                        key={p.id}
                        className={`flex items-center justify-between gap-4 p-4 rounded-2xl border ${
                          rank === 1
                            ? 'border-amber-400/70 bg-gradient-to-r from-amber-500/20 via-[#182447] to-[#131D38]'
                            : rank === 2
                              ? 'border-cyan-400/55 bg-gradient-to-r from-cyan-500/15 via-[#172345] to-[#131D38]'
                              : rank === 3
                                ? 'border-rose-400/55 bg-gradient-to-r from-rose-500/15 via-[#172345] to-[#131D38]'
                                : 'border-indigo-500/25 bg-[#15203E]'
                        }`}
                      >
                        <div className="flex items-center gap-4 min-w-0">
                          <span
                            className={`w-10 h-10 rounded-xl font-mono text-base font-bold flex items-center justify-center tabular-nums shrink-0 ${
                              rank === 1
                                ? 'bg-gradient-to-br from-amber-300 to-amber-500 text-slate-950'
                                : rank === 2
                                  ? 'bg-gradient-to-br from-cyan-300 to-blue-400 text-slate-950'
                                  : isTop3
                                    ? 'bg-gradient-to-br from-rose-300 to-rose-500 text-slate-950'
                                    : 'bg-slate-800 text-slate-200'
                            }`}
                          >
                            {rank}
                          </span>
                          <CartoonAvatar avatar={p.avatar} size={56} />
                          <div className="min-w-0">
                            <p className="font-display text-lg font-bold text-white truncate">
                              {p.name}
                            </p>
                            <p className="text-xs text-slate-300 tabular-nums">
                              Đúng {p.correctCount}/{currentNum} câu
                            </p>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <p className="font-mono text-2xl font-bold text-white tabular-nums">
                            {p.score.toLocaleString('vi-VN')}
                          </p>
                          <p className="text-xs text-slate-300">điểm</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </motion.div>
        )}
      </main>

      <QuestionBankModal
        isOpen={isBankOpen}
        questions={localQuestions}
        defaultDurationSec={localDefaultDuration}
        onClose={() => setIsBankOpen(false)}
        onSaveQuestions={handleSaveQuestions}
      />
    </div>
  );
};
