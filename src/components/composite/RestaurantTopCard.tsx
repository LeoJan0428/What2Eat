import React from 'react';
import { Linking } from 'react-native';
import { buildGoogleMapsUrl } from '../../api/osmProvider';
import { spacing } from '../../theme';
import type { RestaurantCardDTO, TravelMode } from '../../types/restaurant.dto';
import { AppBox, AppCard, AppText } from '../primitives';
import { formatCategoryLabel, formatCuisineLabel } from './filterOptions';

export interface RestaurantTopCardProps {
  restaurant: RestaurantCardDTO;
  rank: number;
  travelMode: TravelMode;
  isRecent: boolean;
  onSelect: (restaurant: RestaurantCardDTO) => void;
}

export function RestaurantTopCard({
  restaurant,
  rank,
  travelMode,
  isRecent,
  onSelect,
}: RestaurantTopCardProps): React.ReactElement {
  const travelLabel =
    travelMode === 'scooter'
      ? `騎車 ${restaurant.walkingTimeMinutes} 分鐘`
      : `步行 ${restaurant.walkingTimeMinutes} 分鐘`;

  const primaryType =
    restaurant.categories[0]
      ? formatCategoryLabel(restaurant.categories[0])
      : restaurant.cuisines[0]
        ? formatCuisineLabel(restaurant.cuisines[0])
        : '精選餐廳';

  const handleOpenGoogleMaps = () => {
    void Linking.openURL(buildGoogleMapsUrl(restaurant));
  };

  return (
    <AppCard
      onPress={() => onSelect(restaurant)}
      accessibilityLabel={`選擇 ${restaurant.name}`}
      style={{ borderWidth: 1.5 }}
    >
      <AppBox row gap={spacing.sm + 4} align="flex-start">
        <AppBox
          bg="primaryLight"
          borderColor="border"
          borderWidth={1.5}
          radius={14}
          align="center"
          justify="center"
          style={{ width: 64, height: 64 }}
        >
          <AppText variant="label" weight="bold" tone="muted">
            {`0${rank}`}
          </AppText>
          <AppText variant="label" weight="bold" numberOfLines={1}>
            {primaryType}
          </AppText>
        </AppBox>

        <AppBox flex={1} gap={spacing.xs}>
          <AppBox row align="flex-start" justify="space-between" gap={spacing.xs}>
            <AppText
              variant="title"
              weight="bold"
              numberOfLines={2}
              style={{ flex: 1, flexShrink: 1 }}
            >
              {restaurant.name}
            </AppText>
            {isRecent ? (
              <AppBox
                bg="slateSurface"
                borderColor="slateBorder"
                borderWidth={1}
                radius={99}
                paddingH={8}
                paddingV={2}
              >
                <AppText variant="label" weight="bold">
                  近期吃過
                </AppText>
              </AppBox>
            ) : null}
          </AppBox>

          <AppBox row wrap align="center" gap={spacing.sm}>
            <AppText variant="caption" weight="semibold">
              {travelLabel}
            </AppText>
            <AppText variant="caption" tone="muted">
              {'·'}
            </AppText>
            <AppText variant="caption" weight="bold" tone="primary">
              {restaurant.priceRange}
            </AppText>
            {restaurant.rating !== null ? (
              <>
                <AppText variant="caption" tone="muted">
                  {'·'}
                </AppText>
                <AppText variant="caption" weight="semibold">
                  {`★ ${restaurant.rating.toFixed(1)}`}
                </AppText>
              </>
            ) : null}
          </AppBox>

          <AppBox row wrap align="center" justify="space-between" gap={spacing.xs}>
            <AppBox row wrap gap={spacing.xs} style={{ flex: 1 }}>
              {restaurant.tags.slice(0, 2).map((tag) => (
                <AppBox
                  key={tag}
                  bg="surfaceWarm"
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
              onPress={handleOpenGoogleMaps}
              accessibilityLabel={`查看 ${restaurant.name} Google 評論`}
              paddingH={6}
              paddingV={4}
            >
              <AppText variant="label" weight="bold" tone="primary">
                查看 Google 評論 ↗
              </AppText>
            </AppBox>
          </AppBox>
        </AppBox>
      </AppBox>
    </AppCard>
  );
}
