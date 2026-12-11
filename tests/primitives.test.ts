import { Platform } from 'react-native';
import {
  APP_BUTTON_HIT_SLOP,
  APP_TEXT_BASE_STYLE,
  AppButton,
  AppCard,
  AppScreen,
  AppText,
  getCardShadowStyle,
  resolveTextColor,
} from '../src/components/primitives';
import { colors, spacing } from '../src/theme';

describe('4 大跨端基礎積木契約驗證 (Primitives SSOT)', () => {
  it('統一匯出 AppScreen, AppText, AppButton, AppCard 四個基礎積木', () => {
    expect(typeof AppScreen).toBe('function');
    expect(typeof AppText).toBe('function');
    expect(typeof AppButton).toBe('function');
    expect(typeof AppCard).toBe('function');
  });

  it('AppText 強制注入 Android 中文字體偏心防護屬性', () => {
    expect(APP_TEXT_BASE_STYLE.includeFontPadding).toBe(false);
    expect(APP_TEXT_BASE_STYLE.textAlignVertical).toBe('center');
    expect(resolveTextColor('primary', colors.light)).toBe(colors.light.primary);
    expect(resolveTextColor('inverse', colors.dark)).toBe(colors.light.card);
    expect(resolveTextColor('muted', colors.dark)).toBe(colors.dark.textMuted);
  });

  it('AppButton 與觸控基準符合 >= 44px 熱區與 hitSlop 規範', () => {
    expect(spacing.touchTargetMin).toBeGreaterThanOrEqual(44);
    expect(APP_BUTTON_HIT_SLOP.top).toBeGreaterThanOrEqual(4);
    expect(APP_BUTTON_HIT_SLOP.bottom).toBeGreaterThanOrEqual(4);
    expect(APP_BUTTON_HIT_SLOP.left).toBeGreaterThanOrEqual(4);
    expect(APP_BUTTON_HIT_SLOP.right).toBeGreaterThanOrEqual(4);
  });

  it('AppCard 依據平台正確回傳 iOS 陰影與 Android elevation', () => {
    const iosShadow = getCardShadowStyle(true, 'ios');
    expect(iosShadow.shadowOpacity).toBeGreaterThan(0);

    const androidShadow = getCardShadowStyle(true, 'android');
    expect(androidShadow.elevation).toBe(4);

    expect(getCardShadowStyle(false)).toEqual({});
  });
});
