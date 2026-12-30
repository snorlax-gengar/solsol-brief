import { Palette } from '@/constants/theme';
import { Season } from '@/utils/season';

/** 계절에 따라 바꿀 색. 여름은 잎 색은 기본 팔레트 그대로 */
const SEASON_COLORS: Record<
  Season,
  { light: Partial<Palette>; dark: Partial<Palette> }
> = {
  spring: {
    light: {
      leafDark: '#5C9460',
      leafMid: '#79AE72',
      leafLight: '#A3CB92',
      meadowTop: '#D9EBC8',
      meadowBottom: '#F3F7EA',
    },
    dark: {
      leafDark: '#44704A',
      leafMid: '#5C9260',
      leafLight: '#82B57C',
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
      leafDark: '#6F6A34',
      leafMid: '#8A8244',
      leafLight: '#A59B58',
      meadowTop: '#EFDDB4',
      meadowBottom: '#F8EFD9',
    },
    dark: {
      leafDark: '#57532B',
      leafMid: '#6F6937',
      leafLight: '#8C8448',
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
