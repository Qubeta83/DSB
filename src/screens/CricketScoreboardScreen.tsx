import React from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  SafeAreaView, ScrollView, Modal,
} from 'react-native';
import { useCricketStore } from '../store/cricketStore';
import { usePlayerStore } from '../store/playerStore';
import { COLORS } from '../constants';
import { CRICKET_SEGMENTS, CricketSegment } from '../types';
import { isClosed, isOpen, markSymbol } from '../logic/cricketLogic';

type Props = { navigation: any };

const MULTIPLIER_LABELS = ['S', 'D', 'T'];
const MULTIPLIER_COLORS = ['#555', '#1a7abf', '#bf3e1a'];

export default function CricketScoreboardScreen({ navigation }: Props) {
  const { game, addDart, removeDart, endTurn, undo, endGame } = useCricketStore();
  const { recordMatchStats } = usePlayerStore();
  const [selectedMultiplier, setSelectedMultiplier] = React.useState(1);
  // Guard: record stats once per match
  const statsRecorded = React.useRef(false);

  if (!game) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.centered}>
          <Text style={styles.noGame}>No active game.</Text>
          <TouchableOpacity onPress={() => navigation.navigate('GameSetup')}>
            <Text style={styles.link}>Start a new game</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const { config, currentPlayerId, playerStates, currentDarts, phase, winnerId, turns } = game;
  const { players } = config;
  const isTactics = config.gameType === 'Tactics';
  const dartsLeft = 3 - currentDarts.length;
  const currentPlayer = players.find((p) => p.id === currentPlayerId)!;
  const winner = players.find((p) => p.id === winnerId);

  // ── Record stats once when match is won ──────────────────────────────────────
  if (phase === 'match_won' && !statsRecorded.current) {
    statsRecorded.current = true;
    const results = players.map((p) => {
      const playerTurns = turns.filter((t) => t.playerId === p.id);
      const totalScore = isTactics
        ? 0
        : playerTurns.reduce((s, t) => s + t.pointsScored, 0);
      return {
        playerId: p.id,
        won: p.id === winnerId,
        turns: playerTurns.length,
        totalScore,
      };
    });
    recordMatchStats(results);
  }

  const segOpen = (seg: CricketSegment) => isOpen(playerStates, seg);
  const segClosed = (seg: CricketSegment, pid: string) => isClosed(playerStates[pid].marks, seg);

  const dartSummary = currentDarts
    .map((d) => `${d.count === 1 ? 'S' : d.count === 2 ? 'D' : 'T'}${d.segment === 25 ? 'Bull' : d.segment}`)
    .join(', ');

  const handleEnd = () => {
    statsRecorded.current = false;
    endGame();
    navigation.navigate('Home');
  };

  const handleMatchDone = () => {
    statsRecorded.current = false;
    endGame();
    navigation.navigate('Home');
  };

  const handleRematch = () => {
    statsRecorded.current = false;
    endGame();
    navigation.navigate('GameSetup');
  };

  return (
    <SafeAreaView style={styles.safe}>

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => currentDarts.length > 0 ? removeDart() : undo()}
          style={styles.headerBtn}
        >
          <Text style={styles.headerBtnText}>
            {currentDarts.length > 0 ? '⌫' : 'Undo'}
          </Text>
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>{config.gameType}</Text>
          <Text style={styles.headerSub}>
            {currentPlayer.name} · {dartsLeft} dart{dartsLeft !== 1 ? 's' : ''} left
          </Text>
        </View>
        <TouchableOpacity onPress={handleEnd} style={styles.headerBtn}>
          <Text style={styles.headerBtnText}>End</Text>
        </TouchableOpacity>
      </View>

      {/* ── Score grid ─────────────────────────────────────────────────────── */}
      <View style={styles.grid}>

        {/* Player name headers */}
        <View style={styles.gridRow}>
          <View style={styles.segLabelCell} />
          {players.map((p) => (
            <View
              key={p.id}
              style={[styles.playerHeaderCell, p.id === currentPlayerId && styles.activeHeader]}
            >
              <Text style={[styles.playerHeaderName, p.id === currentPlayerId && styles.activeHeaderName]}>
                {p.name}
              </Text>
              {!isTactics && (
                <Text style={[styles.playerPoints, p.id === currentPlayerId && styles.activePoints]}>
                  {playerStates[p.id].points}
                </Text>
              )}
            </View>
          ))}
        </View>

        {/* Segment rows */}
        {CRICKET_SEGMENTS.map((seg) => {
          const open = segOpen(seg);
          return (
            <View
              key={seg}
              style={[styles.gridRow, styles.segRow, open && styles.segRowOpen]}
            >
              <View style={styles.segLabelCell}>
                <Text style={styles.segLabel}>
                  {seg === 25 ? 'Bull' : String(seg)}
                </Text>
                {open && <View style={styles.openDot} />}
              </View>

              {players.map((p) => {
                const marks = playerStates[p.id].marks[seg];
                const closed = marks >= 3;
                return (
                  <View
                    key={p.id}
                    style={[
                      styles.markCell,
                      p.id === currentPlayerId && styles.markCellActive,
                      closed && styles.markCellClosed,
                    ]}
                  >
                    <Text style={[styles.markText, closed && styles.markTextClosed]}>
                      {markSymbol(marks)}
                    </Text>
                  </View>
                );
              })}
            </View>
          );
        })}
      </View>

      {/* ── Current dart summary ────────────────────────────────────────────── */}
      <View style={styles.dartSummary}>
        <Text style={styles.dartSummaryText}>
          {dartSummary || 'Tap a segment to record a dart'}
        </Text>
      </View>

      {/* ── Multiplier selector ─────────────────────────────────────────────── */}
      <View style={styles.multiplierRow}>
        {MULTIPLIER_LABELS.map((label, i) => (
          <TouchableOpacity
            key={label}
            style={[
              styles.multiplierBtn,
              selectedMultiplier === i + 1 && {
                backgroundColor: MULTIPLIER_COLORS[i],
                borderColor: MULTIPLIER_COLORS[i],
              },
            ]}
            onPress={() => setSelectedMultiplier(i + 1)}
          >
            <Text style={[
              styles.multiplierText,
              selectedMultiplier === i + 1 && styles.multiplierTextActive,
            ]}>
              {label}
            </Text>
          </TouchableOpacity>
        ))}
        <View style={styles.multiplierSpacer} />
        <TouchableOpacity
          style={styles.doneBtn}
          onPress={endTurn}
          disabled={phase !== 'playing'}
        >
          <Text style={styles.doneBtnText}>Done ✓</Text>
        </TouchableOpacity>
      </View>

      {/* ── Segment input buttons ────────────────────────────────────────────── */}
      <View style={styles.segInputGrid}>
        {[20, 19, 18, 17, 16, 15].map((seg) => (
          <TouchableOpacity
            key={seg}
            style={[
              styles.segBtn,
              segClosed(seg as CricketSegment, currentPlayerId) && styles.segBtnClosed,
              currentDarts.length >= 3 && styles.segBtnDisabled,
            ]}
            onPress={() => addDart(seg as CricketSegment, selectedMultiplier)}
            disabled={currentDarts.length >= 3}
          >
            <Text style={styles.segBtnText}>{seg}</Text>
            <Text style={styles.segBtnMark}>
              {markSymbol(playerStates[currentPlayerId].marks[seg as CricketSegment])}
            </Text>
          </TouchableOpacity>
        ))}
        <TouchableOpacity
          style={[
            styles.segBtn, styles.segBtnBull,
            segClosed(25, currentPlayerId) && styles.segBtnClosed,
            currentDarts.length >= 3 && styles.segBtnDisabled,
          ]}
          onPress={() => addDart(25, selectedMultiplier === 3 ? 2 : selectedMultiplier)}
          disabled={currentDarts.length >= 3}
        >
          <Text style={styles.segBtnText}>Bull</Text>
          <Text style={styles.segBtnMark}>
            {markSymbol(playerStates[currentPlayerId].marks[25])}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.segBtn, styles.segBtnMiss]} onPress={endTurn}>
          <Text style={styles.segBtnTextMuted}>Miss</Text>
        </TouchableOpacity>
      </View>

      {/* ── Match won modal ──────────────────────────────────────────────────── */}
      <Modal transparent visible={phase === 'match_won'} animationType="fade">
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <Text style={styles.modalEmoji}>🏆</Text>
            <Text style={styles.modalTitle}>
              {isTactics ? 'Tactics' : 'Cricket'} won!
            </Text>
            <Text style={styles.modalWinner}>{winner?.name}</Text>

            {/* Final standings */}
            <View style={styles.standings}>
              {players.map((p) => {
                const ps = playerStates[p.id];
                const allClosed = CRICKET_SEGMENTS.every((seg) => isClosed(ps.marks, seg));
                const playerTurnCount = turns.filter((t) => t.playerId === p.id).length;
                return (
                  <View key={p.id} style={styles.standingRow}>
                    <Text style={styles.standingName}>{p.name}</Text>
                    <View style={styles.standingRight}>
                      {!isTactics && (
                        <Text style={styles.standingPoints}>{ps.points} pts</Text>
                      )}
                      <Text style={styles.standingTurns}>{playerTurnCount} turns</Text>
                      <Text style={[styles.standingClosed, allClosed && styles.standingClosedDone]}>
                        {allClosed ? 'All ✓' : `${CRICKET_SEGMENTS.filter(s => isClosed(ps.marks, s)).length}/7`}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>

            <TouchableOpacity style={styles.modalBtn} onPress={handleMatchDone}>
              <Text style={styles.modalBtnText}>Back to home</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.modalBtnSecondary} onPress={handleRematch}>
              <Text style={styles.modalBtnSecondaryText}>Rematch</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  noGame: { fontSize: 18, color: COLORS.muted, marginBottom: 12 },
  link: { color: COLORS.orange, fontSize: 16, fontWeight: '600' },

  header: {
    backgroundColor: COLORS.orange, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'space-between', padding: 12,
  },
  headerBtn: { backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8 },
  headerBtnText: { color: '#fff', fontWeight: '600', fontSize: 14 },
  headerCenter: { alignItems: 'center', flex: 1 },
  headerTitle: { color: '#fff', fontWeight: '700', fontSize: 16 },
  headerSub: { color: 'rgba(255,255,255,0.85)', fontSize: 12, marginTop: 2 },

  grid: { backgroundColor: COLORS.surface, borderBottomWidth: 1, borderColor: COLORS.border },
  gridRow: { flexDirection: 'row', borderBottomWidth: 0.5, borderColor: COLORS.border },
  segRow: {},
  segRowOpen: { backgroundColor: '#FFFBF0' },

  playerHeaderCell: {
    flex: 1, alignItems: 'center', paddingVertical: 10,
    borderLeftWidth: 0.5, borderColor: COLORS.border,
  },
  activeHeader: { backgroundColor: '#FFF6F0' },
  playerHeaderName: { fontSize: 14, fontWeight: '600', color: COLORS.muted },
  activeHeaderName: { color: COLORS.orange },
  playerPoints: { fontSize: 22, fontWeight: '700', color: COLORS.text, marginTop: 2 },
  activePoints: { color: COLORS.orange },

  segLabelCell: {
    width: 56, alignItems: 'center', justifyContent: 'center',
    paddingVertical: 10, flexDirection: 'row', gap: 4,
  },
  segLabel: { fontSize: 16, fontWeight: '600', color: COLORS.text },
  openDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#F0A500' },

  markCell: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    paddingVertical: 10, borderLeftWidth: 0.5, borderColor: COLORS.border,
  },
  markCellActive: { backgroundColor: 'rgba(255,107,0,0.04)' },
  markCellClosed: { backgroundColor: '#F0FFF4' },
  markText: { fontSize: 22, color: COLORS.text, fontWeight: '400' },
  markTextClosed: { color: COLORS.success },

  dartSummary: {
    backgroundColor: COLORS.dark2, paddingVertical: 8, paddingHorizontal: 16,
  },
  dartSummaryText: { color: '#aaa', fontSize: 13, textAlign: 'center' },

  multiplierRow: {
    flexDirection: 'row', padding: 10, gap: 8,
    backgroundColor: COLORS.dark, alignItems: 'center',
  },
  multiplierBtn: {
    width: 44, height: 36, borderRadius: 8, borderWidth: 1,
    borderColor: '#444', alignItems: 'center', justifyContent: 'center',
  },
  multiplierText: { color: '#aaa', fontWeight: '700', fontSize: 14 },
  multiplierTextActive: { color: '#fff' },
  multiplierSpacer: { flex: 1 },
  doneBtn: {
    backgroundColor: COLORS.orange, borderRadius: 8,
    paddingHorizontal: 20, paddingVertical: 10,
  },
  doneBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },

  segInputGrid: {
    flexDirection: 'row', flexWrap: 'wrap',
    backgroundColor: COLORS.dark, padding: 8, gap: 6,
  },
  segBtn: {
    width: '30.5%', aspectRatio: 1.8, borderRadius: 10,
    backgroundColor: '#2A2A2A', alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: '#444',
  },
  segBtnClosed: { backgroundColor: '#1A3A2A', borderColor: '#2A5A3A' },
  segBtnDisabled: { opacity: 0.4 },
  segBtnBull: { backgroundColor: '#2A2535', borderColor: '#4A3A6A' },
  segBtnMiss: { backgroundColor: '#1A1A1A', borderColor: '#333' },
  segBtnText: { color: '#fff', fontSize: 18, fontWeight: '600' },
  segBtnTextMuted: { color: '#666', fontSize: 14 },
  segBtnMark: { color: COLORS.orange, fontSize: 12, marginTop: 2 },

  overlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.65)',
    alignItems: 'center', justifyContent: 'center',
  },
  modal: {
    width: '82%', backgroundColor: '#fff', borderRadius: 20,
    padding: 28, alignItems: 'center',
  },
  modalEmoji: { fontSize: 48, marginBottom: 8 },
  modalTitle: { fontSize: 20, fontWeight: '700', color: COLORS.text },
  modalWinner: { fontSize: 28, fontWeight: '700', color: COLORS.orange, marginTop: 4 },
  standings: { width: '100%', marginTop: 16, marginBottom: 12 },
  standingRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingVertical: 8, borderBottomWidth: 0.5, borderColor: COLORS.border,
  },
  standingName: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  standingRight: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  standingPoints: { fontSize: 15, fontWeight: '700', color: COLORS.orange },
  standingTurns: { fontSize: 12, color: COLORS.muted },
  standingClosed: { fontSize: 12, color: COLORS.muted },
  standingClosedDone: { color: COLORS.success },
  modalBtn: {
    backgroundColor: COLORS.orange, borderRadius: 12,
    paddingHorizontal: 32, paddingVertical: 14,
    width: '100%', alignItems: 'center', marginTop: 4,
  },
  modalBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  modalBtnSecondary: { marginTop: 10, paddingVertical: 8 },
  modalBtnSecondaryText: { color: COLORS.orange, fontWeight: '600', fontSize: 15 },
});
