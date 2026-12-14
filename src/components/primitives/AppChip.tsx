import React from 'react';
import {
  Pressable,
  type StyleProp,
  StyleSheet,
  type ViewStyle,
} from 'react-native';
import { spacing, useAppTheme } from '../../theme';
import { AppText } from './AppText';

export type AppChipTone = 'default' | 'slate' | 'danger';

export interface AppChipProps {
  label: string;
  selected?: boolean;
  tone?: AppChipTone;
  disabled?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function AppChip({
  label,
  selected = false,
  tone = 'default',
  disabled = false,
  onPress,
  accessibilityLabel,
  style,
  testID,
}: AppChipProps): React.ReactElement {
  const theme = useAppTheme();

  const backgroundColor = selected
    ? tone === 'slate'
      ? theme.slateAccent
      : tone === 'danger'
        ? theme.danger
        : theme.primaryGold
    : tone === 'slate'
      ? theme.slateSurface
      : theme.card;

  const borderColor = selected
    ? tone === 'danger'
      ? theme.danger
      : theme.ink
    : tone === 'slate'
      ? theme.slateBorder
      : theme.border;

  const textTone =
    selected && tone === 'danger'
      ? 'inverse'
      : selected
        ? 'ink'
        : 'main';

  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      disabled={disabled || !onPress}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected, disabled }}
      style={({ pressed }) => [
        styles.chip,
        { backgroundColor, borderColor },
        pressed && !disabled && onPress ? styles.pressed : null,
        disabled ? styles.disabled : null,
        style,
      ]}
    >
      <AppText
        variant="caption"
        weight={selected ? 'bold' : 'medium'}
        tone={textTone}
        numberOfLines={1}
      >
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 36,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  pressed: {
    opacity: 0.8,
  },
  disabled: {
    opacity: 0.48,
  },
});
