import React from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { spacing, useAppTheme } from '../../theme';
import { AppText } from './AppText';

export interface AppModalProps {
  visible: boolean;
  title: string;
  onClose: () => void;
  leftActionLabel?: string;
  onLeftAction?: () => void;
  footer?: React.ReactNode;
  variant?: 'sheet' | 'dialog';
  children: React.ReactNode;
  testID?: string;
}

export function AppModal({
  visible,
  title,
  onClose,
  leftActionLabel,
  onLeftAction,
  footer,
  variant = 'sheet',
  children,
  testID,
}: AppModalProps): React.ReactElement {
  const theme = useAppTheme();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <SafeAreaView
        edges={['top', 'bottom', 'left', 'right']}
        style={[styles.overlay, { backgroundColor: theme.overlay }]}
      >
        <Pressable
          style={styles.backdrop}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="關閉背景遮罩"
        />
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={[
            styles.wrapper,
            variant === 'dialog' ? styles.dialogWrapper : styles.sheetWrapper,
          ]}
        >
          <View
            testID={testID}
            style={[
              styles.container,
              variant === 'dialog' ? styles.dialogBox : styles.sheetBox,
              {
                backgroundColor: theme.background,
                borderColor: theme.ink,
              },
            ]}
          >
            {variant === 'sheet' ? (
              <View style={styles.handleRow}>
                <View style={[styles.handle, { backgroundColor: theme.border }]} />
              </View>
            ) : null}

            <View style={[styles.header, { borderBottomColor: theme.border }]}>
              <View style={styles.sideSlot}>
                {leftActionLabel && onLeftAction ? (
                  <Pressable
                    onPress={onLeftAction}
                    hitSlop={6}
                    accessibilityRole="button"
                    accessibilityLabel={leftActionLabel}
                    style={styles.actionButton}
                  >
                    <AppText variant="caption" weight="bold" tone="muted">
                      {leftActionLabel}
                    </AppText>
                  </Pressable>
                ) : null}
              </View>
              <View style={styles.titleSlot}>
                <AppText variant="title" weight="bold" align="center" numberOfLines={1}>
                  {title}
                </AppText>
              </View>
              <View style={[styles.sideSlot, styles.rightSlot]}>
                <Pressable
                  onPress={onClose}
                  hitSlop={6}
                  accessibilityRole="button"
                  accessibilityLabel="關閉視窗"
                  style={[styles.closeCircle, { borderColor: theme.border, backgroundColor: theme.card }]}
                >
                  <AppText variant="caption" weight="bold">
                    {'✕'}
                  </AppText>
                </Pressable>
              </View>
            </View>

            <ScrollView
              style={styles.scroll}
              contentContainerStyle={styles.scrollContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {children}
            </ScrollView>

            {footer ? (
              <View
                style={[
                  styles.footer,
                  { borderTopColor: theme.border, backgroundColor: theme.surfaceWarm },
                ]}
              >
                {footer}
              </View>
            ) : null}
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  wrapper: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
  },
  sheetWrapper: {
    maxHeight: '88%',
  },
  dialogWrapper: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  container: {
    borderWidth: 2,
    overflow: 'hidden',
  },
  sheetBox: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '100%',
  },
  dialogBox: {
    borderRadius: 20,
    maxHeight: '80%',
  },
  handleRow: {
    alignItems: 'center',
    paddingTop: spacing.sm,
  },
  handle: {
    width: 44,
    height: 4,
    borderRadius: 99,
  },
  header: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    borderBottomWidth: 1,
  },
  sideSlot: {
    minWidth: 56,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  rightSlot: {
    alignItems: 'flex-end',
  },
  titleSlot: {
    flex: 1,
    paddingHorizontal: spacing.xs,
  },
  actionButton: {
    minHeight: spacing.touchTargetMin,
    justifyContent: 'center',
  },
  closeCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    flexGrow: 0,
  },
  scrollContent: {
    padding: spacing.md,
  },
  footer: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
    borderTopWidth: 1,
  },
});
