import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Edit3,
  Hourglass,
  Trophy,
  XCircle,
} from 'lucide-react';
import { createRandomAvatar } from '../shared/avatarPresets';
import { OPTION_THEMES } from '../shared/optionMeta';
import type {
  AvatarConfig,
  ClientToServerMessage,
  RoomSnapshot,
} from '../shared/quizTypes';
import { AvatarBuilder } from './AvatarBuilder';
import { CartoonAvatar } from './CartoonAvatar';

interface PlayerViewProps {
  initialRoomCode: string;
  playerId: string;
  snapshot: RoomSnapshot | null;
  hasJoined: boolean;
  errorMessage: string | null;
  sendMessage: (msg: ClientToServerMessage) => void;
  onClearError: () => void;
  onSwitchToHost?: () => void;
}

export const PlayerView: React.FC<PlayerViewProps> = ({
  initialRoomCode,
  playerId,
  snapshot,
  hasJoined,
  errorMessage,
  sendMessage,
  onClearError,
  onSwitchToHost,
}) => {
  const [roomCode, setRoomCode] = useState(initialRoomCode);
  const [name, setName] = useState(() => sessionStorage.getItem('quiz_player_name') ?? '');
  const [avatar, setAvatar] = useState<AvatarConfig>(() => {
    try {
      const saved = sessionStorage.getItem('quiz_player_avatar');
      if (saved) return JSON.parse(saved) as AvatarConfig;
    } catch {
      // ignore
    }
    return createRandomAvatar();
  });
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(15);

  useEffect(() => {
    if (initialRoomCode) {
      setRoomCode(initialRoomCode);
    }
  }, [initialRoomCode]);

  // Drift-compensated timer during QUESTION_ACTIVE
  useEffect(() => {
    if (!snapshot || snapshot.phase !== 'QUESTION_ACTIVE' || !snapshot.questionEndsAt) {
      setSecondsLeft(snapshot?.questionDurationSec ?? 15);
      return;
    }
    const clientOffset = snapshot.serverNow - Date.now();
    const tick = () => {
      const serverNow = Date.now() + clientOffset;
      const rem = Math.max(0, (snapshot.questionEndsAt ?? 0) - serverNow);
      setSecondsLeft(Math.ceil(rem / 1000));
    };
    tick();
    const id = setInterval(tick, 100);
    return () => clearInterval(id);
  }, [snapshot?.phase, snapshot?.questionEndsAt, snapshot?.serverNow, snapshot?.questionDurationSec]);

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onClearError();
    setLocalError(null);
    const cleanCode = roomCode.trim().toUpperCase();
    const cleanName = name.trim() || `Đội ${Math.floor(10 + Math.random() * 90)}`;
    if (!cleanCode) {
      setLocalError('Vui lòng nhập mã phòng từ màn hình quản trò.');
      return;
    }
    setName(cleanName);
    sessionStorage.setItem('quiz_player_name', cleanName);
    sessionStorage.setItem('quiz_player_avatar', JSON.stringify(avatar));
    sessionStorage.setItem('quiz_player_room', cleanCode);
    setIsEditingProfile(false);
    sendMessage({
      type: 'PLAYER_JOIN',
      roomCode: cleanCode,
      playerId,
      name: cleanName,
      avatar,
    });
  };

  const me = snapshot?.players.find((p) => p.id === playerId) ?? null;
  const myRank = snapshot ? snapshot.players.findIndex((p) => p.id === playerId) + 1 : 0;

  // STEP 1: Instant Join & Cartoon Avatar Builder (No Login Required)
  if (!hasJoined || isEditingProfile || !snapshot || !me) {
    return (
      <div
        className="min-h-screen bg-[#0A1024] text-slate-100 pb-24"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 80% 45% at 20% 0%, rgba(6, 182, 212, 0.2), transparent), radial-gradient(ellipse 70% 40% at 85% 0%, rgba(139, 92, 246, 0.2), transparent)',
        }}
      >
        <div className="h-[3px] w-full bg-gradient-to-r from-cyan-400 via-blue-500 to-violet-500" />
        <header className="bg-[#0D152E]/90 backdrop-blur-md border-b border-indigo-500/20 sticky top-0 z-30">
          <div className="max-w-3xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
            <span className="font-display text-lg font-extrabold bg-gradient-to-r from-cyan-300 via-white to-violet-300 bg-clip-text text-transparent whitespace-nowrap shrink-0">
              Đấu Trường Trắc Nghiệm
            </span>
            {onSwitchToHost && (
              <button
                type="button"
                onClick={onSwitchToHost}
                className="text-xs font-semibold text-cyan-300 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                Mở máy quản trò
              </button>
            )}
          </div>
        </header>

        <main className="max-w-3xl mx-auto px-4 py-6 space-y-5">
          <div>
            <p className="text-xs font-semibold text-cyan-300">
              Không cần tài khoản hay đăng nhập · Vào chơi ngay
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white tracking-wide mt-1">
              Tham gia phòng thi
            </h1>
            <p className="text-sm text-slate-300 mt-1">
              Nhập tên đội (hoặc để trống để tạo tên tự động) và thiết kế nhân vật hoạt hình của bạn.
            </p>
          </div>

          {(errorMessage || localError) && (
            <div className="p-4 rounded-2xl bg-rose-950/60 border border-rose-500/50 text-rose-200 text-sm font-medium">
              {localError || errorMessage}
            </div>
          )}

          <form id="join-form" onSubmit={handleJoinSubmit} className="space-y-5">
            <div className="bg-gradient-to-b from-[#162347] to-[#0E162B] border border-cyan-500/30 rounded-3xl p-4 sm:p-6 grid grid-cols-1 sm:grid-cols-12 gap-4">
              <div className="sm:col-span-4">
                <label
                  htmlFor="room-code-input"
                  className="block text-xs font-semibold text-cyan-300 mb-1.5"
                >
                  Mã phòng
                </label>
                <input
                  id="room-code-input"
                  type="text"
                  value={roomCode}
                  onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                  placeholder="VD: AB12"
                  maxLength={8}
                  className="w-full min-h-[48px] px-4 rounded-xl border border-indigo-400/35 bg-[#090F22] font-mono text-base font-bold tracking-widest uppercase text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-400"
                />
              </div>

              <div className="sm:col-span-8">
                <label
                  htmlFor="player-name-input"
                  className="block text-xs font-semibold text-cyan-300 mb-1.5"
                >
                  Tên đội / Tên của bạn
                </label>
                <input
                  id="player-name-input"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nhập tên đội hoặc biệt danh..."
                  maxLength={24}
                  className="w-full min-h-[48px] px-4 rounded-xl border border-indigo-400/35 bg-[#090F22] text-base font-semibold text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-400"
                />
              </div>
            </div>

            <AvatarBuilder value={avatar} onChange={setAvatar} />
          </form>
        </main>

        {/* Sticky Bottom CTA */}
        <div className="fixed bottom-0 left-0 right-0 z-30 bg-[#0D152E]/95 backdrop-blur-md border-t border-indigo-500/25 p-3">
          <div className="max-w-3xl mx-auto flex items-center gap-3">
            {isEditingProfile && (
              <button
                type="button"
                onClick={() => setIsEditingProfile(false)}
                className="min-h-[48px] px-5 rounded-xl border border-indigo-400/35 bg-[#162244] text-slate-200 font-semibold text-sm cursor-pointer"
              >
                Quay lại
              </button>
            )}
            <button
              type="submit"
              form="join-form"
              className="flex-1 min-h-[48px] rounded-xl bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 hover:from-cyan-400 hover:via-blue-500 hover:to-indigo-500 active:scale-[0.99] text-white font-display text-base font-bold shadow-lg shadow-blue-600/30 flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              {isEditingProfile ? 'Lưu thay đổi' : 'Tiếp tục vào trang chờ'}
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isQuestionScreen = snapshot.phase === 'QUESTION_ACTIVE';

  // STEP 2+: Connected In-Room States
  return (
    <div
      className={`${
        isQuestionScreen ? 'h-dvh overflow-hidden' : 'min-h-screen'
      } flex flex-col bg-[#0A1024] text-slate-100`}
      style={{
        backgroundImage:
          'radial-gradient(ellipse 80% 45% at 20% 0%, rgba(6, 182, 212, 0.18), transparent), radial-gradient(ellipse 70% 40% at 85% 0%, rgba(139, 92, 246, 0.18), transparent)',
      }}
    >
      <div className="h-[3px] w-full bg-gradient-to-r from-cyan-400 via-blue-500 to-violet-500 shrink-0" />

      {/* Compact Top App Bar (<= 52px) */}
      <header className="bg-[#0D152E]/90 backdrop-blur-md border-b border-indigo-500/20 sticky top-0 z-30 h-12 shrink-0">
        <div className="max-w-3xl mx-auto px-4 h-full flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <CartoonAvatar avatar={me.avatar} size={32} />
            <span className="font-display font-bold text-white truncate">{me.name}</span>
          </div>

          <div className="flex items-center gap-3 text-xs font-semibold text-slate-300 tabular-nums shrink-0">
            <span className="text-cyan-300">Phòng {snapshot.roomCode}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-sm font-bold text-amber-300">
              {me.score.toLocaleString('vi-VN')} đ
            </span>
          </div>
        </div>
      </header>

      <main
        className={`flex-1 w-full mx-auto max-w-3xl ${
          isQuestionScreen
            ? 'min-h-0 px-3.5 py-3 flex flex-col gap-2.5'
            : 'px-4 py-6 flex flex-col justify-center'
        }`}
      >
        {/* LOBBY_QR: Waiting Room */}
        {snapshot.phase === 'LOBBY_QR' && (
          <div className="bg-gradient-to-b from-[#162347] via-[#111B36] to-[#0D152B] border border-cyan-500/35 rounded-3xl p-6 sm:p-8 text-center">
            <div className="flex justify-center">
              <CartoonAvatar avatar={me.avatar} size={128} />
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white tracking-wide mt-5">
              Xin chào, {me.name}!
            </h1>
            <p className="text-slate-300 text-sm sm:text-base mt-2 max-w-md mx-auto">
              Bạn đã vào trang chờ của phòng{' '}
              <span className="font-mono font-bold text-cyan-300">{snapshot.roomCode}</span>. Hãy chờ quản trò bắt đầu trò chơi.
            </p>

            <div className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-cyan-200 bg-cyan-500/15 border border-cyan-400/40 px-4 py-2.5 rounded-xl">
              <Hourglass className="w-4 h-4 text-cyan-300" />
              <span>Đang chờ quản trò · {snapshot.players.length} đội đã tham gia</span>
            </div>

            <div className="mt-6">
              <button
                type="button"
                onClick={() => setIsEditingProfile(true)}
                className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-indigo-400/35 bg-[#162244] hover:bg-[#1E2E5A] text-slate-100 text-sm font-semibold cursor-pointer"
              >
                <Edit3 className="w-4 h-4 text-cyan-400" />
                Chỉnh sửa tên & nhân vật
              </button>
            </div>
          </div>
        )}

        {/* READY_CHECK: Preparation Screen */}
        {snapshot.phase === 'READY_CHECK' && (
          <div className="bg-gradient-to-b from-[#162347] via-[#111B36] to-[#0D152B] border border-indigo-400/35 rounded-3xl p-6 sm:p-8 text-center">
            <div className="flex justify-center">
              <CartoonAvatar avatar={me.avatar} size={112} />
            </div>
            <p className="text-xs font-semibold text-cyan-300 mt-4">
              Trang chuẩn bị · {snapshot.questionsCount} câu hỏi ·{' '}
              {snapshot.hasCustomQuestionTimes
                ? 'Thời gian theo từng câu'
                : `${snapshot.defaultDurationSec ?? snapshot.questionDurationSec} giây/câu`}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white tracking-wide mt-1">
              Sẵn sàng tranh tài chưa?
            </h1>
            <p className="text-sm text-slate-300 mt-2 max-w-md mx-auto">
              Nhấn nút bên dưới để báo với quản trò rằng máy của bạn đã sẵn sàng vào câu hỏi đầu tiên.
            </p>

            <div className="mt-7">
              <button
                type="button"
                onClick={() =>
                  sendMessage({ type: 'PLAYER_TOGGLE_READY', isReady: !me.isReady })
                }
                className={`w-full sm:w-auto min-h-[56px] px-8 py-3.5 rounded-2xl font-display text-lg font-bold inline-flex items-center justify-center gap-2.5 transition-all cursor-pointer ${
                  me.isReady
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white shadow-lg shadow-emerald-600/30'
                    : 'bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 hover:from-cyan-400 hover:via-blue-500 hover:to-indigo-500 text-white shadow-lg shadow-blue-600/30'
                }`}
              >
                <CheckCircle2 className="w-6 h-6" />
                {me.isReady ? 'Tôi đã sẵn sàng!' : 'Bấm để xác nhận sẵn sàng'}
              </button>
            </div>
          </div>
        )}

        {/* QUESTION_ACTIVE: 15s Live Question (Strictly Fits Inside 1 Page) */}
        {snapshot.phase === 'QUESTION_ACTIVE' && snapshot.currentQuestion && (
          <>
            {/* Timer & Progress */}
            <div className="shrink-0 space-y-2">
              <div className="bg-gradient-to-r from-[#162347] to-[#1A2147] border border-indigo-400/30 rounded-2xl px-4 py-2 flex items-center justify-between">
                <span className="text-sm font-bold text-cyan-300 tabular-nums">
                  Câu {snapshot.currentQuestionIndex + 1} / {snapshot.questionsCount}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 font-mono text-lg font-bold tabular-nums ${
                    secondsLeft <= 4
                      ? 'text-rose-400'
                      : secondsLeft <= 8
                        ? 'text-amber-300'
                        : 'text-cyan-300'
                  }`}
                >
                  <Clock className="w-4 h-4" />
                  {secondsLeft}s
                </span>
              </div>

              <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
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
            </div>

            <div className="shrink-0 bg-gradient-to-br from-[#1B2A54] via-[#142042] to-[#101834] border border-cyan-400/35 rounded-2xl p-4 sm:p-5">
              <h2 className="font-display text-[clamp(0.98rem,2.5vw,1.35rem)] font-bold text-white leading-snug tracking-wide">
                {snapshot.currentQuestion.question}
              </h2>
            </div>

            {me.hasAnsweredCurrent && me.currentAnswerIndex !== null ? (
              <div className="flex-1 min-h-0 flex flex-col items-center justify-center bg-gradient-to-b from-[#162347] to-[#0E162B] border border-cyan-400/45 rounded-3xl p-6 text-center">
                <CheckCircle2 className="w-12 h-12 text-cyan-400 mx-auto" />
                <p className="font-display text-xl font-bold text-white mt-3">
                  Đã chọn đáp án {OPTION_THEMES[me.currentAnswerIndex].letter}
                </p>
                <p className="text-sm text-slate-200 mt-1 max-w-md">
                  {snapshot.currentQuestion.options[me.currentAnswerIndex]}
                </p>
                <p className="text-xs text-cyan-300 mt-4 tabular-nums">
                  Chờ hết {secondsLeft} giây để xem đáp án đúng...
                </p>
              </div>
            ) : (
              <div className="flex-1 min-h-0 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {snapshot.currentQuestion.options.map((opt, idx) => {
                  const theme = OPTION_THEMES[idx];
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() =>
                        sendMessage({
                          type: 'PLAYER_SUBMIT_ANSWER',
                          answerIndex: idx as 0 | 1 | 2 | 3,
                        })
                      }
                      className={`h-full min-h-[54px] px-4 py-2.5 rounded-2xl border text-left flex items-center gap-3 transition-all active:scale-[0.98] cursor-pointer ${theme.cardSurface} ${theme.hoverSurface}`}
                    >
                      <span
                        className={`w-10 h-10 rounded-xl font-display font-bold text-base flex items-center justify-center shrink-0 ${theme.badgeBg}`}
                      >
                        {theme.letter}
                      </span>
                      <span className="font-semibold text-[clamp(0.88rem,2vw,1rem)] text-white leading-snug">
                        {opt}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* QUESTION_REVEAL: Instant Personal Feedback */}
        {snapshot.phase === 'QUESTION_REVEAL' && snapshot.currentQuestion && (
          <div className="bg-gradient-to-b from-[#162347] via-[#111B36] to-[#0D152B] border border-indigo-400/35 rounded-3xl p-6 sm:p-8 text-center">
            {(() => {
              const correctIdx = snapshot.currentQuestion.correctIndex ?? 0;
              const isCorrect = me.hasAnsweredCurrent && me.currentAnswerIndex === correctIdx;
              const timedOut = !me.hasAnsweredCurrent;

              return (
                <>
                  {isCorrect ? (
                    <CheckCircle2 className="w-14 h-14 text-emerald-400 mx-auto" />
                  ) : (
                    <XCircle className="w-14 h-14 text-rose-400 mx-auto" />
                  )}

                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white mt-4">
                    {isCorrect
                      ? `Chính xác! +${me.lastRoundDelta.toLocaleString('vi-VN')} điểm`
                      : timedOut
                        ? `Đã hết ${snapshot.questionDurationSec} giây!`
                        : 'Chưa chính xác'}
                  </h1>

                  <div className="mt-4 p-4 rounded-2xl bg-emerald-500/20 border border-emerald-400/60 text-emerald-100">
                    <p className="text-xs font-semibold text-emerald-300">Đáp án đúng</p>
                    <p className="text-base font-bold text-white mt-0.5">
                      {OPTION_THEMES[correctIdx].letter}. {snapshot.currentQuestion.options[correctIdx]}
                    </p>
                  </div>

                  <div className="mt-6 pt-5 border-t border-indigo-500/20 flex items-center justify-center gap-6 text-sm tabular-nums">
                    <div>
                      <p className="text-xs text-slate-300">Tổng điểm</p>
                      <p className="font-mono text-xl font-bold text-amber-300">
                        {me.score.toLocaleString('vi-VN')}
                      </p>
                    </div>
                    <div className="w-px h-8 bg-indigo-500/25" />
                    <div>
                      <p className="text-xs text-slate-300">Thứ hạng</p>
                      <p className="font-mono text-xl font-bold text-cyan-300">
                        #{myRank} / {snapshot.players.length}
                      </p>
                    </div>
                  </div>
                </>
              );
            })()}
          </div>
        )}

        {/* LEADERBOARD / FINAL_PODIUM */}
        {(snapshot.phase === 'LEADERBOARD' || snapshot.phase === 'FINAL_PODIUM') && (
          <div className="space-y-4">
            <div className="bg-gradient-to-b from-[#162347] via-[#111B36] to-[#0D152B] border border-amber-400/35 rounded-3xl p-6 text-center">
              <Trophy className="w-10 h-10 text-amber-400 mx-auto" />
              <p className="text-xs font-semibold text-amber-300 mt-2">
                {snapshot.phase === 'FINAL_PODIUM'
                  ? 'Bảng xếp hạng chung cuộc'
                  : `Bảng xếp hạng sau câu ${snapshot.currentQuestionIndex + 1}`}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white mt-1 tabular-nums">
                Đội bạn đang đứng hạng #{myRank}
              </h1>
              <p className="font-mono text-xl font-bold text-cyan-300 mt-1 tabular-nums">
                {me.score.toLocaleString('vi-VN')} điểm
              </p>
            </div>

            <div className="bg-gradient-to-b from-[#162347] via-[#111B36] to-[#0D152B] border border-indigo-400/30 rounded-3xl p-4 sm:p-6 space-y-2.5">
              <h2 className="font-display text-base font-bold text-white mb-2">
                {snapshot.phase === 'FINAL_PODIUM' ? 'Xếp hạng các đội' : 'Top dẫn đầu'}
              </h2>
              {(snapshot.phase === 'FINAL_PODIUM' ? snapshot.players : snapshot.players.slice(0, 5)).map(
                (p, idx) => (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between gap-3 p-3 rounded-2xl border ${
                      p.id === playerId
                        ? 'border-cyan-400/70 bg-cyan-500/15'
                        : 'border-indigo-500/25 bg-[#15203E]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-8 h-8 rounded-lg font-mono text-sm font-bold flex items-center justify-center tabular-nums shrink-0 ${
                          idx === 0
                            ? 'bg-gradient-to-br from-amber-300 to-amber-500 text-slate-950'
                            : idx === 1
                              ? 'bg-gradient-to-br from-cyan-300 to-blue-400 text-slate-950'
                              : idx === 2
                                ? 'bg-gradient-to-br from-rose-300 to-rose-500 text-slate-950'
                                : 'bg-slate-800 text-slate-200'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <CartoonAvatar avatar={p.avatar} size={40} />
                      <span className="font-semibold text-sm text-white truncate">
                        {p.name}
                      </span>
                    </div>
                    <span className="font-mono text-sm font-bold text-white tabular-nums shrink-0">
                      {p.score.toLocaleString('vi-VN')}
                    </span>
                  </div>
                )
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
