/**
 * TrainingScreen — three solo practice modes:
 *
 *  1. Around the Clock  – hit 1→20→Bull in sequence; count total darts.
 *  2. Checkout Practice – random valid checkout targets; track hit rate.
 *  3. Timed Segments    – hit one segment as many times as possible in X seconds.
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  SafeAreaView, ScrollView,
} from 'react-native';
import { COLORS } from '../constants';
import { FINISH_SUGGESTIONS } from '../constants';

// ── Types ──────────────────────────────────────────────────────────────────────
type Mode = 'menu' | 'clock' | 'checkout' | 'timed';

// ── Helpers ────────────────────────────────────────────────────────────────────

/** All targets in Around-the-Clock order: 1-20 then Bull */
const CLOCK_TARGETS = [...Array.from({ length: 20 }, (_, i) => i + 1), 25];

/** Valid checkout scores (keys of FINISH_SUGGESTIONS), shuffled each session */
const CHECKOUT_SCORES = Object.keys(FINISH_SUGGESTIONS)
  .map(Number)
  .filter((n) => n >= 2 && n <= 170)
  .sort((a, b) => a - b);

function shuffled<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function randomCheckout(): number {
  return CHECKOUT_SCORES[Math.floor(Math.random() * CHECKOUT_SCORES.length)];
}

// ── Main screen ────────────────────────────────────────────────────────────────
export default function TrainingScreen() {
  const [mode, setMode] = useState<Mode>('menu');

  if (mode === 'clock') return <AroundTheClock onBack={() => setMode('menu')} />;
  if (mode === 'checkout') return <CheckoutPractice onBack={() => setMode('menu')} />;
  if (mode === 'timed') return <TimedSegments onBack={() => setMode('menu')} />;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.menuContent}>
        <View style={styles.menuHeader}>
          <Text style={styles.menuTitle}>Training</Text>
          <Text style={styles.menuSub}>Solo practice modes</Text>
        </View>

        <ModeCard
          emoji="🕐"
          title="Around the Clock"
          desc="Hit 1 through 20, then Bull. Count your darts."
          onPress={() => setMode('clock')}
        />
        <ModeCard
          emoji="🎯"
          title="Checkout Practice"
          desc="Random checkout targets with suggested routes. Track your hit rate."
          onPress={() => setMode('checkout')}
        />
        <ModeCard
          emoji="⏱️"
          title="Timed Segments"
          desc="Hit one segment as many times as possible in 30, 60 or 90 seconds."
          onPress={() => setMode('timed')}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

