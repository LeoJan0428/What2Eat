import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useMemo, useState } from 'react';
import { Image } from 'react-native';
import { LocationSearchModal } from '../components/composite';
import {
  AppBox,
  AppButton,
  AppCard,
  AppChip,
  AppModal,
  AppScreen,
  AppText,
} from '../components/primitives';
import { useDecisionSession } from '../context';
import { useLocation } from '../hooks/useLocation';
import type { RootStackParamList } from '../navigation/types';
import { useUserPrefsStore } from '../store';
import { spacing, useAppTheme } from '../theme';
import type { GeoPoint } from '../types/restaurant.dto';

export interface HomeScreenProps {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Home'>;
}

export function HomeScreen({ navigation }: HomeScreenProps): React.ReactElement {
  const theme = useAppTheme();
  const savedOrigin = useUserPrefsStore((s) => s.savedOrigin);
  const travelMode = useUserPrefsStore((s) => s.travelMode);
  const setSavedOrigin = useUserPrefsStore((s) => s.setSavedOrigin);
  const favoriteStamps = useUserPrefsStore((s) => s.favoriteStamps);

  const { selectOriginAndLoad, syncTravelMode } = useDecisionSession();
  const { locating, locationError, clearLocationError, requestCurrentLocation } =
    useLocation();

  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [groupPreviewOpen, setGroupPreviewOpen] = useState(false);

  const recordCount = useMemo(
    () => Object.keys(favoriteStamps).length,
    [favoriteStamps],
  );

  const handleUseGps = async () => {
    const point = await requestCurrentLocation();
    if (point) {
      setSavedOrigin(point);
    }
  };

  const handleSelectOrigin = (point: GeoPoint) => {
    clearLocationError();
    setSavedOrigin(point);
  };

  const handleStartSolo = () => {
    void selectOriginAndLoad(savedOrigin);
    navigation.navigate('Recommend');
  };

  return (
    <AppScreen>
      <AppBox
        row
        align="center"
        justify="space-between"
        style={{ marginBottom: spacing.md }}
      >
        <AppBox row align="center" gap={spacing.xs}>
          <AppText variant="h2" weight="bold">
            What2Eat
          </AppText>
          <AppBox
            bg="slateSurface"
            borderColor="slateBorder"
            borderWidth={1}
            radius={99}
            paddingH={8}
            paddingV={2}
          >
            <AppText variant="label" weight="bold">
              外食決策所
            </AppText>
          </AppBox>
        </AppBox>

        <AppChip
          label={recordCount > 0 ? `集星卡 (${recordCount})` : '回訪集星卡'}
          tone="slate"
          onPress={() => navigation.navigate('FavoriteStamp')}
        />
      </AppBox>

      <AppCard
        retro
        style={{
          backgroundColor: theme.peachAccent,
          marginBottom: spacing.lg,
          overflow: 'hidden',
        }}
      >
        <AppBox row align="center" justify="space-between" gap={spacing.sm}>
          <AppBox flex={1}>
            <AppBox
              bg="card"
              borderColor="ink"
              borderWidth={1.5}
              radius={99}
              paddingH={10}
              paddingV={4}
              style={{ alignSelf: 'flex-start', marginBottom: spacing.sm }}
            >
              <AppText variant="label" weight="bold">
                開飯提案 ✦
              </AppText>
            </AppBox>
            <AppText variant="h1" weight="bold" style={{ marginBottom: spacing.xs }}>
              今天吃什麼？
            </AppText>
            <AppText variant="body" weight="semibold">
              選個起點，開飯去！
            </AppText>
          </AppBox>

          <Image
            source={require('../../assets/figma/mascot-onigiri.png')}
            accessibilityLabel="奔跑飯糰吉祥物"
            style={{ width: 112, height: 118 }}
            resizeMode="contain"
          />
        </AppBox>
      </AppCard>

      <AppBox
        row
        align="center"
        justify="space-between"
        style={{ marginBottom: spacing.xs }}
      >
        <AppBox row align="center" gap={spacing.xs}>
          <AppBox
            bg="primaryGold"
            borderColor="ink"
            borderWidth={1.5}
            radius={6}
            paddingH={6}
            paddingV={2}
          >
            <AppText variant="label" weight="bold" tone="ink">
              01
            </AppText>
          </AppBox>
          <AppText variant="title" weight="bold">
            選擇起點
          </AppText>
        </AppBox>
        <AppText variant="caption" tone="muted">
          從這裡出發
        </AppText>
      </AppBox>

      <AppCard retro style={{ marginBottom: spacing.lg }}>
        <AppBox
          row
          align="center"
          justify="space-between"
          gap={spacing.sm}
          style={{ marginBottom: spacing.sm }}
        >
          <AppBox flex={1}>
            <AppText variant="label" tone="muted">
              目前位置
            </AppText>
            <AppText variant="title" weight="bold" numberOfLines={2}>
              {savedOrigin.label}
            </AppText>
          </AppBox>
          <AppButton
            label={locating ? '定位中' : '定位'}
            variant="outline"
            loading={locating}
            onPress={handleUseGps}
          />
        </AppBox>

        {locationError ? (
          <AppBox
            bg="primaryLight"
            borderColor="warning"
            borderWidth={1}
            radius={10}
            padding={spacing.sm}
            style={{ marginBottom: spacing.sm }}
          >
            <AppText variant="caption" tone="warning">
              {locationError}
            </AppText>
          </AppBox>
        ) : null}

        <AppButton
          label="搜尋其他地址／地標"
          variant="secondary"
          fullWidth
          onPress={() => setLocationModalOpen(true)}
          style={{ marginBottom: spacing.sm }}
        />

        <AppBox row gap={spacing.xs}>
          <AppBox flex={1}>
            <AppChip
              label="步行"
              tone="slate"
              selected={travelMode === 'walk'}
              onPress={() => syncTravelMode('walk')}
              style={{ width: '100%' }}
            />
          </AppBox>
          <AppBox flex={1}>
            <AppChip
              label="騎車"
              tone="slate"
              selected={travelMode === 'scooter'}
              onPress={() => syncTravelMode('scooter')}
              style={{ width: '100%' }}
            />
          </AppBox>
        </AppBox>
      </AppCard>

      <AppBox
        row
        align="center"
        justify="space-between"
        style={{ marginBottom: spacing.xs }}
      >
        <AppBox row align="center" gap={spacing.xs}>
          <AppBox
            bg="primaryGold"
            borderColor="ink"
            borderWidth={1.5}
            radius={6}
            paddingH={6}
            paddingV={2}
          >
            <AppText variant="label" weight="bold" tone="ink">
              02
            </AppText>
          </AppBox>
          <AppText variant="title" weight="bold">
            怎麼吃？
          </AppText>
        </AppBox>
        <AppText variant="caption" tone="muted">
          選個模式
        </AppText>
      </AppBox>

      <AppCard
        retro
        onPress={handleStartSolo}
        accessibilityLabel="單人快速選餐"
        style={{
          backgroundColor: theme.primaryGold,
          marginBottom: spacing.sm + 4,
        }}
      >
        <AppBox row align="center" justify="space-between">
          <AppBox flex={1} gap={spacing.xs}>
            <AppText variant="h2" weight="bold" tone="ink">
              單人快速選餐
            </AppText>
            <AppText variant="caption" weight="medium" tone="ink">
              快篩 3 家好店 ➔ 二選一或命運輪盤拍板
            </AppText>
          </AppBox>
          <AppBox
            bg="card"
            borderColor="ink"
            borderWidth={1.5}
            radius={99}
            paddingH={12}
            paddingV={8}
          >
            <AppText variant="body" weight="bold" tone="ink">
              {'→'}
            </AppText>
          </AppBox>
        </AppBox>
      </AppCard>

      <AppCard
        onPress={() => setGroupPreviewOpen(true)}
        accessibilityLabel="跨手機多人匿名房"
        style={{
          backgroundColor: theme.slateSurface,
          borderColor: theme.slateBorder,
          borderWidth: 1.5,
        }}
      >
        <AppBox row align="center" justify="space-between" gap={spacing.sm}>
          <AppBox flex={1} gap={2}>
            <AppBox row align="center" gap={spacing.xs}>
              <AppText variant="title" weight="bold">
                跨手機多人匿名房
              </AppText>
              <AppBox
                bg="card"
                borderColor="slateBorder"
                borderWidth={1}
                radius={99}
                paddingH={8}
                paddingV={2}
              >
                <AppText variant="label" weight="bold" tone="muted">
                  M2 即將推出
                </AppText>
              </AppBox>
            </AppBox>
            <AppText variant="caption" tone="muted">
              建房分享 4 碼連結、全員地雷否決與匿名切蛋糕投票
            </AppText>
          </AppBox>
          <AppText variant="title" weight="bold" tone="muted">
            {'···'}
          </AppText>
        </AppBox>
      </AppCard>

      <LocationSearchModal
        visible={locationModalOpen}
        currentOrigin={savedOrigin}
        onClose={() => setLocationModalOpen(false)}
        onSelectOrigin={handleSelectOrigin}
      />

      <AppModal
        visible={groupPreviewOpen}
        title="跨手機多人匿名房 (M2 預告)"
        variant="dialog"
        onClose={() => setGroupPreviewOpen(false)}
        footer={
          <AppButton
            label="先用單人快速選餐體驗核心流程"
            variant="gold"
            fullWidth
            onPress={() => {
              setGroupPreviewOpen(false);
              handleStartSolo();
            }}
          />
        }
      >
        <AppText variant="body" style={{ marginBottom: spacing.sm }}>
          多人模式將於 Milestone 2（Ticket-005 / Ticket-006）串接 Firebase Firestore 即時房間：
        </AppText>
        <AppText variant="caption" tone="muted" style={{ marginBottom: spacing.xs }}>
          {'• 主揪產生 4 碼房號與免下載網頁訪客連結 (/room/XXXX)'}
        </AppText>
        <AppText variant="caption" tone="muted" style={{ marginBottom: spacing.xs }}>
          {'• 投票前先執行全員匿名地雷否決，零社交壓力'}
        </AppText>
        <AppText variant="caption" tone="muted">
          {'• 2 人自動切 5-3-1 快決、3 人以上採 5 顆星匿名盲投，平手轉命運輪盤'}
        </AppText>
      </AppModal>
    </AppScreen>
  );
}
