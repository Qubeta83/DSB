import { create } from 'zustand';
import { ActiveCricketGame, CricketSegment, GameConfig } from '../types';
import {
  createCricketGame, recordDart, commitTurn,
  removeLastDart, undoCricketTurn,
} from '../logic/cricketLogic';

interface CricketStore {
  game: ActiveCricketGame | null;
  startGame: (config: GameConfig) => void;
  addDart: (seg: CricketSegment, count: number) => void;
  removeDart: () => void;
  endTurn: () => void;
  undo: () => void;
  endGame: () => void;
}

export const useCricketStore = create<CricketStore>((set, get) => ({
  game: null,

  startGame: (config) => set({ game: createCricketGame(config) }),

  addDart: (seg, count) => {
    const g = get().game;
    if (!g) return;
    set({ game: recordDart(g, seg, count) });
  },

  removeDart: () => {
    const g = get().game;
    if (!g) return;
    set({ game: removeLastDart(g) });
  },

  endTurn: () => {
    const g = get().game;
    if (!g) return;
    set({ game: commitTurn(g) });
  },

  undo: () => {
    const g = get().game;
    if (!g) return;
    set({ game: undoCricketTurn(g) });
  },

  endGame: () => set({ game: null }),
}));