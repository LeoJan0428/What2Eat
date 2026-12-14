import React from 'react';
import {
  Platform,
  Pressable,
  type StyleProp,
  StyleSheet,
  View,
  type ViewStyle,
} from 'react-native';
import { colors, spacing, useAppTheme } from '../../theme';

export interface AppCardProps {
  children: React.ReactNode;
  onPress?: () => void;
  padded?: boolean;
  elevated?: boolean;
  retro?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export const APP_CARD_BASE_STYLE: Pick<
  ViewStyle,
  'borderRadius' | 'borderWidth' | 'overflow'
> = {
  borderRadius: 16,
  borderWidth: 1,
};

export function getCardShadowStyle(
  elevated: boolean,
  os: typeof Platform.OS = Platform.OS,
): ViewStyle {
  if (!elevated) {
    return {};
  }
  if (os === 'android') {
    return { elevation: 4 };
  }
  return {
    shadowColor: colors.light.textMain,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
  };
}

export function AppCard({
  children,
  onPress,
  padded = true,
  elevated = true,
  retro = false,
  accessibilityLabel,
  style,
  testID,
}: AppCardProps): React.ReactElement {
  const theme = useAppTheme();

  const retroShadow: ViewStyle = retro
    ? Platform.OS === 'android'
      ? { elevation: 4 }
      : {
          shadowColor: theme.ink,
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.18,
          shadowRadius: 0,
        }
    : getCardShadowStyle(elevated);

  const baseStyle: StyleProp<ViewStyle> = [
    styles.card,
    {
      backgroundColor: theme.card,
      borderColor: retro ? theme.ink : theme.border,
      borderWidth: retro ? 2 : 1,
    },
    padded ? styles.padded : null,
    retroShadow,
    style,
  ];

  if (onPress) {
    return (
      <Pressable
        testID={testID}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        style={({ pressed }) => [
          baseStyle,
          styles.interactive,
          pressed ? styles.pressed : null,
        ]}
      >
        {children}
      </Pressable>
    );
  }

  return (
    <View testID={testID} style={baseStyle}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    ...APP_CARD_BASE_STYLE,
  },
  padded: {
    padding: spacing.md,
  },
  interactive: {
    minHeight: spacing.touchTargetMin,
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.99 }],
  },
});