// ── Mode card component ─────────────────────────────────────────────────────────
function ModeCard({
  emoji, title, desc, onPress,
}: { emoji: string; title: string; desc: string; onPress: () => void }) {
  return (
    <TouchableOpacity style={styles.modeCard} onPress={onPress} activeOpacity={0.8}>
      <Text style={styles.modeEmoji}>{emoji}</Text>
      <View style={styles.modeText}>
        <Text style={styles.modeTitle}>{title}</Text>
        <Text style={styles.modeDesc}>{desc}</Text>
      </View>
      <Text style={styles.modeArrow}>›</Text>
    </TouchableOpacity>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// MODE 1 – Around the Clock
// ══════════════════════════════════════════════════════════════════════════════

interface ClockEntry { target: number; darts: number }

function AroundTheClock({ onBack }: { onBack: () => void }) {
  const [step, setStep] = useState(0);          // index into CLOCK_TARGETS
  const [dartsOnTarget, setDartsOnTarget] = useState(0);
  const [totalDarts, setTotalDarts] = useState(0);
  const [history, setHistory] = useState<ClockEntry[]>([]);
  const [finished, setFinished] = useState(false);

  const target = CLOCK_TARGETS[step];
  const label = target === 25 ? 'Bull' : String(target);

  const hit = () => {
    const darts = dartsOnTarget + 1;
    const total = totalDarts + 1;
    const entry: ClockEntry = { target, darts };
    const nextStep = step + 1;

    if (nextStep >= CLOCK_TARGETS.length) {
      setHistory((h) => [...h, entry]);
      setTotalDarts(total);
      setFinished(true);
    } else {
      setHistory((h) => [...h, entry]);
      setStep(nextStep);
      setDartsOnTarget(0);
      setTotalDarts(total);
    }
  };

  const miss = () => {
    setDartsOnTarget((d) => d + 1);
    setTotalDarts((t) => t + 1);
  };

  const reset = () => {
    setStep(0);
    setDartsOnTarget(0);
    setTotalDarts(0);
    setHistory([]);
    setFinished(false);
  };

  if (finished) {
    // Best possible is 21 darts (every segment hit first dart)
    const perfect = CLOCK_TARGETS.length;
    const extra = totalDarts - perfect;
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.subHeader}>
          <TouchableOpacity onPress={onBack} style={styles.backBtn}>
            <Text style={styles.backBtnText}>‹ Back</Text>
          </TouchableOpacity>
          <Text style={styles.subHeaderTitle}>Around the Clock</Text>
          <View style={styles.backBtn} />
        </View>
        <ScrollView contentContainerStyle={styles.resultContent}>
          <Text style={styles.resultEmoji}>✅</Text>
          <Text style={styles.resultTitle}>Completed!</Text>
          <Text style={styles.resultScore}>{totalDarts} darts</Text>
          <Text style={styles.resultSub}>
            {extra === 0
              ? 'Perfect — every segment hit first dart! 🏆'
              : `${extra} extra dart${extra !== 1 ? 's' : ''} above perfect`}
          </Text>

          <View style={styles.historyCard}>
            <Text style={styles.historyCardTitle}>Segment breakdown</Text>
            {history.map((e) => (
              <View key={e.target} style={styles.historyRow}>
                <Text style={styles.historyTarget}>
                  {e.target === 25 ? 'Bull' : e.target}
                </Text>
                <View style={styles.historyDartPips}>
                  {Array.from({ length: e.darts }).map((_, i) => (
                    <View
                      key={i}
                      style={[styles.dartPip, i === e.darts - 1 && styles.dartPipHit]}
                    />
                  ))}
                </View>
                <Text style={[styles.historyDartCount, e.darts === 1 && styles.historyDartCountGreen]}>
                  {e.darts}
                </Text>
              </View>
            ))}
          </View>

          <TouchableOpacity style={styles.primaryBtn} onPress={reset}>
            <Text style={styles.primaryBtnText}>Play again</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.secondaryBtn} onPress={onBack}>
            <Text style={styles.secondaryBtnText}>Back to training</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.subHeader}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <Text style={styles.backBtnText}>‹ Back</Text>
        </TouchableOpacity>
        <Text style={styles.subHeaderTitle}>Around the Clock</Text>
        <View style={styles.backBtn} />
      </View>

      <View style={styles.clockBody}>
        {/* Progress dots */}
        <View style={styles.progressRow}>
          {CLOCK_TARGETS.map((t, i) => (
            <View
              key={t}
              style={[
                styles.progressDot,
                i < step && styles.progressDotDone,
                i === step && styles.progressDotActive,
              ]}
            />
          ))}
        </View>
        <Text style={styles.progressLabel}>{step + 1} / {CLOCK_TARGETS.length}</Text>

        {/* Current target */}
        <Text style={styles.clockTargetLabel}>Hit</Text>
        <Text style={styles.clockTarget}>{label}</Text>
        <Text style={styles.clockDartsOnTarget}>
          {dartsOnTarget} miss{dartsOnTarget !== 1 ? 'es' : ''} so far
        </Text>
        <Text style={styles.clockTotalDarts}>Total darts: {totalDarts}</Text>

        {/* Buttons */}
        <View style={styles.clockBtnRow}>
          <TouchableOpacity style={[styles.clockBtn, styles.clockBtnMiss]} onPress={miss}>
            <Text style={styles.clockBtnEmoji}>✗</Text>
            <Text style={styles.clockBtnText}>Miss</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.clockBtn, styles.clockBtnHit]} onPress={hit}>
            <Text style={styles.clockBtnEmoji}>✓</Text>
            <Text style={styles.clockBtnText}>Hit!</Text>
          </TouchableOpacity>
        </View>

        {/* Mini history */}
        {history.length > 0 && (
          <View style={styles.miniHistory}>
            <Text style={styles.miniHistoryLabel}>Recent hits</Text>
            {history.slice(-5).reverse().map((e) => (
              <Text key={e.target} style={styles.miniHistoryRow}>
                {e.target === 25 ? 'Bull' : e.target}  — {e.darts} dart{e.darts !== 1 ? 's' : ''}
              </Text>
            ))}
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// MODE 2 – Checkout Practice
// ══════════════════════════════════════════════════════════════════════════════

function CheckoutPractice({ onBack }: { onBack: () => void }) {
  const [queue] = useState(() => shuffled(CHECKOUT_SCORES));
  const [index, setIndex] = useState(0);
  const [hits, setHits] = useState(0);
  const [misses, setMisses] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [done, setDone] = useState(false);

  const attempted = hits + misses;
  const target = queue[index] ?? null;
  const suggestion = target !== null ? FINISH_SUGGESTIONS[target] : null;

  const advance = (hit: boolean) => {
    if (hit) {
      const newStreak = streak + 1;
      setHits((h) => h + 1);
      setStreak(newStreak);
      if (newStreak > bestStreak) setBestStreak(newStreak);
    } else {
      setMisses((m) => m + 1);
      setStreak(0);
    }
    if (index + 1 >= queue.length) {
      setDone(true);
    } else {
      setIndex((i) => i + 1);
    }
  };

  const reset = () => {
    setIndex(0);
    setHits(0);
    setMisses(0);
    setStreak(0);
    setBestStreak(0);
    setDone(false);
  };

  const accuracy = attempted > 0 ? Math.round((hits / attempted) * 100) : 0;

  if (done || attempted >= 20) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.subHeader}>
          <TouchableOpacity onPress={onBack} style={styles.backBtn}>
            <Text style={styles.backBtnText}>‹ Back</Text>
          </TouchableOpacity>
          <Text style={styles.subHeaderTitle}>Checkout Practice</Text>
          <View style={styles.backBtn} />
        </View>
        <View style={styles.resultContent}>
          <Text style={styles.resultEmoji}>
            {accuracy >= 80 ? '🎯' : accuracy >= 50 ? '👍' : '📈'}
          </Text>
          <Text style={styles.resultTitle}>Session done!</Text>
          <Text style={styles.resultScore}>{accuracy}%</Text>
          <Text style={styles.resultSub}>
            {hits}/{attempted} checkouts hit · best streak {bestStreak}
          </Text>
          <TouchableOpacity style={styles.primaryBtn} onPress={reset}>
            <Text style={styles.primaryBtnText}>Play again</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.secondaryBtn} onPress={onBack}>
            <Text style={styles.secondaryBtnText}>Back to training</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.subHeader}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <Text style={styles.backBtnText}>‹ Back</Text>
        </TouchableOpacity>
        <Text style={styles.subHeaderTitle}>Checkout Practice</Text>
        <View style={styles.backBtn} />
      </View>

      {/* Stats bar */}
      <View style={styles.statsBar}>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{attempted}</Text>
          <Text style={styles.statLabel}>Attempted</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: COLORS.success }]}>{hits}</Text>
          <Text style={styles.statLabel}>Hit</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: COLORS.danger }]}>{misses}</Text>
          <Text style={styles.statLabel}>Missed</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: COLORS.orange }]}>{streak > 0 ? `🔥${streak}` : accuracy + '%'}</Text>
          <Text style={styles.statLabel}>{streak > 0 ? 'Streak' : 'Accuracy'}</Text>
        </View>
      </View>

      <View style={styles.checkoutBody}>
        <Text style={styles.checkoutTargetLabel}>Checkout</Text>
        <Text style={styles.checkoutTarget}>{target}</Text>
        {suggestion && (
          <View style={styles.suggestionBox}>
            <Text style={styles.suggestionLabel}>Suggestion</Text>
            <Text style={styles.suggestionText}>{suggestion}</Text>
          </View>
        )}
        <Text style={styles.checkoutProgress}>{index + 1} of {Math.min(queue.length, 20)}</Text>

        <View style={styles.clockBtnRow}>
          <TouchableOpacity style={[styles.clockBtn, styles.clockBtnMiss]} onPress={() => advance(false)}>
            <Text style={styles.clockBtnEmoji}>✗</Text>
            <Text style={styles.clockBtnText}>Missed</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.clockBtn, styles.clockBtnHit]} onPress={() => advance(true)}>
            <Text style={styles.clockBtnEmoji}>✓</Text>
            <Text style={styles.clockBtnText}>Hit!</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.skipBtn} onPress={() => advance(false)}>
          <Text style={styles.skipBtnText}>Skip →</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// MODE 3 – Timed Segments
