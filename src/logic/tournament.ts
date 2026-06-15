import { Tournament, TournamentMatch, TournamentSize, X01GameType } from '../types';

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function createTournament(
  playerIds: string[],
  size: TournamentSize,
  gameType: X01GameType,
  id: string
): Tournament {
  const seeded = shuffle(playerIds);
  const matches: TournamentMatch[] = [];

  if (size === 4) {
    // Round 1: 2 matches
    matches.push(
      { id: 'm1', round: 1, player1Id: seeded[0], player2Id: seeded[1], winnerId: null, gameType },
      { id: 'm2', round: 1, player1Id: seeded[2], player2Id: seeded[3], winnerId: null, gameType },
    );
    // Final
    matches.push(
      { id: 'm3', round: 2, player1Id: null, player2Id: null, winnerId: null, gameType },
    );
  } else {
    // size === 8: quarterfinals, semis, final
    for (let i = 0; i < 4; i++) {
      matches.push({
        id: `qf${i + 1}`,
        round: 1,
        player1Id: seeded[i * 2] ?? null,
        player2Id: seeded[i * 2 + 1] ?? null,
        winnerId: null,
        gameType,
      });
    }
    for (let i = 0; i < 2; i++) {
      matches.push({ id: `sf${i + 1}`, round: 2, player1Id: null, player2Id: null, winnerId: null, gameType });
    }
    matches.push({ id: 'final', round: 3, player1Id: null, player2Id: null, winnerId: null, gameType });
  }

  return {
    id,
    playerIds: seeded,
    size,
    gameType,
    matches,
    status: 'playing',
    winnerId: null,
    createdAt: Date.now(),
  };
}

export function recordMatchResult(
  tournament: Tournament,
  matchId: string,
  winnerId: string
): Tournament {
  const matchIdx = tournament.matches.findIndex((m) => m.id === matchId);
  if (matchIdx === -1) return tournament;

  const updatedMatches = tournament.matches.map((m) =>
    m.id === matchId ? { ...m, winnerId } : m
  );

  // Advance winner to next round
  const match = updatedMatches[matchIdx];
  const nextRoundMatches = updatedMatches.filter((m) => m.round === match.round + 1);

  // Find which slot this match feeds into
  const roundMatches = updatedMatches.filter((m) => m.round === match.round);
  const positionInRound = roundMatches.findIndex((m) => m.id === matchId);
  const nextMatchIdx = Math.floor(positionInRound / 2);
  const isPlayer1Slot = positionInRound % 2 === 0;

  if (nextRoundMatches[nextMatchIdx]) {
    const nextMatchId = nextRoundMatches[nextMatchIdx].id;
    const finalMatches = updatedMatches.map((m) => {
      if (m.id !== nextMatchId) return m;
      return {
        ...m,
        player1Id: isPlayer1Slot ? winnerId : m.player1Id,
        player2Id: !isPlayer1Slot ? winnerId : m.player2Id,
      };
    });

    const maxRound = Math.max(...finalMatches.map((m) => m.round));
    const finalMatch = finalMatches.find((m) => m.round === maxRound);
    const tournamentWinner = finalMatch?.winnerId ?? null;

    return {
      ...tournament,
      matches: finalMatches,
      winnerId: tournamentWinner,
      status: tournamentWinner ? 'finished' : 'playing',
    };
  }

  // Final match was just won
  const maxRound = Math.max(...updatedMatches.map((m) => m.round));
  const finalMatch = updatedMatches.find((m) => m.round === maxRound);
  const tournamentWinner = finalMatch?.winnerId ?? null;

  return {
    ...tournament,
    matches: updatedMatches,
    winnerId: tournamentWinner,
    status: tournamentWinner ? 'finished' : 'playing',
  };
}

export function getRoundName(round: number, totalRounds: number): string {
  if (round === totalRounds) return 'Final';
  if (round === totalRounds - 1) return 'Semi-final';
  if (round === totalRounds - 2) return 'Quarter-final';
  return `Round ${round}`;
}
