import React, { useEffect, useState } from 'react';
import {
  View, Text, TouchableOpacity, TextInput, FlatList,
  StyleSheet, SafeAreaView, Alert, Platform,
} from 'react-native';
import { usePlayerStore } from '../store/playerStore';
import { COLORS } from '../constants';
import { Player } from '../types';

export default function PlayersScreen() {
  const { players, loaded, loadPlayers, addPlayer, removePlayer, updatePlayer } = usePlayerStore();
  const [name, setName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  useEffect(() => {
    if (!loaded) loadPlayers();
  }, []);

  const handleAdd = async () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    await addPlayer(trimmed);
    setName('');
  };

  const handleRemove = (player: Player) => {
    if (Platform.OS === 'web') {
      // Alert.alert is a no-op on web — use native browser confirm
      if ((globalThis as any).confirm?.(`Remove ${player.name}?`)) {
        removePlayer(player.id);
      }
    } else {
      Alert.alert('Remove player', `Remove ${player.name}?`, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Remove', style: 'destructive', onPress: () => removePlayer(player.id) },
      ]);
    }
  };

  const startEdit = (player: Player) => {
    setEditingId(player.id);
    setEditingName(player.name);
  };

  const commitEdit = async () => {
    const trimmed = editingName.trim();
    if (!trimmed || !editingId) { setEditingId(null); return; }
    const player = players.find((p) => p.id === editingId);
    if (player) await updatePlayer({ ...player, name: trimmed });
    setEditingId(null);
  };

  const avg = (p: Player) =>
    p.turnsPlayed > 0 ? (p.totalScore / p.turnsPlayed).toFixed(1) : '—';

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <Text style={styles.heading}>Players</Text>

        {/* Add player */}
        <View style={styles.addRow}>
          <TextInput
            style={styles.input}
            placeholder="Player name"
            placeholderTextColor={COLORS.muted}
            value={name}
            onChangeText={setName}
            onSubmitEditing={handleAdd}
            returnKeyType="done"
          />
          <TouchableOpacity style={styles.addBtn} onPress={handleAdd}>
            <Text style={styles.addBtnText}>Add</Text>
          </TouchableOpacity>
        </View>

        <FlatList
          data={players}
          keyExtractor={(p) => p.id}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => (
            <View style={styles.playerRow}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{item.name.charAt(0).toUpperCase()}</Text>
              </View>

              <View style={styles.playerInfo}>
                {editingId === item.id ? (
                  <TextInput
                    style={styles.editInput}
                    value={editingName}
                    onChangeText={setEditingName}
                    onSubmitEditing={commitEdit}
                    onBlur={commitEdit}
                    autoFocus
                    returnKeyType="done"
                    selectTextOnFocus
                  />
                ) : (
                  <Text style={styles.playerName}>{item.name}</Text>
                )}
                <Text style={styles.playerStats}>
                  {item.gamesPlayed} games · {item.gamesWon} won · Avg {avg(item)}
                </Text>
              </View>

              {/* Edit button */}
              {editingId === item.id ? (
                <TouchableOpacity onPress={commitEdit} style={styles.actionBtn}>
                  <Text style={styles.saveText}>Save</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity onPress={() => startEdit(item)} style={styles.actionBtn}>
                  <Text style={styles.editText}>✏️</Text>
                </TouchableOpacity>
              )}

              {/* Remove button */}
              <TouchableOpacity onPress={() => handleRemove(item)} style={styles.actionBtn}>
                <Text style={styles.removeText}>✕</Text>
              </TouchableOpacity>
            </View>
          )}
          ListEmptyComponent={
            <Text style={styles.empty}>No players yet. Add one above!</Text>
          }
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  container: { flex: 1, padding: 16 },
  heading: { fontSize: 22, fontWeight: '600', color: COLORS.text, marginBottom: 16 },
  addRow: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  input: {
    flex: 1, backgroundColor: COLORS.surface, borderRadius: 16,
    paddingHorizontal: 14, paddingVertical: 12, fontSize: 15,
    color: COLORS.text, borderWidth: 1, borderColor: COLORS.border,
  },
  addBtn: {
    backgroundColor: COLORS.orange, borderRadius: 16,
    paddingHorizontal: 20, justifyContent: 'center',
  },
  addBtnText: { color: '#fff', fontWeight: '600', fontSize: 15 },
  playerRow: {
    backgroundColor: COLORS.surface, borderRadius: 20,
    padding: 14, marginBottom: 10, flexDirection: 'row', alignItems: 'center',
  },
  avatar: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: '#FFF0E6', alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { color: COLORS.orange, fontWeight: '700', fontSize: 18 },
  playerInfo: { flex: 1, marginLeft: 12 },
  playerName: { fontSize: 16, fontWeight: '600', color: COLORS.text },
  editInput: {
    fontSize: 16, fontWeight: '600', color: COLORS.text,
    borderBottomWidth: 1.5, borderColor: COLORS.orange,
    paddingVertical: 2, paddingHorizontal: 0,
  },
  playerStats: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  actionBtn: { padding: 8 },
  editText: { fontSize: 16 },
  saveText: { color: COLORS.orange, fontWeight: '700', fontSize: 14 },
  removeText: { color: COLORS.muted, fontSize: 16 },
  empty: { textAlign: 'center', color: COLORS.muted, marginTop: 40, fontSize: 15 },
});
