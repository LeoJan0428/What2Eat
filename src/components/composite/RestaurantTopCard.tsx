import React from 'react';
import { buildGoogleMapsUrl } from '../../api/osmProvider';
import { spacing, useAppTheme } from '../../theme';
import type { RestaurantCardDTO, TravelMode } from '../../types/restaurant.dto';
import { openExternalUrl } from '../../utils/openExternalUrl';
import { AppBox, AppCard, AppText } from '../primitives';
import {
  formatCategoryLabel,
  formatCuisineLabel,
  formatRestaurantPriceTwd,
} from './filterOptions';

export interface RestaurantTopCardProps {
  restaurant: RestaurantCardDTO;
  rank: number;
  travelMode: TravelMode;
  isRecent: boolean;
  areaHint?: string;
  onSelect: (restaurant: RestaurantCardDTO) => void;
}

export function RestaurantTopCard({
  restaurant,
  rank,
  travelMode,
  isRecent,
  areaHint,
  onSelect,
}: RestaurantTopCardProps): React.ReactElement {
  const theme = useAppTheme();

  const travelLabel =
    travelMode === 'scooter'
      ? `騎車 ${restaurant.walkingTimeMinutes} 分鐘`
      : `步行 ${restaurant.walkingTimeMinutes} 分鐘`;

  const primaryType = restaurant.categories[0]
    ? formatCategoryLabel(restaurant.categories[0])
    : restaurant.cuisines[0]
      ? formatCuisineLabel(restaurant.cuisines[0])
      : '精選餐廳';

  const handleOpenGoogleMaps = () => {
    openExternalUrl(buildGoogleMapsUrl(restaurant, areaHint));
  };

  return (
    <AppCard retro>
      <AppBox
        row
        gap={spacing.sm + 4}
        align="flex-start"
        onPress={() => onSelect(restaurant)}
        accessibilityLabel={`選擇 ${restaurant.name}`}
      >
        <AppBox
          bg="primaryLight"
          borderColor="ink"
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
              {formatRestaurantPriceTwd(
                restaurant.priceMinTwd,
                restaurant.priceMaxTwd,
              )}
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

          <AppBox row wrap gap={spacing.xs}>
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
        </AppBox>
      </AppBox>

      <AppBox
        row
        align="center"
        justify="space-between"
        gap={spacing.xs}
        style={{
          marginTop: spacing.sm,
          paddingTop: spacing.xs + 2,
          borderTopWidth: 1,
          borderTopColor: theme.border,
        }}
      >
        <AppBox
          onPress={handleOpenGoogleMaps}
          accessibilityLabel={`查看 ${restaurant.name} Google 評論`}
          paddingH={8}
          paddingV={6}
          radius={99}
          bg="slateSurface"
          borderColor="slateBorder"
          borderWidth={1}
        >
          <AppText variant="label" weight="bold">
            查看 Google 評論 ↗
          </AppText>
        </AppBox>

        <AppBox
          onPress={() => onSelect(restaurant)}
          accessibilityLabel={`直接選定 ${restaurant.name}`}
          paddingH={12}
          paddingV={6}
          radius={99}
          bg="primaryGold"
          borderColor="ink"
          borderWidth={1.5}
        >
          <AppText variant="label" weight="bold" tone="ink">
            就吃這家 →
          </AppText>
        </AppBox>
      </AppBox>
    </AppCard>
  );
}
