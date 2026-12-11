import React from 'react';
import {
  Platform,
  Pressable,
  type StyleProp,
  StyleSheet,
  useColorScheme,
  View,
  type ViewStyle,
} from 'react-native';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';

export interface AppCardProps {
  children: React.ReactNode;
  onPress?: () => void;
  padded?: boolean;
  elevated?: boolean;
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
  accessibilityLabel,
  style,
  testID,
}: AppCardProps): React.ReactElement {
  const scheme = useColorScheme();
  const theme = scheme === 'dark' ? colors.dark : colors.light;

  const baseStyle: StyleProp<ViewStyle> = [
    styles.card,
    {
      backgroundColor: theme.card,
      borderColor: theme.border,
    },
    padded ? styles.padded : null,
    getCardShadowStyle(elevated),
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
