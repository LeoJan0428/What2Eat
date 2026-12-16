import * as Clipboard from 'expo-clipboard';
import React, { useState } from 'react';
import { Share } from 'react-native';
import { buildGoogleMapsUrl } from '../../../api/osmProvider';
import { spacing, useAppTheme } from '../../../theme';
import type { RoomPublicState } from '../../../types/room.dto';
import { openExternalUrl } from '../../../utils/openExternalUrl';
import { AppBox, AppButton, AppCard, AppText } from '../../primitives';

export interface GroupResultViewProps {
  room: RoomPublicState;
  isHost: boolean;
  loading: boolean;
  onRestartRoom: () => void;
}

export function GroupResultView({
  room,
  isHost,
  loading,
  onRestartRoom,
}: GroupResultViewProps): React.ReactElement | null {
  const theme = useAppTheme();
  const [feedback, setFeedback] = useState<string | null>(null);
  const result = room.result;
  if (!result) {
    return null;
  }

  const winner = result.winner;
  const travelText =
    room.travelMode === 'scooter'
      ? `騎車 ${winner.walkingTimeMinutes} 分鐘`
      : `步行 ${winner.walkingTimeMinutes} 分鐘`;
  const topStars = result.rankings[0]?.totalStars ?? 0;

  const methodBadge =
    result.method === 'cake_531'
      ? '雙人 5-3-1 快決'
      : result.method === 'wheel_fallback'
        ? '演算法代罪羔羊扛責'
        : '多人匿名共識最高票';

  const runnerUps = result.rankings
    .filter((entry) => entry.restaurant.id !== winner.id)
    .slice(0, 2);

  const handleOpenMaps = () => {
    openExternalUrl(buildGoogleMapsUrl(winner, room.origin.label));
  };

  const handleShareResult = async () => {
    const msg = `What2Eat 多人開獎（房號 ${room.roomCode}）！今天吃【${winner.name}】（${travelText}，${winner.priceRange}）\n${buildGoogleMapsUrl(winner, room.origin.label)}`;
    try {
      await Share.share({ message: msg });
    } catch {
      await Clipboard.setStringAsync(msg);
      setFeedback('已複製群組開獎結果');
    }
  };

  const handleCopyName = async () => {
    await Clipboard.setStringAsync(winner.name);
    setFeedback(`已複製「${winner.name}」`);
  };

  const handleDeliverySearch = () => {
    const url = `https://www.google.com/search?q=${encodeURIComponent(`${winner.name} 外送 外帶`)}`;
    openExternalUrl(url);
  };

  return (
    <AppBox gap={spacing.md}>
      <AppCard retro style={{ backgroundColor: theme.peachAccent }}>
        <AppBox gap={spacing.xs}>
          <AppBox row justify="space-between" align="center">
            <AppBox
              bg="card"
              borderColor="ink"
              borderWidth={1.5}
              radius={99}
              paddingH={10}
              paddingV={4}
            >
              <AppText variant="label" weight="bold" tone="ink">
                {methodBadge}
              </AppText>
            </AppBox>
            <AppText variant="label" weight="bold" tone="ink">
              {`${room.roomCode}・多人開獎`}
            </AppText>
          </AppBox>
          <AppText variant="h1" weight="bold" tone="ink">
            開飯啦！
          </AppText>
          <AppText variant="body" weight="medium" tone="ink">
            {result.blameMessage ?? '今天就吃這一家。'}
          </AppText>
        </AppBox>
      </AppCard>

      <AppCard retro>
        <AppBox gap={spacing.sm}>
          <AppBox row justify="space-between" align="center">
            <AppText variant="label" weight="bold" tone="muted">
              冠軍餐廳
            </AppText>
            {result.method === 'star_budget' ? (
              <AppBox
                bg="primaryLight"
                borderColor="ink"
                borderWidth={1}
                radius={99}
                paddingH={10}
                paddingV={4}
              >
                <AppText variant="label" weight="bold" tone="ink">
                  {`獲得 ${topStars} 顆星・第 1 名`}
                </AppText>
              </AppBox>
            ) : null}
          </AppBox>

          <AppText variant="h2" weight="bold" numberOfLines={2}>
            {winner.name}
          </AppText>
          <AppText variant="caption" tone="muted">
            {`${travelText} · ${winner.priceRange} · ${winner.tags.slice(0, 2).join(' / ')}`}
          </AppText>

          <AppBox
            bg="slateSurface"
            borderColor="slateBorder"
            borderWidth={1}
            radius={10}
            padding={spacing.sm}
          >
            <AppText variant="label" weight="medium">
              匿名保護：僅公布總分，不公開個人投票紀錄
            </AppText>
          </AppBox>
        </AppBox>
      </AppCard>

      {runnerUps.length > 0 ? (
        <AppCard>
          <AppBox gap={spacing.xs}>
            <AppBox row justify="space-between" align="center">
              <AppText variant="title" weight="bold">
                次選餐廳
              </AppText>
              <AppText variant="label" tone="muted">
                全房總得星數
              </AppText>
            </AppBox>
            {runnerUps.map((entry, idx) => (
              <AppBox
                key={entry.restaurant.id}
                row
                align="center"
                justify="space-between"
                paddingV={6}
              >
                <AppBox row align="center" gap={spacing.sm} flex={1} style={{ minWidth: 0 }}>
                  <AppText variant="label" weight="bold" tone="muted">
                    {`0${idx + 2}`}
                  </AppText>
                  <AppText
                    variant="body"
                    weight="medium"
                    numberOfLines={1}
                    style={{ flex: 1 }}
                  >
                    {entry.restaurant.name}
                  </AppText>
                </AppBox>
                <AppText variant="caption" weight="bold">
                  {result.method === 'star_budget' ? `${entry.totalStars} 顆星` : entry.restaurant.priceRange}
                </AppText>
              </AppBox>
            ))}
          </AppBox>
        </AppCard>
      ) : null}

      <AppBox gap={spacing.sm}>
        <AppButton
          label="出發導航／查看 Google Maps 評論與照片"
          variant="gold"
          size="lg"
          fullWidth
          onPress={handleOpenMaps}
        />

        <AppBox row gap={spacing.xs}>
          <AppBox flex={1}>
            <AppButton
              label="分享結果"
              variant="outline"
              fullWidth
              onPress={() => void handleShareResult()}
            />
          </AppBox>
          <AppBox flex={1}>
            <AppButton
              label="複製店名"
              variant="outline"
              fullWidth
              onPress={() => void handleCopyName()}
            />
          </AppBox>
          <AppBox flex={1}>
            <AppButton
              label="外送／外帶"
              variant="secondary"
              fullWidth
              onPress={handleDeliverySearch}
            />
          </AppBox>
        </AppBox>

        {feedback ? (
          <AppText variant="caption" tone="success" align="center">
            {feedback}
          </AppText>
        ) : null}

        {isHost ? (
          <AppButton
            label="不滿意？重開一輪投票"
            variant="ghost"
            fullWidth
            disabled={loading}
            onPress={onRestartRoom}
          />
        ) : null}
      </AppBox>
    </AppBox>
  );
}
