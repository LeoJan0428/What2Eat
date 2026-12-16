import React from 'react';
import {
  Pressable,
  type StyleProp,
  StyleSheet,
  View,
  type ViewStyle,
} from 'react-native';
import { type ThemeColorKey, useAppTheme } from '../../theme';

export interface AppBoxProps {
  children?: React.ReactNode;
  row?: boolean;
  wrap?: boolean;
  align?: ViewStyle['alignItems'];
  justify?: ViewStyle['justifyContent'];
  gap?: number;
  flex?: number;
  bg?: ThemeColorKey | 'transparent';
  borderColor?: ThemeColorKey;
  borderWidth?: number;
  radius?: number;
  padding?: number;
  paddingH?: number;
  paddingV?: number;
  onPress?: () => void;
  onLongPress?: () => void;
  disabled?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function AppBox({
  children,
  row = false,
  wrap = false,
  align,
  justify,
  gap,
  flex,
  bg,
  borderColor,
  borderWidth,
  radius,
  padding,
  paddingH,
  paddingV,
  onPress,
  onLongPress,
  disabled = false,
  accessibilityLabel,
  style,
  testID,
}: AppBoxProps): React.ReactElement {
  const theme = useAppTheme();

  const layoutStyle: ViewStyle = {
    flexDirection: row ? 'row' : 'column',
    flexWrap: wrap ? 'wrap' : 'nowrap',
    alignItems: align,
    justifyContent: justify,
    gap,
    flex,
    backgroundColor: bg ? (bg === 'transparent' ? 'transparent' : theme[bg]) : undefined,
    borderColor: borderColor ? theme[borderColor] : undefined,
    borderWidth,
    borderRadius: radius,
    padding,
    paddingHorizontal: paddingH,
    paddingVertical: paddingV,
  };

  if (onPress || onLongPress) {
    return (
      <Pressable
        testID={testID}
        onPress={onPress}
        onLongPress={onLongPress}
        disabled={disabled}
        hitSlop={4}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{ disabled }}
        style={({ pressed }) => [
          layoutStyle,
          pressed && !disabled ? styles.pressed : null,
          disabled ? styles.disabled : null,
          style,
        ]}
      >
        {children}
      </Pressable>
    );
  }

  return (
    <View testID={testID} style={[layoutStyle, style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  pressed: {
    opacity: 0.78,
  },
  disabled: {
    opacity: 0.5,
  },
});
