import express from 'express';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocket, WebSocketServer } from 'ws';
import { createServer as createViteServer } from 'vite';
import { DEFAULT_QUESTIONS } from './src/shared/defaultQuestions.ts';
import type {
  AvatarConfig,
  ClientToServerMessage,
  GamePhase,
  PublicPlayer,
  QuizQuestion,
  RoomSnapshot,
  ServerToClientMessage,
} from './src/shared/quizTypes.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const DEFAULT_QUESTION_DURATION_SEC = 15;

function clampDurationSec(raw: unknown, fallback = DEFAULT_QUESTION_DURATION_SEC): number {
  const num = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(num) || num <= 0) return fallback;
  return Math.max(5, Math.min(300, Math.round(num)));
}

interface InternalPlayer {
  id: string;
  name: string;
  avatar: AvatarConfig;
  score: number;
  lastRoundDelta: number;
  correctCount: number;
  isReady: boolean;
  hasAnsweredCurrent: boolean;
  currentAnswerIndex: 0 | 1 | 2 | 3 | null;
  answerTimeMs: number | null;
  connected: boolean;
  joinedAt: number;
  ws: WebSocket | null;
}

interface GameRoom {
  roomCode: string;
  phase: GamePhase;
  questions: QuizQuestion[];
  defaultDurationSec: number;
  currentQuestionIndex: number;
  questionStartedAt: number | null;
  questionEndsAt: number | null;
  timerHandle: NodeJS.Timeout | null;
  optionCounts: [number, number, number, number];
  hostSockets: Set<WebSocket>;
  players: Map<string, InternalPlayer>;
}

function getQuestionDurationSec(room: GameRoom, questionIndex: number): number {
  const q = room.questions[questionIndex];
  return clampDurationSec(q?.timeLimitSec, room.defaultDurationSec);
}

const rooms = new Map<string, GameRoom>();
const socketMeta = new Map<
  WebSocket,
  { role: 'host' | 'player'; roomCode: string; playerId?: string }
>();

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  do {
    code = '';
    for (let i = 0; i < 4; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
  } while (rooms.has(code));
  return code;
}

function createRoom(preferredCode?: string): GameRoom {
  const cleanPreferred = preferredCode?.trim().toUpperCase();
  if (cleanPreferred && rooms.has(cleanPreferred)) {
    return rooms.get(cleanPreferred)!;
  }
  const roomCode =
    cleanPreferred && /^[A-Z0-9]{4,8}$/.test(cleanPreferred)
      ? cleanPreferred
      : generateRoomCode();
  const room: GameRoom = {
    roomCode,
    phase: 'LOBBY_QR',
    questions: DEFAULT_QUESTIONS.map((q) => ({ ...q, options: [...q.options] as [string, string, string, string] })),
    defaultDurationSec: DEFAULT_QUESTION_DURATION_SEC,
    currentQuestionIndex: 0,
    questionStartedAt: null,
    questionEndsAt: null,
    timerHandle: null,
    optionCounts: [0, 0, 0, 0],
    hostSockets: new Set(),
    players: new Map(),
  };
  rooms.set(roomCode, room);
  return room;
}

