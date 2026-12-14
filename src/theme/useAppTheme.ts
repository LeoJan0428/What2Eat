import { colors, type ThemeColors } from './colors';

/**
 * 鎖定 Figma 87:2 暖奶油珊瑚橘插畫風色票，避免被手機深色模式洗黑
 */
export function useAppTheme(): ThemeColors {
  return colors.light;
}
