import React from 'react';
import {
  StyleSheet,
  Text,
  type TextProps,
  type TextStyle,
  useColorScheme,
} from 'react-native';
import { colors } from '../../theme/colors';

export type SemanticTheme = typeof colors.light | typeof colors.dark;

export type AppTextVariant = 'h1' | 'h2' | 'title' | 'body' | 'caption' | 'label';
export type AppTextTone =
  | 'main'
  | 'muted'
  | 'primary'
  | 'inverse'
  | 'success'
  | 'warning'
  | 'danger';
export type AppTextWeight = 'regular' | 'medium' | 'semibold' | 'bold';

export interface AppTextProps extends TextProps {
  variant?: AppTextVariant;
  tone?: AppTextTone;
  weight?: AppTextWeight;
  align?: TextStyle['textAlign'];
}

export const APP_TEXT_BASE_STYLE: Pick<
  TextStyle,
  'includeFontPadding' | 'textAlignVertical'
> = {
  includeFontPadding: false,
  textAlignVertical: 'center',
};

const VARIANT_STYLES: Record<AppTextVariant, TextStyle> = {
  h1: { fontSize: 28, lineHeight: 36, fontWeight: '800', letterSpacing: -0.4 },
  h2: { fontSize: 22, lineHeight: 30, fontWeight: '700', letterSpacing: -0.2 },
  title: { fontSize: 17, lineHeight: 24, fontWeight: '700' },
  body: { fontSize: 15, lineHeight: 22, fontWeight: '400' },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '400' },
  label: { fontSize: 12, lineHeight: 16, fontWeight: '600', letterSpacing: 0.2 },
};

const WEIGHT_MAP: Record<AppTextWeight, TextStyle['fontWeight']> = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
};

export function resolveTextColor(tone: AppTextTone, theme: SemanticTheme): string {
  switch (tone) {
    case 'muted':
      return theme.textMuted;
    case 'primary':
      return theme.primary;
    case 'inverse':
      return colors.light.card;
    case 'success':
      return theme.success;
    case 'warning':
      return theme.warning;
    case 'danger':
      return theme.danger;
    case 'main':
    default:
      return theme.textMain;
  }
}

export function AppText({
  variant = 'body',
  tone = 'main',
  weight,
  align,
  style,
  children,
  ...rest
}: AppTextProps): React.ReactElement {
  const scheme = useColorScheme();
  const theme = scheme === 'dark' ? colors.dark : colors.light;

  return (
    <Text
      style={[
        styles.base,
        VARIANT_STYLES[variant],
        { color: resolveTextColor(tone, theme) },
        weight ? { fontWeight: WEIGHT_MAP[weight] } : null,
        align ? { textAlign: align } : null,
        style,
      ]}
      {...rest}
    >
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  base: {
    ...APP_TEXT_BASE_STYLE,
  },
});
