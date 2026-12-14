import React from 'react';
import {
  Pressable,
  type StyleProp,
  StyleSheet,
  TextInput,
  type TextInputProps,
  View,
  type ViewStyle,
} from 'react-native';
import { spacing, useAppTheme } from '../../theme';
import { AppText } from './AppText';

export interface AppInputProps
  extends Omit<TextInputProps, 'style' | 'placeholderTextColor'> {
  value: string;
  onChangeText: (text: string) => void;
  onClear?: () => void;
  containerStyle?: StyleProp<ViewStyle>;
  testID?: string;
}

export function AppInput({
  value,
  onChangeText,
  onClear,
  containerStyle,
  testID,
  ...rest
}: AppInputProps): React.ReactElement {
  const theme = useAppTheme();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.card,
          borderColor: theme.ink,
        },
        containerStyle,
      ]}
    >
      <TextInput
        testID={testID}
        value={value}
        onChangeText={onChangeText}
        placeholderTextColor={theme.textMuted}
        style={[styles.input, { color: theme.textMain }]}
        {...rest}
      />
      {value.length > 0 ? (
        <Pressable
          onPress={onClear ?? (() => onChangeText(''))}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel="清除輸入"
          style={styles.clearButton}
        >
          <AppText variant="caption" weight="bold" tone="muted">
            {'✕'}
          </AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    minHeight: spacing.touchTargetMin,
    borderRadius: 12,
    borderWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: spacing.md,
    paddingRight: spacing.xs,
  },
  input: {
    flex: 1,
    minHeight: 40,
    fontSize: 15,
    paddingVertical: spacing.xs,
  },
  clearButton: {
    minWidth: 36,
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
