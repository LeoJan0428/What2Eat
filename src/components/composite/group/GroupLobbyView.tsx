import * as Clipboard from 'expo-clipboard';
import React, { useState } from 'react';
import { Platform, Share } from 'react-native';
import { spacing, useAppTheme } from '../../../theme';
import type { RoomPublicState } from '../../../types/room.dto';
import { AppBox, AppButton, AppCard, AppText } from '../../primitives';
import { CandidateCountBar } from '../CandidateCountBar';

export function buildRoomShareUrl(roomCode: string): string {
  if (Platform.OS === 'web') {
    const loc = (globalThis as { location?: { origin?: string } }).location;
    if (loc?.origin) {
      return `${loc.origin.replace(/\/+$/, '')}/room/${roomCode}`;
    }
  }
  const configured = (process.env.EXPO_PUBLIC_WEB_ORIGIN ?? '').trim();
  const baseOrigin = (configured || 'https://what2eat.vercel.app').replace(/\/+$/, '');
  return `${baseOrigin}/room/${roomCode}`;
}

export interface GroupLobbyViewProps {
  room: RoomPublicState;
  isHost: boolean;
  loading: boolean;
  onChangeCandidateLimit?: (count: number) => void;
  onStartVeto: () => void;
}

export function GroupLobbyView({
  room,
  isHost,
  loading,
  onChangeCandidateLimit,
  onStartVeto,
}: GroupLobbyViewProps): React.ReactElement {
  const theme = useAppTheme();
  const [feedback, setFeedback] = useState<string | null>(null);

  const shareUrl = buildRoomShareUrl(room.roomCode);

  const handleShareLink = async () => {
    const message = `一起來決定今天吃什麼！房號：${room.roomCode}\n免裝 App 直接開瀏覽器投票：${shareUrl}`;
    try {
      await Share.share({ message });
    } catch {
      await Clipboard.setStringAsync(shareUrl);
      setFeedback('已複製房間邀請連結');
    }
  };

  const handleCopyCode = async () => {
    await Clipboard.setStringAsync(room.roomCode);
    setFeedback(`已複製房號 ${room.roomCode}`);
  };

  return (
    <AppBox gap={spacing.md}>
      <AppCard retro>
        <AppBox gap={spacing.sm}>
          <AppBox row justify="space-between" align="center">
            <AppText variant="title" weight="bold">
              邀請入房
            </AppText>
            <AppBox
              bg="surfaceWarm"
              borderColor="border"
              borderWidth={1}
              radius={99}
              paddingH={10}
              paddingV={4}
            >
              <AppText variant="label" weight="bold">
                24 小時自動銷毀
              </AppText>
            </AppBox>
          </AppBox>

          <AppBox
            bg="primary"
            borderColor="ink"
            borderWidth={1.5}
            radius={14}
            padding={spacing.md}
            row
            align="center"
            justify="space-between"
          >
            <AppBox gap={2}>
              <AppText variant="label" weight="bold" tone="ink">
                房號
              </AppText>
              <AppText variant="h1" weight="bold" tone="ink" style={{ letterSpacing: 4 }}>
                {room.roomCode}
              </AppText>
            </AppBox>
            <AppBox
              bg="surfaceWarm"
              borderColor="ink"
              borderWidth={1.5}
              radius={99}
              paddingH={10}
              paddingV={6}
            >
              <AppText variant="label" weight="bold" tone="ink">
                ROOM PASS
              </AppText>
            </AppBox>
          </AppBox>

          <AppBox row gap={spacing.sm}>
            <AppBox flex={1}>
              <AppButton
                label="分享連結"
                variant="outline"
                fullWidth
                onPress={() => void handleShareLink()}
              />
            </AppBox>
            <AppBox flex={1}>
              <AppButton
                label="一鍵複製房號"
                variant="secondary"
                fullWidth
                onPress={() => void handleCopyCode()}
              />
            </AppBox>
          </AppBox>

          <AppText variant="caption" tone="muted" align="center">
            {feedback ?? `免裝 App，瀏覽器可直接進房（/room/${room.roomCode}）`}
          </AppText>
        </AppBox>
      </AppCard>

      <AppCard retro>
        <AppBox gap={spacing.sm}>
          <AppBox row justify="space-between" align="center">
            <AppText variant="title" weight="bold">
              已加入成員
            </AppText>
            <AppBox
              bg="slateSurface"
              borderColor="slateBorder"
              borderWidth={1}
              radius={99}
              paddingH={10}
              paddingV={4}
            >
              <AppText variant="label" weight="bold">
                {`已加入 ${room.totalCount} / ${room.maxParticipants} 人・全程匿名`}
              </AppText>
            </AppBox>
          </AppBox>

          <AppBox row wrap gap={spacing.sm}>
            {room.participants.map((p) => (
              <AppBox
                key={p.guestToken}
                bg={p.isHost ? 'primaryLight' : 'surfaceWarm'}
                borderColor="ink"
                borderWidth={1.5}
                radius={12}
                paddingH={12}
                paddingV={8}
                align="center"
              >
                <AppText variant="caption" weight="bold" tone="ink">
                  {p.isHost ? '主揪' : `匿名食客 #${p.seatNumber}`}
                </AppText>
              </AppBox>
            ))}
          </AppBox>

          <AppText variant="caption" tone="muted">
            {`2 人（5 家）走 5-3-1、其餘走匿名盲投；目前設定每輪候選 ${room.candidateLimit} 家`}
          </AppText>
          {isHost && onChangeCandidateLimit ? (
            <CandidateCountBar
              label="主揪切換家數："
              value={room.candidateLimit}
              disabled={loading}
              onChange={onChangeCandidateLimit}
            />
          ) : null}
        </AppBox>
      </AppCard>

      <AppCard>
        <AppBox row justify="space-between" align="center" gap={spacing.sm}>
          <AppBox flex={1} gap={2}>
            <AppText variant="label" tone="muted">
              本次揪團起點
            </AppText>
            <AppText variant="body" weight="bold" numberOfLines={2}>
              {room.origin.label}
            </AppText>
          </AppBox>
          <AppBox
            bg="slateSurface"
            borderColor="slateBorder"
            borderWidth={1}
            radius={99}
            paddingH={10}
            paddingV={4}
          >
            <AppText variant="label" weight="bold">
              {room.travelMode === 'scooter' ? '騎車' : '步行'}
            </AppText>
          </AppBox>
        </AppBox>
      </AppCard>

      {isHost ? (
        <AppBox gap={spacing.xs}>
          <AppButton
            label="全員到齊，進入地雷否決"
            variant="gold"
            size="lg"
            fullWidth
            loading={loading}
            onPress={onStartVeto}
          />
          <AppText variant="caption" tone="muted" align="center">
            主揪限定操作
          </AppText>
        </AppBox>
      ) : (
        <AppCard style={{ backgroundColor: theme.slateSurface }}>
          <AppText variant="body" weight="semibold" align="center">
            已入房！等待主揪開啟地雷否決…
          </AppText>
        </AppCard>
      )}
    </AppBox>
  );
}
