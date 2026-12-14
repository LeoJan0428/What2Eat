/**
 * W3C DTCG 語意化色票規範 (Semantic Tokens)
 * 對齊 Figma 87:2 珊瑚橘／暖奶油復古插畫色票，支援 Light / Dark 雙模式
 */
export const colors = {
  light: {
    primary: '#E89B47',
    primaryGold: '#F1BA53',
    primaryLight: '#F8DFC9',
    peachAccent: '#F2C299',
    background: '#FFF8EB',
    surfaceWarm: '#FFFAF1',
    card: '#FFFFFF',
    slateSurface: '#E4EEF1',
    slateAccent: '#8AAFBF',
    slateBorder: '#C3D5DA',
    ink: '#3A261D',
    inkOnGold: '#3A261D',
    textMain: '#3A261D',
    textMuted: '#A27153',
    border: '#E3B899',
    disabledBg: '#EEE4D6',
    disabledText: '#CEBAA7',
    success: '#2E8B57',
    warning: '#D97706',
    danger: '#D9483B',
    overlay: 'rgba(58, 38, 29, 0.45)',
  },
  dark: {
    primary: '#F1BA53',
    primaryGold: '#F1BA53',
    primaryLight: '#33241B',
    peachAccent: '#452D1E',
    background: '#16110E',
    surfaceWarm: '#1F1814',
    card: '#261D18',
    slateSurface: '#1D292E',
    slateAccent: '#5E8394',
    slateBorder: '#314650',
    ink: '#F7ECE1',
    inkOnGold: '#3A261D',
    textMain: '#FAF3EA',
    textMuted: '#C7A892',
    border: '#4A372B',
    disabledBg: '#2B221D',
    disabledText: '#7A685C',
    success: '#4ADE80',
    warning: '#FBBF24',
    danger: '#F87171',
    overlay: 'rgba(0, 0, 0, 0.68)',
  },
} as const;

export type ThemeColors = typeof colors.light | typeof colors.dark;
export type ThemeColorKey = keyof typeof colors.light;
