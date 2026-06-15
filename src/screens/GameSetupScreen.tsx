import React, { useEffect, useState } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView,
  StyleSheet, SafeAreaView,
} from 'react-native';
import { usePlayerStore } from '../store/playerStore';
import { useGameStore } from '../store/gameStore';
import { useCricketStore } from '../store/cricketStore';
import { COLORS, GAME_TYPES } from '../constants';
import { GameType, Player } from '../types';

type Props = { navigation: any };

export default function GameSetupScreen({ navigation }: Props) {
  const { players, loaded, loadPlayers } = usePlayerStore();
  const { startGame } = useGameStore();
  const { startGame: startCricket } = useCricketStore();

  const [selectedType, setSelectedType] = useState<GameType>(501);
  const [selectedPlayers, setSelectedPlayers] = useState<Player[]>([]);
  const [sets, setSets] = useState(1);
  const [legs, setLegs] = useState(1);

  useEffect(() => { if (!loaded) loadPlayers(); }, []);

  const isCricket = selectedType === 'Cricket' || selectedType === 'Tactics';

  const togglePlayer = (player: Player) => {
    setSelectedPlayers((prev) =>
      prev.find((p) => p.id === player.id)
        ? prev.filter((p) => p.id !== player.id)
        : [...prev, player]
    );
  };

  const canStart = selectedPlayers.length >= 2;

  const handleStart = () => {
    if (!canStart) return;
    const config = {
      gameType: selectedType,
      sets,
      legs,
      players: selectedPlayers,
      firstThrowPlayerId: selectedPlayers[0].id,
    };
    if (isCricket) {
      startCricket(config);
      navigation.navigate('CricketScoreboard');
    } else {
      startGame(config);
      navigation.navigate('Scoreboard');
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <Text style={styles.heading}>New game</Text>

        {/* Game type */}
        <Text style={styles.label}>Game type</Text>
        <View style={styles.chipRow}>
          {GAME_TYPES.map((gt) => (
            <TouchableOpacity
              key={String(gt)}
              style={[styles.chip, selectedType === gt && styles.chipActive]}
              onPress={() => setSelectedType(gt as GameType)}
            >
              <Text style={[styles.chipText, selectedType === gt && styles.chipTextActive]}>
                {gt}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Sets / Legs — only for X01 */}
        {!isCricket && (
          <>
            <Text style={styles.label}>Sets</Text>
            <View style={styles.chipRow}>
              {[1, 3, 5].map((n) => (
                <TouchableOpacity
                  key={n} style={[styles.chip, sets === n && styles.chipActive]}
                  onPress={() => setSets(n)}
                >
                  <Text style={[styles.chipText, sets === n && styles.chipTextActive]}>{n}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>Legs per set</Text>
            <View style={styles.chipRow}>
              {[1, 3, 5].map((n) => (
                <TouchableOpacity
                  key={n} style={[styles.chip, legs === n && styles.chipActive]}
                  onPress={() => setLegs(n)}
                >
                  <Text style={[styles.chipText, legs === n && styles.chipTextActive]}>{n}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}

        {/* Cricket info */}
        {isCricket && (
          <View style={styles.infoBox}>
            <Text style={styles.infoText}>
              {selectedType === 'Cricket'
                ? 'Close segments 15–20 and Bull. Score points on open segments. First to close all with most (or equal) points wins.'
                : 'Close segments 15–20 and Bull. No point scoring — first to close all segments wins.'}
            </Text>
          </View>
        )}

        {/* Players */}
        <Text style={styles.label}>Players (select 2+)</Text>
        {players.length === 0 ? (
          <Text style={styles.hint}>No players found. Add players in the Players tab first.</Text>
        ) : (
          players.map((player) => {
            const selected = !!selectedPlayers.find((p) => p.id === player.id);
            return (
              <TouchableOpacity
                key={player.id}
                style={[styles.playerRow, selected && styles.playerRowActive]}
                onPress={() => togglePlayer(player)}
              >
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{player.name.charAt(0).toUpperCase()}</Text>
                </View>
                <Text style={[styles.playerName, selected && styles.playerNameActive]}>
                  {player.name}
                </Text>
                {selected && <Text style={styles.check}>✓</Text>}
              </TouchableOpacity>
            );
          })
        )}

        <TouchableOpacity
          style={[styles.startBtn, !canStart && styles.startBtnDisabled]}
          onPress={handleStart}
          disabled={!canStart}
        >
          <Text style={styles.startBtnText}>Start game</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  container: { flex: 1 },
  content: { padding: 16, paddingBottom: 40 },
  heading: { fontSize: 22, fontWeight: '600', color: COLORS.text, marginBottom: 20 },
  label: {
    fontSize: 11, fontWeight: '700', color: COLORS.muted,
    marginBottom: 8, marginTop: 18, textTransform: 'uppercase', letterSpacing: 0.8,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20,
    backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border,
  },
  chipActive: { backgroundColor: COLORS.orange, borderColor: COLORS.orange },
  chipText: { fontSize: 14, color: COLORS.text, fontWeight: '500' },
  chipTextActive: { color: '#fff' },
  infoBox: {
    backgroundColor: '#FFF6F0', borderRadius: 16, padding: 14,
    marginTop: 10, borderLeftWidth: 3, borderLeftColor: COLORS.orange,
  },
  infoText: { fontSize: 13, color: COLORS.text, lineHeight: 20 },
  playerRow: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.surface,
    borderRadius: 18, padding: 14, marginTop: 8,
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
  check: { color: COLORS.orange, fontWeight: '700', fontSize: 18 },
  hint: { color: COLORS.muted, fontSize: 14, fontStyle: 'italic', marginTop: 8 },
  startBtn: {
    backgroundColor: COLORS.orange, borderRadius: 22,
    padding: 18, alignItems: 'center', marginTop: 30,
  },
  startBtnDisabled: { backgroundColor: '#ddd' },
  startBtnText: { color: '#fff', fontWeight: '700', fontSize: 17 },
});