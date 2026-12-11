import React, { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  AppButton,
  AppCard,
  AppScreen,
  AppText,
} from './src/components/primitives';
import { spacing } from './src/theme';

export default function App(): React.ReactElement {
  const [tapCount, setTapCount] = useState(0);

  return (
    <SafeAreaProvider>
      <StatusBar style="auto" />
      <AppScreen title="What2Eat">
        <AppCard style={{ marginBottom: spacing.md }}>
          <AppText variant="label" tone="primary" style={{ marginBottom: spacing.xs }}>
            M1 跨端基礎積木就緒
          </AppText>
          <AppText variant="h2" style={{ marginBottom: spacing.sm }}>
            30 秒解決今天吃什麼
          </AppText>
          <AppText tone="muted">
            已啟用 iOS / Android 雙端安全區避讓、中文字體置中防偏、≥44px 觸控熱區與返回導航保護。
          </AppText>
        </AppCard>

        <AppButton
          label={tapCount === 0 ? '測試雙端互動回饋' : `已驗證互動 ${tapCount} 次`}
          variant="primary"
          size="lg"
          fullWidth
          onPress={() => setTapCount((prev) => prev + 1)}
        />
      </AppScreen>
    </SafeAreaProvider>
  );
}
