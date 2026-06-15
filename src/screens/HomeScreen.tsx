import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, SafeAreaView } from 'react-native';
import { COLORS } from '../constants';

type Props = { navigation: any };

export default function HomeScreen({ navigation }: Props) {
  const menuItems = [
    { icon: '🎯', title: 'New game', sub: 'Set up players & type', screen: 'GameSetup' },
    { icon: '🏆', title: 'Tournament', sub: '4 or 8 players', screen: 'Tournament' },
    { icon: '📊', title: 'Training', sub: 'Around the clock', screen: 'Training' },
    { icon: '👥', title: 'Players', sub: 'Manage profiles', screen: 'Players' },
  ];

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>Dart Scores</Text>
            <Text style={styles.headerSub}>Ready to play</Text>
          </View>
        </View>

        {/* Quick start */}
        <TouchableOpacity style={styles.quickStart} onPress={() => navigation.navigate('GameSetup')}>
          <View>
            <Text style={styles.quickLabel}>Quick start</Text>
            <Text style={styles.quickTitle}>501 · 2 players</Text>
          </View>
          <View style={styles.quickBtn}>
            <Text style={styles.quickBtnText}>Play</Text>
          </View>
        </TouchableOpacity>

        {/* Menu grid */}
        <View style={styles.grid}>
          {menuItems.map((item) => (
            <TouchableOpacity
              key={item.screen}
              style={styles.menuCard}
              onPress={() => navigation.navigate(item.screen)}
            >
              <Text style={styles.menuIcon}>{item.icon}</Text>
              <Text style={styles.menuTitle}>{item.title}</Text>
              <Text style={styles.menuSub}>{item.sub}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.dark },
  container: { flex: 1, backgroundColor: COLORS.dark },
  content: { paddingBottom: 24 },
  header: {
    backgroundColor: COLORS.orange,
    padding: 20,
    paddingTop: 24,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: { fontSize: 24, fontWeight: '600', color: '#fff' },
  headerSub: { fontSize: 13, color: 'rgba(255,255,255,0.75)', marginTop: 2 },
  quickStart: {
    margin: 16,
    backgroundColor: COLORS.orange,
    borderRadius: 22,
    padding: 18,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  quickLabel: { fontSize: 12, color: 'rgba(255,255,255,0.75)' },
  quickTitle: { fontSize: 18, fontWeight: '600', color: '#fff', marginTop: 2 },
  quickBtn: {
    backgroundColor: '#fff',
    borderRadius: 16,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  quickBtnText: { color: COLORS.orange, fontWeight: '600', fontSize: 14 },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 12,
    gap: 10,
  },
  menuCard: {
    width: '47%',
    backgroundColor: COLORS.dark2,
    borderRadius: 22,
    padding: 18,
  },
  menuIcon: { fontSize: 24, marginBottom: 8 },
  menuTitle: { fontSize: 14, fontWeight: '600', color: '#fff' },
  menuSub: { fontSize: 11, color: COLORS.muted, marginTop: 3 },
});