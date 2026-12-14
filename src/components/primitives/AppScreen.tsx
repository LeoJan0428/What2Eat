import React, { useEffect } from 'react';
import {
  BackHandler,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  type StyleProp,
  StyleSheet,
  View,
  type ViewStyle,
} from 'react-native';
import { type Edge, SafeAreaView } from 'react-native-safe-area-context';
import { spacing, useAppTheme } from '../../theme';
import { AppText } from './AppText';

export interface AppScreenProps {
  children: React.ReactNode;
  scroll?: boolean;
  padded?: boolean;
  edges?: Edge[];
  title?: string;
  subtitle?: string;
  onBack?: () => void;
  onClose?: () => void;
  onHardwareBack?: () => boolean;
  footer?: React.ReactNode;
  contentContainerStyle?: StyleProp<ViewStyle>;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

const DEFAULT_EDGES: Edge[] = ['top', 'bottom', 'left', 'right'];

export function createHardwareBackHandler(handlers: {
  onHardwareBack?: () => boolean;
  onBack?: () => void;
  onClose?: () => void;
}): () => boolean {
  return () => {
    if (handlers.onHardwareBack) {
      return handlers.onHardwareBack();
    }
    if (handlers.onBack) {
      handlers.onBack();
      return true;
    }
    if (handlers.onClose) {
      handlers.onClose();
      return true;
    }
    return false;
  };
}

export function AppScreen({
  children,
  scroll = true,
  padded = true,
  edges = DEFAULT_EDGES,
  title,
  subtitle,
  onBack,
  onClose,
  onHardwareBack,
  footer,
  contentContainerStyle,
  style,
  testID,
}: AppScreenProps): React.ReactElement {
  const theme = useAppTheme();

  useEffect(() => {
    if (Platform.OS !== 'android') {
      return undefined;
    }
    if (!onHardwareBack && !onBack && !onClose) {
      return undefined;
    }

    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      createHardwareBackHandler({ onHardwareBack, onBack, onClose }),
    );

    return () => {
      subscription.remove();
    };
  }, [onBack, onClose, onHardwareBack]);

  const showHeader = Boolean(title || onBack || onClose);

  const body = scroll ? (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[
        styles.scrollContent,
        styles.frameConstraint,
        padded ? styles.padded : null,
        contentContainerStyle,
      ]}
    >
      {children}
    </ScrollView>
  ) : (
    <View
      style={[
        styles.flex,
        styles.frameConstraint,
        padded ? styles.padded : null,
        contentContainerStyle,
      ]}
    >
      {children}
    </View>
  );

  return (
    <SafeAreaView
      testID={testID}
      edges={edges}
      style={[styles.flex, { backgroundColor: theme.background }, style]}
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {showHeader ? (
          <View style={[styles.headerWrapper, { borderBottomColor: theme.border }]}>
            <View style={[styles.header, styles.frameConstraint]}>
              <View style={styles.headerSide}>
                {onBack ? (
                  <Pressable
                    onPress={onBack}
                    hitSlop={6}
                    accessibilityRole="button"
                    accessibilityLabel="返回上一頁"
                    style={({ pressed }) => [
                      styles.navButton,
                      pressed ? styles.navPressed : null,
                    ]}
                  >
                    <AppText variant="title" weight="bold">
                      {'<'}
                    </AppText>
                  </Pressable>
                ) : null}
              </View>
              <View style={styles.headerCenter}>
                {title ? (
                  <AppText variant="title" align="center" numberOfLines={1}>
                    {title}
                  </AppText>
                ) : null}
                {subtitle ? (
                  <AppText variant="label" tone="muted" align="center" numberOfLines={1}>
                    {subtitle}
                  </AppText>
                ) : null}
              </View>
              <View style={[styles.headerSide, styles.headerRight]}>
                {onClose ? (
                  <Pressable
                    onPress={onClose}
                    hitSlop={6}
                    accessibilityRole="button"
                    accessibilityLabel="關閉視窗"
                    style={({ pressed }) => [
                      styles.navButton,
                      pressed ? styles.navPressed : null,
                    ]}
                  >
                    <AppText variant="title" weight="bold">
                      {'✕'}
                    </AppText>
                  </Pressable>
                ) : null}
              </View>
            </View>
          </View>
        ) : null}
        {body}
        {footer ? (
          <View
            style={[
              styles.footer,
              { borderTopColor: theme.border, backgroundColor: theme.surfaceWarm },
            ]}
          >
            <View style={styles.frameConstraint}>{footer}</View>
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  frameConstraint: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
  },
  scrollContent: {
    flexGrow: 1,
  },
  padded: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  headerWrapper: {
    borderBottomWidth: 1,
  },
  header: {
    minHeight: spacing.touchTargetMin + spacing.sm,
    paddingHorizontal: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerSide: {
    width: spacing.touchTargetMin,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  headerRight: {
    alignItems: 'flex-end',
  },
  headerCenter: {
    flex: 1,
    paddingHorizontal: spacing.xs,
  },
  navButton: {
    minWidth: spacing.touchTargetMin,
    minHeight: spacing.touchTargetMin,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
  navPressed: {
    opacity: 0.65,
  },
  footer: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
    borderTopWidth: 1,
  },
});
