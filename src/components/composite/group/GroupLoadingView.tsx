import React from 'react';
import { spacing } from '../../../theme';
import { AppBox, AppButton, AppCard, AppText } from '../../primitives';

export interface GroupLoadingViewProps {
  onCancel: () => void;
}

export function GroupLoadingView({
  onCancel,
}: GroupLoadingViewProps): React.ReactElement {
  return (
    <AppBox gap={spacing.md}>
      <AppBox
        bg="slateSurface"
        borderColor="slateBorder"
        borderWidth={1.5}
        radius={14}
        padding={spacing.md}
        gap={spacing.xs}
      >
        <AppText variant="title" weight="bold">
          正在準備房間
        </AppText>
        <AppText variant="caption" tone="muted">
          同步房間資料與查詢周邊餐廳中…
        </AppText>
      </AppBox>

      <AppCard>
        <AppBox gap={spacing.sm}>
          <AppBox bg="disabledBg" radius={6} style={{ width: 88, height: 12 }} />
          <AppBox bg="primaryLight" radius={10} style={{ width: '100%', height: 52 }} />
          <AppBox row gap={spacing.sm}>
            <AppBox flex={1} bg="disabledBg" radius={8} style={{ height: 36 }} />
            <AppBox flex={1} bg="disabledBg" radius={8} style={{ height: 36 }} />
          </AppBox>
        </AppBox>
      </AppCard>

      <AppCard>
        <AppBox gap={spacing.sm}>
          <AppBox row justify="space-between" align="center">
            <AppBox bg="disabledBg" radius={6} style={{ width: 96, height: 12 }} />
            <AppBox bg="slateSurface" radius={6} style={{ width: 108, height: 12 }} />
          </AppBox>
          <AppBox row justify="space-between">
            {[1, 2, 3, 4].map((seat) => (
              <AppBox key={seat} flex={1} align="center" gap={6}>
                <AppBox
                  bg="primaryLight"
                  radius={22}
                  style={{ width: 44, height: 44 }}
                />
                <AppBox bg="disabledBg" radius={6} style={{ width: 38, height: 8 }} />
              </AppBox>
            ))}
          </AppBox>
        </AppBox>
      </AppCard>

      <AppBox gap={spacing.sm}>
        <AppText variant="caption" weight="bold">
          周邊餐廳
        </AppText>
        {[1, 2, 3].map((idx) => (
          <AppCard key={idx}>
            <AppBox row align="center" gap={spacing.sm}>
              <AppBox bg="slateSurface" radius={8} style={{ width: 36, height: 36 }} />
              <AppBox flex={1} gap={6}>
                <AppBox bg="disabledBg" radius={6} style={{ width: '65%', height: 10 }} />
                <AppBox bg="disabledBg" radius={6} style={{ width: '42%', height: 8 }} />
              </AppBox>
              <AppBox bg="disabledBg" radius={8} style={{ width: 56, height: 28 }} />
            </AppBox>
          </AppCard>
        ))}
      </AppBox>

      <AppButton
        label="取消載入"
        variant="outline"
        fullWidth
        onPress={onCancel}
      />
    </AppBox>
  );
}
