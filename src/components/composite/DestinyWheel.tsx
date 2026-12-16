import React, { useMemo, useRef, useState } from 'react';
import { useFeedback } from '../../context/FeedbackContext';
import { spinScapegoatWheel } from '../../engine/decisionEngine';
import { spacing, useAppTheme } from '../../theme';
import type { RestaurantCardDTO } from '../../types/restaurant.dto';
import { AppBox, AppButton, AppCard, AppText } from '../primitives';
import { type ActiveWheelSpin, WheelCanvas } from './WheelCanvas';

export interface DestinyWheelProps {
  candidates: readonly RestaurantCardDTO[];
  onWheelPicked: (chosen: RestaurantCardDTO, blameMessage: string) => void;
}

export function DestinyWheel({
  candidates,
  onWheelPicked,
}: DestinyWheelProps): React.ReactElement {
  const theme = useAppTheme();
  const { activate, play } = useFeedback();
  const [spinning, setSpinning] = useState(false);
  const [landedName, setLandedName] = useState<string | null>(null);
  const [activeSpin, setActiveSpin] = useState<ActiveWheelSpin | null>(null);
  const pendingBlameRef = useRef<Record<string, string>>({});
  const spinCounterRef = useRef(0);

  const slices = useMemo(() => candidates.slice(0, 20), [candidates]);

  const handleSpin = () => {
    if (spinning || slices.length === 0) {
      return;
    }
    const picked = spinScapegoatWheel(slices);
    if (!picked) {
      return;
    }

    activate();
    play('random');
    spinCounterRef.current += 1;
    const spinId = `solo-${Date.now()}-${spinCounterRef.current}`;
    pendingBlameRef.current[spinId] = picked.blameMessage;

    setSpinning(true);
    setLandedName(null);
    setActiveSpin({
      spinId,
      winnerId: picked.chosen.id,
      durationMs: 1650,
    });
  };

  const handleSpinComplete = (spinId: string, winner: RestaurantCardDTO) => {
    play('reward');
    setLandedName(winner.name);
    const blameMessage =
      pendingBlameRef.current[spinId] ?? '命運輪盤已定案，不用再問意見了！';
    delete pendingBlameRef.current[spinId];
    setTimeout(() => {
      setSpinning(false);
      onWheelPicked(winner, blameMessage);
    }, 450);
  };

  return (
    <AppCard retro style={{ backgroundColor: theme.surfaceWarm }}>
      <AppBox
        row
        align="center"
        justify="space-between"
        style={{ marginBottom: spacing.md }}
      >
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
          <AppText variant="caption" weight="bold" tone="ink">
            {`${slices.length} 家候選`}
          </AppText>
        </AppBox>
      </AppBox>

      <AppBox align="center" style={{ marginBottom: spacing.md }}>
        <WheelCanvas
          candidates={slices}
          centerLabel="吃"
          activeSpin={activeSpin}
          onSpinComplete={handleSpinComplete}
        />
      </AppBox>

      <AppBox row wrap justify="center" gap={6} style={{ marginBottom: spacing.md }}>
        {slices.map((item, idx) => (
          <AppBox
            key={item.id}
            bg="card"
            borderColor="border"
            borderWidth={1}
            radius={99}
            paddingH={8}
            paddingV={3}
          >
            <AppText variant="label" tone="muted" numberOfLines={1}>
              {`${String(idx + 1).padStart(2, '0')}. ${item.name}`}
            </AppText>
          </AppBox>
        ))}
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
          {landedName ? `停在：${landedName}！` : '你負責吃，演算法扛責。'}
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
        disabled={slices.length === 0}
        onPress={handleSpin}
      />
    </AppCard>
  );
}
