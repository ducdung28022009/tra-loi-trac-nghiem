import mqtt, { type MqttClient } from 'mqtt';
import { DEFAULT_QUESTIONS } from './defaultQuestions';
import type {
  AvatarConfig,
  ClientToServerMessage,
  GamePhase,
  PublicPlayer,
  QuizQuestion,
  RoomSnapshot,
  ServerToClientMessage,
} from './quizTypes';

const DEFAULT_QUESTION_DURATION_SEC = 15;
const TOPIC_ROOT = 'dautruong-trac-nghiem/v1';

function clampDurationSec(raw: unknown, fallback = DEFAULT_QUESTION_DURATION_SEC): number {
  const num = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(num) || num <= 0) return fallback;
  return Math.max(5, Math.min(300, Math.round(num)));
}
const BROKERS = [
  'wss://broker.emqx.io:8084/mqtt',
  'wss://broker.hivemq.com:8884/mqtt',
];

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
}

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 5; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

function connectBroker(clientId: string, brokerIndex = 0): MqttClient {
  const url = BROKERS[brokerIndex % BROKERS.length];
  return mqtt.connect(url, {
    clientId,
    clean: true,
    reconnectPeriod: 2000,
    connectTimeout: 6000,
  });
}

export class ServerlessTransport {
  private role: 'host' | 'player';
  private playerId: string;
  private onMessage: (msg: ServerToClientMessage) => void;
  private onConnectionChange: (connected: boolean) => void;

  private client: MqttClient | null = null;
  private disposed = false;
  private subscribedRoom: string | null = null;
  private joinTimeout: number | null = null;

  // Host-authoritative state (active only when role === 'host')
  private roomCode: string;
  private phase: GamePhase = 'LOBBY_QR';
  private questions: QuizQuestion[] = DEFAULT_QUESTIONS.map((q) => ({
    ...q,
    options: [...q.options] as [string, string, string, string],
  }));
  private defaultDurationSec = DEFAULT_QUESTION_DURATION_SEC;
  private currentQuestionIndex = 0;
  private questionStartedAt: number | null = null;
  private questionEndsAt: number | null = null;
  private timerHandle: number | null = null;
  private optionCounts: [number, number, number, number] = [0, 0, 0, 0];
  private players = new Map<string, InternalPlayer>();

  private getQuestionDurationSec(index: number): number {
    const q = this.questions[index];
    return clampDurationSec(q?.timeLimitSec, this.defaultDurationSec);
  }

  constructor(
    role: 'host' | 'player',
    playerId: string,
    onMessage: (msg: ServerToClientMessage) => void,
    onConnectionChange: (connected: boolean) => void,
    savedHostRoom?: string
  ) {
    this.role = role;
    this.playerId = playerId;
    this.onMessage = onMessage;
    this.onConnectionChange = onConnectionChange;
    this.roomCode =
      savedHostRoom && /^[A-Z0-9]{4,8}$/.test(savedHostRoom)
        ? savedHostRoom
        : generateRoomCode();
    this.startMqtt(0);
  }

  private startMqtt(brokerIndex: number) {
    if (this.disposed) return;
    const cid = `quiz-${this.role}-${Math.random().toString(36).slice(2, 10)}`;
    const client = connectBroker(cid, brokerIndex);
    this.client = client;

    let connectedOnce = false;
    const fallbackTimer = window.setTimeout(() => {
      if (!connectedOnce && !this.disposed && brokerIndex + 1 < BROKERS.length) {
        client.end(true);
        this.startMqtt(brokerIndex + 1);
      }
    }, 4500);

    client.on('connect', () => {
      connectedOnce = true;
      clearTimeout(fallbackTimer);
      if (this.disposed) {
        client.end(true);
        return;
      }
      this.onConnectionChange(true);

      if (this.role === 'host') {
        const actionTopic = `${TOPIC_ROOT}/${this.roomCode}/action`;
        client.subscribe(actionTopic, () => {
          this.broadcastHostState();
        });
      } else if (this.subscribedRoom) {
        client.subscribe(`${TOPIC_ROOT}/${this.subscribedRoom}/state`);
      }
    });

    client.on('message', (_topic, payload) => {
      if (this.disposed) return;
      try {
        const data = JSON.parse(payload.toString());
        if (this.role === 'host') {
          this.handleHostIncomingAction(data as ClientToServerMessage);
        } else {
          const serverMsg = data as ServerToClientMessage;
          if (serverMsg.type === 'STATE_SYNC') {
            if (this.joinTimeout) {
              clearTimeout(this.joinTimeout);
              this.joinTimeout = null;
            }
            const joined = serverMsg.snapshot.players.some((p) => p.id === this.playerId);
            if (joined) {
              this.onMessage({
                type: 'PLAYER_JOINED_ACK',
                playerId: this.playerId,
                snapshot: serverMsg.snapshot,
              });
            } else {
              this.onMessage(serverMsg);
            }
          }
        }
      } catch {
        // ignore invalid payload
      }
    });

    client.on('close', () => {
      this.onConnectionChange(false);
    });

    client.on('offline', () => {
      this.onConnectionChange(false);
    });
  }