function buildSnapshot(room: GameRoom, includeCorrectAnswer: boolean): RoomSnapshot {
  const q = room.questions[room.currentQuestionIndex] ?? null;
  const showQuestion =
    q &&
    (room.phase === 'QUESTION_ACTIVE' ||
      room.phase === 'QUESTION_REVEAL');

  const sortedPlayers: PublicPlayer[] = Array.from(room.players.values())
    .map((p) => ({
      id: p.id,
      name: p.name,
      avatar: p.avatar,
      score: p.score,
      lastRoundDelta: p.lastRoundDelta,
      correctCount: p.correctCount,
      isReady: p.isReady,
      hasAnsweredCurrent: p.hasAnsweredCurrent,
      currentAnswerIndex: p.currentAnswerIndex,
      connected: p.connected,
      joinedAt: p.joinedAt,
    }))
    .sort((a, b) => {
      if (room.phase === 'LOBBY_QR' || room.phase === 'READY_CHECK') {
        return a.joinedAt - b.joinedAt;
      }
      if (b.score !== a.score) return b.score - a.score;
      return b.correctCount - a.correctCount;
    });

  const activeDurationSec = getQuestionDurationSec(room, room.currentQuestionIndex);
  const hasCustomQuestionTimes = room.questions.some(
    (item) =>
      item.timeLimitSec !== undefined &&
      clampDurationSec(item.timeLimitSec, room.defaultDurationSec) !== room.defaultDurationSec
  );

  return {
    roomCode: room.roomCode,
    phase: room.phase,
    questionsCount: room.questions.length,
    currentQuestionIndex: room.currentQuestionIndex,
    defaultDurationSec: room.defaultDurationSec,
    questionDurationSec: showQuestion ? activeDurationSec : room.defaultDurationSec,
    hasCustomQuestionTimes,
    questionEndsAt: room.questionEndsAt,
    serverNow: Date.now(),
    currentQuestion: showQuestion
      ? {
          id: q.id,
          question: q.question,
          options: q.options,
          ...(includeCorrectAnswer || room.phase === 'QUESTION_REVEAL'
            ? { correctIndex: q.correctIndex }
            : {}),
        }
      : null,
    optionCounts: room.optionCounts,
    players: sortedPlayers,
  };
}

function sendJson(ws: WebSocket | null | undefined, payload: ServerToClientMessage) {
  if (!ws || ws.readyState !== WebSocket.OPEN) return;
  ws.send(JSON.stringify(payload));
}

function broadcastRoomState(room: GameRoom) {
  const hostSnapshot = buildSnapshot(room, true);
  for (const hostWs of room.hostSockets) {
    sendJson(hostWs, { type: 'STATE_SYNC', snapshot: hostSnapshot });
  }
  const playerSnapshot = buildSnapshot(room, room.phase === 'QUESTION_REVEAL');
  for (const player of room.players.values()) {
    sendJson(player.ws, { type: 'STATE_SYNC', snapshot: playerSnapshot });
  }
}

function clearRoomTimer(room: GameRoom) {
  if (room.timerHandle) {
    clearTimeout(room.timerHandle);
    room.timerHandle = null;
  }
}

function startQuestion(room: GameRoom, questionIndex: number) {
  clearRoomTimer(room);
  if (questionIndex < 0 || questionIndex >= room.questions.length) {
    room.phase = 'FINAL_PODIUM';
    room.questionStartedAt = null;
    room.questionEndsAt = null;
    broadcastRoomState(room);
    return;
  }

  const durationSec = getQuestionDurationSec(room, questionIndex);
  room.currentQuestionIndex = questionIndex;
  room.phase = 'QUESTION_ACTIVE';
  room.optionCounts = [0, 0, 0, 0];
  const now = Date.now();
  room.questionStartedAt = now;
  room.questionEndsAt = now + durationSec * 1000;

  for (const player of room.players.values()) {
    player.hasAnsweredCurrent = false;
    player.currentAnswerIndex = null;
    player.answerTimeMs = null;
    player.lastRoundDelta = 0;
  }

  room.timerHandle = setTimeout(() => {
    revealCurrentQuestion(room);
  }, durationSec * 1000);

  broadcastRoomState(room);
}

