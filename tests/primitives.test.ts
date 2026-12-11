import {
  APP_BUTTON_HIT_SLOP,
  APP_CARD_BASE_STYLE,
  APP_TEXT_BASE_STYLE,
  AppButton,
  AppCard,
  AppScreen,
  AppText,
  createHardwareBackHandler,
  getCardShadowStyle,
  resolveTextColor,
} from '../src/components/primitives';
import { colors, spacing, type ThemeColors } from '../src/theme';

describe('4 大跨端基礎積木契約驗證 (Primitives SSOT)', () => {
  it('統一匯出 AppScreen, AppText, AppButton, AppCard 四個基礎積木', () => {
    expect(typeof AppScreen).toBe('function');
    expect(typeof AppText).toBe('function');
    expect(typeof AppButton).toBe('function');
    expect(typeof AppCard).toBe('function');
  });

  it('AppText 強制注入 Android 中文字體偏心防護屬性並支援雙模式 ThemeColors', () => {
    const lightTheme: ThemeColors = colors.light;
    const darkTheme: ThemeColors = colors.dark;

    expect(APP_TEXT_BASE_STYLE.includeFontPadding).toBe(false);
    expect(APP_TEXT_BASE_STYLE.textAlignVertical).toBe('center');
    expect(resolveTextColor('primary', lightTheme)).toBe(colors.light.primary);
    expect(resolveTextColor('inverse', darkTheme)).toBe(colors.light.card);
    expect(resolveTextColor('muted', darkTheme)).toBe(colors.dark.textMuted);
  });

  it('AppButton 與觸控基準符合 >= 44px 熱區與 hitSlop 規範', () => {
    expect(spacing.touchTargetMin).toBeGreaterThanOrEqual(44);
    expect(APP_BUTTON_HIT_SLOP.top).toBeGreaterThanOrEqual(4);
    expect(APP_BUTTON_HIT_SLOP.bottom).toBeGreaterThanOrEqual(4);
    expect(APP_BUTTON_HIT_SLOP.left).toBeGreaterThanOrEqual(4);
    expect(APP_BUTTON_HIT_SLOP.right).toBeGreaterThanOrEqual(4);
  });

  it('AppCard 外層不設 overflow hidden 以保留 iOS 陰影並支援 Android elevation', () => {
    expect(APP_CARD_BASE_STYLE.overflow).toBeUndefined();

    const iosShadow = getCardShadowStyle(true, 'ios');
    expect(iosShadow.shadowOpacity).toBeGreaterThan(0);

    const androidShadow = getCardShadowStyle(true, 'android');
    expect(androidShadow.elevation).toBe(4);

    expect(getCardShadowStyle(false)).toEqual({});
  });

  it('AppScreen Android 返回處理函式依正確優先權分流', () => {
    const onBack = jest.fn();
    const onClose = jest.fn();
    const onHardwareBack = jest.fn(() => true);

    expect(createHardwareBackHandler({ onHardwareBack, onBack, onClose })()).toBe(true);
    expect(onHardwareBack).toHaveBeenCalledTimes(1);
    expect(onBack).not.toHaveBeenCalled();

    expect(createHardwareBackHandler({ onBack, onClose })()).toBe(true);
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();

    expect(createHardwareBackHandler({ onClose })()).toBe(true);
    expect(onClose).toHaveBeenCalledTimes(1);

    expect(createHardwareBackHandler({})()).toBe(false);
  });
});
