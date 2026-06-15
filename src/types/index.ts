export interface Player {
  id: string;
  name: string;
  gamesPlayed: number;
  gamesWon: number;
  turnsPlayed: number;
  totalScore: number;
}

export type GameType = 101 | 201 | 301 | 501 | 701 | 1001 | 'Cricket' | 'Tactics';

export interface GameConfig {
  gameType: GameType;
  sets: number;
  legs: number;
  players: Player[];
  firstThrowPlayerId: string;
}

// ── X01 types ─────────────────────────────────────────────────────────────────
export interface Turn {
  playerId: string;
  score: number;
  remaining: number;
  busted: boolean;
}

export interface PlayerGameState {
  playerId: string;
  remaining: number;
  setsWon: number;
  legsWon: number;
  turns: Turn[];
  /** Turns accumulated from completed legs (reset to [] each leg, this keeps running total) */
  totalTurnsInMatch: number;
  /** Score accumulated from completed legs (non-busted turns only) */
  totalScoreInMatch: number;
}

export type GamePhase =
  | 'playing'
  | 'leg_won'
  | 'set_won'
  | 'match_won';

export interface ActiveGame {
  config: GameConfig;
  currentPlayerId: string;
  playerStates: Record<string, PlayerGameState>;
  phase: GamePhase;
  phaseWinnerId: string | null;
  matchWinnerId: string | null;
  nextLegFirstThrowPlayerId: string;
}

// ── Cricket / Tactics types ───────────────────────────────────────────────────
export const CRICKET_SEGMENTS = [20, 19, 18, 17, 16, 15, 25] as const;
export type CricketSegment = typeof CRICKET_SEGMENTS[number];

// Marks per dart throw on a segment this turn (e.g. triple 20 = 3 marks on 20)
export interface CricketDart {
  segment: CricketSegment;
  count: number; // 1 = single, 2 = double, 3 = triple
}

// State for one player in a cricket game
export interface CricketPlayerState {
  playerId: string;
  marks: Record<CricketSegment, number>; // 0–3+ (3 = closed)
  points: number;
}

// One turn in cricket: up to 3 darts, recorded as segment hits
export interface CricketTurn {
  playerId: string;
  darts: CricketDart[];
  pointsScored: number;
  snapshot: Record<CricketSegment, number>; // marks state AFTER this turn
}

// ── Tournament types ──────────────────────────────────────────────────────────
export type TournamentSize = 4 | 8;
export type X01GameType = 101 | 201 | 301 | 501 | 701 | 1001;

export interface TournamentMatch {
  id: string;
  round: number;
  player1Id: string | null;
  player2Id: string | null;
  winnerId: string | null;
  gameType: X01GameType;
}

export interface Tournament {
  id: string;
  playerIds: string[];
  size: TournamentSize;
  gameType: X01GameType;
  matches: TournamentMatch[];
  status: 'playing' | 'finished';
  winnerId: string | null;
  createdAt: number;
}

export interface ActiveCricketGame {
  config: GameConfig;
  currentPlayerId: string;
  playerStates: Record<string, CricketPlayerState>;
  turns: CricketTurn[]; // full history
  // current turn being built (darts thrown so far)
  currentDarts: CricketDart[];
  phase: 'playing' | 'match_won';
  winnerId: string | null;
}