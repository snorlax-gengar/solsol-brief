import { Palette } from '@/constants/theme';
import { Season } from '@/utils/season';

/** 계절에 따라 바꿀 색. 여름 잎 색은 기본 팔레트 그대로 */
const SEASON_COLORS: Record<
  Season,
  { light: Partial<Palette>; dark: Partial<Palette> }
> = {
  spring: {
    light: {
      leafDark: '#E99BB0',
      leafMid: '#F4B7C6',
      leafLight: '#FBD3DC',
      meadowTop: '#D9EBC8',
      meadowBottom: '#F3F7EA',
    },
    dark: {
      leafDark: '#9C5E72',
      leafMid: '#B87689',
      leafLight: '#D296A6',
      meadowTop: '#2B3A2C',
      meadowBottom: '#212A22',
    },
  },
  summer: {
    light: { meadowTop: '#BFE0B0', meadowBottom: '#E6F2DC' },
    dark: { meadowTop: '#233C2C', meadowBottom: '#1C2A21' },
  },
  autumn: {
    light: {
      leafDark: '#B8432F',
      leafMid: '#E0762F',
      leafLight: '#F0B53A',
      meadowTop: '#EFDDB4',
      meadowBottom: '#F8EFD9',
    },
    dark: {
      leafDark: '#7E3426',
      leafMid: '#9E5727',
      leafLight: '#B08530',
      meadowTop: '#3A3120',
      meadowBottom: '#29241A',
    },
  },
  winter: {
    light: {
      leafDark: '#44685C',
      leafMid: '#5B8274',
      leafLight: '#86A89C',
      meadowTop: '#E8EEF3',
      meadowBottom: '#F7F8F9',
    },
    dark: {
      leafDark: '#2F4D44',
      leafMid: '#42665A',
      leafLight: '#5F877A',
      meadowTop: '#2A323A',
      meadowBottom: '#21262A',
    },
  },
};

export function seasonColors(base: Palette, season: Season, isDark: boolean): Palette {
  return { ...base, ...SEASON_COLORS[season][isDark ? 'dark' : 'light'] };
}
