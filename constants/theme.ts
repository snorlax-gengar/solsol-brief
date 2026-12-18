import { Platform, TextStyle, ViewStyle } from 'react-native';

export const Colors = {
  background: '#FAF7F2',
  surface: '#FFFFFF',
  surfaceSubtle: '#F4EFE6',
  surfaceWarm: '#FBF4E9',

  primary: '#4A7C59',
  primaryDark: '#365D42',
  primaryLight: '#6E9E7B',
  primarySoft: '#E8F1EB',

  accentCoral: '#E07A5F',
  accentCoralDark: '#C86147',
  accentCoralSoft: '#FCEEE9',

  accentGold: '#F2CC8F',
  accentGoldDark: '#D4A459',
  accentGoldSoft: '#FDF6E7',

  textPrimary: '#2F3630',
  textSecondary: '#7A827B',
  textMuted: '#A1A8A2',
  textOnPrimary: '#FFFFFF',

  border: '#E9E3D8',
  borderSubtle: '#F0EBE1',

  danger: '#C9544D',
  dangerSoft: '#FBECEB',

  soil: '#8B6B53',
  soilLight: '#A48269',
  trunk: '#7A5840',
  trunkDark: '#5E422F',
  leafLight: '#7CAF89',
  leafMid: '#568B66',
  leafDark: '#3F6E4E',
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 14,
  lg: 20,
  xl: 28,
  xxl: 36,
} as const;

export const Radius = {
  sm: 10,
  md: 16,
  lg: 22,
  xl: 28,
  full: 999,
} as const;

export const Typography: Record<string, TextStyle> = {
  heroTitle: {
    fontSize: 24,
    lineHeight: 32,
    fontWeight: '700',
    color: Colors.textPrimary,
    letterSpacing: -0.4,
  },
  title: {
    fontSize: 19,
    lineHeight: 26,
    fontWeight: '700',
    color: Colors.textPrimary,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 16,
    lineHeight: 23,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  body: {
    fontSize: 15,
    lineHeight: 23,
    fontWeight: '400',
    color: Colors.textPrimary,
  },
  bodySecondary: {
    fontSize: 14,
    lineHeight: 21,
    fontWeight: '400',
    color: Colors.textSecondary,
  },
  caption: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '500',
    color: Colors.textSecondary,
  },
  badge: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
  },
  verse: {
    fontSize: 15,
    lineHeight: 24,
    fontWeight: '500',
    color: Colors.textPrimary,
    letterSpacing: -0.1,
  },
};

export const Shadows: Record<'card' | 'soft' | 'floating', ViewStyle> = {
  card: Platform.select<ViewStyle>({
    ios: {
      shadowColor: '#3A3126',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.06,
      shadowRadius: 12,
    },
    android: {
      elevation: 2,
    },
    default: {
      shadowColor: '#3A3126',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.06,
      shadowRadius: 12,
    },
  })!,
  soft: Platform.select<ViewStyle>({
    ios: {
      shadowColor: '#3A3126',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 8,
    },
    android: {
      elevation: 1,
    },
    default: {
      shadowColor: '#3A3126',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.05,
      shadowRadius: 8,
    },
  })!,
  floating: Platform.select<ViewStyle>({
    ios: {
      shadowColor: '#2F4D38',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.22,
      shadowRadius: 14,
    },
    android: {
      elevation: 5,
    },
    default: {
      shadowColor: '#2F4D38',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.22,
      shadowRadius: 14,
    },
  })!,
};
