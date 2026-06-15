import { create } from 'zustand';
import { ActiveGame, GameConfig } from '../types';
import { createGame, processTurn, undoLastTurn, advanceToNextLeg } from '../logic/gameLogic';

interface GameStore {
  activeGame: ActiveGame | null;
  startGame: (config: GameConfig) => void;
  submitScore: (score: number) => void;
  undo: () => void;
  nextLeg: () => void;
  switchTurn: (playerId: string) => void;
  endGame: () => void;
}

export const useGameStore = create<GameStore>((set, get) => ({
  activeGame: null,

  startGame: (config) => set({ activeGame: createGame(config) }),

  submitScore: (score) => {
    const game = get().activeGame;
    if (!game) return;
    set({ activeGame: processTurn(game, score) });
  },

  undo: () => {
    const game = get().activeGame;
    if (!game) return;
    set({ activeGame: undoLastTurn(game) });
  },

  nextLeg: () => {
    const game = get().activeGame;
    if (!game) return;
    set({ activeGame: advanceToNextLeg(game) });
  },

  switchTurn: (playerId) => {
    const game = get().activeGame;
    if (!game || game.phase !== 'playing') return;
    set({ activeGame: { ...game, currentPlayerId: playerId } });
  },

  endGame: () => set({ activeGame: null }),
}));