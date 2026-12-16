import React, { useEffect, useMemo, useState } from 'react';
import { buildGoogleMapsUrl } from '../../../api/osmProvider';
import { spacing, useAppTheme } from '../../../theme';
import { CAKE_531_SHORTLIST_COUNT, type RoomPublicState } from '../../../types/room.dto';
import { openExternalUrl } from '../../../utils/openExternalUrl';
import { AppBox, AppButton, AppCard, AppText } from '../../primitives';
import { CandidateCountBar } from '../CandidateCountBar';

export interface GroupCake531ViewProps {
  room: RoomPublicState;
  guestToken: string;
  isHost: boolean;
  loading: boolean;
  onSubmitShortlist: (selectedIds: readonly string[]) => void;
  onSubmitFinalPick: (winnerId: string) => void;
  onChangeCandidateLimit?: (count: number) => void;
  onNextBatch?: () => void;
  onSwitchToWheel?: () => void;
}

export function GroupCake531View({
  room,
  guestToken,
  isHost,
  loading,
  onSubmitShortlist,
  onSubmitFinalPick,
  onChangeCandidateLimit,
  onNextBatch,
  onSwitchToWheel,
}: GroupCake531ViewProps): React.ReactElement {
  const theme = useAppTheme();
  const cake = room.cake531;
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const candidateIdsKey = useMemo(
    () => room.candidates.map((c) => c.id).join(','),
    [room.candidates],
  );
  useEffect(() => {
    setSelectedIds([]);
  }, [candidateIdsKey, cake?.phase]);

  const isPick3Phase = cake?.phase === 'pick_3';
  const isMyTurn = Boolean(
    cake &&
      ((cake.phase === 'pick_3' && cake.pickerAToken === guestToken) ||
        (cake.phase === 'pick_1' && cake.pickerBToken === guestToken)),
  );

  const visibleCandidates = useMemo(() => {
    if (!cake) {
      return room.candidates.slice(0, 5);
    }
    const targetIds =
      cake.phase === 'pick_1' ? cake.shortlistedThreeIds : cake.initialFiveIds;
    return room.candidates.filter((c) => targetIds.includes(c.id));
  }, [cake, room.candidates]);

  const requiredCount = isPick3Phase
    ? Math.min(CAKE_531_SHORTLIST_COUNT, visibleCandidates.length)
    : 1;

  const toggleSelect = (id: string) => {
    if (!isMyTurn) {
      return;
    }
    if (!isPick3Phase) {
      setSelectedIds([id]);
      return;
    }
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= requiredCount) {
        return prev;
      }
      return [...prev, id];
    });
  };

  const travelUnit = room.travelMode === 'scooter' ? '騎車' : '步行';

  const hostControls = isHost ? (
    <AppBox gap={spacing.xs}>
      {onChangeCandidateLimit ? (
        <CandidateCountBar
          label="每輪家數（>5 切換盲投）："
          value={room.candidateLimit}
          poolSize={room.eligiblePool.length}
          disabled={loading}
          onChange={onChangeCandidateLimit}
        />
      ) : null}
      {onNextBatch && room.eligiblePool.length > 5 ? (
        <AppButton
          label={`換一批 5 家（附近共 ${room.eligiblePool.length} 家）`}
          variant="outline"
          disabled={loading}
          onPress={onNextBatch}
        />
      ) : null}
      {onSwitchToWheel ? (
        <AppButton
          label="懶得選？主揪改用命運輪盤"
          variant="secondary"
          disabled={loading}
          onPress={onSwitchToWheel}
        />
      ) : null}
    </AppBox>
  ) : null;

  if (!isMyTurn) {
    return (
      <AppBox gap={spacing.md}>
        <AppCard retro style={{ backgroundColor: theme.slateSurface }}>
          <AppBox align="center" gap={spacing.sm} paddingV={spacing.md}>
            <AppBox
              bg="peachAccent"
              borderColor="ink"
              borderWidth={1.5}
              radius={99}
              paddingH={12}
              paddingV={4}
            >
              <AppText variant="label" weight="bold" tone="ink">
                {isPick3Phase ? '5 ➔ 3 進行中' : '3 ➔ 1 進行中'}
              </AppText>
            </AppBox>
            <AppText variant="h2" weight="bold" align="center">
              輪到對方挑選中
            </AppText>
            <AppText variant="body" tone="muted" align="center">
              {isPick3Phase
                ? `對方正在從 ${visibleCandidates.length} 家中挑出 3 家…`
                : '對方正在從 3 家中拍板最終 1 家…'}
            </AppText>
          </AppBox>
        </AppCard>
        {hostControls}
      </AppBox>
    );
  }

  return (
    <AppBox gap={spacing.md}>
      <AppBox
        bg="slateSurface"
        borderColor="slateBorder"
        borderWidth={1}
        radius={12}
        padding={spacing.sm}
      >
        <AppText variant="label" weight="bold" align="center">
          2 人快決・5-3-1 切蛋糕
        </AppText>
      </AppBox>

      <AppBox row gap={spacing.xs}>
        {[
          { label: '系統出 5 家', active: false },
          { label: 'A 挑 3 家', active: isPick3Phase },
          { label: 'B 選最終 1 家', active: !isPick3Phase },
        ].map((stage) => (
          <AppBox
            key={stage.label}
            flex={1}
            bg={stage.active ? 'primaryGold' : 'surfaceWarm'}
            borderColor={stage.active ? 'ink' : 'border'}
            borderWidth={1.5}
            radius={10}
            paddingV={6}
            align="center"
          >
            <AppText
              variant="label"
              weight="bold"
              tone={stage.active ? 'ink' : 'muted'}
              numberOfLines={1}
            >
              {stage.label}
            </AppText>
          </AppBox>
        ))}
      </AppBox>

      <AppCard retro style={{ backgroundColor: theme.peachAccent }}>
        <AppBox row justify="space-between" align="center" gap={spacing.sm}>
          <AppBox flex={1} gap={2}>
            <AppText variant="title" weight="bold" tone="ink">
              {isPick3Phase ? '請勾選 3 家交給對方拍板' : '請從 3 家拍板最終 1 家'}
            </AppText>
            <AppText variant="caption" tone="ink">
              {`共 ${visibleCandidates.length} 家・還需選 ${Math.max(0, requiredCount - selectedIds.length)} 家`}
            </AppText>
          </AppBox>
          <AppBox
            bg="card"
            borderColor="ink"
            borderWidth={1.5}
            radius={10}
            paddingH={10}
            paddingV={6}
          >
            <AppText variant="title" weight="bold" tone="ink">
              {`${selectedIds.length} / ${requiredCount}`}
            </AppText>
          </AppBox>
        </AppBox>
      </AppCard>

      <AppBox gap={spacing.sm}>
        {visibleCandidates.map((item) => {
          const checked = selectedIds.includes(item.id);
          return (
            <AppCard
              key={item.id}
              retro={checked}
              onPress={() => toggleSelect(item.id)}
              style={
                checked
                  ? { backgroundColor: theme.primaryLight }
                  : undefined
              }
            >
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
                <AppBox
                  bg={checked ? 'primaryGold' : 'surfaceWarm'}
                  borderColor="ink"
                  borderWidth={1.5}
                  radius={10}
                  align="center"
                  justify="center"
                  style={{ width: 44, height: 44 }}
                >
                  <AppText variant="title" weight="bold" tone="ink">
                    {checked ? '✓' : ''}
                  </AppText>
                </AppBox>
              </AppBox>
            </AppCard>
          );
        })}
      </AppBox>

      <AppButton
        label={
          isPick3Phase ? '確認這 3 家，交給對方決定' : '拍板！今天吃這一家'
        }
        variant="gold"
        size="lg"
        fullWidth
        disabled={selectedIds.length !== requiredCount || loading}
        loading={loading}
        onPress={() => {
          if (isPick3Phase) {
            onSubmitShortlist(selectedIds);
          } else if (selectedIds[0]) {
            onSubmitFinalPick(selectedIds[0]);
          }
        }}
      />
      {hostControls}
    </AppBox>
  );
}
