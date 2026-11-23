/**
 * 8pt 網格間距系統與點擊熱區規範 (Spacing Tokens)
 */
export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
  // 觸控熱區與安全區硬約束 (AGENTS.md SSOT)
  touchTargetMin: 44,
  safeAreaTop: 44,
  safeAreaBottom: 34,
} as const;

export type Spacing = typeof spacing;
