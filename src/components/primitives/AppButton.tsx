import React from 'react';
import {
  ActivityIndicator,
  type Insets,
  Platform,
  Pressable,
  type StyleProp,
  StyleSheet,
  type ViewStyle,
} from 'react-native';
import { colors, spacing, useAppTheme } from '../../theme';
import { AppText } from './AppText';

export type AppButtonVariant =
  | 'primary'
  | 'gold'
  | 'outline'
  | 'secondary'
  | 'ghost'
  | 'danger';
export type AppButtonSize = 'md' | 'lg';

export interface AppButtonProps {
  label: string;
  onPress?: () => void;
  variant?: AppButtonVariant;
  size?: AppButtonSize;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export const APP_BUTTON_HIT_SLOP: Insets = {
  top: 6,
  bottom: 6,
  left: 6,
  right: 6,
};

export function AppButton({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  fullWidth = false,
  accessibilityLabel,
  style,
  testID,
}: AppButtonProps): React.ReactElement {
  const theme = useAppTheme();
  const isDisabled = disabled || loading;

  const retroShadow: ViewStyle =
    variant === 'gold' || variant === 'outline'
      ? Platform.OS === 'android'
        ? { elevation: 3 }
        : {
            shadowColor: theme.ink,
            shadowOffset: { width: 0, height: 3 },
            shadowOpacity: 0.22,
            shadowRadius: 0,
          }
      : {};

  const containerColors: Record<AppButtonVariant, ViewStyle> = {
    primary: {
      backgroundColor: theme.primary,
      borderColor: theme.ink,
      borderWidth: 1.5,
    },
    gold: {
      backgroundColor: theme.primaryGold,
      borderColor: theme.ink,
      borderWidth: 1.5,
    },
    outline: {
      backgroundColor: theme.card,
      borderColor: theme.ink,
      borderWidth: 1.5,
    },
    secondary: {
      backgroundColor: theme.primaryLight,
      borderColor: theme.border,
      borderWidth: 1.5,
    },
    ghost: {
      backgroundColor: 'transparent',
      borderColor: 'transparent',
      borderWidth: 1,
    },
    danger: {
      backgroundColor: theme.danger,
      borderColor: theme.ink,
      borderWidth: 1.5,
    },
  };

  const labelTone =
    variant === 'primary' || variant === 'danger'
      ? 'inverse'
      : variant === 'gold'
        ? 'ink'
        : 'main';

  const indicatorColor =
    variant === 'primary' || variant === 'danger'
      ? colors.light.card
      : theme.primary;

  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      disabled={isDisabled}
      hitSlop={APP_BUTTON_HIT_SLOP}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={({ pressed }) => [
        styles.base,
        size === 'lg' ? styles.sizeLg : styles.sizeMd,
        containerColors[variant],
        retroShadow,
        fullWidth ? styles.fullWidth : null,
        isDisabled ? styles.disabled : null,
        pressed && !isDisabled ? styles.pressed : null,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={indicatorColor} />
      ) : (
        <AppText
          variant={size === 'lg' ? 'title' : 'body'}
          weight="bold"
          tone={labelTone}
          numberOfLines={1}
        >
          {label}
        </AppText>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: spacing.touchTargetMin,
    minWidth: spacing.touchTargetMin,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    paddingHorizontal: spacing.md,
  },
  sizeMd: {
    minHeight: spacing.touchTargetMin,
    paddingVertical: spacing.sm,
  },
  sizeLg: {
    minHeight: 52,
    paddingVertical: 12,
    paddingHorizontal: spacing.lg,
  },
  fullWidth: {
    width: '100%',
  },
  disabled: {
    opacity: 0.5,
  },
  pressed: {
    opacity: 0.84,
    transform: [{ scale: 0.985 }],
  },
});
