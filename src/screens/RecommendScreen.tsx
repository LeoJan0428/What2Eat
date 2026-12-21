import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useMemo, useState } from 'react';
import { ActivityIndicator } from 'react-native';
import {
  CandidateCountBar,
  countActiveDrawerFilters,
  FilterDrawerModal,
  LocationSearchModal,
  MEAL_SLOT_OPTIONS,
  RestaurantTopCard,
} from '../components/composite';
import {
  AppBox,
  AppButton,
  AppCard,
  AppChip,
  AppScreen,
  AppText,
} from '../components/primitives';
import { useDecisionSession } from '../context';
import { YUNTECH_CENTER } from '../engine/geo';
import type { RootStackParamList } from '../navigation/types';
import { spacing, useAppTheme } from '../theme';
import type {
  MealSlot,
  PriceRange,
  RestaurantCardDTO,
} from '../types/restaurant.dto';

export interface RecommendScreenProps {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Recommend'>;
}

export function RecommendScreen({
  navigation,
}: RecommendScreenProps): React.ReactElement {
  const theme = useAppTheme();
  const {
    status,
    errorMessage,
    dataSource,
    origin,
    criteria,
    candidateCount,
    candidates,
    eligiblePool,
    topThree,
    relaxedNotes,
    selectOriginAndLoad,
    updateCriteria,
    setCandidateCount,
    resetFilters,
    refreshTopThree,
    startTournament,
    selectDirectly,
  } = useDecisionSession();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [locationOpen, setLocationOpen] = useState(false);

  const activeFilterCount = useMemo(
    () => countActiveDrawerFilters(criteria),
    [criteria],
  );
  const isBudget0To200 = Boolean(criteria.priceRanges?.includes('$'));
  const isOpenNow = criteria.openAtMinute !== undefined;
  const travelLabel = criteria.travelMode === 'scooter' ? '騎車' : '步行';
  const sourceLabel =
    dataSource === 'osm' ? 'OSM 即時地圖' : '雲科精裝示範庫';

  const handleToggleMealSlot = (slot: MealSlot) => {
    updateCriteria({
      mealSlot: criteria.mealSlot === slot ? undefined : slot,
    });
  };

  const handleToggleBudget0To200 = () => {
    const current = criteria.priceRanges ?? [];
    const next: PriceRange[] = current.includes('$')
      ? current.filter((tier) => tier !== '$')
      : [...current, '$'];
    updateCriteria({
      maxPriceTwd: undefined,
      priceRanges: next,
    });
  };

  const handleToggleOpenNow = () => {
    if (isOpenNow) {
      updateCriteria({ openAtMinute: undefined, dayOfWeek: undefined });
      return;
    }
    const now = new Date();
    updateCriteria({
      dayOfWeek: now.getDay(),
      openAtMinute: now.getHours() * 60 + now.getMinutes(),
    });
  };

  const handleToggleAvoidPeak = () => {
    updateCriteria({ avoidPeakCrowd: !criteria.avoidPeakCrowd });
  };

  const handleDirectSelect = (restaurant: RestaurantCardDTO) => {
    selectDirectly(restaurant);
    navigation.navigate('Result');
  };

  const handleGoDecision = () => {
    startTournament();
    navigation.navigate('Decision', { initialTab: 'tournament' });
  };

  const footer =
    status === 'ready' && candidates.length > 0 ? (
      <AppButton
        label={`還是選不出來？進入二選一／輪盤（${candidates.length} 家）→`}
        variant="gold"
        size="lg"
        fullWidth
        onPress={handleGoDecision}
      />
    ) : undefined;

  return (
    <AppScreen
      title="推薦與快篩"
      subtitle={origin.label}
      onBack={() => navigation.navigate('Home')}
      footer={footer}
    >
      <AppBox
        row
        align="center"
        justify="space-between"
        gap={spacing.sm}
        style={{ marginBottom: spacing.sm }}
      >
        <AppChip
          label={`起點：${origin.label}`}
          tone="slate"
          onPress={() => setLocationOpen(true)}
          style={{ flexShrink: 1 }}
        />
        <AppText variant="label" tone="muted" numberOfLines={1}>
          {`${travelLabel}・${sourceLabel}`}
        </AppText>
      </AppBox>

      <AppCard
        retro
        style={{
          backgroundColor: theme.peachAccent,
          marginBottom: spacing.md,
        }}
      >
        <AppBox row align="center" justify="space-between" gap={spacing.sm}>
          <AppBox flex={1}>
            <AppText variant="h2" weight="bold">
              {`附近吃什麼？先從這 ${topThree.length} 家下手。`}
            </AppText>
            {status === 'ready' && eligiblePool.length > 0 ? (
              <AppText variant="label" tone="muted" style={{ marginTop: 2 }}>
                {`依距離精選附近最近 ${eligiblePool.length} 家・可不限次數換批`}
              </AppText>
            ) : null}
          </AppBox>
          <AppBox
            bg="card"
            borderColor="ink"
            borderWidth={1.5}
            radius={14}
            align="center"
            justify="center"
            paddingH={10}
            paddingV={6}
          >
            <AppText variant="title" weight="bold" tone="primary">
              {String(topThree.length).padStart(2, '0')}
            </AppText>
            <AppText variant="label" weight="bold">
              間推薦
            </AppText>
          </AppBox>
        </AppBox>
      </AppCard>

      <AppBox style={{ marginBottom: spacing.sm }}>
        <AppBox
          row
          align="center"
          justify="space-between"
          style={{ marginBottom: spacing.xs }}
        >
          <AppText variant="label" weight="bold">
            餐期
          </AppText>
          <AppText variant="label" tone="muted">
            點選切換，再點取消
          </AppText>
        </AppBox>
        <AppBox row wrap gap={spacing.xs}>
          {MEAL_SLOT_OPTIONS.map((item) => (
            <AppChip
              key={item.value}
              label={item.label}
              tone="slate"
              selected={criteria.mealSlot === item.value}
              onPress={() => handleToggleMealSlot(item.value)}
            />
          ))}
        </AppBox>
      </AppBox>

      <AppBox row wrap gap={spacing.xs} style={{ marginBottom: spacing.sm }}>
        <AppChip
          label="營業中"
          selected={isOpenNow}
          onPress={handleToggleOpenNow}
        />
        <AppChip
          label="0-200$"
          selected={isBudget0To200}
          onPress={handleToggleBudget0To200}
        />
        <AppChip
          label="避開尖峰"
          selected={criteria.avoidPeakCrowd}
          onPress={handleToggleAvoidPeak}
        />
        <AppChip
          label={activeFilterCount > 0 ? `更多條件 (${activeFilterCount})` : '更多條件'}
          tone="slate"
          selected={activeFilterCount > 0}
          onPress={() => setDrawerOpen(true)}
        />
      </AppBox>

      <AppBox style={{ marginBottom: spacing.sm }}>
        <CandidateCountBar
          label="顯示家數："
          value={candidateCount}
          poolSize={eligiblePool.length}
          onChange={setCandidateCount}
        />
      </AppBox>

      {status === 'ready' && relaxedNotes.length > 0 ? (
        <AppBox
          bg="primaryLight"
          borderColor="warning"
          borderWidth={1.5}
          radius={12}
          padding={spacing.sm}
          style={{ marginBottom: spacing.md }}
        >
          <AppText variant="caption" weight="semibold">
            {`資訊：${relaxedNotes.join(' ')}`}
          </AppText>
        </AppBox>
      ) : null}

      {status === 'loading' || status === 'idle' ? (
        <AppCard style={{ alignItems: 'center', paddingVertical: spacing.xl }}>
          <ActivityIndicator size="large" color={theme.primary} />
          <AppText variant="title" weight="bold" style={{ marginTop: spacing.md }}>
            正在搜尋附近餐廳...
          </AppText>
          <AppText variant="caption" tone="muted" align="center" style={{ marginTop: spacing.xs }}>
            依目前起點抓取周邊店家並套用飲食與防膩排序
          </AppText>
        </AppCard>
      ) : null}

      {status === 'error' ? (
        <AppCard retro style={{ borderColor: theme.danger }}>
          <AppText variant="title" weight="bold" tone="danger" style={{ marginBottom: spacing.xs }}>
            暫時無法取得此區餐廳資料
          </AppText>
          <AppText variant="caption" tone="muted" style={{ marginBottom: spacing.md }}>
            {errorMessage ?? '外部開放地圖服務目前忙碌，請重試或切換至雲科精裝示範庫。'}
          </AppText>
          <AppBox row gap={spacing.xs}>
            <AppBox flex={1}>
              <AppButton
                label="重試查詢"
                variant="gold"
                onPress={() => void selectOriginAndLoad(origin)}
              />
            </AppBox>
            <AppBox flex={1}>
              <AppButton
                label="回雲科示範區"
                variant="outline"
                onPress={() => void selectOriginAndLoad(YUNTECH_CENTER)}
              />
            </AppBox>
          </AppBox>
        </AppCard>
      ) : null}

      {status === 'empty' ? (
        <AppCard retro style={{ borderColor: theme.warning }}>
          <AppText variant="title" weight="bold" style={{ marginBottom: spacing.xs }}>
            查無符合硬條件的餐廳
          </AppText>
          <AppText variant="caption" tone="muted" style={{ marginBottom: spacing.md }}>
            目前的飲食禁忌、排除分類或預算過於嚴格，請重設條件或擴大移動範圍。
          </AppText>
          <AppButton
            label="一鍵重設並放寬條件"
            variant="gold"
            fullWidth
            onPress={resetFilters}
          />
        </AppCard>
      ) : null}

      {status === 'ready' ? (
        <AppBox gap={spacing.sm + 4}>
          {topThree.map((restaurant, idx) => (
            <RestaurantTopCard
              key={restaurant.id}
              restaurant={restaurant}
              rank={idx + 1}
              travelMode={criteria.travelMode ?? 'walk'}
              isRecent={criteria.recentRestaurantIds.includes(restaurant.id)}
              areaHint={origin.label}
              onSelect={handleDirectSelect}
            />
          ))}

          {eligiblePool.length > topThree.length ? (
            <AppButton
              label={`換一批（目前距離最近共 ${eligiblePool.length} 家）`}
              variant="outline"
              fullWidth
              onPress={refreshTopThree}
            />
          ) : null}
        </AppBox>
      ) : null}

      <FilterDrawerModal
        visible={drawerOpen}
        criteria={criteria}
        onClose={() => setDrawerOpen(false)}
        onApply={updateCriteria}
      />

      <LocationSearchModal
        visible={locationOpen}
        currentOrigin={origin}
        onClose={() => setLocationOpen(false)}
        onSelectOrigin={(point) => void selectOriginAndLoad(point)}
      />
    </AppScreen>
  );
}
