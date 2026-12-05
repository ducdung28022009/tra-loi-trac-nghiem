export type SkinToneId =
  | 'porcelain'
  | 'peach'
  | 'golden'
  | 'olive'
  | 'caramel'
  | 'espresso'
  | 'sky'
  | 'mint';

export type HairStyleId =
  | 'spiky'
  | 'sidepart'
  | 'afro'
  | 'longwavy'
  | 'bob'
  | 'ponytail'
  | 'twinbuns'
  | 'mohawk'
  | 'messy'
  | 'bald';

export type BeardStyleId =
  | 'none'
  | 'stubble'
  | 'mustache'
  | 'goatee'
  | 'full'
  | 'bushy';

export type OutfitStyleId =
  | 'tshirt'
  | 'hoodie'
  | 'suit'
  | 'aodai'
  | 'bomber'
  | 'sailor'
  | 'knight'
  | 'astronaut';

export type AccessoryId =
  | 'none'
  | 'round_glasses'
  | 'sunglasses'
  | 'cap'
  | 'crown'
  | 'headphones'
  | 'bowtie'
  | 'headband';

export type ExpressionId = 'smile' | 'wink' | 'cool' | 'excited' | 'calm';

export interface AvatarConfig {
  skinTone: string;
  hairStyle: HairStyleId;
  hairColor: string;
  beardStyle: BeardStyleId;
  outfitStyle: OutfitStyleId;
  outfitColor: string;
  accessory: AccessoryId;
  expression: ExpressionId;
  bgColor: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  timeLimitSec?: number;
}

export type GamePhase =
  | 'LOBBY_QR'
  | 'READY_CHECK'
  | 'QUESTION_ACTIVE'
  | 'QUESTION_REVEAL'
  | 'LEADERBOARD'
  | 'FINAL_PODIUM';

export interface PublicPlayer {
  id: string;
  name: string;
  avatar: AvatarConfig;
  score: number;
  lastRoundDelta: number;
  correctCount: number;
  isReady: boolean;
  hasAnsweredCurrent: boolean;
  currentAnswerIndex: number | null;
  connected: boolean;
  joinedAt: number;
}

export interface RoomQuestionView {
  id: string;
  question: string;
  options: [string, string, string, string];
  correctIndex?: 0 | 1 | 2 | 3;
}

export interface RoomSnapshot {
  roomCode: string;
  phase: GamePhase;
  questionsCount: number;
  currentQuestionIndex: number;
  defaultDurationSec: number;
  questionDurationSec: number;
  hasCustomQuestionTimes: boolean;
  questionEndsAt: number | null;
  serverNow: number;
  currentQuestion: RoomQuestionView | null;
  optionCounts: [number, number, number, number];
  players: PublicPlayer[];
}

export type ClientToServerMessage =
  | { type: 'HOST_REGISTER'; roomCode?: string }
  | {
      type: 'HOST_SET_QUESTIONS';
      questions: QuizQuestion[];
      defaultDurationSec?: number;
    }
  | {
      type: 'HOST_SET_DURATION';
      durationSec: number;
      applyToAll?: boolean;
    }
  | { type: 'HOST_GO_READY' }
  | { type: 'HOST_START_QUESTION' }
  | { type: 'HOST_REVEAL_NOW' }
  | { type: 'HOST_NEXT_STEP' }
  | { type: 'HOST_RESET_GAME' }
  | {
      type: 'PLAYER_JOIN';
      roomCode: string;
      playerId: string;
      name: string;
      avatar: AvatarConfig;
    }
  | { type: 'PLAYER_RECONNECT'; roomCode: string; playerId: string }
  | { type: 'PLAYER_TOGGLE_READY'; isReady: boolean }
  | { type: 'PLAYER_SUBMIT_ANSWER'; answerIndex: 0 | 1 | 2 | 3 };

export type ServerToClientMessage =
  | { type: 'STATE_SYNC'; snapshot: RoomSnapshot }
  | { type: 'PLAYER_JOINED_ACK'; playerId: string; snapshot: RoomSnapshot }
  | { type: 'ERROR'; message: string };
