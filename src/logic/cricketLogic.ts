import {
  ActiveCricketGame, CricketDart, CricketPlayerState,
  CricketSegment, CricketTurn, GameConfig, Player,
} from '../types';
import { CRICKET_SEGMENTS } from '../types';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function emptyMarks(): Record<CricketSegment, number> {
  const m = {} as Record<CricketSegment, number>;
  for (const seg of CRICKET_SEGMENTS) m[seg] = 0;
  return m;
}

function emptyPlayerState(player: Player): CricketPlayerState {
  return { playerId: player.id, marks: emptyMarks(), points: 0 };
}

// A segment is "closed" for a player if they have 3+ marks
export function isClosed(marks: Record<CricketSegment, number>, seg: CricketSegment): boolean {
  return marks[seg] >= 3;
}

// A segment is "open" (scoreable) if at least one player has closed it
// and at least one player has NOT closed it
export function isOpen(
  playerStates: Record<string, CricketPlayerState>,
  seg: CricketSegment
): boolean {
  const states = Object.values(playerStates);
  const closedCount = states.filter((ps) => isClosed(ps.marks, seg)).length;
  return closedCount > 0 && closedCount < states.length;
}

// Check if a player has won (closed all segments AND has >= points as all others)
function checkWin(
  playerStates: Record<string, CricketPlayerState>,
  playerId: string,
  isTactics: boolean
): boolean {
  const ps = playerStates[playerId];
  const allClosed = CRICKET_SEGMENTS.every((seg) => isClosed(ps.marks, seg));
  if (!allClosed) return false;
  if (isTactics) return true;
  // In Cricket, winner must also have >= points than all opponents
  const myPoints = ps.points;
  return Object.values(playerStates).every((other) => other.points <= myPoints);
}

// ─── Create game ──────────────────────────────────────────────────────────────

export function createCricketGame(config: GameConfig): ActiveCricketGame {
  const playerStates: Record<string, CricketPlayerState> = {};
  for (const player of config.players) {
    playerStates[player.id] = emptyPlayerState(player);
  }
  return {
    config,
    currentPlayerId: config.firstThrowPlayerId,
    playerStates,
    turns: [],
    currentDarts: [],
    phase: 'playing',
    winnerId: null,
  };
}

// ─── Record a dart ────────────────────────────────────────────────────────────
// count = 1 (single) | 2 (double) | 3 (triple)

export function recordDart(game: ActiveCricketGame, seg: CricketSegment, count: number): ActiveCricketGame {
  if (game.phase !== 'playing') return game;
  // Max 3 darts per turn (counting individual darts, not marks)
  const dartsThrown = game.currentDarts.reduce((sum, d) => sum + 1, 0);
  // We allow merging same-segment darts within a turn; count darts by entries
  if (game.currentDarts.length >= 3) return game;

  const dart: CricketDart = { segment: seg, count };
  return { ...game, currentDarts: [...game.currentDarts, dart] };
}

// ─── Commit turn (called when player taps "Done" or 3 darts recorded) ─────────

export function commitTurn(game: ActiveCricketGame): ActiveCricketGame {
  if (game.phase !== 'playing') return game;

  const { currentPlayerId, currentDarts, config } = game;
  const isTactics = config.gameType === 'Tactics';
  const ps = game.playerStates[currentPlayerId];

  // Deep copy marks
  const newMarks = { ...ps.marks } as Record<CricketSegment, number>;
  let pointsScored = 0;

  for (const dart of currentDarts) {
    const seg = dart.segment;
    const marksAlreadyClosed = newMarks[seg] >= 3;

    if (marksAlreadyClosed) {
      // Segment already closed by this player — score points if open
      if (!isTactics && isOpen(game.playerStates, seg)) {
        pointsScored += seg * dart.count;
      }
    } else {
      // Add marks toward closing
      const before = newMarks[seg];
      const after = Math.min(before + dart.count, 99); // cap but track overflow
      const overflow = before + dart.count - 3; // marks beyond closing

      newMarks[seg] = after;

      // If we just closed this turn, overflow darts score points
      if (before < 3 && after >= 3 && overflow > 0) {
        if (!isTactics && isOpen(game.playerStates, seg)) {
          pointsScored += seg * overflow;
        }
      }
    }
  }

  // Build updated player states map (needed for isOpen checks after update)
  const updatedPs: CricketPlayerState = {
    ...ps,
    marks: newMarks,
    points: ps.points + pointsScored,
  };
  const updatedStates = { ...game.playerStates, [currentPlayerId]: updatedPs };

  const turn: CricketTurn = {
    playerId: currentPlayerId,
    darts: currentDarts,
    pointsScored,
    snapshot: { ...newMarks },
  };

  // Check win
  const won = checkWin(updatedStates, currentPlayerId, isTactics);

  // Next player
  const players = config.players;
  const idx = players.findIndex((p) => p.id === currentPlayerId);
  const nextId = players[(idx + 1) % players.length].id;

  return {
    ...game,
    playerStates: updatedStates,
    turns: [...game.turns, turn],
    currentDarts: [],
    currentPlayerId: won ? currentPlayerId : nextId,
    phase: won ? 'match_won' : 'playing',
    winnerId: won ? currentPlayerId : null,
  };
}

// ─── Remove last dart from current turn ───────────────────────────────────────

export function removeLastDart(game: ActiveCricketGame): ActiveCricketGame {
  if (game.currentDarts.length === 0) return game;
  return { ...game, currentDarts: game.currentDarts.slice(0, -1) };
}

// ─── Undo last committed turn ─────────────────────────────────────────────────

export function undoCricketTurn(game: ActiveCricketGame): ActiveCricketGame {
  if (game.turns.length === 0) return game;

  const turns = game.turns.slice(0, -1);
  const lastTurn = game.turns[game.turns.length - 1];

  // Rebuild player state from scratch (simplest correct approach)
  const freshStates: Record<string, CricketPlayerState> = {};
  for (const player of game.config.players) {
    freshStates[player.id] = { playerId: player.id, marks: emptyMarks(), points: 0 };
  }

  for (const turn of turns) {
    const ps = freshStates[turn.playerId];
    for (const seg of CRICKET_SEGMENTS) {
      ps.marks[seg] = turn.snapshot[seg];
    }
    ps.points += turn.pointsScored;
  }

  return {
    ...game,
    playerStates: freshStates,
    turns,
    currentDarts: [],
    currentPlayerId: lastTurn.playerId,
    phase: 'playing',
    winnerId: null,
  };
}

// ─── Mark display helper ──────────────────────────────────────────────────────
// Returns: '' | '/' | 'X' | '●' for 0, 1, 2, 3+

export function markSymbol(count: number): string {
  if (count <= 0) return '';
  if (count === 1) return '/';
  if (count === 2) return 'X';
  return '●';
}