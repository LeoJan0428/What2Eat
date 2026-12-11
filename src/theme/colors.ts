/**
 * W3C DTCG 語意化色票規範 (Semantic Tokens)
 * 支援 Light / Dark 雙模式，全專案禁止業務代碼寫死色碼
 */
export const colors = {
  light: {
    primary: '#FF6B00',
    primaryLight: '#FFF0E6',
    background: '#F8FAFC',
    card: '#FFFFFF',
    textMain: '#1E293B',
    textMuted: '#64748B',
    border: '#E2E8F0',
    success: '#10B981',
    warning: '#F59E0B',
    danger: '#EF4444',
  },
  dark: {
    primary: '#FF6B00',
    primaryLight: '#1E293B',
    background: '#090D16',
    card: '#131A2A',
    textMain: '#F1F5F9',
    textMuted: '#94A3B8',
    border: '#242F48',
    success: '#10B981',
    warning: '#FBBF24',
    danger: '#F87171',
  },
} as const;

export type ThemeColors = typeof colors.light | typeof colors.dark;
