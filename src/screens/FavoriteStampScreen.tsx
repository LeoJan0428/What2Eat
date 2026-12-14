import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useMemo, useState } from 'react';
import { Image } from 'react-native';
import {
  AppBox,
  AppButton,
  AppCard,
  AppChip,
  AppScreen,
  AppText,
} from '../components/primitives';
import type { RootStackParamList } from '../navigation/types';
import {
  isStampUnlocked,
  STAMP_MILESTONE_TARGET,
  useUserPrefsStore,
} from '../store';
import { spacing, useAppTheme } from '../theme';

export interface FavoriteStampScreenProps {
  navigation: NativeStackNavigationProp<RootStackParamList, 'FavoriteStamp'>;
  route: RouteProp<RootStackParamList, 'FavoriteStamp'>;
}

export function FavoriteStampScreen({
  navigation,
  route,
}: FavoriteStampScreenProps): React.ReactElement {
  const theme = useAppTheme();
  const favoriteStamps = useUserPrefsStore((s) => s.favoriteStamps);
  const blockedRestaurants = useUserPrefsStore((s) => s.blockedRestaurants);
  const toggleFavorite = useUserPrefsStore((s) => s.toggleFavorite);
  const unblockRestaurant = useUserPrefsStore((s) => s.unblockRestaurant);

  const allRecords = useMemo(
    () =>
      Object.values(favoriteStamps).sort(
        (a, b) => b.lastSelectedAt - a.lastSelectedAt,
      ),
    [favoriteStamps],
  );

  const [focusedId, setFocusedId] = useState<string | undefined>(
    route.params?.restaurantId,
  );

  const activeRecord =
    (focusedId ? favoriteStamps[focusedId] : undefined) ?? allRecords[0] ?? null;

  const selectedCount = activeRecord?.selectedCount ?? 0;
  const starCount = Math.min(STAMP_MILESTONE_TARGET, selectedCount);
  const remaining = Math.max(0, STAMP_MILESTONE_TARGET - starCount);
  const unlocked = isStampUnlocked(selectedCount);

  return (
    <AppScreen
      title="回訪收藏"
      subtitle="What2Eat"
      onBack={() => navigation.goBack()}
      contentContainerStyle={{ paddingBottom: spacing.xl }}
      footer={
        <AppButton
          label={route.params?.restaurantId ? '← 返回開獎結果' : '← 返回'}
          variant="gold"
          size="lg"
          fullWidth
          onPress={() => navigation.goBack()}
        />
      }
    >
      {activeRecord ? (
        <AppBox gap={spacing.md}>
          <AppCard
            retro
            style={{
              backgroundColor: theme.peachAccent,
            }}
          >
            <AppBox row align="center" justify="space-between" style={{ marginBottom: spacing.sm }}>
              <AppBox
                bg="card"
                borderColor="ink"
                borderWidth={1.5}
                radius={99}
                paddingH={10}
                paddingV={4}
              >
                <AppText variant="label" weight="bold">
                  餐廳收藏
                </AppText>
              </AppBox>
              <AppChip
                label={activeRecord.favorited ? '★ 已收藏' : '☆ 加入收藏'}
                selected={activeRecord.favorited}
                onPress={() => toggleFavorite(activeRecord.restaurant)}
              />
            </AppBox>

            <AppBox row align="center" justify="space-between" gap={spacing.sm}>
              <AppBox flex={1}>
                <AppText variant="h1" weight="bold">
                  這家常被選！
                </AppText>
                <AppText variant="body" weight="semibold">
                  每次選中，都是一顆星。
                </AppText>
              </AppBox>
              <Image
                source={require('../../assets/figma/retro-star.png')}
                accessibilityLabel="復古大星星貼紙"
                style={{ width: 82, height: 82 }}
                resizeMode="contain"
              />
            </AppBox>

            <AppBox
              bg="card"
              borderColor="ink"
              borderWidth={1.5}
              radius={14}
              padding={spacing.sm + 4}
              style={{ marginTop: spacing.sm }}
            >
              <AppText variant="title" weight="bold" numberOfLines={2}>
                {activeRecord.restaurant.name}
              </AppText>
            </AppBox>
          </AppCard>

          <AppBox row gap={spacing.sm}>
            <AppBox flex={1}>
              <AppCard retro style={{ alignItems: 'center' }}>
                <AppText variant="label" tone="muted">
                  選中次數
                </AppText>
                <AppText variant="h1" weight="bold">
                  {`${selectedCount} 次`}
                </AppText>
              </AppCard>
            </AppBox>
            <AppBox flex={1}>
              <AppCard retro style={{ alignItems: 'center' }}>
                <AppText variant="label" tone="muted">
                  累積星星
                </AppText>
                <AppText variant="h1" weight="bold" tone="primary">
                  {`${starCount} 顆`}
                </AppText>
              </AppCard>
            </AppBox>
          </AppBox>

          <AppCard
            retro
            style={{
              backgroundColor: theme.surfaceWarm,
            }}
          >
            <AppBox row align="center" justify="space-between" style={{ marginBottom: spacing.xs }}>
              <AppText variant="title" weight="bold">
                回訪集星卡
              </AppText>
              <AppBox
                bg="primaryGold"
                borderColor="ink"
                borderWidth={1.5}
                radius={99}
                paddingH={10}
                paddingV={2}
              >
                <AppText variant="caption" weight="bold" tone="ink">
                  {`${starCount} / ${STAMP_MILESTONE_TARGET}`}
                </AppText>
              </AppBox>
            </AppBox>

            <AppText variant="caption" tone="muted" style={{ marginBottom: spacing.md }}>
              集滿 5 顆星，取得「口袋常客」徽章
            </AppText>

            <AppBox row justify="space-between" gap={spacing.xs} style={{ marginBottom: spacing.md }}>
              {Array.from({ length: STAMP_MILESTONE_TARGET }).map((_, idx) => {
                const filled = idx < starCount;
                return (
                  <AppBox
                    key={idx}
                    flex={1}
                    align="center"
                    justify="center"
                    bg={filled ? 'primaryGold' : 'disabledBg'}
                    borderColor={filled ? 'ink' : 'border'}
                    borderWidth={1.5}
                    radius={14}
                    paddingV={12}
                  >
                    <AppText variant="title" weight="bold" tone={filled ? 'ink' : 'muted'}>
                      {filled ? '★' : '☆'}
                    </AppText>
                  </AppBox>
                );
              })}
            </AppBox>

            <AppText variant="body" weight="bold" align="center">
              {unlocked
                ? '已解鎖「口袋常客」徽章！'
                : `再選中 ${remaining} 次，就能解鎖「口袋常客」。`}
            </AppText>
          </AppCard>

          <AppCard elevated={false} style={{ backgroundColor: theme.slateSurface }}>
            <AppText variant="caption" weight="bold">
              選中 1 次 = 集 1 顆星
            </AppText>
            <AppText variant="label" tone="muted">
              只計最終選定的餐廳，不代表實際到店。
            </AppText>
          </AppCard>
        </AppBox>
      ) : (
        <AppCard retro>
          <AppText variant="title" weight="bold" style={{ marginBottom: spacing.xs }}>
            目前尚未累積任何集星紀錄
          </AppText>
          <AppText variant="caption" tone="muted">
            完成一次選餐並開獎後，系統就會為你記錄選中次數與回訪星星。
          </AppText>
        </AppCard>
      )}

      {allRecords.length > 1 ? (
        <AppBox style={{ marginTop: spacing.lg }}>
          <AppText variant="title" weight="bold" style={{ marginBottom: spacing.xs }}>
            所有記錄店家 ({allRecords.length})
          </AppText>
          <AppBox row wrap gap={spacing.xs}>
            {allRecords.map((item) => (
              <AppChip
                key={item.restaurant.id}
                label={`${item.restaurant.name} (${item.selectedCount}★)`}
                selected={activeRecord?.restaurant.id === item.restaurant.id}
                onPress={() => setFocusedId(item.restaurant.id)}
              />
            ))}
          </AppBox>
        </AppBox>
      ) : null}

      {blockedRestaurants.length > 0 ? (
        <AppBox style={{ marginTop: spacing.lg }}>
          <AppText variant="title" weight="bold" style={{ marginBottom: spacing.xs }}>
            已永久封印名單 ({blockedRestaurants.length})
          </AppText>
          <AppBox gap={spacing.xs}>
            {blockedRestaurants.map((item) => (
              <AppCard key={item.id} elevated={false} style={{ padding: spacing.sm + 4 }}>
                <AppBox row align="center" justify="space-between" gap={spacing.sm}>
                  <AppText variant="body" weight="semibold" numberOfLines={1} style={{ flex: 1 }}>
                    {item.name}
                  </AppText>
                  <AppButton
                    label="解除封印"
                    variant="outline"
                    onPress={() => unblockRestaurant(item.id)}
                  />
                </AppBox>
              </AppCard>
            ))}
          </AppBox>
        </AppBox>
      ) : null}
    </AppScreen>
  );
}
