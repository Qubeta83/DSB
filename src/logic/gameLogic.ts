import { ActiveGame, GameConfig, GamePhase, PlayerGameState, Turn } from '../types';
import { FINISH_SUGGESTIONS } from '../constants';

// ─── Helpers ──────────────────────────────────────────────────────────────────

export function legsNeededToWin(legsPerSet: number): number {
  return Math.ceil(legsPerSet / 2);
}

export function setsNeededToWin(totalSets: number): number {
  return Math.ceil(totalSets / 2);
}

function startScore(config: GameConfig): number {
  return typeof config.gameType === 'number' ? config.gameType : 0;
}

function nextPlayerId(config: GameConfig, currentId: string): string {
  const players = config.players;
  const idx = players.findIndex((p) => p.id === currentId);
  return players[(idx + 1) % players.length].id;
}

// ─── Create a fresh game ─────────────────────────────────────────────────────

export function createGame(config: GameConfig): ActiveGame {
  const playerStates: Record<string, PlayerGameState> = {};
  const score = startScore(config);

  for (const player of config.players) {
    playerStates[player.id] = {
      playerId: player.id,
      remaining: score,
      setsWon: 0,
      legsWon: 0,
      turns: [],
      totalTurnsInMatch: 0,
      totalScoreInMatch: 0,
    };
  }

  return {
    config,
    currentPlayerId: config.firstThrowPlayerId,
    playerStates,
    phase: 'playing',
    phaseWinnerId: null,
    matchWinnerId: null,
    nextLegFirstThrowPlayerId: config.firstThrowPlayerId,
  };
}

// ─── Process a thrown score ───────────────────────────────────────────────────

export function processTurn(game: ActiveGame, score: number): ActiveGame {
  if (game.phase !== 'playing') return game;

  const playerId = game.currentPlayerId;
  const ps = game.playerStates[playerId];
  const newRemaining = ps.remaining - score;
  const busted = newRemaining < 0 || newRemaining === 1;

  const turn: Turn = {
    playerId,
    score: busted ? 0 : score,
    remaining: busted ? ps.remaining : newRemaining,
    busted,
  };

  const updatedPs: PlayerGameState = {
    ...ps,
    remaining: turn.remaining,
    turns: [...ps.turns, turn],
  };

  const legWon = newRemaining === 0;

  if (legWon) {
    return handleLegWin(game, playerId, updatedPs);
  }

  // No leg won — advance turn
  return {
    ...game,
    currentPlayerId: nextPlayerId(game.config, playerId),
    playerStates: { ...game.playerStates, [playerId]: updatedPs },
  };
}

// ─── Handle leg win ───────────────────────────────────────────────────────────

function handleLegWin(
  game: ActiveGame,
  winnerId: string,
  winnerState: PlayerGameState
): ActiveGame {
  const { config } = game;
  const legsToWin = legsNeededToWin(config.legs);
  const setsToWin = setsNeededToWin(config.sets);

  const newLegsWon = winnerState.legsWon + 1;
  const setWon = newLegsWon >= legsToWin;
  const newSetsWon = setWon ? winnerState.setsWon + 1 : winnerState.setsWon;
  const matchWon = newSetsWon >= setsToWin;

  // Next leg throws first = winner of this leg (standard darts rule)
  const nextFirst = winnerId;

  let phase: GamePhase = 'leg_won';
  if (matchWon) phase = 'match_won';
  else if (setWon) phase = 'set_won';

  const updatedWinner: PlayerGameState = {
    ...winnerState,
    legsWon: setWon ? 0 : newLegsWon,     // reset legs when set won
    setsWon: newSetsWon,
    turns: winnerState.turns,
  };

  return {
    ...game,
    playerStates: { ...game.playerStates, [winnerId]: updatedWinner },
    phase,
    phaseWinnerId: winnerId,
    matchWinnerId: matchWon ? winnerId : null,
    nextLegFirstThrowPlayerId: nextFirst,
  };
}

// ─── Advance to next leg (called after player acknowledges leg/set win) ───────

