import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Player } from '../types';

const STORAGE_KEY = 'dart_scores_players';

export interface MatchResult {
  playerId: string;
  won: boolean;
  turns: number;       // total turns in the match
  totalScore: number;  // total score thrown (non-busted)
}

interface PlayerStore {
  players: Player[];
  loaded: boolean;
  loadPlayers: () => Promise<void>;
  addPlayer: (name: string) => Promise<void>;
  removePlayer: (id: string) => Promise<void>;
  updatePlayer: (player: Player) => Promise<void>;
  recordMatchStats: (results: MatchResult[]) => Promise<void>;
}

function newPlayer(name: string): Player {
  return {
    id: Date.now().toString(),
    name,
    gamesPlayed: 0,
    gamesWon: 0,
    turnsPlayed: 0,
    totalScore: 0,
  };
}

export const usePlayerStore = create<PlayerStore>((set, get) => ({
  players: [],
  loaded: false,

  loadPlayers: async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      const players: Player[] = raw ? JSON.parse(raw) : [];
      set({ players, loaded: true });
    } catch {
      set({ loaded: true });
    }
  },

  addPlayer: async (name: string) => {
    const player = newPlayer(name);
    const players = [...get().players, player];
    set({ players });
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(players));
  },

  removePlayer: async (id: string) => {
    const players = get().players.filter((p) => p.id !== id);
    set({ players });
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(players));
  },

  updatePlayer: async (player: Player) => {
    const players = get().players.map((p) => (p.id === player.id ? player : p));
    set({ players });
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(players));
  },

  recordMatchStats: async (results: MatchResult[]) => {
    const players = get().players.map((p) => {
      const result = results.find((r) => r.playerId === p.id);
      if (!result) return p;
      return {
        ...p,
        gamesPlayed: p.gamesPlayed + 1,
        gamesWon: p.gamesWon + (result.won ? 1 : 0),
        turnsPlayed: p.turnsPlayed + result.turns,
        totalScore: p.totalScore + result.totalScore,
      };
    });
    set({ players });
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(players));
  },
}));