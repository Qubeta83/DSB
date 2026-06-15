import { create } from 'zustand';
import { Tournament, TournamentSize, X01GameType } from '../types';
import { createTournament, recordMatchResult } from '../logic/tournament';

const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

interface TournamentStore {
  tournament: Tournament | null;
  /** The match ID currently being played (set before navigating to Scoreboard) */
  pendingMatchId: string | null;

  startTournament: (playerIds: string[], size: TournamentSize, gameType: X01GameType) => void;
  setPendingMatch: (matchId: string | null) => void;
  /** Record winner for the pending match (or an arbitrary matchId). Clears pendingMatchId. */
  recordResult: (matchId: string, winnerId: string) => void;
  endTournament: () => void;
}

export const useTournamentStore = create<TournamentStore>((set, get) => ({
  tournament: null,
  pendingMatchId: null,

  startTournament: (playerIds, size, gameType) => {
    const tournament = createTournament(playerIds, size, gameType, uid());
    set({ tournament, pendingMatchId: null });
  },

  setPendingMatch: (matchId) => set({ pendingMatchId: matchId }),

  recordResult: (matchId, winnerId) => {
    const { tournament } = get();
    if (!tournament) return;
    const updated = recordMatchResult(tournament, matchId, winnerId);
    set({ tournament: updated, pendingMatchId: null });
  },

  endTournament: () => set({ tournament: null, pendingMatchId: null }),
}));
