import React, { useEffect, useMemo, useState } from 'react';
import { buildGoogleMapsUrl } from '../../../api/osmProvider';
import { spacing, useAppTheme } from '../../../theme';
import {
  STAR_BUDGET_PER_PARTICIPANT,
  type ParticipantStarVote,
  type RoomPublicState,
} from '../../../types/room.dto';
import { openExternalUrl } from '../../../utils/openExternalUrl';
import { AppBox, AppButton, AppCard, AppText } from '../../primitives';
import { CandidateCountBar } from '../CandidateCountBar';

export interface GroupStarVoteViewProps {
  room: RoomPublicState;
  isHost: boolean;
  myVoteSubmitted: boolean;
  loading: boolean;
  reconnectingMessage: string | null;
  onSubmitStarVote: (vote: ParticipantStarVote) => void;
  onSettleRoom: () => void;
  onChangeCandidateLimit?: (count: number) => void;
  onNextBatch?: () => void;
  onSwitchToWheel?: () => void;
}

export function GroupStarVoteView({
  room,
  isHost,
  myVoteSubmitted,
  loading,
  reconnectingMessage,
  onSubmitStarVote,
  onSettleRoom,
  onChangeCandidateLimit,
  onNextBatch,
  onSwitchToWheel,
}: GroupStarVoteViewProps): React.ReactElement {
  const theme = useAppTheme();
  const [allocations, setAllocations] = useState<Record<string, number>>({});

  const candidates = room.candidates;
  const candidateIdsKey = useMemo(
    () => candidates.map((c) => c.id).join(','),
    [candidates],
  );
  useEffect(() => {
    setAllocations({});
  }, [candidateIdsKey]);
  const allocated = useMemo(
    () => Object.values(allocations).reduce((sum, v) => sum + v, 0),
    [allocations],
  );
  const remaining = Math.max(0, STAR_BUDGET_PER_PARTICIPANT - allocated);
  const travelUnit = room.travelMode === 'scooter' ? '騎車' : '步行';

  const adjustStars = (restaurantId: string, delta: number) => {
    setAllocations((prev) => {
      const current = prev[restaurantId] ?? 0;
      const next = current + delta;
      if (next < 0) {
        return prev;
      }
      const totalWithoutCurrent = Object.entries(prev).reduce(
        (sum, [id, val]) => (id === restaurantId ? sum : sum + val),
        0,
      );
      if (totalWithoutCurrent + next > STAR_BUDGET_PER_PARTICIPANT) {
        return prev;
      }
      const updated = { ...prev, [restaurantId]: next };
      if (next === 0) {
        delete updated[restaurantId];
      }
      return updated;
    });
  };

  return (
    <AppBox gap={spacing.md}>
      {reconnectingMessage ? (
        <AppBox
          bg="primaryLight"
          borderColor="warning"
          borderWidth={1.5}
          radius={12}
          padding={spacing.sm}
          gap={2}
        >
          <AppText variant="caption" weight="bold" tone="warning">
            連線中斷，正在重新同步投票進度...
          </AppText>
          <AppText variant="label" tone="muted">
            {`已保留你分配的 ${allocated} 顆星`}
          </AppText>
        </AppBox>
      ) : null}

      <AppBox
        bg="slateSurface"
        borderColor="slateBorder"
        borderWidth={1}
        radius={12}
        padding={spacing.sm}
      >
        <AppText variant="caption" weight="bold" align="center">
          {`已投票 ${room.votedCount} / ${room.totalCount} 人（開獎前完全保密）`}
        </AppText>
      </AppBox>

      <AppCard retro style={{ backgroundColor: theme.peachAccent }}>
        <AppBox gap={spacing.xs}>
          <AppBox row justify="space-between" align="center">
            <AppText variant="title" weight="bold" tone="ink">
              你的剩餘星數
            </AppText>
            <AppBox
              bg="card"
              borderColor="ink"
              borderWidth={1.5}
              radius={99}
              paddingH={10}
              paddingV={4}
            >
              <AppText variant="label" weight="bold" tone="ink">
                {`剩 ${remaining} / ${STAR_BUDGET_PER_PARTICIPANT} 顆星`}
              </AppText>
            </AppBox>
          </AppBox>
          <AppText variant="h2" weight="bold" tone="ink">
            {`${'★'.repeat(remaining)}${'☆'.repeat(STAR_BUDGET_PER_PARTICIPANT - remaining)}`}
          </AppText>
          <AppText variant="caption" tone="ink">
            可全押最愛或分散配票，每人上限 5 顆星
          </AppText>
        </AppBox>
      </AppCard>

      <AppBox row justify="space-between" align="center">
        <AppText variant="title" weight="bold">
          {`候選餐廳（${candidates.length} 家）`}
        </AppText>
        <AppText variant="label" tone="muted">
          {room.eligiblePool.length > 0
            ? `附近共 ${room.eligiblePool.length} 家・僅顯示你的星數`
            : '僅顯示你分配的星數'}
        </AppText>
      </AppBox>

      {isHost && onChangeCandidateLimit ? (
        <AppBox gap={spacing.xs}>
          <CandidateCountBar
            label="主揪切換家數："
            value={room.candidateLimit}
            poolSize={room.eligiblePool.length}
            disabled={loading}
            onChange={onChangeCandidateLimit}
          />
          {onNextBatch && room.eligiblePool.length > candidates.length ? (
            <AppButton
              label={`換一批候選名單（共 ${room.eligiblePool.length} 家）`}
              variant="outline"
              disabled={loading}
              onPress={onNextBatch}
            />
          ) : null}
        </AppBox>
      ) : null}

      <AppBox gap={spacing.sm}>
        {candidates.map((item) => {
          const stars = allocations[item.id] ?? 0;
          return (
            <AppCard key={item.id} retro={stars > 0}>
              <AppBox row align="center" justify="space-between" gap={spacing.sm}>
                <AppBox flex={1} gap={4} style={{ minWidth: 0 }}>
                  <AppText
                    variant="title"
                    weight="bold"
                    numberOfLines={1}
                    ellipsizeMode="tail"
                  >
                    {item.name}
                  </AppText>
                  <AppText variant="caption" tone="muted" numberOfLines={1}>
                    {`${travelUnit} ${item.walkingTimeMinutes} 分 · ${item.priceRange} · ${item.tags.slice(0, 2).join(' / ')}`}
                  </AppText>
                  {item.rating === null ? (
                    <AppBox
                      onPress={() =>
                        openExternalUrl(buildGoogleMapsUrl(item, room.origin.label))
                      }
                      style={{ alignSelf: 'flex-start', paddingVertical: 2 }}
                    >
                      <AppText variant="label" weight="bold" tone="primary">
                        查看 Google 評論 →
                      </AppText>
                    </AppBox>
                  ) : null}
                </AppBox>

                <AppBox row align="center" gap={6}>
                  <AppBox
                    bg="surfaceWarm"
                    borderColor="ink"
                    borderWidth={1.5}
                    radius={10}
                    align="center"
                    justify="center"
                    disabled={stars <= 0}
                    onPress={() => adjustStars(item.id, -1)}
                    accessibilityLabel={`減少 ${item.name} 星數`}
                    style={{ width: 44, height: 44 }}
                  >
                    <AppText variant="title" weight="bold" tone="ink">
                      −
                    </AppText>
                  </AppBox>
                  <AppBox align="center" style={{ minWidth: 28 }}>
                    <AppText variant="title" weight="bold">
                      {stars}
                    </AppText>
                  </AppBox>
                  <AppBox
                    bg={remaining > 0 ? 'primaryGold' : 'disabledBg'}
                    borderColor="ink"
                    borderWidth={1.5}
                    radius={10}
                    align="center"
                    justify="center"
                    disabled={remaining <= 0}
                    onPress={() => adjustStars(item.id, 1)}
                    accessibilityLabel={`增加 ${item.name} 星數`}
                    style={{ width: 44, height: 44 }}
                  >
                    <AppText variant="title" weight="bold" tone="ink">
                      ＋
                    </AppText>
                  </AppBox>
                </AppBox>
              </AppBox>
            </AppCard>
          );
        })}
      </AppBox>

      <AppBox gap={spacing.sm}>
        <AppButton
          label={
            myVoteSubmitted
              ? `已送出投票（點此更新 ${allocated}/${STAR_BUDGET_PER_PARTICIPANT} 顆星）`
              : `匿名送出投票（已分配 ${allocated}/${STAR_BUDGET_PER_PARTICIPANT} 顆星）`
          }
          variant="gold"
          size="lg"
          fullWidth
          disabled={allocated < 1 || loading}
          loading={loading}
          onPress={() => onSubmitStarVote(allocations)}
        />
        {isHost ? (
          <AppBox gap={spacing.xs}>
            <AppButton
              label="主揪強制立即結算"
              variant="outline"
              fullWidth
              disabled={loading}
              onPress={onSettleRoom}
            />
            {onSwitchToWheel ? (
              <AppButton
                label="懶得投？主揪改用命運輪盤"
                variant="secondary"
                fullWidth
                disabled={loading}
                onPress={onSwitchToWheel}
              />
            ) : null}
          </AppBox>
        ) : null}
      </AppBox>
    </AppBox>
  );
}