function revealCurrentQuestion(room: GameRoom) {
  if (room.phase !== 'QUESTION_ACTIVE') return;
  clearRoomTimer(room);

  const q = room.questions[room.currentQuestionIndex];
  const durationMs = getQuestionDurationSec(room, room.currentQuestionIndex) * 1000;
  const counts: [number, number, number, number] = [0, 0, 0, 0];

  if (q) {
    for (const player of room.players.values()) {
      if (player.hasAnsweredCurrent && player.currentAnswerIndex !== null) {
        counts[player.currentAnswerIndex] += 1;
        if (player.currentAnswerIndex === q.correctIndex) {
          const elapsed = Math.max(
            0,
            Math.min(durationMs, player.answerTimeMs ?? durationMs)
          );
          const speedRatio = 1 - elapsed / durationMs;
          const delta = Math.round(1000 + 500 * speedRatio);
          player.score += delta;
          player.lastRoundDelta = delta;
          player.correctCount += 1;
        } else {
          player.lastRoundDelta = 0;
        }
      } else {
        player.lastRoundDelta = 0;
      }
    }
  }

  room.optionCounts = counts;
  room.phase = 'QUESTION_REVEAL';
  room.questionEndsAt = null;
  broadcastRoomState(room);
}

async function bootstrap() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, activeRooms: rooms.size });
  });

  app.get('/api/room/:code', (req, res) => {
    const code = req.params.code.trim().toUpperCase();
    const room = rooms.get(code);
    if (!room) {
      res.status(404).json({ exists: false, message: 'Không tìm thấy phòng chơi này.' });
      return;
    }
    res.json({
      exists: true,
      roomCode: room.roomCode,
      phase: room.phase,
      playersCount: room.players.size,
      questionsCount: room.questions.length,
    });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    ws.on('message', (raw) => {
      let msg: ClientToServerMessage;
      try {
        msg = JSON.parse(raw.toString()) as ClientToServerMessage;
      } catch {
        sendJson(ws, { type: 'ERROR', message: 'Dữ liệu gửi lên không hợp lệ.' });
        return;
      }

      switch (msg.type) {
        case 'HOST_REGISTER': {
          const room = createRoom(msg.roomCode);
          room.hostSockets.add(ws);
          socketMeta.set(ws, { role: 'host', roomCode: room.roomCode });
          sendJson(ws, { type: 'STATE_SYNC', snapshot: buildSnapshot(room, true) });
          break;
        }

        case 'HOST_SET_QUESTIONS': {
          const meta = socketMeta.get(ws);
          if (!meta || meta.role !== 'host') return;
          const room = rooms.get(meta.roomCode);
          if (!room) return;
          if (!Array.isArray(msg.questions) || msg.questions.length === 0) {
            sendJson(ws, { type: 'ERROR', message: 'Bộ câu hỏi cần ít nhất 1 câu.' });
            return;
          }
          const sanitized: QuizQuestion[] = msg.questions
            .filter(
              (q) =>
                q &&
                typeof q.question === 'string' &&
                q.question.trim().length > 0 &&
                Array.isArray(q.options) &&
                q.options.length === 4 &&
                [0, 1, 2, 3].includes(q.correctIndex)
            )
            .map((q, i) => {
              const sanitizedTime =
                q.timeLimitSec !== undefined
                  ? clampDurationSec(q.timeLimitSec, room.defaultDurationSec)
                  : undefined;
              return {
                id: q.id || `q-${i + 1}`,
                question: q.question.trim(),
                options: [
                  String(q.options[0]).trim(),
                  String(q.options[1]).trim(),
                  String(q.options[2]).trim(),
                  String(q.options[3]).trim(),
                ],
                correctIndex: q.correctIndex,
                ...(sanitizedTime !== undefined ? { timeLimitSec: sanitizedTime } : {}),
              };
            });

          if (sanitized.length === 0) {
            sendJson(ws, { type: 'ERROR', message: 'Không có câu hỏi hợp lệ trong danh sách.' });
            return;
          }

          if (msg.defaultDurationSec !== undefined) {
            room.defaultDurationSec = clampDurationSec(
              msg.defaultDurationSec,
              room.defaultDurationSec
            );
          }

          room.questions = sanitized;
          if (room.currentQuestionIndex >= room.questions.length) {
            room.currentQuestionIndex = 0;
          }
          broadcastRoomState(room);
          break;
        }

        case 'HOST_SET_DURATION': {
          const meta = socketMeta.get(ws);
          if (!meta || meta.role !== 'host') return;
          const room = rooms.get(meta.roomCode);
          if (!room) return;
          room.defaultDurationSec = clampDurationSec(msg.durationSec, room.defaultDurationSec);
          if (msg.applyToAll) {
            room.questions = room.questions.map((q) => {
              const copy = { ...q };
              delete copy.timeLimitSec;
              return copy;
            });
          }
          broadcastRoomState(room);
          break;
        }

        case 'HOST_GO_READY': {
          const meta = socketMeta.get(ws);
          if (!meta || meta.role !== 'host') return;
          const room = rooms.get(meta.roomCode);
          if (!room) return;
          clearRoomTimer(room);
          room.phase = 'READY_CHECK';
          room.currentQuestionIndex = 0;
          room.questionEndsAt = null;
          for (const p of room.players.values()) {
            p.score = 0;
            p.correctCount = 0;
            p.lastRoundDelta = 0;
            p.isReady = false;
            p.hasAnsweredCurrent = false;
            p.currentAnswerIndex = null;
          }
          broadcastRoomState(room);
          break;
        }

        case 'HOST_START_QUESTION': {
          const meta = socketMeta.get(ws);
          if (!meta || meta.role !== 'host') return;
          const room = rooms.get(meta.roomCode);
          if (!room) return;
          startQuestion(room, room.currentQuestionIndex);
          break;
        }

        case 'HOST_REVEAL_NOW': {
          const meta = socketMeta.get(ws);
          if (!meta || meta.role !== 'host') return;
          const room = rooms.get(meta.roomCode);
          if (!room) return;
          revealCurrentQuestion(room);
          break;
        }

        case 'HOST_NEXT_STEP': {
          const meta = socketMeta.get(ws);
          if (!meta || meta.role !== 'host') return;
          const room = rooms.get(meta.roomCode);
          if (!room) return;

          if (room.phase === 'QUESTION_REVEAL') {
            const answeredNumber = room.currentQuestionIndex + 1;
            if (answeredNumber >= room.questions.length) {
              room.phase = 'FINAL_PODIUM';
              broadcastRoomState(room);
            } else if (answeredNumber % 5 === 0) {
              room.phase = 'LEADERBOARD';
              broadcastRoomState(room);
            } else {
              startQuestion(room, room.currentQuestionIndex + 1);
            }
          } else if (room.phase === 'LEADERBOARD') {
            const nextIdx = room.currentQuestionIndex + 1;
            if (nextIdx >= room.questions.length) {
              room.phase = 'FINAL_PODIUM';
              broadcastRoomState(room);
            } else {
              startQuestion(room, nextIdx);
            }
          }
          break;
        }

        case 'HOST_RESET_GAME': {
          const meta = socketMeta.get(ws);
          if (!meta || meta.role !== 'host') return;
          const room = rooms.get(meta.roomCode);
          if (!room) return;
          clearRoomTimer(room);
          room.phase = 'LOBBY_QR';
          room.currentQuestionIndex = 0;
          room.questionStartedAt = null;
          room.questionEndsAt = null;
          room.optionCounts = [0, 0, 0, 0];
          for (const p of room.players.values()) {
            p.score = 0;
            p.correctCount = 0;
            p.lastRoundDelta = 0;
            p.isReady = false;
            p.hasAnsweredCurrent = false;
            p.currentAnswerIndex = null;
          }
          broadcastRoomState(room);
          break;
        }

        case 'PLAYER_JOIN': {
          const code = msg.roomCode.trim().toUpperCase();
          const room = rooms.get(code);
          if (!room) {
            sendJson(ws, {
              type: 'ERROR',
              message: `Mã phòng "${code}" không tồn tại hoặc quản trò chưa mở phòng.`,
            });
            return;
          }

          const cleanName = msg.name.trim().slice(0, 24);
          if (!cleanName) {
            sendJson(ws, { type: 'ERROR', message: 'Vui lòng nhập tên hiển thị của bạn.' });
            return;
          }

          const existing = room.players.get(msg.playerId);
          if (existing) {
            existing.name = cleanName;
            existing.avatar = msg.avatar;
            existing.connected = true;
            existing.ws = ws;
          } else {
            room.players.set(msg.playerId, {
              id: msg.playerId,
              name: cleanName,
              avatar: msg.avatar,
              score: 0,
              lastRoundDelta: 0,
              correctCount: 0,
              isReady: false,
              hasAnsweredCurrent: false,
              currentAnswerIndex: null,
              answerTimeMs: null,
              connected: true,
              joinedAt: Date.now(),
              ws,
            });
          }

          socketMeta.set(ws, {
            role: 'player',
            roomCode: room.roomCode,
            playerId: msg.playerId,
          });

          const snap = buildSnapshot(room, room.phase === 'QUESTION_REVEAL');
          sendJson(ws, { type: 'PLAYER_JOINED_ACK', playerId: msg.playerId, snapshot: snap });
          broadcastRoomState(room);
          break;
        }

        case 'PLAYER_RECONNECT': {
          const code = msg.roomCode.trim().toUpperCase();
          const room = rooms.get(code);
          if (!room) {
            sendJson(ws, { type: 'ERROR', message: 'Phòng chơi đã kết thúc hoặc không tồn tại.' });
            return;
          }
          const existing = room.players.get(msg.playerId);
          if (!existing) {
            sendJson(ws, { type: 'ERROR', message: 'Phiên chơi cũ không còn, vui lòng nhập lại tên.' });
            return;
          }
          existing.connected = true;
          existing.ws = ws;
          socketMeta.set(ws, {
            role: 'player',
            roomCode: room.roomCode,
            playerId: msg.playerId,
          });
          sendJson(ws, {
            type: 'PLAYER_JOINED_ACK',
            playerId: msg.playerId,
            snapshot: buildSnapshot(room, room.phase === 'QUESTION_REVEAL'),
          });
          broadcastRoomState(room);
          break;
        }

        case 'PLAYER_TOGGLE_READY': {
          const meta = socketMeta.get(ws);
          if (!meta || meta.role !== 'player' || !meta.playerId) return;
          const room = rooms.get(meta.roomCode);
          if (!room || room.phase !== 'READY_CHECK') return;
          const player = room.players.get(meta.playerId);
          if (!player) return;
          player.isReady = Boolean(msg.isReady);
          broadcastRoomState(room);
          break;
        }

        case 'PLAYER_SUBMIT_ANSWER': {
          const meta = socketMeta.get(ws);
          if (!meta || meta.role !== 'player' || !meta.playerId) return;
          const room = rooms.get(meta.roomCode);
          if (!room || room.phase !== 'QUESTION_ACTIVE') return;
          const player = room.players.get(meta.playerId);
          if (!player || player.hasAnsweredCurrent) return;
          if (![0, 1, 2, 3].includes(msg.answerIndex)) return;

          const now = Date.now();
          if (room.questionEndsAt && now > room.questionEndsAt + 500) return;

          const durationMs = getQuestionDurationSec(room, room.currentQuestionIndex) * 1000;
          player.hasAnsweredCurrent = true;
          player.currentAnswerIndex = msg.answerIndex;
          player.answerTimeMs = room.questionStartedAt ? now - room.questionStartedAt : durationMs;
          broadcastRoomState(room);
          break;
        }
      }
    });

    ws.on('close', () => {
      const meta = socketMeta.get(ws);
      socketMeta.delete(ws);
      if (!meta) return;
      const room = rooms.get(meta.roomCode);
      if (!room) return;

      if (meta.role === 'host') {
        room.hostSockets.delete(ws);
      } else if (meta.role === 'player' && meta.playerId) {
        const player = room.players.get(meta.playerId);
        if (player && player.ws === ws) {
          player.connected = false;
          player.ws = null;
          broadcastRoomState(room);
        }
      }
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Quiz Arena server running on http://0.0.0.0:${PORT}`);
  });
}

bootstrap();
