import type { ViewStyle } from 'react-native';

export const C = {
  bg: '#FFF6EA',
  ink: '#2B2118',
  sub: '#7A6552',
  brown: '#A06A3F',
  coral: '#FF6B57',
  mint: '#3CCB8F',
  mintDark: '#22A86F',
  yellow: '#FFD24A',
  sky: '#8FD9FF',
  peach: '#FF9E8A',
  lilac: '#E2C4FF',
  lime: '#B9F0A8',
  white: '#FFFFFF',
  line: '#EADBC6',
};

export const BORDER = 2.5;

/** Hard shadow with no blur, to go with the thick outlines */
export function hardShadow(offset: number): ViewStyle {
  return {
    shadowColor: C.ink,
    shadowOffset: { width: offset, height: offset },
    shadowOpacity: 1,
    shadowRadius: 0,
  };
}
