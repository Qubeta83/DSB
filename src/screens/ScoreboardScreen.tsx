import React, { useRef, useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, SafeAreaView,
  ScrollView, Modal,
} from 'react-native';
import { useGameStore } from '../store/gameStore';
import { usePlayerStore } from '../store/playerStore';
import { useTournamentStore } from '../store/tournamentStore';
import { COLORS } from '../constants';
import { getFinishSuggestion, getAverage, legsNeededToWin, setsNeededToWin } from '../logic/gameLogic';
import {
  ExpoSpeechRecognitionModule,
  useSpeechRecognitionEvent,
} from 'expo-speech-recognition';

function parseSpokenScore(text: string): number | null {
  const t = text.trim().toLowerCase().replace(/[.,!?]/g, '');
  const direct = t.match(/\b(\d{1,3})\b/);
  if (direct) {
    const n = parseInt(direct[1], 10);
    if (n >= 0 && n <= 180) return n;
  }
  const words: Record<string, number> = {
    nul: 0, één: 1, een: 1, twee: 2, drie: 3, vier: 4, vijf: 5,
    zes: 6, zeven: 7, acht: 8, negen: 9, tien: 10, elf: 11, twaalf: 12,
    dertien: 13, veertien: 14, vijftien: 15, zestien: 16, zeventien: 17,
    achttien: 18, negentien: 19, twintig: 20, dertig: 30, veertig: 40,
    vijftig: 50, zestig: 60, zeventig: 70, tachtig: 80, negentig: 90,
    honderd: 100,
    'honderd twintig': 120, 'honderd en twintig': 120,
    'honderd veertig': 140, 'honderd en veertig': 140,
    'honderd zestig': 160, 'honderd en zestig': 160,
    'honderd tachtig': 180, 'honderd en tachtig': 180,
    zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6,
    seven: 7, eight: 8, nine: 9, ten: 10, twenty: 20, thirty: 30,
    forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
    hundred: 100, 'one hundred': 100,
    'one twenty': 120, 'one forty': 140, 'one sixty': 160, 'one eighty': 180,
    'hundred and twenty': 120, 'hundred and forty': 140,
    'hundred and sixty': 160, 'hundred and eighty': 180,
  };
  return words[t] ?? null;
}

type Props = { navigation: any; route?: any };

