# Dart Scores

A cross-platform darts scoring app built with React Native & Expo.

## Quick start

```bash
# 1. Install dependencies
npm install

# 2. Start Expo dev server
npx expo start

# 3. Open on your phone
#    - Install "Expo Go" from the App Store or Play Store
#    - Scan the QR code shown in the terminal
```

## Project structure

```
DartScores/
├── App.tsx                          # Root component
├── index.js                         # Expo entry point
├── app.json                         # Expo config (bundle IDs etc.)
├── package.json
└── src/
    ├── types/index.ts               # TypeScript types (Player, Game, Turn...)
    ├── constants/index.ts           # Colors, game types, finish suggestions table
    ├── logic/
    │   └── gameLogic.ts             # Pure game logic (createGame, processTurn, undo...)
    ├── store/
    │   ├── playerStore.ts           # Zustand store — player CRUD + AsyncStorage
    │   └── gameStore.ts             # Zustand store — active game state
    ├── screens/
    │   ├── HomeScreen.tsx           # Home with quick-start
    │   ├── GameSetupScreen.tsx      # Pick game type, players, sets/legs
    │   ├── ScoreboardScreen.tsx     # Live scoreboard + numpad
    │   ├── PlayersScreen.tsx        # Player management
    │   ├── TournamentScreen.tsx     # Tournament bracket (scaffold)
    │   └── TrainingScreen.tsx       # Training modes (scaffold)
    └── navigation/
        └── AppNavigator.tsx         # Bottom tab + stack navigator
```

## What's implemented

- **Player management** — add/remove players, persisted to device storage
- **Game setup** — all game types (101–1001, Cricket, Tactics), sets/legs config
- **X01 Scoreboard** — live scoring, bust detection, turn history, undo, auto-finish suggestions
- **Navigation** — bottom tabs, deep linking into scoreboard
- **Finish suggestions** — full lookup table for remaining scores ≤ 170

## Next steps (in order)

1. **Cricket / Tactics logic** — marks tracking, points scoring, `src/logic/cricketLogic.ts`
2. **Win & leg detection** — track legs/sets won, auto-advance to next leg
3. **Player stats update** — after each game, write results back to playerStore
4. **Tournament bracket** — auto-generate bracket for 4/8 players
5. **Training modes** — around the clock, random score, timed segments
6. **App icons & splash screen** — replace placeholder in `assets/`
7. **EAS Build** — `npx eas build` for App Store / Play Store submission

## Tech stack

| Tool | Purpose |
|------|---------|
| Expo 51 | Build tooling, device testing |
| React Native | Cross-platform UI |
| React Navigation | Tab + stack navigation |
| Zustand | Lightweight state management |
| AsyncStorage | Persistent local storage |
| TypeScript | Type safety throughout |
