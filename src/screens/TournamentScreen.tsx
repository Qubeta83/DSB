/**
 * TournamentScreen
 *
 * Two phases:
 *   • Setup  – pick players (4 or 8), size, game type → "Start Tournament"
 *   • Bracket – rounds shown as sections; tap "Play" to launch a scoreboard game
 *               then goBack() returns here with the result already recorded.
 *
 * Flow for playing a match:
 *   1. TournamentScreen: setPendingMatch(matchId) + startGame(config)
 *   2. navigate('Scoreboard')  → lives in TournamentStack so goBack() = TournamentMain
 *   3. ScoreboardScreen detects pendingMatchId, calls tournamentStore.recordResult on finish
 *   4. User taps "← Back to bracket" → goBack() → we're back here, bracket updated
 */

import React, { useEffect, useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, SafeAreaView,
  ScrollView, Alert,
} from 'react-native';
import { usePlayerStore } from '../store/playerStore';
import { useGameStore } from '../store/gameStore';
import { useTournamentStore } from '../store/tournamentStore';
import { COLORS, GAME_TYPES } from '../constants';
import { Player, TournamentMatch, TournamentSize, X01GameType } from '../types';
import { getRoundName } from '../logic/tournament';

type Props = { navigation: any };

const VALID_GAME_TYPES: X01GameType[] = [101, 201, 301, 501, 701, 1001];