export function advanceToNextLeg(game: ActiveGame): ActiveGame {
  if (game.phase === 'match_won') return game;

  const { config, nextLegFirstThrowPlayerId } = game;
  const score = startScore(config);

  // Reset each player's leg state (remaining + turns), keep sets/legsWon
  // Accumulate this leg's stats into the running totals before clearing turns.
  const newPlayerStates: Record<string, PlayerGameState> = {};
  for (const player of config.players) {
    const ps = game.playerStates[player.id];
    const legScore = ps.turns
      .filter((t) => !t.busted)
      .reduce((s, t) => s + t.score, 0);
    newPlayerStates[player.id] = {
      ...ps,
      remaining: score,
      turns: [],
      totalTurnsInMatch: ps.totalTurnsInMatch + ps.turns.length,
      totalScoreInMatch: ps.totalScoreInMatch + legScore,
    };
  }

  return {
    ...game,
    playerStates: newPlayerStates,
    currentPlayerId: nextLegFirstThrowPlayerId,
    phase: 'playing',
    phaseWinnerId: null,
  };
}

// ─── Undo last turn ───────────────────────────────────────────────────────────

export function undoLastTurn(game: ActiveGame): ActiveGame {
  // If in leg_won/set_won phase, undo back to playing
  if (game.phase === 'leg_won' || game.phase === 'set_won') {
    // Revert the leg win: find the player who won and subtract their leg/set
    const winnerId = game.phaseWinnerId!;
    const ps = game.playerStates[winnerId];
    const { config } = game;
    const score = startScore(config);

    // The last turn was the winning turn — remove it
    const prevTurns = ps.turns.slice(0, -1);
    const prevRemaining = prevTurns.length > 0
      ? prevTurns[prevTurns.length - 1].remaining
      : score;

    // Revert legs/sets won
    const setWasWon = game.phase === 'set_won';
    const revertedLegsWon = setWasWon
      ? legsNeededToWin(config.legs) - 1  // they were at N, won set, now back to N-1 legs in set
      : ps.legsWon - 1;
    const revertedSetsWon = setWasWon ? ps.setsWon - 1 : ps.setsWon;

    return {
      ...game,
      currentPlayerId: winnerId,
      phase: 'playing',
      phaseWinnerId: null,
      matchWinnerId: null,
      playerStates: {
        ...game.playerStates,
        [winnerId]: {
          ...ps,
          remaining: prevRemaining,
          turns: prevTurns,
          legsWon: Math.max(0, revertedLegsWon),
          setsWon: Math.max(0, revertedSetsWon),
        },
      },
    };
  }

  // Regular undo during play
  // Find which player has the most recent turn by checking whose turn came last
  const players = game.config.players;
  const currentIdx = players.findIndex((p) => p.id === game.currentPlayerId);
  // The previous player is the one before currentPlayerId in rotation
  const prevIdx = (currentIdx - 1 + players.length) % players.length;
  const prevPlayerId = players[prevIdx].id;
  const ps = game.playerStates[prevPlayerId];

  if (ps.turns.length === 0) return game;

  const prevTurns = ps.turns.slice(0, -1);
  const score = startScore(game.config);
  const prevRemaining = prevTurns.length > 0
    ? prevTurns[prevTurns.length - 1].remaining
    : score;

  return {
    ...game,
    currentPlayerId: prevPlayerId,
    playerStates: {
      ...game.playerStates,
      [prevPlayerId]: { ...ps, remaining: prevRemaining, turns: prevTurns },
    },
  };
}

// ─── Utilities ────────────────────────────────────────────────────────────────

export function getFinishSuggestion(remaining: number): string | null {
  return FINISH_SUGGESTIONS[remaining] ?? null;
}

export function getAverage(state: PlayerGameState): number {
  const scoring = state.turns.filter((t) => !t.busted && t.score > 0);
  if (scoring.length === 0) return 0;
  const total = scoring.reduce((s, t) => s + t.score, 0);
  return Math.round((total / scoring.length) * 10) / 10;
}