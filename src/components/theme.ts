import { StyleSheet } from 'react-native';

export const ORANGE = '#FF6B00';
export const ORANGE_LIGHT = '#FFF2EA';
export const DARK_BG = '#1A1A1A';
export const CARD_BG = '#2A2A2A';
export const SURFACE = '#F5F5F0';
export const BORDER = '#E0E0E0';
export const TEXT_PRIMARY = '#1A1A1A';
export const TEXT_SECONDARY = '#888888';
export const TEXT_MUTED = '#AAAAAA';
export const WHITE = '#FFFFFF';
export const SUCCESS = '#22C55E';
export const DANGER = '#EF4444';

export const shared = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: SURFACE,
  },
  darkScreen: {
    flex: 1,
    backgroundColor: DARK_BG,
  },
  header: {
    backgroundColor: ORANGE,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    color: WHITE,
    fontSize: 18,
    fontWeight: '600',
  },
  headerSubtitle: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 12,
    marginTop: 2,
  },
  card: {
    backgroundColor: WHITE,
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 16,
    marginTop: 12,
    borderWidth: 0.5,
    borderColor: BORDER,
  },
  cardDark: {
    backgroundColor: CARD_BG,
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 16,
    marginTop: 12,
  },
  btn: {
    backgroundColor: ORANGE,
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    marginHorizontal: 16,
    marginTop: 12,
  },
  btnText: {
    color: WHITE,
    fontSize: 16,
    fontWeight: '600',
  },
  btnOutline: {
    borderWidth: 1.5,
    borderColor: ORANGE,
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: 'center',
    marginHorizontal: 16,
    marginTop: 12,
  },
  btnOutlineText: {
    color: ORANGE,
    fontSize: 16,
    fontWeight: '500',
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: TEXT_SECONDARY,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginHorizontal: 16,
    marginTop: 20,
    marginBottom: 6,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  spaceBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  divider: {
    height: 0.5,
    backgroundColor: BORDER,
    marginHorizontal: 16,
  },
  emptyText: {
    textAlign: 'center',
    color: TEXT_MUTED,
    fontSize: 15,
    marginTop: 48,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    backgroundColor: ORANGE_LIGHT,
  },
  badgeText: {
    color: ORANGE,
    fontSize: 12,
    fontWeight: '600',
  },
});
