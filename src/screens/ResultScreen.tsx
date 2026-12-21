import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import * as Clipboard from 'expo-clipboard';
import React, { useEffect, useRef, useState } from 'react';
import { Image, Share } from 'react-native';
import { buildGoogleMapsUrl } from '../api/osmProvider';
import {
  formatCategoryLabel,
  formatCuisineLabel,
  formatRestaurantPriceTwd,
} from '../components/composite';
import {
  AppBox,
  AppButton,
  AppCard,
  AppModal,
  AppScreen,
  AppText,
} from '../components/primitives';
import { useDecisionSession } from '../context';
import { haversineDistanceMeters } from '../engine/geo';
import type { RootStackParamList } from '../navigation/types';
import { useUserPrefsStore } from '../store';
import { spacing, useAppTheme } from '../theme';
import { openExternalUrl } from '../utils/openExternalUrl';

export interface ResultScreenProps {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Result'>;
}

export function ResultScreen({
  navigation,
}: ResultScreenProps): React.ReactElement {
  const theme = useAppTheme();
  const {
    selectedResult,
    origin,
    criteria,
    eligiblePool,
    regretUsed,
    activeDecisionToken,
    triggerRegretReroll,
  } = useDecisionSession();

  const recordSelection = useUserPrefsStore((s) => s.recordSelection);
  const revertSelection = useUserPrefsStore((s) => s.revertSelection);
  const blockRestaurant = useUserPrefsStore((s) => s.blockRestaurant);

  const recordedTokenRef = useRef<number>(-1);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [sealModalOpen, setSealModalOpen] = useState(false);

  const chosen = selectedResult?.chosen ?? null;

  useEffect(() => {
    setFeedbackMessage(null);
    if (chosen && activeDecisionToken !== recordedTokenRef.current) {
      recordedTokenRef.current = activeDecisionToken;
      recordSelection(chosen);
    }
  }, [activeDecisionToken, chosen, recordSelection]);

  if (!chosen || !selectedResult) {
    return (
      <AppScreen title="開獎結果" onClose={() => navigation.popToTop()}>
        <AppCard retro>
          <AppText variant="title" weight="bold" style={{ marginBottom: spacing.xs }}>
            尚未鎖定開獎結果
          </AppText>
          <AppButton
            label="回到推薦頁重新挑選"
            variant="gold"
            fullWidth
            onPress={() => navigation.navigate('Recommend')}
          />
        </AppCard>
      </AppScreen>
    );
  }

  const distanceMeters = Math.round(
    haversineDistanceMeters(origin, {
      latitude: chosen.latitude,
      longitude: chosen.longitude,
    }),
  );
  const travelText =
    criteria.travelMode === 'scooter'
      ? `騎車 ${chosen.walkingTimeMinutes} 分鐘`
      : `步行 ${chosen.walkingTimeMinutes} 分鐘`;
  const primaryCategory = chosen.categories[0]
    ? formatCategoryLabel(chosen.categories[0])
    : formatCuisineLabel(chosen.cuisines[0] ?? 'other');

  const canRegret = eligiblePool.length > 1;

  const handleOpenMaps = () => {
    openExternalUrl(buildGoogleMapsUrl(chosen, origin.label));
  };

  const handleShare = async () => {
    const priceText = formatRestaurantPriceTwd(
      chosen.priceMinTwd,
      chosen.priceMaxTwd,
    );
    const shareText = `What2Eat 幫我拍板了！今天吃【${chosen.name}】（${travelText}，${priceText}）\n${buildGoogleMapsUrl(chosen, origin.label)}`;
    try {
      await Share.share({ message: shareText });
    } catch {
      await Clipboard.setStringAsync(shareText);
      setFeedbackMessage('已複製完整推薦內容到剪貼簿');
    }
  };

  const handleCopyName = async () => {
    await Clipboard.setStringAsync(chosen.name);
    setFeedbackMessage(`已複製「${chosen.name}」`);
  };

  const handleDeliverySearch = () => {
    const url = `https://www.google.com/search?q=${encodeURIComponent(
      `${chosen.name} 外送 外帶`,
    )}`;
    openExternalUrl(url);
  };

  const handleRegretReroll = () => {
    if (!canRegret) {
      return;
    }
    revertSelection(chosen.id);
    setFeedbackMessage(null);
    triggerRegretReroll();
  };

  const handleConfirmSeal = () => {
    revertSelection(chosen.id);
    blockRestaurant(chosen);
    setSealModalOpen(false);
    navigation.reset({
      index: 1,
      routes: [{ name: 'Home' }, { name: 'Recommend' }],
    });
  };

  return (
    <AppScreen
      title="開獎結果"
      subtitle="What2Eat"
      onClose={() => navigation.popToTop()}
    >
      <AppCard
        retro
        style={{
          backgroundColor: theme.peachAccent,
          marginBottom: spacing.md,
        }}
      >
        <AppBox row align="center" justify="space-between" gap={spacing.sm}>
          <AppBox flex={1}>
            <AppBox
              bg={regretUsed ? 'slateSurface' : 'primaryGold'}
              borderColor="ink"
              borderWidth={1.5}
              radius={99}
              paddingH={12}
              paddingV={4}
              style={{ alignSelf: 'flex-start', marginBottom: spacing.sm }}
            >
              <AppText variant="label" weight="bold" tone="ink">
                {regretUsed ? '重抽結果' : '今日中選'}
              </AppText>
            </AppBox>

            <AppText variant="h1" weight="bold">
              開飯啦！
            </AppText>
            <AppText variant="body" weight="semibold">
              今天就吃這一家。
            </AppText>
          </AppBox>

          <Image
            source={
              regretUsed
                ? require('../../assets/figma/dish-rice.png')
                : require('../../assets/figma/dish-noodle.png')
            }
            accessibilityLabel="開獎餐點插畫"
            style={{ width: 96, height: 96 }}
            resizeMode="contain"
          />
        </AppBox>

        <AppCard
          elevated={false}
          style={{
            backgroundColor: theme.card,
            borderColor: theme.ink,
            borderWidth: 1.5,
            marginTop: spacing.sm,
            marginBottom: spacing.sm + 4,
          }}
        >
          <AppText variant="h2" weight="bold" numberOfLines={2} style={{ marginBottom: spacing.xs }}>
            {chosen.name}
          </AppText>
          <AppText variant="caption" weight="semibold" style={{ marginBottom: spacing.xs }}>
            {`${travelText} · 約 ${distanceMeters} 公尺 · ${formatRestaurantPriceTwd(chosen.priceMinTwd, chosen.priceMaxTwd)} · ${primaryCategory}`}
          </AppText>
          <AppBox row wrap gap={spacing.xs}>
            {chosen.tags.slice(0, 3).map((tag) => (
              <AppBox
                key={tag}
                bg="surfaceWarm"
                borderColor="border"
                borderWidth={1}
                radius={99}
                paddingH={8}
                paddingV={2}
              >
                <AppText variant="label" tone="muted">
                  {tag}
                </AppText>
              </AppBox>
            ))}
          </AppBox>
        </AppCard>

        <AppBox
          bg="surfaceWarm"
          borderColor="ink"
          borderWidth={1.5}
          radius={12}
          padding={spacing.sm}
          style={{ borderStyle: 'dashed' }}
        >
          <AppText variant="caption" weight="bold" align="center">
            {`✦ ${selectedResult.blameMessage || '你負責吃，演算法扛責。'}`}
          </AppText>
        </AppBox>
      </AppCard>

      {feedbackMessage ? (
        <AppBox
          bg="slateSurface"
          borderColor="slateBorder"
          borderWidth={1}
          radius={10}
          padding={spacing.sm}
          style={{ marginBottom: spacing.sm }}
        >
          <AppText variant="caption" weight="bold" align="center">
            {feedbackMessage}
          </AppText>
        </AppBox>
      ) : null}

      <AppButton
        label="Google Maps 導航與評論 ↗"
        variant="gold"
        size="lg"
        fullWidth
        onPress={handleOpenMaps}
        style={{ marginBottom: spacing.sm }}
      />

      <AppBox row gap={spacing.xs} style={{ marginBottom: spacing.lg }}>
        <AppBox flex={1}>
          <AppButton label="分享結果" variant="outline" onPress={() => void handleShare()} />
        </AppBox>
        <AppBox flex={1}>
          <AppButton label="複製店名" variant="outline" onPress={() => void handleCopyName()} />
        </AppBox>
        <AppBox flex={1}>
          <AppButton label="外送搜尋" variant="outline" onPress={handleDeliverySearch} />
        </AppBox>
      </AppBox>

      <AppBox
        style={{
          borderTopWidth: 1,
          borderTopColor: theme.border,
          paddingTop: spacing.md,
        }}
      >
        <AppBox row align="center" justify="space-between" style={{ marginBottom: spacing.sm }}>
          <AppText variant="title" weight="bold">
            後續・留存與反悔
          </AppText>
          <AppText variant="caption" tone="muted">
            {`不滿意可重抽（附近 ${eligiblePool.length} 家輪替）`}
          </AppText>
        </AppBox>

        <AppButton
          label={
            eligiblePool.length <= 1
              ? '無其他候選可重抽'
              : '換一家（重抽）'
          }
          variant="outline"
          disabled={!canRegret}
          fullWidth
          onPress={handleRegretReroll}
          style={[
            { marginBottom: spacing.sm },
            !canRegret
              ? {
                  backgroundColor: theme.disabledBg,
                  borderColor: theme.border,
                }
              : null,
          ]}
        />

        <AppBox row gap={spacing.xs}>
          <AppBox flex={1}>
            <AppButton
              label="★ 回訪收藏"
              variant="secondary"
              fullWidth
              onPress={() =>
                navigation.navigate('FavoriteStamp', { restaurantId: chosen.id })
              }
            />
          </AppBox>
          <AppBox flex={1}>
            <AppButton
              label="⊘ 永久封印"
              variant="outline"
              fullWidth
              onPress={() => setSealModalOpen(true)}
            />
          </AppBox>
        </AppBox>
      </AppBox>

      <AppModal
        visible={sealModalOpen}
        title="確認永久封印？"
        variant="dialog"
        onClose={() => setSealModalOpen(false)}
        footer={
          <AppBox row gap={spacing.xs}>
            <AppBox flex={1}>
              <AppButton
                label="先不要"
                variant="outline"
                fullWidth
                onPress={() => setSealModalOpen(false)}
              />
            </AppBox>
            <AppBox flex={1}>
              <AppButton
                label="確認封印"
                variant="danger"
                fullWidth
                onPress={handleConfirmSeal}
              />
            </AppBox>
          </AppBox>
        }
      >
        <AppText variant="body" style={{ marginBottom: spacing.xs }}>
          {`確定要永久封印「${chosen.name}」嗎？`}
        </AppText>
        <AppText variant="caption" tone="muted">
          封印後這家店將不會再出現在推薦清單或輪盤中，未來可在「回訪收藏」頁面隨時解除封印。
        </AppText>
      </AppModal>
    </AppScreen>
  );
}