export default function ScoreboardScreen({ navigation, route }: Props) {
  const { activeGame, submitScore, undo, nextLeg, switchTurn, endGame } = useGameStore();
  const { recordMatchStats } = usePlayerStore();
  const { pendingMatchId, recordResult, setPendingMatch } = useTournamentStore();

  const [input, setInput] = useState('');
  const [voiceMode, setVoiceMode] = useState(false);
  const voiceModeRef = useRef(false);
  const isRecognizingRef = useRef(false);
  const watchdogRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Guard: ensure we record stats exactly once per match finish
  const statsRecorded = useRef(false);

  const clearWatchdog = () => {
    if (watchdogRef.current) clearTimeout(watchdogRef.current);
    watchdogRef.current = null;
  };

  // Start luisteren na delay, watchdog herstart als 'end' uitblijft
  const scheduleRestart = (delay: number) => {
    setTimeout(() => {
      if (!voiceModeRef.current || isRecognizingRef.current) return;
      isRecognizingRef.current = true;
      watchdogRef.current = setTimeout(() => {
        if (!voiceModeRef.current) return;
        isRecognizingRef.current = false;
        try { ExpoSpeechRecognitionModule.stop(); } catch {}
        scheduleRestart(400);
      }, 8000);
      ExpoSpeechRecognitionModule.start({ lang: 'nl-NL', continuous: false, interimResults: false });
    }, delay);
  };

  useSpeechRecognitionEvent('result', (event) => {
    const transcript = event.results[0]?.transcript ?? '';
    const score = parseSpokenScore(transcript);
    if (score !== null) {
      submitScore(score);
      setInput('');
    }
  });

  useSpeechRecognitionEvent('end', () => {
    clearWatchdog();
    isRecognizingRef.current = false;
    if (voiceModeRef.current) scheduleRestart(300);
  });

  useSpeechRecognitionEvent('error', () => {
    clearWatchdog();
    isRecognizingRef.current = false;
    if (voiceModeRef.current) scheduleRestart(600);
  });

  const toggleVoice = async () => {
    if (voiceMode) {
      voiceModeRef.current = false;
      isRecognizingRef.current = false;
      clearWatchdog();
      setVoiceMode(false);
      try { ExpoSpeechRecognitionModule.stop(); } catch {}
      return;
    }
    const perm = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
    if (!perm.granted) return;
    voiceModeRef.current = true;
    setVoiceMode(true);
    scheduleRestart(0);
  };

  if (!activeGame) {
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

  const { config, currentPlayerId, playerStates, phase, phaseWinnerId, matchWinnerId } = activeGame;
  const { players, sets, legs } = config;

  const legsToWin = legsNeededToWin(legs);
  const setsToWin = setsNeededToWin(sets);
  const isMultiSet = sets > 1;
  const inTournament = !!pendingMatchId;

  // ── Record stats once when match is won ──────────────────────────────────────
  if (phase === 'match_won' && !statsRecorded.current) {
    statsRecorded.current = true;
    const results = players.map((p) => {
      const ps = playerStates[p.id];
      const lastLegTurns = ps.turns.length;
      const lastLegScore = ps.turns
        .filter((t) => !t.busted)
        .reduce((s, t) => s + t.score, 0);
      return {
        playerId: p.id,
        won: p.id === matchWinnerId,
        turns: ps.totalTurnsInMatch + lastLegTurns,
        totalScore: ps.totalScoreInMatch + lastLegScore,
      };
    });
    recordMatchStats(results);

    // If playing a tournament match, record its result
    if (pendingMatchId && matchWinnerId) {
      recordResult(pendingMatchId, matchWinnerId);
    }
  }

  // ── Input handlers ──────────────────────────────────────────────────────────
  const handleNum = (n: string) => {
    if (input.length >= 3) return;
    setInput((prev) => prev + n);
  };
  const handleDelete = () => setInput((prev) => prev.slice(0, -1));
  const handleOk = () => {
    const score = parseInt(input || '0', 10);
    if (isNaN(score) || score < 0 || score > 180) { setInput(''); return; }
    submitScore(score);
    setInput('');
  };
  const handleMiss = () => { submitScore(0); setInput(''); };

  // ── Abandon game ─────────────────────────────────────────────────────────────
  const handleEnd = () => {
    if (inTournament) {
      setPendingMatch(null); // abandoned — clear pending without recording a result
    }
    statsRecorded.current = false;
    endGame();
    if (inTournament) {
      navigation.goBack(); // back to TournamentMain
    } else {
      navigation.navigate('Home');
    }
  };

  // ── After match finishes ──────────────────────────────────────────────────────
  const handleMatchDone = () => {
    statsRecorded.current = false;
    endGame();
    if (inTournament) {
      navigation.goBack(); // back to TournamentMain
    } else {
      navigation.navigate('Home');
    }
  };

  const handleRematch = () => {
    statsRecorded.current = false;
    if (inTournament) {
      // Don't allow rematch from tournament context
      setPendingMatch(null);
      endGame();
      navigation.goBack();
    } else {
      endGame();
      navigation.navigate('GameSetup');
    }
  };

  const phaseWinner = players.find((p) => p.id === phaseWinnerId);
  const matchWinner = players.find((p) => p.id === matchWinnerId);

  // ── Scoreboard header ──────────────────────────────────────────────────────
  const headerSub = players
    .map((p) => {
      const ps = playerStates[p.id];
      return isMultiSet
        ? `${ps.setsWon}S ${ps.legsWon}L`
        : `${ps.legsWon}L`;
    })
    .join('  ·  ');

  return (
    <SafeAreaView style={styles.safe}>

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={undo}
          style={styles.headerBtn}
          disabled={phase !== 'playing'}
        >
          <Text style={styles.headerBtnText}>Undo</Text>
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>
            {String(config.gameType)}
            {isMultiSet ? ` · Bo${sets}S` : ''} · Bo{legs}L
            {inTournament ? ' 🏆' : ''}
          </Text>
          <Text style={styles.headerSub}>{headerSub}</Text>
        </View>
        <TouchableOpacity onPress={handleEnd} style={styles.headerBtn}>
          <Text style={styles.headerBtnText}>End</Text>
        </TouchableOpacity>
      </View>

      {/* ── Player score cards ──────────────────────────────────────────────── */}
      <View style={styles.playerRow}>
        {players.map((player) => {
          const ps = playerStates[player.id];
          const isActive = player.id === currentPlayerId && phase === 'playing';
          const finish = getFinishSuggestion(ps.remaining);
          const avg = getAverage(ps);

          return (
            <TouchableOpacity
              key={player.id}
              style={[styles.playerCard, isActive && styles.playerCardActive]}
              onPress={() => switchTurn(player.id)}
              activeOpacity={0.7}
            >
              {/* Sets/legs pips */}
              <View style={styles.pipsRow}>
                {isMultiSet && (
                  <View style={styles.pipsGroup}>
                    {Array.from({ length: setsToWin }).map((_, i) => (
                      <View
                        key={i}
                        style={[styles.pip, i < ps.setsWon && styles.pipFilled, styles.pipSet]}
                      />
                    ))}
                  </View>
                )}
                <View style={styles.pipsGroup}>
                  {Array.from({ length: legsToWin }).map((_, i) => (
                    <View
                      key={i}
                      style={[styles.pip, i < ps.legsWon && styles.pipFilled]}
                    />
                  ))}
                </View>
              </View>

              <View style={styles.playerNameRow}>
                <Text style={[styles.playerName, isActive && styles.playerNameActive]}>
                  {player.name}{isActive ? ' ▶' : ''}
                </Text>
                {player.id === config.firstThrowPlayerId && (
                  <View style={styles.startedBadge}>
                    <Text style={styles.startedText}>started</Text>
                  </View>
                )}
              </View>
              <Text style={styles.playerAvg}>Avg: {avg}</Text>
              <Text style={[styles.playerScore, !isActive && styles.playerScoreGray]}>
                {ps.remaining}
              </Text>
              {finish && isActive && (
                <View style={styles.finishBadge}>
                  <Text style={styles.finishText}>{finish}</Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </View>

      {/* ── Turn history ────────────────────────────────────────────────────── */}
      <ScrollView style={styles.history} contentContainerStyle={{ paddingBottom: 8 }}>
        <View style={styles.historyHeader}>
          {players.map((p) => (
            <Text key={p.id} style={styles.historyHeaderCell}>{p.name}</Text>
          ))}
        </View>
        {Array.from({
          length: Math.max(...players.map((p) => playerStates[p.id].turns.length), 0),
        }).map((_, rowIdx) => (
          <View key={rowIdx} style={[styles.historyRow, rowIdx % 2 === 0 && styles.historyRowAlt]}>
            {players.map((player) => {
              const turn = playerStates[player.id].turns[rowIdx];
              return (
                <View key={player.id} style={styles.historyCell}>
                  {turn ? (
                    <>
                      <Text style={[styles.historyCellScore, turn.busted && styles.busted]}>
                        {turn.busted ? 'Bust' : turn.score}
                      </Text>
                      <Text style={styles.historyCellRemaining}>{turn.remaining}</Text>
                    </>
                  ) : (
                    <Text style={styles.historyCellEmpty}>—</Text>
                  )}
                </View>
              );
            })}
          </View>
        ))}
      </ScrollView>

      {/* ── Input display ──────────────────────────────────────────────────── */}
      <View style={[styles.inputDisplay, voiceMode && styles.inputDisplayListening]}>
        <Text style={styles.inputText}>{input || '0'}</Text>
        {voiceMode && <Text style={styles.voiceIndicator}>🎤 AAN</Text>}
        <TouchableOpacity
          onPress={toggleVoice}
          style={[styles.micBtn, voiceMode && styles.micBtnActive]}
          disabled={phase !== 'playing'}
        >
          <Text style={styles.micBtnIcon}>{voiceMode ? '■' : '🎤'}</Text>
        </TouchableOpacity>
      </View>

      {/* ── Numpad ──────────────────────────────────────────────────────────── */}
      <View style={styles.numpad}>
        {[['1','2','3'],['4','5','6'],['7','8','9']].map((row, ri) => (
          <View key={ri} style={styles.numRow}>
            {row.map((n) => (
              <TouchableOpacity key={n} style={styles.numBtn} onPress={() => handleNum(n)}>
                <Text style={styles.numText}>{n}</Text>
              </TouchableOpacity>
            ))}
          </View>
        ))}
        <View style={styles.numRow}>
          <TouchableOpacity style={styles.numBtn} onPress={handleMiss}>
            <Text style={[styles.numText, styles.numAction]}>Miss</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.numBtn} onPress={() => handleNum('0')}>
            <Text style={styles.numText}>0</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.numBtn} onPress={handleDelete}>
            <Text style={[styles.numText, styles.numAction]}>⌫</Text>
          </TouchableOpacity>
        </View>
        <TouchableOpacity
          style={[styles.okBtn, phase !== 'playing' && styles.okBtnDisabled]}
          onPress={handleOk}
          disabled={phase !== 'playing'}
        >
          <Text style={styles.okText}>OK</Text>
        </TouchableOpacity>
      </View>

      {/* ── Leg/set won modal ────────────────────────────────────────────────── */}
      <Modal transparent visible={phase === 'leg_won' || phase === 'set_won'} animationType="fade">
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <Text style={styles.modalEmoji}>🎯</Text>
            <Text style={styles.modalTitle}>
              {phase === 'set_won' ? 'Set won!' : 'Leg won!'}
            </Text>
            <Text style={styles.modalWinner}>{phaseWinner?.name}</Text>

            <View style={styles.modalStandings}>
              {players.map((p) => {
                const ps = playerStates[p.id];
                return (
                  <View key={p.id} style={styles.modalStandingRow}>
                    <Text style={styles.modalStandingName}>{p.name}</Text>
                    <Text style={styles.modalStandingScore}>
                      {isMultiSet ? `${ps.setsWon} sets · ` : ''}{ps.legsWon} legs
                    </Text>
                  </View>
                );
              })}
            </View>

            <Text style={styles.modalNext}>
              Next leg: {players.find((p) => p.id === activeGame.nextLegFirstThrowPlayerId)?.name} throws first
            </Text>

            <TouchableOpacity style={styles.modalBtn} onPress={nextLeg}>
              <Text style={styles.modalBtnText}>Continue →</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ── Match won modal ──────────────────────────────────────────────────── */}
      <Modal transparent visible={phase === 'match_won'} animationType="fade">
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <Text style={styles.modalEmoji}>🏆</Text>
            <Text style={styles.modalTitle}>Match won!</Text>
            <Text style={styles.modalWinner}>{matchWinner?.name}</Text>

            {/* Final averages */}
            <View style={styles.modalStandings}>
              {players.map((p) => {
                const ps = playerStates[p.id];
                const avg = getAverage(ps);
                return (
                  <View key={p.id} style={styles.modalStandingRow}>
                    <Text style={styles.modalStandingName}>{p.name}</Text>
                    <Text style={styles.modalStandingScore}>
                      Avg {avg}  ·  {ps.setsWon} sets
                    </Text>
                  </View>
                );
              })}
            </View>

            <TouchableOpacity style={styles.modalBtn} onPress={handleMatchDone}>
              <Text style={styles.modalBtnText}>
                {inTournament ? '← Back to bracket' : 'Back to home'}
              </Text>
            </TouchableOpacity>
            {!inTournament && (
              <TouchableOpacity style={styles.modalBtnSecondary} onPress={handleRematch}>
                <Text style={styles.modalBtnSecondaryText}>Rematch</Text>
              </TouchableOpacity>
            )}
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

  // Header
  header: {
    backgroundColor: COLORS.orange, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'space-between', padding: 12,
  },
  headerBtn: { backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 8 },
  headerBtnText: { color: '#fff', fontWeight: '600', fontSize: 13 },
  headerCenter: { alignItems: 'center', flex: 1 },
  headerTitle: { color: '#fff', fontWeight: '600', fontSize: 14 },
  headerSub: { color: 'rgba(255,255,255,0.8)', fontSize: 11, marginTop: 2 },

  // Player cards
  playerRow: { flexDirection: 'row' },
  playerCard: {
    flex: 1, padding: 12, backgroundColor: COLORS.surface,
    borderBottomWidth: 1, borderColor: COLORS.border,
  },
  playerCardActive: { backgroundColor: '#FFF6F0' },
  pipsRow: { flexDirection: 'row', gap: 6, marginBottom: 4 },
  pipsGroup: { flexDirection: 'row', gap: 4 },
  pip: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#ddd' },
  pipFilled: { backgroundColor: COLORS.orange },
  pipSet: { width: 10, height: 10, borderRadius: 5 },
  playerNameRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  playerName: { fontSize: 15, fontWeight: '600', color: COLORS.muted },
  playerNameActive: { color: COLORS.orange },
  startedBadge: {
    backgroundColor: '#FFF0E6', borderRadius: 10, paddingHorizontal: 7, paddingVertical: 2,
    borderWidth: 1, borderColor: '#FFCBA4',
  },
  startedText: { fontSize: 10, color: COLORS.orange, fontWeight: '600' },
  playerAvg: { fontSize: 11, color: COLORS.muted, marginTop: 1 },
  playerScore: { fontSize: 40, fontWeight: '700', color: COLORS.orange, lineHeight: 48 },
  playerScoreGray: { color: '#bbb' },
  finishBadge: {
    backgroundColor: '#E8F8EE', borderRadius: 10,
    paddingHorizontal: 8, paddingVertical: 3, alignSelf: 'flex-start', marginTop: 2,
  },
  finishText: { fontSize: 11, color: COLORS.success, fontWeight: '600' },

  // History
  history: { flex: 1, backgroundColor: COLORS.surface },
  historyHeader: {
    flexDirection: 'row', backgroundColor: '#F8F8F5',
    borderBottomWidth: 1, borderColor: COLORS.border,
  },
  historyHeaderCell: {
    flex: 1, textAlign: 'center', fontSize: 11,
    fontWeight: '600', color: COLORS.muted, paddingVertical: 6,
  },
  historyRow: { flexDirection: 'row' },
  historyRowAlt: { backgroundColor: '#FAFAF8' },
  historyCell: {
    flex: 1, flexDirection: 'row', justifyContent: 'center',
    alignItems: 'center', gap: 8, paddingVertical: 5,
    borderBottomWidth: 0.5, borderColor: '#F0F0F0',
  },
  historyCellScore: { fontSize: 13, fontWeight: '600', color: COLORS.text, minWidth: 28, textAlign: 'right' },
  historyCellRemaining: { fontSize: 12, color: COLORS.muted },
  historyCellEmpty: { fontSize: 13, color: '#ddd' },
  busted: { color: COLORS.danger },

  // Input + numpad
  inputDisplay: {
    backgroundColor: COLORS.dark2, padding: 10,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end',
    paddingRight: 12, paddingLeft: 12,
  },
  inputDisplayListening: { backgroundColor: '#2D1A1A' },
  inputText: { color: '#fff', fontSize: 26, fontWeight: '600', flex: 1, textAlign: 'right', marginRight: 10 },
  voiceIndicator: { color: COLORS.danger, fontSize: 11, fontWeight: '700', marginRight: 8 },
  micBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: '#333', alignItems: 'center', justifyContent: 'center',
  },
  micBtnActive: { backgroundColor: COLORS.danger },
  micBtnIcon: { fontSize: 18 },
  numpad: { backgroundColor: COLORS.dark },
  numRow: { flexDirection: 'row' },
  numBtn: {
    flex: 1, paddingVertical: 16, alignItems: 'center', justifyContent: 'center',
    borderRightWidth: 0.5, borderBottomWidth: 0.5, borderColor: '#333',
  },
  numText: { color: '#fff', fontSize: 22 },
  numAction: { color: COLORS.orange, fontSize: 14, fontWeight: '600' },
  okBtn: { backgroundColor: COLORS.orange, paddingVertical: 16, alignItems: 'center' },
  okBtnDisabled: { backgroundColor: '#888' },
  okText: { color: '#fff', fontSize: 20, fontWeight: '700' },

  // Modals
  overlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center', justifyContent: 'center',
  },
  modal: {
    width: '82%', backgroundColor: '#fff', borderRadius: 28,
    padding: 28, alignItems: 'center',
  },
  modalEmoji: { fontSize: 48, marginBottom: 8 },
  modalTitle: { fontSize: 22, fontWeight: '700', color: COLORS.text },
  modalWinner: { fontSize: 28, fontWeight: '700', color: COLORS.orange, marginTop: 4 },
  modalStandings: { width: '100%', marginTop: 16, marginBottom: 12 },
  modalStandingRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    paddingVertical: 8, borderBottomWidth: 0.5, borderColor: COLORS.border,
  },
  modalStandingName: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  modalStandingScore: { fontSize: 14, color: COLORS.muted },
  modalNext: { fontSize: 12, color: COLORS.muted, marginBottom: 20, textAlign: 'center' },
  modalBtn: {
    backgroundColor: COLORS.orange, borderRadius: 20,
    paddingHorizontal: 32, paddingVertical: 14, width: '100%', alignItems: 'center',
  },
  modalBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  modalBtnSecondary: { marginTop: 10, paddingVertical: 10 },
  modalBtnSecondaryText: { color: COLORS.orange, fontWeight: '600', fontSize: 15 },
});
