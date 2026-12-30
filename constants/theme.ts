import { useMemo } from 'react';
import {
  ImageStyle,
  Platform,
  StyleSheet,
  TextStyle,
  useColorScheme,
  ViewStyle,
} from 'react-native';

export const LightColors = {
  background: '#FAF7F2',
  surface: '#FFFFFF',
  surfaceSubtle: '#F4EFE6',
  surfaceWarm: '#FBF4E9',

  primary: '#4A7C59',
  primaryDark: '#365D42',
  primaryLight: '#6E9E7B',
  primarySoft: '#E8F1EB',

  accentCoral: '#E07A5F',
  accentCoralDark: '#A84A32',
  accentCoralSoft: '#FCEEE9',

  accentGold: '#F2CC8F',
  accentGoldDark: '#D4A459',
  accentGoldSoft: '#FDF6E7',

  textPrimary: '#2F3630',
  textSecondary: '#5C655D',
  textMuted: '#6B736C',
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
  /** 나무 그림 바탕과 언덕 */
  canvas: '#FBF8F1',
  meadowTop: '#E6EFE7',
  meadowBottom: '#F3EFE6',
  errorBorder: '#F3C8C5',

  leafDark: '#3F6E4E',
};

export type Palette = typeof LightColors;

const DarkColors: Palette = {
  background: '#161A17',
  surface: '#202521',
  surfaceSubtle: '#2A302B',
  surfaceWarm: '#2A2720',
  primary: '#7FB58E',
  primaryDark: '#A9D3B4',
  primaryLight: '#6E9E7B',
  primarySoft: '#25362A',
  accentCoral: '#E07A5F',
  accentCoralDark: '#F0A08A',
  accentCoralSoft: '#3A2721',
  accentGold: '#F2CC8F',
  accentGoldDark: '#D9AD66',
  accentGoldSoft: '#352D1E',
  textPrimary: '#ECEFEA',
  textSecondary: '#B4BCB3',
  textMuted: '#929B92',
  textOnPrimary: '#10201A',
  border: '#353C36',
  borderSubtle: '#2D332E',
  danger: '#EE8A82',
  dangerSoft: '#3A2423',
  soil: '#7A5F4B',
  soilLight: '#8F7260',
  trunk: '#8A684C',
  trunkDark: '#6B4C37',
  leafLight: '#6F9E7B',
  leafMid: '#4F7F5D',
  canvas: '#1B201C',
  meadowTop: '#232F26',
  meadowBottom: '#20251F',
  errorBorder: '#5C3532',
  leafDark: '#38614A',
};

/** 휴대폰의 화면 모드(라이트/다크)를 따른다 */
export function useColors(): Palette {
  return useColorScheme() === 'dark' ? DarkColors : LightColors;
}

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

/** 말씀에만 쓰는 부드러운 돋움체 (고운돋움 획을 조금 굵게 한 것, SIL OFL). app/_layout.tsx에서 불러온다 */
export const VERSE_FONT = 'SolsolDodum-Medium';

function createTypography(Colors: Palette) {
  return {
  heroTitle: {
    fontSize: 26,
    lineHeight: 34,
    fontWeight: '600',
    color: Colors.textPrimary,
    letterSpacing: -0.4,
  },
  title: {
    fontSize: 17,
    lineHeight: 26,
    fontWeight: '600',
    color: Colors.textPrimary,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 23,
    fontWeight: '500',
    color: Colors.textPrimary,
  },
  body: {
    fontSize: 15,
    lineHeight: 23,
    fontWeight: '400',
    color: Colors.textPrimary,
  },
  bodySecondary: {
    fontSize: 15,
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
    fontWeight: '500',
  },
  verse: {
    fontFamily: VERSE_FONT,
    fontSize: 17,
    lineHeight: 28,
    color: Colors.textPrimary,
    letterSpacing: -0.1,
  },
} satisfies Record<string, TextStyle>;
}

export type TypographySet = ReturnType<typeof createTypography>;

const lightTypography = createTypography(LightColors);
const darkTypography = createTypography(DarkColors);

type NamedStyleMap = Record<string, ViewStyle | TextStyle | ImageStyle>;

/** 색 모드에 맞는 StyleSheet를 만드는 훅을 돌려준다 (모드별로 한 번만 생성) */
export function makeStyles<T extends NamedStyleMap>(
  factory: (
    colors: Palette,
    typography: TypographySet,
  ) => T & NamedStyleMap,
): () => T {
  const cache: { light?: T; dark?: T } = {};
  return function useStyles() {
    const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
    return useMemo(() => {
      cache[scheme] ??= StyleSheet.create(
        scheme === 'dark'
          ? factory(DarkColors, darkTypography)
          : factory(LightColors, lightTypography),
      );
      return cache[scheme] as T;
    }, [scheme]);
  };
}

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
