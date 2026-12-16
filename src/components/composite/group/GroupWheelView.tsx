import React, { useEffect, useRef, useState } from 'react';
import { Image } from 'react-native';
import { useFeedback } from '../../../context/FeedbackContext';
import { spacing, useAppTheme } from '../../../theme';
import type { RestaurantCardDTO } from '../../../types/restaurant.dto';
import type { RoomPublicState } from '../../../types/room.dto';
import { AppBox, AppButton, AppCard, AppText } from '../../primitives';
import { CandidateCountBar } from '../CandidateCountBar';
import { WheelCanvas } from '../WheelCanvas';

export interface GroupWheelViewProps {
  room: RoomPublicState;
  isHost: boolean;
  loading: boolean;
  onStartWheelSpin: () => void;
  onFinalizeWheelSpin: () => void;
  onChangeCandidateLimit?: (count: number) => void;
  onNextBatch?: () => void;
}

export function GroupWheelView({
  room,
  isHost,
  loading,
  onStartWheelSpin,
  onFinalizeWheelSpin,
  onChangeCandidateLimit,
  onNextBatch,
}: GroupWheelViewProps): React.ReactElement {
  const theme = useAppTheme();
  const { activate, play } = useFeedback();
  const candidates = room.candidates;
  const activeSpin = room.wheelSpin;
  const spinId = activeSpin?.spinId ?? null;
  const spinStartedAt = activeSpin?.startedAt ?? 0;
  const spinDurationMs = activeSpin?.durationMs ?? 0;
  const isSpinning = Boolean(spinId);

  const [landedName, setLandedName] = useState<string | null>(null);
  const playedSpinIdRef = useRef<string | null>(null);
  const finalizedSpinIdRef = useRef<string | null>(null);
  const finalizeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onFinalizeRef = useRef(onFinalizeWheelSpin);
  onFinalizeRef.current = onFinalizeWheelSpin;

  const finalizeOnce = (targetSpinId: string) => {
    if (finalizedSpinIdRef.current === targetSpinId) {
      return;
    }
    finalizedSpinIdRef.current = targetSpinId;
    onFinalizeRef.current();
  };

  useEffect(() => {
    if (!spinId) {
      setLandedName(null);
      return;
    }
    if (playedSpinIdRef.current !== spinId) {
      playedSpinIdRef.current = spinId;
      setLandedName(null);
      activate();
      play('random');
    }
  }, [spinId, activate, play]);

  useEffect(() => {
    if (!isHost || !spinId) {
      return;
    }
    const elapsed = Date.now() - spinStartedAt;
    const safetyDelay = Math.max(250, spinDurationMs + 1200 - elapsed);
    const safetyTimer = setTimeout(() => {
      finalizeOnce(spinId);
    }, safetyDelay);

    return () => {
      clearTimeout(safetyTimer);
      if (finalizeTimerRef.current) {
        clearTimeout(finalizeTimerRef.current);
        finalizeTimerRef.current = null;
      }
    };
  }, [isHost, spinId, spinStartedAt, spinDurationMs]);

  const handleSpinComplete = (completedSpinId: string, winner: RestaurantCardDTO) => {
    play('reward');
    setLandedName(winner.name);
    if (!isHost || finalizedSpinIdRef.current === completedSpinId) {
      return;
    }
    if (finalizeTimerRef.current) {
      clearTimeout(finalizeTimerRef.current);
    }
    finalizeTimerRef.current = setTimeout(() => {
      finalizeTimerRef.current = null;
      finalizeOnce(completedSpinId);
    }, 650);
  };

  const reasonBanner =
    room.fallbackReason === 'tie_breaker'
      ? '最高票平手！已啟動演算法代罪羔羊輪盤，這次算系統的。'
      : room.fallbackReason === 'host_selected'
        ? '主揪啟動代罪羔羊輪盤！全房同步轉動開獎，這次算系統的。'
        : '地雷交集為 0（或無交集）！已啟動演算法代罪羔羊輪盤，這次算系統的。';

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
          <AppBox row justify="space-between" align="center" gap={spacing.sm}>
            <AppBox flex={1} gap={2}>
              <AppText variant="label" tone="muted">
                群體保底・同房開獎
              </AppText>
              <AppText variant="h2" weight="bold">
                代罪羔羊輪盤
              </AppText>
            </AppBox>
            <AppBox row align="center" gap={spacing.xs}>
              <Image
                source={require('../../../../assets/figma/munch-mascot.png')}
                accessibilityLabel="Munch 吉祥物"
                style={{ width: 42, height: 42 }}
                resizeMode="contain"
              />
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
                  {String(candidates.length).padStart(2, '0')}
                </AppText>
                <AppText variant="label" weight="bold" tone="ink">
                  家候選
                </AppText>
              </AppBox>
            </AppBox>
          </AppBox>

          <WheelCanvas
            candidates={candidates}
            centerLabel="W2E"
            activeSpin={activeSpin}
            onSpinComplete={handleSpinComplete}
          />

          <AppBox row wrap justify="center" gap={6}>
            {candidates.map((item, idx) => (
              <AppBox
                key={item.id}
                bg="surfaceWarm"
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
            bg={landedName ? 'primaryLight' : 'slateSurface'}
            borderColor={landedName ? 'ink' : 'slateBorder'}
            borderWidth={1}
            radius={99}
            paddingV={6}
            paddingH={12}
            align="center"
          >
            <AppText variant="label" weight="bold">
              {landedName
                ? `停在：${landedName}！正在揭曉結果…`
                : isSpinning
                  ? `全房 ${room.totalCount} 人同步開獎旋轉中…`
                  : `已同步 ${room.totalCount} / ${room.totalCount} 人觀看開獎`}
            </AppText>
          </AppBox>
        </AppBox>
      </AppCard>

      {isHost ? (
        <AppBox gap={spacing.xs}>
          {!isSpinning && onChangeCandidateLimit ? (
            <CandidateCountBar
              label="主揪切換家數："
              value={room.candidateLimit}
              poolSize={room.eligiblePool.length}
              disabled={loading}
              onChange={onChangeCandidateLimit}
            />
          ) : null}
          {!isSpinning && onNextBatch && room.eligiblePool.length > candidates.length ? (
            <AppButton
              label={`換一批輪盤名單（附近共 ${room.eligiblePool.length} 家）`}
              variant="outline"
              disabled={loading}
              onPress={onNextBatch}
            />
          ) : null}
          <AppButton
            label={isSpinning ? '命運輪盤旋轉中…' : '交給命運轉動輪盤 →'}
            variant="gold"
            size="lg"
            fullWidth
            loading={loading || isSpinning}
            disabled={loading || isSpinning || candidates.length === 0}
            onPress={() => {
              activate();
              onStartWheelSpin();
            }}
          />
          <AppText variant="caption" tone="muted" align="center">
            {isSpinning
              ? '全房畫面同步旋轉開獎中，請稍候…'
              : '僅主揪可轉動，結果將即時同步給全體成員'}
          </AppText>
        </AppBox>
      ) : (
        <AppCard style={{ backgroundColor: theme.slateSurface }}>
          <AppBox align="center" gap={4}>
            <AppText variant="title" weight="bold">
              {isSpinning ? '輪盤旋轉開獎中…' : '等待主揪轉動輪盤中…'}
            </AppText>
            <AppText variant="caption" tone="muted">
              主揪轉動後，全房會一起看到結果
            </AppText>
          </AppBox>
        </AppCard>
      )}
    </AppBox>
  );
}
