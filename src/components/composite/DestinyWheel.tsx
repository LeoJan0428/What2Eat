import React, { useRef, useState } from 'react';
import { Animated, Easing } from 'react-native';
import { spacing, useAppTheme } from '../../theme';
import type { RestaurantCardDTO } from '../../types/restaurant.dto';
import { AppBox, AppButton, AppCard, AppText } from '../primitives';

export interface DestinyWheelProps {
  candidates: readonly RestaurantCardDTO[];
  onSpinAndSelect: () => void;
}

export function DestinyWheel({
  candidates,
  onSpinAndSelect,
}: DestinyWheelProps): React.ReactElement {
  const theme = useAppTheme();
  const spinAnim = useRef(new Animated.Value(0)).current;
  const [spinning, setSpinning] = useState(false);

  const visibleSlices = candidates.slice(0, 5);
  const rotateInterpolate = spinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '1440deg'],
  });

  const handleSpin = () => {
    if (spinning || visibleSlices.length === 0) {
      return;
    }
    setSpinning(true);
    spinAnim.setValue(0);

    Animated.timing(spinAnim, {
      toValue: 1,
      duration: 950,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start(() => {
      setSpinning(false);
      onSpinAndSelect();
    });
  };

  return (
    <AppCard style={{ backgroundColor: theme.surfaceWarm, borderColor: theme.ink, borderWidth: 1.5 }}>
      <AppBox row align="center" justify="space-between" style={{ marginBottom: spacing.md }}>
        <AppBox>
          <AppText variant="label" tone="muted" weight="bold">
            代罪羔羊命運輪盤
          </AppText>
          <AppText variant="h2" weight="bold">
            把今天交給 命運輪盤
          </AppText>
        </AppBox>
        <AppBox
          bg="primaryGold"
          borderColor="ink"
          borderWidth={1.5}
          radius={99}
          paddingH={12}
          paddingV={6}
        >
          <AppText variant="caption" weight="bold">
            {`${visibleSlices.length} 家候選`}
          </AppText>
        </AppBox>
      </AppBox>

      <AppBox align="center" style={{ marginBottom: spacing.md }}>
        <AppBox
          bg="primary"
          borderColor="ink"
          borderWidth={1.5}
          radius={99}
          paddingH={10}
          paddingV={2}
          style={{ marginBottom: -8, zIndex: 2 }}
        >
          <AppText variant="label" weight="bold" tone="inverse">
            ▼ 指針
          </AppText>
        </AppBox>

        <Animated.View
          style={{
            width: 244,
            height: 244,
            borderRadius: 122,
            borderWidth: 3,
            borderColor: theme.ink,
            backgroundColor: theme.card,
            padding: spacing.md,
            alignItems: 'center',
            justifyContent: 'center',
            transform: [{ rotate: rotateInterpolate }],
          }}
        >
          <AppBox align="center" justify="center" gap={6} style={{ width: '100%' }}>
            {visibleSlices.map((item, idx) => (
              <AppBox
                key={item.id}
                row
                align="center"
                justify="center"
                gap={6}
                bg={idx % 2 === 0 ? 'primaryLight' : 'slateSurface'}
                borderColor="border"
                borderWidth={1}
                radius={99}
                paddingH={10}
                paddingV={4}
                style={{ maxWidth: 196 }}
              >
                <AppText variant="label" weight="bold" tone="primary">
                  {`0${idx + 1}`}
                </AppText>
                <AppText variant="caption" weight="semibold" numberOfLines={1} style={{ flexShrink: 1 }}>
                  {item.name}
                </AppText>
              </AppBox>
            ))}
          </AppBox>
        </Animated.View>
      </AppBox>

      <AppBox
        bg="slateSurface"
        borderColor="slateBorder"
        borderWidth={1.5}
        radius={14}
        padding={spacing.sm + 4}
        style={{ marginBottom: spacing.md }}
      >
        <AppText variant="body" weight="bold" align="center">
          你負責吃，演算法扛責。
        </AppText>
        <AppText variant="caption" tone="muted" align="center">
          指針停在哪，今天就吃哪一家。
        </AppText>
      </AppBox>

      <AppButton
        label={spinning ? '命運旋轉中...' : '轉動命運輪盤 →'}
        variant="gold"
        size="lg"
        fullWidth
        loading={spinning}
        disabled={visibleSlices.length === 0}
        onPress={handleSpin}
      />
    </AppCard>
  );
}
