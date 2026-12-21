import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useEffect, useState } from 'react';
import { Image, type ImageSourcePropType } from 'react-native';
import {
  CandidateCountBar,
  DestinyWheel,
  formatCategoryLabel,
  formatCuisineLabel,
  formatRestaurantPriceTwd,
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
import type { RootStackParamList } from '../navigation/types';
import { spacing, useAppTheme } from '../theme';
import type { RestaurantCardDTO, TravelMode } from '../types/restaurant.dto';

export interface DecisionScreenProps {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Decision'>;
  route: RouteProp<RootStackParamList, 'Decision'>;
}

const DISH_NOODLE: ImageSourcePropType = require('../../assets/figma/dish-noodle.png');
const DISH_RICE: ImageSourcePropType = require('../../assets/figma/dish-rice.png');

function MatchCard({
  label,
  restaurant,
  travelMode,
  surface,
  illustration,
  onPick,
}: {
  label: string;
  restaurant: RestaurantCardDTO;
  travelMode: TravelMode;
  surface: 'peachAccent' | 'slateSurface';
  illustration: ImageSourcePropType;
  onPick: () => void;
}): React.ReactElement {
  const theme = useAppTheme();
  const travelText =
    travelMode === 'scooter'
      ? `騎車 ${restaurant.walkingTimeMinutes} 分鐘`
      : `步行 ${restaurant.walkingTimeMinutes} 分鐘`;
  const primaryCategory = restaurant.categories[0]
    ? formatCategoryLabel(restaurant.categories[0])
    : formatCuisineLabel(restaurant.cuisines[0] ?? 'other');

  return (
    <AppCard
      retro
      onPress={onPick}
      accessibilityLabel={`${label} ${restaurant.name}`}
      style={{ backgroundColor: theme[surface] }}
    >
      <AppBox row align="center" justify="space-between" gap={spacing.sm}>
        <AppBox flex={1}>
          <AppBox row align="center" gap={spacing.xs} style={{ marginBottom: spacing.xs }}>
            <AppBox
              bg="card"
              borderColor="ink"
              borderWidth={1.5}
              radius={99}
              paddingH={10}
              paddingV={2}
            >
              <AppText variant="label" weight="bold">
                {label}
              </AppText>
            </AppBox>
            <AppText variant="caption" weight="bold" tone="primary">
              {formatRestaurantPriceTwd(
                restaurant.priceMinTwd,
                restaurant.priceMaxTwd,
              )}
            </AppText>
          </AppBox>

          <AppText variant="h2" weight="bold" numberOfLines={2} style={{ marginBottom: spacing.xs }}>
            {restaurant.name}
          </AppText>
          <AppText variant="caption" weight="semibold">
            {`${travelText} · ${primaryCategory}`}
          </AppText>
        </AppBox>

        <Image
          source={illustration}
          accessibilityLabel={restaurant.name}
          style={{ width: 82, height: 82 }}
          resizeMode="contain"
        />
      </AppBox>

      <AppBox
        row
        align="center"
        justify="space-between"
        gap={spacing.xs}
        style={{
          marginTop: spacing.sm,
          paddingTop: spacing.sm,
          borderTopWidth: 1,
          borderTopColor: theme.ink,
          borderStyle: 'dashed',
        }}
      >
        <AppBox row wrap gap={spacing.xs} style={{ flex: 1 }}>
          {restaurant.tags.slice(0, 2).map((tag) => (
            <AppBox
              key={tag}
              bg="card"
              borderColor="border"
              borderWidth={1}
              radius={99}
              paddingH={8}
              paddingV={2}
            >
              <AppText variant="label" tone="muted" numberOfLines={1}>
                {tag}
              </AppText>
            </AppBox>
          ))}
        </AppBox>
        <AppBox
          bg="primaryGold"
          borderColor="ink"
          borderWidth={1.5}
          radius={99}
          paddingH={14}
          paddingV={6}
        >
          <AppText variant="caption" weight="bold" tone="ink">
            選這家 →
          </AppText>
        </AppBox>
      </AppBox>
    </AppCard>
  );
}

export function DecisionScreen({
  navigation,
  route,
}: DecisionScreenProps): React.ReactElement {
  const theme = useAppTheme();
  const {
    candidateCount,
    candidates,
    eligiblePool,
    criteria,
    tournament,
    setCandidateCount,
    refreshTopThree,
    startTournament,
    chooseTournamentSide,
    selectWheelWinner,
    selectDirectly,
  } = useDecisionSession();

  const [tab, setTab] = useState<'tournament' | 'wheel'>(
    route.params?.initialTab ?? 'tournament',
  );

  useEffect(() => {
    if (!tournament && candidates.length > 0) {
      startTournament();
    }
  }, [candidates.length, startTournament, tournament]);

  const totalMatches = Math.max(1, candidates.length - 1);
  const currentStep = tournament
    ? Math.min(totalMatches, tournament.completedMatches + 1)
    : 1;

  const handlePickSide = (id: string) => {
    if (!tournament?.currentMatch) {
      return;
    }
    const willFinish =
      tournament.pool.length <= 2 &&
      tournament.currentMatchIndex === 0 &&
      tournament.nextRoundWinners.length === 0;
    chooseTournamentSide(id);
    if (willFinish) {
      navigation.navigate('Result');
    }
  };

  useEffect(() => {
    if (tournament?.winner && tab === 'tournament') {
      navigation.navigate('Result');
    }
  }, [navigation, tab, tournament?.winner]);

  const handleWheelPicked = (chosen: RestaurantCardDTO, blameMessage: string) => {
    selectWheelWinner(chosen, blameMessage);
    navigation.navigate('Result');
  };

  return (
    <AppScreen
      title="What2Eat"
      subtitle={tab === 'tournament' ? '二選一淘汰賽' : '代罪羔羊命運輪盤'}
      onBack={() => navigation.goBack()}
      onClose={() => navigation.popToTop()}
    >
      <AppBox row gap={spacing.xs} style={{ marginBottom: spacing.md }}>
        <AppBox flex={1}>
          <AppChip
            label="二選一淘汰賽"
            selected={tab === 'tournament'}
            onPress={() => {
              setTab('tournament');
              startTournament();
            }}
            style={{ width: '100%' }}
          />
        </AppBox>
        <AppBox flex={1}>
          <AppChip
            label="代罪羔羊輪盤"
            selected={tab === 'wheel'}
            onPress={() => setTab('wheel')}
            style={{ width: '100%' }}
          />
        </AppBox>
      </AppBox>

      <AppBox style={{ marginBottom: spacing.md }}>
        <CandidateCountBar
          label="候選家數："
          value={candidateCount}
          poolSize={eligiblePool.length}
          onChange={setCandidateCount}
        />
      </AppBox>

      {candidates.length === 0 ? (
        <AppCard retro>
          <AppText variant="title" weight="bold" style={{ marginBottom: spacing.xs }}>
            目前沒有足夠的候選店家
          </AppText>
          <AppText variant="caption" tone="muted" style={{ marginBottom: spacing.md }}>
            請返回上一頁調整篩選條件後再開始對決。
          </AppText>
          <AppButton
            label="返回推薦與快篩"
            variant="gold"
            fullWidth
            onPress={() => navigation.goBack()}
          />
        </AppCard>
      ) : tab === 'tournament' ? (
        <AppBox gap={spacing.sm + 4}>
          <AppCard
            elevated={false}
            style={{ backgroundColor: theme.surfaceWarm, borderColor: theme.ink, borderWidth: 1.5 }}
          >
            <AppBox row align="center" justify="space-between" style={{ marginBottom: spacing.xs }}>
              <AppText variant="body" weight="bold">
                對決進度
              </AppText>
              <AppText variant="caption" tone="muted" weight="semibold">
                {`第 ${currentStep} / ${totalMatches} 輪・點選比較想吃的那一家`}
              </AppText>
            </AppBox>
            <AppBox row gap={6}>
              {Array.from({ length: totalMatches }).map((_, idx) => (
                <AppBox
                  key={idx}
                  flex={1}
                  radius={99}
                  bg={idx < currentStep ? 'primaryGold' : 'disabledBg'}
                  borderColor={idx < currentStep ? 'ink' : 'border'}
                  borderWidth={1}
                  style={{ height: 10 }}
                />
              ))}
            </AppBox>
          </AppCard>

          {tournament?.currentMatch ? (
            <AppBox gap={spacing.xs}>
              <MatchCard
                label="選手 A"
                restaurant={tournament.currentMatch.left}
                travelMode={criteria.travelMode ?? 'walk'}
                surface="peachAccent"
                illustration={DISH_NOODLE}
                onPick={() => handlePickSide(tournament.currentMatch!.left.id)}
              />

              <AppBox align="center" style={{ marginVertical: -spacing.xs }}>
                <AppBox
                  bg="ink"
                  borderColor="card"
                  borderWidth={2}
                  radius={99}
                  paddingH={14}
                  paddingV={6}
                >
                  <AppText variant="caption" weight="bold" tone="inverse">
                    VS
                  </AppText>
                </AppBox>
              </AppBox>

              <MatchCard
                label="選手 B"
                restaurant={tournament.currentMatch.right}
                travelMode={criteria.travelMode ?? 'walk'}
                surface="slateSurface"
                illustration={DISH_RICE}
                onPick={() => handlePickSide(tournament.currentMatch!.right.id)}
              />
            </AppBox>
          ) : (
            <AppCard retro>
              <AppText variant="title" weight="bold" style={{ marginBottom: spacing.xs }}>
                {candidates[0].name}
              </AppText>
              <AppText variant="caption" tone="muted" style={{ marginBottom: spacing.md }}>
                目前僅有 1 家符合條件，可直接鎖定作為今日開飯結果。
              </AppText>
              <AppButton
                label="就決定吃這家！"
                variant="gold"
                fullWidth
                onPress={() => {
                  selectDirectly(candidates[0]);
                  navigation.navigate('Result');
                }}
              />
            </AppCard>
          )}

          <AppButton
            label="懶得選？改用輪盤"
            variant="outline"
            fullWidth
            onPress={() => setTab('wheel')}
          />
        </AppBox>
      ) : (
        <AppBox gap={spacing.sm + 4}>
          <DestinyWheel
            candidates={candidates}
            onWheelPicked={handleWheelPicked}
          />
          {eligiblePool.length > candidates.length ? (
            <AppButton
              label={`換一組輪盤名單（附近最近共 ${eligiblePool.length} 家）`}
              variant="outline"
              fullWidth
              onPress={refreshTopThree}
            />
          ) : null}
        </AppBox>
      )}
    </AppScreen>
  );
}