// ══════════════════════════════════════════════════════════════════════════════

const SEGMENTS_LIST = [
  ...Array.from({ length: 20 }, (_, i) => i + 1),
  25,
];

function TimedSegments({ onBack }: { onBack: () => void }) {
  const [segment, setSegment] = useState(20);
  const [duration, setDuration] = useState(60);
  const [phase, setPhase] = useState<'setup' | 'running' | 'done'>('setup');
  const [timeLeft, setTimeLeft] = useState(60);
  const [hits, setHits] = useState(0);
  const [misses, setMisses] = useState(0);

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  const start = () => {
    setHits(0);
    setMisses(0);
    setTimeLeft(duration);
    setPhase('running');

    intervalRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(intervalRef.current!);
          setPhase('done');
          return 0;
        }
        return t - 1;
      });
    }, 1000);
  };

  const handleHit = () => {
    if (phase !== 'running') return;
    setHits((h) => h + 1);
  };

  const handleMiss = () => {
    if (phase !== 'running') return;
    setMisses((m) => m + 1);
  };

  const reset = () => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    setPhase('setup');
    setHits(0);
    setMisses(0);
    setTimeLeft(duration);
  };

  const segLabel = segment === 25 ? 'Bull' : String(segment);
  const attempted = hits + misses;
  const accuracy = attempted > 0 ? Math.round((hits / attempted) * 100) : 0;
  const timerColor = timeLeft <= 10 ? COLORS.danger : timeLeft <= 20 ? '#F0A500' : COLORS.success;

  if (phase === 'done') {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.subHeader}>
          <TouchableOpacity onPress={onBack} style={styles.backBtn}>
            <Text style={styles.backBtnText}>‹ Back</Text>
          </TouchableOpacity>
          <Text style={styles.subHeaderTitle}>Timed Segments</Text>
          <View style={styles.backBtn} />
        </View>
        <View style={styles.resultContent}>
          <Text style={styles.resultEmoji}>⏱️</Text>
          <Text style={styles.resultTitle}>{segLabel} · {duration}s</Text>
          <Text style={styles.resultScore}>{hits} hits</Text>
          <Text style={styles.resultSub}>
            {misses} misses · {accuracy}% accuracy
          </Text>
          <View style={styles.timedStats}>
            <View style={styles.timedStatBox}>
              <Text style={styles.timedStatValue}>{hits}</Text>
              <Text style={styles.timedStatLabel}>Hits</Text>
            </View>
            <View style={styles.timedStatBox}>
              <Text style={[styles.timedStatValue, { color: COLORS.danger }]}>{misses}</Text>
              <Text style={styles.timedStatLabel}>Misses</Text>
            </View>
            <View style={styles.timedStatBox}>
              <Text style={[styles.timedStatValue, { color: COLORS.orange }]}>{accuracy}%</Text>
              <Text style={styles.timedStatLabel}>Accuracy</Text>
            </View>
          </View>
          <TouchableOpacity style={styles.primaryBtn} onPress={reset}>
            <Text style={styles.primaryBtnText}>Play again</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.secondaryBtn} onPress={onBack}>
            <Text style={styles.secondaryBtnText}>Back to training</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (phase === 'running') {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.subHeader}>
          <TouchableOpacity
            onPress={() => {
              if (intervalRef.current) clearInterval(intervalRef.current);
              reset();
            }}
            style={styles.backBtn}
          >
            <Text style={styles.backBtnText}>✕ Stop</Text>
          </TouchableOpacity>
          <Text style={styles.subHeaderTitle}>Segment: {segLabel}</Text>
          <View style={styles.backBtn} />
        </View>

        <View style={styles.timedBody}>
          <Text style={[styles.timerDisplay, { color: timerColor }]}>{timeLeft}</Text>
          <Text style={styles.timerLabel}>seconds left</Text>

          <View style={styles.timedLiveStats}>
            <Text style={[styles.timedLiveStat, { color: COLORS.success }]}>✓ {hits}</Text>
            <Text style={styles.timedLiveStatSep}>·</Text>
            <Text style={[styles.timedLiveStat, { color: COLORS.danger }]}>✗ {misses}</Text>
          </View>

          <View style={styles.clockBtnRow}>
            <TouchableOpacity
              style={[styles.clockBtn, styles.clockBtnMiss, styles.timedBtnBig]}
              onPress={handleMiss}
            >
              <Text style={styles.clockBtnEmoji}>✗</Text>
              <Text style={styles.clockBtnText}>Miss</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.clockBtn, styles.clockBtnHit, styles.timedBtnBig]}
              onPress={handleHit}
            >
              <Text style={styles.clockBtnEmoji}>✓</Text>
              <Text style={styles.clockBtnText}>Hit!</Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  // ── Setup phase ────────────────────────────────────────────────────────────
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.subHeader}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <Text style={styles.backBtnText}>‹ Back</Text>
        </TouchableOpacity>
        <Text style={styles.subHeaderTitle}>Timed Segments</Text>
        <View style={styles.backBtn} />
      </View>
      <ScrollView contentContainerStyle={styles.timedSetupContent}>
        <Text style={styles.timedSetupHeading}>Choose your segment</Text>
        <View style={styles.segmentGrid}>
          {SEGMENTS_LIST.map((s) => (
            <TouchableOpacity
              key={s}
              style={[styles.segmentChip, segment === s && styles.segmentChipActive]}
              onPress={() => setSegment(s)}
            >
              <Text style={[styles.segmentChipText, segment === s && styles.segmentChipTextActive]}>
                {s === 25 ? 'Bull' : s}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.timedSetupHeading}>Duration</Text>
        <View style={styles.chipRow}>
          {[30, 60, 90].map((d) => (
            <TouchableOpacity
              key={d}
              style={[styles.chip, duration === d && styles.chipActive]}
              onPress={() => { setDuration(d); setTimeLeft(d); }}
            >
              <Text style={[styles.chipText, duration === d && styles.chipTextActive]}>
                {d}s
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.timedPreview}>
          <Text style={styles.timedPreviewText}>
            Hit {segLabel === 'Bull' ? 'the Bullseye' : `the ${segLabel}`} as many times as you can in {duration} seconds
          </Text>
        </View>

        <TouchableOpacity style={styles.primaryBtn} onPress={start}>
          <Text style={styles.primaryBtnText}>Start!</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

// ── Shared styles ──────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },

  // Menu
  menuContent: { padding: 16, paddingBottom: 40 },
  menuHeader: { marginBottom: 24 },
  menuTitle: { fontSize: 26, fontWeight: '700', color: COLORS.text },
  menuSub: { fontSize: 14, color: COLORS.muted, marginTop: 4 },

  modeCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: COLORS.surface, borderRadius: 14,
    padding: 18, marginBottom: 12,
    borderWidth: 1, borderColor: COLORS.border,
  },
  modeEmoji: { fontSize: 32, marginRight: 14 },
  modeText: { flex: 1 },
  modeTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  modeDesc: { fontSize: 12, color: COLORS.muted, marginTop: 3, lineHeight: 17 },
  modeArrow: { fontSize: 24, color: COLORS.muted, marginLeft: 8 },

  // Sub-screen header
  subHeader: {
    backgroundColor: COLORS.orange, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'space-between', padding: 12,
  },
  backBtn: { minWidth: 70 },
  backBtnText: { color: '#fff', fontWeight: '600', fontSize: 14 },
  subHeaderTitle: { color: '#fff', fontWeight: '700', fontSize: 15 },

  // Shared action buttons
  primaryBtn: {
    backgroundColor: COLORS.orange, borderRadius: 14,
    padding: 18, alignItems: 'center', marginTop: 24, marginHorizontal: 16,
  },
  primaryBtnText: { color: '#fff', fontWeight: '700', fontSize: 17 },
  secondaryBtn: { paddingVertical: 12, alignItems: 'center', marginTop: 4 },
  secondaryBtnText: { color: COLORS.orange, fontWeight: '600', fontSize: 15 },

  // Result screen
  resultContent: {
    flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24,
  },
  resultEmoji: { fontSize: 56, marginBottom: 12 },
  resultTitle: { fontSize: 22, fontWeight: '700', color: COLORS.text, marginBottom: 6 },
  resultScore: { fontSize: 48, fontWeight: '700', color: COLORS.orange, lineHeight: 56 },
  resultSub: { fontSize: 15, color: COLORS.muted, marginTop: 6, textAlign: 'center' },

  // Stats bar (checkout)
  statsBar: {
    flexDirection: 'row', backgroundColor: COLORS.surface,
    borderBottomWidth: 1, borderColor: COLORS.border,
  },
  statItem: { flex: 1, alignItems: 'center', paddingVertical: 12 },
  statValue: { fontSize: 20, fontWeight: '700', color: COLORS.text },
  statLabel: { fontSize: 10, color: COLORS.muted, marginTop: 2, textTransform: 'uppercase' },

  // Clock
  clockBody: {
    flex: 1, alignItems: 'center', paddingTop: 16, paddingHorizontal: 24,
  },
  progressRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, justifyContent: 'center', marginBottom: 6 },
  progressDot: {
    width: 10, height: 10, borderRadius: 5, backgroundColor: '#ddd',
  },
  progressDotDone: { backgroundColor: COLORS.success },
  progressDotActive: { backgroundColor: COLORS.orange },
  progressLabel: { fontSize: 12, color: COLORS.muted, marginBottom: 12 },

  clockTargetLabel: { fontSize: 14, color: COLORS.muted, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 1 },
  clockTarget: { fontSize: 80, fontWeight: '700', color: COLORS.orange, lineHeight: 90 },
  clockDartsOnTarget: { fontSize: 14, color: COLORS.muted, marginTop: 4 },
  clockTotalDarts: { fontSize: 13, color: COLORS.muted, marginTop: 2 },

  clockBtnRow: { flexDirection: 'row', gap: 16, marginTop: 28 },
  clockBtn: {
    flex: 1, borderRadius: 16, paddingVertical: 20,
    alignItems: 'center', justifyContent: 'center',
    minWidth: 120,
  },
  clockBtnMiss: { backgroundColor: '#E74C3C' },
  clockBtnHit: { backgroundColor: COLORS.success },
  clockBtnEmoji: { fontSize: 28, marginBottom: 4 },
  clockBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },

  miniHistory: { marginTop: 24, width: '100%' },
  miniHistoryLabel: { fontSize: 11, color: COLORS.muted, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 6 },
  miniHistoryRow: { fontSize: 14, color: COLORS.text, paddingVertical: 3 },

  // History (result)
  historyCard: {
    backgroundColor: COLORS.surface, borderRadius: 12, padding: 16,
    width: '100%', marginTop: 20, borderWidth: 1, borderColor: COLORS.border,
  },
  historyCardTitle: { fontSize: 12, fontWeight: '700', color: COLORS.muted, textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 10 },
  historyRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 4, borderBottomWidth: 0.5, borderColor: '#F0F0F0' },
  historyTarget: { width: 36, fontSize: 14, fontWeight: '600', color: COLORS.text },
  historyDartPips: { flex: 1, flexDirection: 'row', gap: 3 },
  dartPip: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.danger },
  dartPipHit: { backgroundColor: COLORS.success },
  historyDartCount: { fontSize: 14, fontWeight: '600', color: COLORS.danger, width: 24, textAlign: 'right' },
  historyDartCountGreen: { color: COLORS.success },

  // Checkout
  checkoutBody: { flex: 1, alignItems: 'center', paddingTop: 20, paddingHorizontal: 24 },
  checkoutTargetLabel: { fontSize: 14, color: COLORS.muted, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 1 },
  checkoutTarget: { fontSize: 80, fontWeight: '700', color: COLORS.orange, lineHeight: 90 },
  suggestionBox: {
    backgroundColor: '#E8F8EE', borderRadius: 10, paddingHorizontal: 16, paddingVertical: 10,
    marginTop: 4, alignItems: 'center',
  },
  suggestionLabel: { fontSize: 10, color: COLORS.success, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.8 },
  suggestionText: { fontSize: 16, fontWeight: '600', color: COLORS.text, marginTop: 2 },
  checkoutProgress: { fontSize: 12, color: COLORS.muted, marginTop: 10 },
  skipBtn: { marginTop: 16, paddingVertical: 8 },
  skipBtnText: { color: COLORS.muted, fontSize: 14 },

  // Timed setup
  timedSetupContent: { padding: 16, paddingBottom: 40 },
  timedSetupHeading: { fontSize: 16, fontWeight: '700', color: COLORS.text, marginTop: 20, marginBottom: 12 },
  segmentGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  segmentChip: {
    width: 52, height: 44, borderRadius: 10, backgroundColor: COLORS.surface,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: COLORS.border,
  },
  segmentChipActive: { backgroundColor: COLORS.orange, borderColor: COLORS.orange },
  segmentChipText: { fontSize: 15, fontWeight: '600', color: COLORS.text },
  segmentChipTextActive: { color: '#fff' },
  timedPreview: {
    backgroundColor: '#FFF6F0', borderRadius: 10, padding: 14, marginTop: 20,
    borderLeftWidth: 3, borderLeftColor: COLORS.orange,
  },
  timedPreviewText: { fontSize: 14, color: COLORS.text, lineHeight: 20 },

  // Timed running
  timedBody: { flex: 1, alignItems: 'center', paddingTop: 32, paddingHorizontal: 24 },
  timerDisplay: { fontSize: 96, fontWeight: '700', lineHeight: 104 },
  timerLabel: { fontSize: 14, color: COLORS.muted, marginBottom: 20 },
  timedLiveStats: { flexDirection: 'row', gap: 12, alignItems: 'center', marginBottom: 24 },
  timedLiveStat: { fontSize: 28, fontWeight: '700' },
  timedLiveStatSep: { fontSize: 20, color: COLORS.muted },
  timedBtnBig: { paddingVertical: 28 },

  // Timed result
  timedStats: {
    flexDirection: 'row', gap: 12, marginTop: 24, marginBottom: 8,
  },
  timedStatBox: {
    backgroundColor: COLORS.surface, borderRadius: 12, padding: 16,
    alignItems: 'center', flex: 1,
    borderWidth: 1, borderColor: COLORS.border,
  },
  timedStatValue: { fontSize: 28, fontWeight: '700', color: COLORS.text },
  timedStatLabel: { fontSize: 11, color: COLORS.muted, marginTop: 4, textTransform: 'uppercase' },

  // Shared chip styles (reused in timed setup duration picker)
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20,
    backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border,
  },
  chipActive: { backgroundColor: COLORS.orange, borderColor: COLORS.orange },
  chipText: { fontSize: 14, color: COLORS.text, fontWeight: '500' },
  chipTextActive: { color: '#fff' },
});
