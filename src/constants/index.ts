export const COLORS = {
  orange: '#FF6B00',
  orangeLight: '#FF8C33',
  background: '#F5F5F0',
  surface: '#FFFFFF',
  dark: '#1A1A1A',
  dark2: '#2A2A2A',
  muted: '#888888',
  border: '#E0E0E0',
  text: '#1A1A1A',
  success: '#27AE60',
  danger: '#E74C3C',
};

export const GAME_TYPES = [101, 201, 301, 501, 701, 1001, 'Cricket', 'Tactics'] as const;

export const FINISH_SUGGESTIONS: Record<number, string> = {
  170: 'T20 T20 Bull', 167: 'T20 T19 Bull', 164: 'T20 T18 Bull',
  160: 'T20 T20 D20', 158: 'T20 T20 D19', 157: 'T20 T19 D20',
  100: 'T20 D20', 99: 'T19 S10 D16', 98: 'T20 D19', 97: 'T19 D20',
  96: 'T20 D18', 95: 'T19 D19', 94: 'T18 D20', 93: 'T19 D18',
  92: 'T20 D16', 91: 'T17 D20', 90: 'T18 D18', 89: 'T19 D16',
  88: 'T20 D14', 87: 'T17 D18', 86: 'T18 D16', 85: 'T15 D20',
  84: 'T20 D12', 83: 'T17 D16', 82: 'T14 D20', 81: 'T19 D12',
  80: 'T20 D10', 79: 'T19 D11', 78: 'T18 D12', 77: 'T19 D10',
  76: 'T20 D8',  75: 'T17 D12', 74: 'T14 D16', 73: 'T19 D8',
  72: 'T16 D12', 71: 'T13 D16', 70: 'T18 D8',  69: 'T19 D6',
  68: 'T20 D4',  67: 'T17 D8',  66: 'T10 D18', 65: 'T19 D4',
  64: 'T16 D8',  63: 'T13 D12', 62: 'T10 D16', 61: 'T15 D8',
  60: 'S20 D20', 59: 'S19 D20', 58: 'S18 D20', 57: 'S17 D20',
  50: 'Bull',    40: 'D20',     38: 'D19',     36: 'D18',
  34: 'D17',     32: 'D16',     30: 'D15',     28: 'D14',
  26: 'D13',     24: 'D12',     22: 'D11',     20: 'D10',
  18: 'D9',      16: 'D8',      14: 'D7',      12: 'D6',
  10: 'D5',      8:  'D4',      6:  'D3',      4:  'D2',  2: 'D1',
};

export const CRICKET_SEGMENTS = [20, 19, 18, 17, 16, 15, 25] as const;