  public send(msg: ClientToServerMessage) {
    if (this.disposed) return;
    if (this.role === 'host') {
      this.handleHostCommand(msg);
      return;
    }

    // Player mode
    if (msg.type === 'PLAYER_JOIN' || msg.type === 'PLAYER_RECONNECT') {
      const code = msg.roomCode.trim().toUpperCase();
      if (!code) {
        this.onMessage({ type: 'ERROR', message: 'Vui lòng nhập mã phòng.' });
        return;
      }
      const stateTopic = `${TOPIC_ROOT}/${code}/state`;
      const actionTopic = `${TOPIC_ROOT}/${code}/action`;

      if (this.subscribedRoom && this.subscribedRoom !== code) {
        this.client?.unsubscribe(`${TOPIC_ROOT}/${this.subscribedRoom}/state`);
      }
      this.subscribedRoom = code;

      if (this.joinTimeout) clearTimeout(this.joinTimeout);
      this.joinTimeout = window.setTimeout(() => {
        this.onMessage({
          type: 'ERROR',
          message: `Không tìm thấy phòng "${code}" hoặc máy quản trò chưa mở.`,
        });
      }, 6000);

      this.client?.subscribe(stateTopic, () => {
        this.client?.publish(actionTopic, JSON.stringify(msg));
      });
      return;
    }

    if (this.subscribedRoom && this.client?.connected) {
      this.client.publish(
        `${TOPIC_ROOT}/${this.subscribedRoom}/action`,
        JSON.stringify({ ...msg, playerId: this.playerId })
      );
    }
  }