export default function TournamentScreen({ navigation }: Props) {
  const { players, loaded, loadPlayers } = usePlayerStore();
  const { startGame } = useGameStore();
  const { tournament, pendingMatchId, startTournament, setPendingMatch, endTournament } = useTournamentStore();

  // ── Setup state ──────────────────────────────────────────────────────────────
  const [selectedPlayers, setSelectedPlayers] = useState<Player[]>([]);
  const [size, setSize] = useState<TournamentSize>(4);
  const [gameType, setGameType] = useState<X01GameType>(501);

  useEffect(() => { if (!loaded) loadPlayers(); }, [loaded]);

  // ── Setup helpers ────────────────────────────────────────────────────────────
  const togglePlayer = (p: Player) => {
    setSelectedPlayers((prev) => {
      const already = prev.find((x) => x.id === p.id);
      if (already) return prev.filter((x) => x.id !== p.id);
      if (prev.length >= size) {
        // swap in: replace last
        return [...prev.slice(0, -1), p];
      }
      return [...prev, p];
    });
  };

  const canStart = selectedPlayers.length === size;

  const handleStart = () => {
    if (!canStart) return;
    startTournament(selectedPlayers.map((p) => p.id), size, gameType);
    setSelectedPlayers([]);
  };

  const handleEndTournament = () => {
    Alert.alert(
      'End tournament',
      'Are you sure you want to end the current tournament?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'End', style: 'destructive', onPress: () => endTournament() },
      ]
    );
  };

  // ── Play a match ─────────────────────────────────────────────────────────────
  const handlePlayMatch = (match: TournamentMatch) => {
    if (!tournament) return;
    if (!match.player1Id || !match.player2Id) return;

    const p1 = players.find((p) => p.id === match.player1Id);
    const p2 = players.find((p) => p.id === match.player2Id);
    if (!p1 || !p2) return;

    setPendingMatch(match.id);
    startGame({
      gameType: match.gameType,
      sets: 1,
      legs: 3,
      players: [p1, p2],
      firstThrowPlayerId: p1.id,
    });
    navigation.navigate('Scoreboard');
  };

  // ── Derived bracket data ─────────────────────────────────────────────────────
  const playerName = (id: string | null) => {
    if (!id) return 'TBD';
    return players.find((p) => p.id === id)?.name ?? '?';
  };

  // ── Render: Setup phase ──────────────────────────────────────────────────────
  if (!tournament) {
    return (
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={styles.setupContent}>
          <Text style={styles.heading}>Tournament</Text>

          {/* Size picker */}
          <Text style={styles.label}>Format</Text>
          <View style={styles.chipRow}>
            {([4, 8] as TournamentSize[]).map((s) => (
              <TouchableOpacity
                key={s}
                style={[styles.chip, size === s && styles.chipActive]}
                onPress={() => { setSize(s); setSelectedPlayers([]); }}
              >
                <Text style={[styles.chipText, size === s && styles.chipTextActive]}>
                  {s} players
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Game type */}
          <Text style={styles.label}>Game type</Text>
          <View style={styles.chipRow}>
            {VALID_GAME_TYPES.map((gt) => (
              <TouchableOpacity
                key={gt}
                style={[styles.chip, gameType === gt && styles.chipActive]}
                onPress={() => setGameType(gt)}
              >
                <Text style={[styles.chipText, gameType === gt && styles.chipTextActive]}>
                  {gt}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Player picker */}
          <Text style={styles.label}>
            Players — select {size} ({selectedPlayers.length}/{size})
          </Text>
          {players.length < size ? (
            <View style={styles.warningBox}>
              <Text style={styles.warningText}>
                You need at least {size} players. Add more in the Players tab.
              </Text>
            </View>
          ) : (
            players.map((p) => {
              const selected = !!selectedPlayers.find((x) => x.id === p.id);
              return (
                <TouchableOpacity
                  key={p.id}
                  style={[styles.playerRow, selected && styles.playerRowActive]}
                  onPress={() => togglePlayer(p)}
                >
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>{p.name.charAt(0).toUpperCase()}</Text>
                  </View>
                  <Text style={[styles.playerName, selected && styles.playerNameActive]}>
                    {p.name}
                  </Text>
                  {selected && (
                    <View style={styles.seedBadge}>
                      <Text style={styles.seedText}>
                        #{selectedPlayers.findIndex((x) => x.id === p.id) + 1}
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })
          )}

          <TouchableOpacity
            style={[styles.startBtn, !canStart && styles.startBtnDisabled]}
            onPress={handleStart}
            disabled={!canStart}
          >
            <Text style={styles.startBtnText}>
              Start {size}-player tournament
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ── Render: Bracket phase ────────────────────────────────────────────────────
  const maxRound = Math.max(...tournament.matches.map((m) => m.round));
  const rounds = Array.from({ length: maxRound }, (_, i) => i + 1);

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.bracketContent}>

        {/* Header */}
        <View style={styles.bracketHeader}>
          <View>
            <Text style={styles.bracketTitle}>
              {tournament.size}-player · {tournament.gameType}
            </Text>
            <Text style={styles.bracketSub}>
              {tournament.status === 'finished'
                ? `🏆 ${playerName(tournament.winnerId)} wins!`
                : 'Best of 3 legs per match'}
            </Text>
          </View>
          <TouchableOpacity onPress={handleEndTournament} style={styles.endBtn}>
            <Text style={styles.endBtnText}>End</Text>
          </TouchableOpacity>
        </View>

        {/* Winner banner */}
        {tournament.status === 'finished' && (
          <View style={styles.winnerBanner}>
            <Text style={styles.winnerBannerEmoji}>🏆</Text>
            <Text style={styles.winnerBannerName}>{playerName(tournament.winnerId)}</Text>
            <Text style={styles.winnerBannerSub}>Tournament Champion</Text>
            <TouchableOpacity
              style={styles.newTournamentBtn}
              onPress={() => endTournament()}
            >
              <Text style={styles.newTournamentBtnText}>New tournament</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Rounds */}
        {rounds.map((round) => {
          const roundMatches = tournament.matches.filter((m) => m.round === round);
          const roundName = getRoundName(round, maxRound);
          return (
            <View key={round} style={styles.roundSection}>
              <Text style={styles.roundTitle}>{roundName}</Text>
              {roundMatches.map((match) => {
                const p1 = playerName(match.player1Id);
                const p2 = playerName(match.player2Id);
                const hasPlayers = match.player1Id && match.player2Id;
                const isDone = !!match.winnerId;
                const canPlay = hasPlayers && !isDone && tournament.status === 'playing';
                const isActive = match.id === pendingMatchId;

                return (
                  <View
                    key={match.id}
                    style={[
                      styles.matchCard,
                      isDone && styles.matchCardDone,
                      isActive && styles.matchCardActive,
                    ]}
                  >
                    {/* Player 1 */}
                    <View style={styles.matchSide}>
                      <Text
                        style={[
                          styles.matchPlayer,
                          match.winnerId === match.player1Id && styles.matchPlayerWon,
                          !!match.winnerId && match.winnerId !== match.player1Id && styles.matchPlayerLost,
                          !match.player1Id && styles.matchPlayerTbd,
                        ]}
                        numberOfLines={1}
                      >
                        {match.winnerId === match.player1Id ? '👑 ' : ''}{p1}
                      </Text>
                    </View>

                    {/* VS / Play button */}
                    <View style={styles.matchCenter}>
                      {isDone ? (
                        <Text style={styles.matchDoneLabel}>done</Text>
                      ) : canPlay ? (
                        <TouchableOpacity
                          style={styles.playBtn}
                          onPress={() => handlePlayMatch(match)}
                        >
                          <Text style={styles.playBtnText}>Play</Text>
                        </TouchableOpacity>
                      ) : (
                        <Text style={styles.matchVs}>vs</Text>
                      )}
                    </View>

                    {/* Player 2 */}
                    <View style={[styles.matchSide, styles.matchSideRight]}>
                      <Text
                        style={[
                          styles.matchPlayer,
                          styles.matchPlayerRight,
                          match.winnerId === match.player2Id && styles.matchPlayerWon,
                          !!match.winnerId && match.winnerId !== match.player2Id && styles.matchPlayerLost,
                          !match.player2Id && styles.matchPlayerTbd,
                        ]}
                        numberOfLines={1}
                      >
                        {p2}{match.winnerId === match.player2Id ? ' 👑' : ''}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          );
        })}

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },

  // ── Setup ─────────────────────────────────────────────────────────────────────
  setupContent: { padding: 16, paddingBottom: 40 },
  heading: { fontSize: 22, fontWeight: '700', color: COLORS.text, marginBottom: 20 },

  label: {
    fontSize: 11, fontWeight: '700', color: COLORS.muted,
    marginBottom: 8, marginTop: 20, textTransform: 'uppercase', letterSpacing: 0.8,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20,
    backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border,
  },
  chipActive: { backgroundColor: COLORS.orange, borderColor: COLORS.orange },
  chipText: { fontSize: 14, color: COLORS.text, fontWeight: '500' },
  chipTextActive: { color: '#fff' },

  warningBox: {
    backgroundColor: '#FFF8E7', borderRadius: 10, padding: 14,
    borderLeftWidth: 3, borderLeftColor: '#F0A500', marginBottom: 8,
  },
  warningText: { fontSize: 13, color: COLORS.text },

  playerRow: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.surface,
    borderRadius: 12, padding: 14, marginTop: 8,
    borderWidth: 1, borderColor: COLORS.border,
  },
  playerRowActive: { borderColor: COLORS.orange, backgroundColor: '#FFF6F0' },
  avatar: {
    width: 36, height: 36, borderRadius: 18, backgroundColor: '#F0F0F0',
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { fontWeight: '700', fontSize: 16, color: COLORS.muted },
  playerName: { flex: 1, marginLeft: 12, fontSize: 16, color: COLORS.text },
  playerNameActive: { color: COLORS.orange, fontWeight: '600' },
  seedBadge: {
    backgroundColor: COLORS.orange, borderRadius: 10,
    paddingHorizontal: 8, paddingVertical: 3,
  },
  seedText: { color: '#fff', fontWeight: '700', fontSize: 12 },

  startBtn: {
    backgroundColor: COLORS.orange, borderRadius: 14,
    padding: 18, alignItems: 'center', marginTop: 30,
  },
  startBtnDisabled: { backgroundColor: '#ddd' },
  startBtnText: { color: '#fff', fontWeight: '700', fontSize: 17 },

  // ── Bracket ────────────────────────────────────────────────────────────────────
  bracketContent: { paddingBottom: 40 },

  bracketHeader: {
    backgroundColor: COLORS.orange, padding: 16,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  bracketTitle: { fontSize: 18, fontWeight: '700', color: '#fff' },
  bracketSub: { fontSize: 12, color: 'rgba(255,255,255,0.85)', marginTop: 3 },
  endBtn: {
    backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 8,
    paddingHorizontal: 14, paddingVertical: 8,
  },
  endBtnText: { color: '#fff', fontWeight: '600', fontSize: 13 },

  winnerBanner: {
    backgroundColor: '#FFF8EC', margin: 16, borderRadius: 16,
    padding: 24, alignItems: 'center',
    borderWidth: 2, borderColor: '#F0A500',
  },
  winnerBannerEmoji: { fontSize: 40, marginBottom: 8 },
  winnerBannerName: { fontSize: 26, fontWeight: '700', color: COLORS.text },
  winnerBannerSub: { fontSize: 14, color: COLORS.muted, marginTop: 4, marginBottom: 16 },
  newTournamentBtn: {
    backgroundColor: COLORS.orange, borderRadius: 10,
    paddingHorizontal: 24, paddingVertical: 12,
  },
  newTournamentBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },

  roundSection: { paddingHorizontal: 16, marginTop: 20 },
  roundTitle: {
    fontSize: 12, fontWeight: '700', color: COLORS.muted,
    textTransform: 'uppercase', letterSpacing: 1, marginBottom: 10,
  },

  matchCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: COLORS.surface, borderRadius: 12,
    borderWidth: 1, borderColor: COLORS.border,
    marginBottom: 10, padding: 14, minHeight: 60,
  },
  matchCardDone: { backgroundColor: '#F8FFF8', borderColor: '#B8E8C8' },
  matchCardActive: { borderColor: COLORS.orange, backgroundColor: '#FFF6F0' },

  matchSide: { flex: 1 },
  matchSideRight: { alignItems: 'flex-end' },
  matchPlayer: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  matchPlayerRight: { textAlign: 'right' },
  matchPlayerWon: { color: COLORS.success, fontWeight: '700' },
  matchPlayerLost: { color: COLORS.muted, fontWeight: '400' },
  matchPlayerTbd: { color: COLORS.muted, fontStyle: 'italic', fontWeight: '400' },

  matchCenter: { width: 70, alignItems: 'center' },
  matchVs: { color: COLORS.muted, fontSize: 12, fontWeight: '600' },
  matchDoneLabel: { color: COLORS.success, fontSize: 11, fontWeight: '600', textTransform: 'uppercase' },

  playBtn: {
    backgroundColor: COLORS.orange, borderRadius: 8,
    paddingHorizontal: 14, paddingVertical: 8,
  },
  playBtnText: { color: '#fff', fontWeight: '700', fontSize: 13 },
});
