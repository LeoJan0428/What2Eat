import React, { useState } from 'react';
import { normalizeRoomCode } from '../../../engine/groupEngine';
import { spacing, useAppTheme } from '../../../theme';
import type { GeoPoint, TravelMode } from '../../../types/restaurant.dto';
import {
  AppBox,
  AppButton,
  AppCard,
  AppChip,
  AppInput,
  AppText,
} from '../../primitives';
import { CandidateCountBar } from '../CandidateCountBar';

export interface GroupEntryViewProps {
  origin: GeoPoint;
  travelMode: TravelMode;
  candidateLimit: number;
  loading: boolean;
  errorMessage: string | null;
  isLiveFirebase: boolean;
  onChangeTravelMode: (mode: TravelMode) => void;
  onChangeCandidateLimit: (count: number) => void;
  onOpenLocationModal: () => void;
  onCreateRoom: () => void;
  onJoinRoom: (roomCode: string) => void;
  onClearError: () => void;
}

export function GroupEntryView({
  origin,
  travelMode,
  candidateLimit,
  loading,
  errorMessage,
  isLiveFirebase,
  onChangeTravelMode,
  onChangeCandidateLimit,
  onOpenLocationModal,
  onCreateRoom,
  onJoinRoom,
  onClearError,
}: GroupEntryViewProps): React.ReactElement {
  const theme = useAppTheme();
  const [roomCodeInput, setRoomCodeInput] = useState('');

  if (errorMessage) {
    const isLookupError = /找不到房間|24 小時|房號格式/.test(errorMessage);
    return (
      <AppBox gap={spacing.md}>
        <AppCard retro>
          <AppBox
            bg="peachAccent"
            borderColor="ink"
            borderWidth={1.5}
            radius={14}
            padding={spacing.md}
            align="center"
            gap={spacing.xs}
            style={{ marginBottom: spacing.md }}
          >
            <AppBox
              bg="card"
              borderColor="ink"
              borderWidth={1.5}
              radius={99}
              paddingH={10}
              paddingV={4}
            >
              <AppText variant="label" weight="bold" tone="danger">
                {isLookupError ? '房號已失效' : '連線異常'}
              </AppText>
            </AppBox>
            <AppText variant="h2" weight="bold" align="center">
              {isLookupError ? '這個房間找不到了' : '暫時無法連線至房間'}
            </AppText>
            <AppText variant="body" align="center">
              {errorMessage || '找不到房號或房間已超過 24 小時銷毀'}
            </AppText>
            <AppText variant="caption" tone="muted" align="center">
              {isLookupError
                ? '確認 4 碼房號後，再試一次。'
                : '請檢查網路連線或 Firebase Firestore 權限設定。'}
            </AppText>
          </AppBox>

          <AppBox gap={spacing.sm}>
            <AppButton
              label="重新輸入房號"
              variant="gold"
              fullWidth
              onPress={() => {
                setRoomCodeInput('');
                onClearError();
              }}
            />
            <AppButton
              label="自建新房間"
              variant="outline"
              fullWidth
              loading={loading}
              onPress={() => {
                onClearError();
                onCreateRoom();
              }}
            />
          </AppBox>
        </AppCard>
      </AppBox>
    );
  }

  const normalized = normalizeRoomCode(roomCodeInput);
  const canJoin = normalized.length === 4 && !loading;

  return (
    <AppBox gap={spacing.md}>
      <AppCard retro style={{ backgroundColor: theme.peachAccent }}>
        <AppBox gap={spacing.xs}>
          <AppText variant="h2" weight="bold" tone="ink">
            開桌揪吃飯・全程匿名
          </AppText>
          <AppText variant="caption" weight="medium" tone="ink">
            2 人自動切 5-3-1、3 人以上採 5 顆星盲投，零交集交給輪盤扛責。
          </AppText>
        </AppBox>
      </AppCard>

      <AppCard retro>
        <AppBox gap={spacing.sm}>
          <AppBox row justify="space-between" align="center">
            <AppText variant="title" weight="bold">
              建立新房間
            </AppText>
            <AppButton
              label="微調起點"
              variant="outline"
              onPress={onOpenLocationModal}
            />
          </AppBox>

          <AppBox
            bg="surfaceWarm"
            borderColor="border"
            borderWidth={1}
            radius={12}
            padding={spacing.sm}
            gap={4}
          >
            <AppText variant="label" tone="muted">
              目前出發起點
            </AppText>
            <AppText variant="body" weight="bold" numberOfLines={2}>
              {origin.label}
            </AppText>
          </AppBox>

          <AppBox row gap={spacing.xs}>
            <AppBox flex={1}>
              <AppChip
                label="步行"
                tone="slate"
                selected={travelMode === 'walk'}
                onPress={() => onChangeTravelMode('walk')}
                style={{ width: '100%' }}
              />
            </AppBox>
            <AppBox flex={1}>
              <AppChip
                label="騎車"
                tone="slate"
                selected={travelMode === 'scooter'}
                onPress={() => onChangeTravelMode('scooter')}
                style={{ width: '100%' }}
              />
            </AppBox>
          </AppBox>

          <CandidateCountBar
            label="每輪候選："
            value={candidateLimit}
            onChange={onChangeCandidateLimit}
          />

          <AppButton
            label="建立 4 碼匿名房間"
            variant="gold"
            size="lg"
            fullWidth
            loading={loading}
            onPress={onCreateRoom}
          />
        </AppBox>
      </AppCard>

      <AppCard retro>
        <AppBox gap={spacing.sm}>
          <AppText variant="title" weight="bold">
            輸入房號加入
          </AppText>
          <AppInput
            value={roomCodeInput}
            onChangeText={(text) =>
              setRoomCodeInput(text.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4))
            }
            placeholder="輸入 4 碼房號，例如 K7M9"
            maxLength={4}
            autoCapitalize="characters"
            autoCorrect={false}
          />
          <AppButton
            label="加入房間"
            variant="primary"
            fullWidth
            disabled={!canJoin}
            loading={loading}
            onPress={() => onJoinRoom(normalized)}
          />
        </AppBox>
      </AppCard>

      {!isLiveFirebase ? (
        <AppBox
          bg="slateSurface"
          borderColor="slateBorder"
          borderWidth={1}
          radius={12}
          padding={spacing.sm}
        >
          <AppText variant="caption" tone="muted">
            目前為本機離線展示模式；設定 Firebase `.env` 後即支援跨手機即時同步。
          </AppText>
        </AppBox>
      ) : null}
    </AppBox>
  );
}