  private buildSnapshot(): RoomSnapshot {
    const q = this.questions[this.currentQuestionIndex] ?? null;
    const showQuestion =
      q && (this.phase === 'QUESTION_ACTIVE' || this.phase === 'QUESTION_REVEAL');

    const sortedPlayers: PublicPlayer[] = Array.from(this.players.values())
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
        if (this.phase === 'LOBBY_QR' || this.phase === 'READY_CHECK') {
          return a.joinedAt - b.joinedAt;
        }
        if (b.score !== a.score) return b.score - a.score;
        return b.correctCount - a.correctCount;
      });

    const activeDurationSec = this.getQuestionDurationSec(this.currentQuestionIndex);
    const hasCustomQuestionTimes = this.questions.some(
      (item) =>
        item.timeLimitSec !== undefined &&
        clampDurationSec(item.timeLimitSec, this.defaultDurationSec) !== this.defaultDurationSec
    );

    return {
      roomCode: this.roomCode,
      phase: this.phase,
      questionsCount: this.questions.length,
      currentQuestionIndex: this.currentQuestionIndex,
      defaultDurationSec: this.defaultDurationSec,
      questionDurationSec: showQuestion ? activeDurationSec : this.defaultDurationSec,
      hasCustomQuestionTimes,
      questionEndsAt: this.questionEndsAt,
      serverNow: Date.now(),
      currentQuestion: showQuestion
        ? {
            id: q.id,
            question: q.question,
            options: q.options,
            ...(this.phase === 'QUESTION_REVEAL' ? { correctIndex: q.correctIndex } : {}),
          }
        : null,
      optionCounts: this.optionCounts,
      players: sortedPlayers,
    };
  }

  private broadcastHostState() {
    const snap = this.buildSnapshot();
    this.onMessage({ type: 'STATE_SYNC', snapshot: snap });
    if (this.client?.connected) {
      this.client.publish(
        `${TOPIC_ROOT}/${this.roomCode}/state`,
        JSON.stringify({ type: 'STATE_SYNC', snapshot: snap } satisfies ServerToClientMessage),
        { retain: true }
      );
    }
  }

  private clearTimer() {
    if (this.timerHandle !== null) {
      clearTimeout(this.timerHandle);
      this.timerHandle = null;
    }
  }

  private startQuestion(index: number) {
    this.clearTimer();
    if (index < 0 || index >= this.questions.length) {
      this.phase = 'FINAL_PODIUM';
      this.questionStartedAt = null;
      this.questionEndsAt = null;
      this.broadcastHostState();
      return;
    }

    const durationSec = this.getQuestionDurationSec(index);
    this.currentQuestionIndex = index;
    this.phase = 'QUESTION_ACTIVE';
    this.optionCounts = [0, 0, 0, 0];
    const now = Date.now();
    this.questionStartedAt = now;
    this.questionEndsAt = now + durationSec * 1000;

    for (const p of this.players.values()) {
      p.hasAnsweredCurrent = false;
      p.currentAnswerIndex = null;
      p.answerTimeMs = null;
      p.lastRoundDelta = 0;
    }

    this.timerHandle = window.setTimeout(() => {
      this.revealCurrentQuestion();
    }, durationSec * 1000);

    this.broadcastHostState();
  }

  private revealCurrentQuestion() {
    if (this.phase !== 'QUESTION_ACTIVE') return;
    this.clearTimer();

    const q = this.questions[this.currentQuestionIndex];
    const durationMs = this.getQuestionDurationSec(this.currentQuestionIndex) * 1000;
    const counts: [number, number, number, number] = [0, 0, 0, 0];

    if (q) {
      for (const p of this.players.values()) {
        if (p.hasAnsweredCurrent && p.currentAnswerIndex !== null) {
          counts[p.currentAnswerIndex] += 1;
          if (p.currentAnswerIndex === q.correctIndex) {
            const elapsed = Math.max(
              0,
              Math.min(durationMs, p.answerTimeMs ?? durationMs)
            );
            const speedRatio = 1 - elapsed / durationMs;
            const delta = Math.round(1000 + 500 * speedRatio);
            p.score += delta;
            p.lastRoundDelta = delta;
            p.correctCount += 1;
          } else {
            p.lastRoundDelta = 0;
          }
        } else {
          p.lastRoundDelta = 0;
        }
      }
    }

    this.optionCounts = counts;
    this.phase = 'QUESTION_REVEAL';
    this.questionEndsAt = null;
    this.broadcastHostState();
  }

  private handleHostCommand(msg: ClientToServerMessage) {
    switch (msg.type) {
      case 'HOST_REGISTER':
        this.broadcastHostState();
        break;
      case 'HOST_SET_QUESTIONS':
        if (Array.isArray(msg.questions) && msg.questions.length > 0) {
          if (msg.defaultDurationSec !== undefined) {
            this.defaultDurationSec = clampDurationSec(
              msg.defaultDurationSec,
              this.defaultDurationSec
            );
          }
          this.questions = msg.questions.map((q, i) => {
            const t =
              q.timeLimitSec !== undefined
                ? clampDurationSec(q.timeLimitSec, this.defaultDurationSec)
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
              ...(t !== undefined ? { timeLimitSec: t } : {}),
            };
          });
          if (this.currentQuestionIndex >= this.questions.length) {
            this.currentQuestionIndex = 0;
          }
          this.broadcastHostState();
        }
        break;
      case 'HOST_SET_DURATION':
        this.defaultDurationSec = clampDurationSec(msg.durationSec, this.defaultDurationSec);
        if (msg.applyToAll) {
          this.questions = this.questions.map((q) => {
            const copy = { ...q };
            delete copy.timeLimitSec;
            return copy;
          });
        }
        this.broadcastHostState();
        break;
      case 'HOST_GO_READY':
        this.clearTimer();
        this.phase = 'READY_CHECK';
        this.currentQuestionIndex = 0;
        this.questionEndsAt = null;
        for (const p of this.players.values()) {
          p.score = 0;
          p.correctCount = 0;
          p.lastRoundDelta = 0;
          p.isReady = false;
          p.hasAnsweredCurrent = false;
          p.currentAnswerIndex = null;
        }
        this.broadcastHostState();
        break;
      case 'HOST_START_QUESTION':
        this.startQuestion(this.currentQuestionIndex);
        break;
      case 'HOST_REVEAL_NOW':
        this.revealCurrentQuestion();
        break;
      case 'HOST_NEXT_STEP':
        if (this.phase === 'QUESTION_REVEAL') {
          const answeredNumber = this.currentQuestionIndex + 1;
          if (answeredNumber >= this.questions.length) {
            this.phase = 'FINAL_PODIUM';
            this.broadcastHostState();
          } else if (answeredNumber % 5 === 0) {
            this.phase = 'LEADERBOARD';
            this.broadcastHostState();
          } else {
            this.startQuestion(this.currentQuestionIndex + 1);
          }
        } else if (this.phase === 'LEADERBOARD') {
          const nextIdx = this.currentQuestionIndex + 1;
          if (nextIdx >= this.questions.length) {
            this.phase = 'FINAL_PODIUM';
            this.broadcastHostState();
          } else {
            this.startQuestion(nextIdx);
          }
        }
        break;
      case 'HOST_RESET_GAME':
        this.clearTimer();
        this.phase = 'LOBBY_QR';
        this.currentQuestionIndex = 0;
        this.questionStartedAt = null;
        this.questionEndsAt = null;
        this.optionCounts = [0, 0, 0, 0];
        for (const p of this.players.values()) {
          p.score = 0;
          p.correctCount = 0;
          p.lastRoundDelta = 0;
          p.isReady = false;
          p.hasAnsweredCurrent = false;
          p.currentAnswerIndex = null;
        }
        this.broadcastHostState();
        break;
    }
  }

  private handleHostIncomingAction(msg: ClientToServerMessage & { playerId?: string }) {
    if (msg.type === 'PLAYER_JOIN') {
      if (msg.roomCode.trim().toUpperCase() !== this.roomCode) return;
      const cleanName = msg.name.trim().slice(0, 24) || 'Người chơi';
      const existing = this.players.get(msg.playerId);
      if (existing) {
        existing.name = cleanName;
        existing.avatar = msg.avatar;
        existing.connected = true;
      } else {
        this.players.set(msg.playerId, {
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
        });
      }
      this.broadcastHostState();
    } else if (msg.type === 'PLAYER_RECONNECT') {
      const existing = this.players.get(msg.playerId);
      if (existing) {
        existing.connected = true;
        this.broadcastHostState();
      }
    } else if (msg.type === 'PLAYER_TOGGLE_READY' && msg.playerId) {
      if (this.phase !== 'READY_CHECK') return;
      const player = this.players.get(msg.playerId);
      if (!player) return;
      player.isReady = Boolean(msg.isReady);
      this.broadcastHostState();
    } else if (msg.type === 'PLAYER_SUBMIT_ANSWER' && msg.playerId) {
      if (this.phase !== 'QUESTION_ACTIVE') return;
      const player = this.players.get(msg.playerId);
      if (!player || player.hasAnsweredCurrent) return;
      if (![0, 1, 2, 3].includes(msg.answerIndex)) return;
      const now = Date.now();
      if (this.questionEndsAt && now > this.questionEndsAt + 500) return;

      const durationMs = this.getQuestionDurationSec(this.currentQuestionIndex) * 1000;
      player.hasAnsweredCurrent = true;
      player.currentAnswerIndex = msg.answerIndex;
      player.answerTimeMs = this.questionStartedAt ? now - this.questionStartedAt : durationMs;
      this.broadcastHostState();
    }
  }

  public dispose() {
    this.disposed = true;
    this.clearTimer();
    if (this.joinTimeout) clearTimeout(this.joinTimeout);
    this.client?.end(true);
    this.client = null;
  }
}
