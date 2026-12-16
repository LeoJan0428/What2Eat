import React from 'react';
import { spacing, useAppTheme } from '../../../theme';
import type { RoomPublicState } from '../../../types/room.dto';
import { AppBox, AppButton, AppCard, AppText } from '../../primitives';

export interface GroupWheelViewProps {
  room: RoomPublicState;
  isHost: boolean;
  loading: boolean;
  onSpinFallbackWheel: () => void;
}

export function GroupWheelView({
  room,
  isHost,
  loading,
  onSpinFallbackWheel,
}: GroupWheelViewProps): React.ReactElement {
  const theme = useAppTheme();
  const candidates = room.candidates.slice(0, 5);

  const reasonBanner =
    room.fallbackReason === 'tie_breaker'
      ? '最高票平手！已啟動演算法代罪羔羊輪盤，這次算系統的。'
      : '地雷交集為 0！已啟動演算法代罪羔羊輪盤，這次算系統的。';

  return (
    <AppBox gap={spacing.md}>
      <AppBox
        bg="slateSurface"
        borderColor="slateBorder"
        borderWidth={1.5}
        radius={12}
        padding={spacing.sm}
      >
        <AppText variant="caption" weight="bold">
          {reasonBanner}
        </AppText>
      </AppBox>

      <AppCard retro>
        <AppBox gap={spacing.sm}>
          <AppBox row justify="space-between" align="center">
            <AppBox gap={2}>
              <AppText variant="label" tone="muted">
                群體保底・同房開獎
              </AppText>
              <AppText variant="h2" weight="bold">
                代罪羔羊輪盤
              </AppText>
            </AppBox>
            <AppBox
              bg="peachAccent"
              borderColor="ink"
              borderWidth={1.5}
              radius={10}
              paddingH={10}
              paddingV={6}
              align="center"
            >
              <AppText variant="title" weight="bold" tone="ink">
                {`0${candidates.length}`}
              </AppText>
              <AppText variant="label" weight="bold" tone="ink">
                家候選
              </AppText>
            </AppBox>
          </AppBox>

          <AppBox gap={spacing.xs}>
            {candidates.map((item, idx) => (
              <AppBox
                key={item.id}
                row
                align="center"
                gap={spacing.sm}
                bg="surfaceWarm"
                borderColor="border"
                borderWidth={1}
                radius={10}
                paddingH={12}
                paddingV={10}
              >
                <AppBox
                  bg="primaryGold"
                  borderColor="ink"
                  borderWidth={1}
                  radius={99}
                  align="center"
                  justify="center"
                  style={{ width: 28, height: 28 }}
                >
                  <AppText variant="label" weight="bold" tone="ink">
                    {`0${idx + 1}`}
                  </AppText>
                </AppBox>
                <AppText
                  variant="body"
                  weight="bold"
                  numberOfLines={1}
                  style={{ flex: 1 }}
                >
                  {item.name}
                </AppText>
                <AppText variant="caption" tone="muted">
                  {item.priceRange}
                </AppText>
              </AppBox>
            ))}
          </AppBox>

          <AppBox
            bg="slateSurface"
            borderColor="slateBorder"
            borderWidth={1}
            radius={99}
            paddingV={6}
            paddingH={12}
            align="center"
          >
            <AppText variant="label" weight="bold">
              {`已同步 ${room.totalCount} / ${room.totalCount} 人觀看開獎`}
            </AppText>
          </AppBox>
        </AppBox>
      </AppCard>

      {isHost ? (
        <AppBox gap={spacing.xs}>
          <AppButton
            label="交給命運轉動輪盤"
            variant="gold"
            size="lg"
            fullWidth
            loading={loading}
            onPress={onSpinFallbackWheel}
          />
          <AppText variant="caption" tone="muted" align="center">
            僅主揪可轉動，結果將即時同步給全體成員
          </AppText>
        </AppBox>
      ) : (
        <AppCard style={{ backgroundColor: theme.slateSurface }}>
          <AppBox align="center" gap={4}>
            <AppText variant="title" weight="bold">
              等待主揪轉動輪盤中…
            </AppText>
            <AppText variant="caption" tone="muted">
              轉動後將會同步揭曉結果
            </AppText>
          </AppBox>
        </AppCard>
      )}
    </AppBox>
  );
}
