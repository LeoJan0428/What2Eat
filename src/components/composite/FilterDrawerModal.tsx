import React, { useEffect, useState } from 'react';
import { createDefaultFilterCriteria } from '../../engine/filterEngine';
import { spacing } from '../../theme';
import type {
  CuisineType,
  DietaryTag,
  DiningFeature,
  FilterCriteria,
  FoodCategory,
  PriceRange,
} from '../../types/restaurant.dto';
import { AppBox, AppButton, AppChip, AppModal, AppText } from '../primitives';
import {
  AVAILABLE_MINUTES_OPTIONS,
  CUISINE_OPTIONS,
  DIETARY_OPTIONS,
  EXCLUDED_CATEGORY_OPTIONS,
  FEATURE_OPTIONS,
  MEAL_SLOT_OPTIONS,
  PRICE_RANGE_OPTIONS,
  SPICE_OPTIONS,
} from './filterOptions';

export interface FilterDrawerModalProps {
  visible: boolean;
  criteria: FilterCriteria;
  onClose: () => void;
  onApply: (patch: Partial<FilterCriteria>) => void;
}

function toggleArrayItem<T>(list: readonly T[] | undefined, value: T): T[] {
  const safe = list ?? [];
  return safe.includes(value)
    ? safe.filter((item) => item !== value)
    : [...safe, value];
}

function GroupHeader({
  index,
  title,
  note,
}: {
  index: string;
  title: string;
  note?: string;
}): React.ReactElement {
  return (
    <AppBox row align="center" justify="space-between" gap={spacing.xs} style={{ marginBottom: spacing.xs }}>
      <AppBox row align="center" gap={spacing.xs}>
        <AppBox bg="primaryLight" borderColor="border" borderWidth={1} radius={6} paddingH={6} paddingV={2}>
          <AppText variant="label" weight="bold">
            {index}
          </AppText>
        </AppBox>
        <AppText variant="body" weight="bold">
          {title}
        </AppText>
      </AppBox>
      {note ? (
        <AppText variant="label" tone="warning" numberOfLines={1} style={{ flexShrink: 1 }}>
          {note}
        </AppText>
      ) : null}
    </AppBox>
  );
}

export function FilterDrawerModal({
  visible,
  criteria,
  onClose,
  onApply,
}: FilterDrawerModalProps): React.ReactElement {
  const [draft, setDraft] = useState<FilterCriteria>(criteria);

  useEffect(() => {
    if (visible) {
      setDraft(criteria);
    }
  }, [criteria, visible]);

  const handleReset = () => {
    const defaults = createDefaultFilterCriteria();
    setDraft((prev) => ({
      ...defaults,
      origin: prev.origin,
      travelMode: prev.travelMode,
      blockedRestaurantIds: prev.blockedRestaurantIds,
      recentRestaurantIds: prev.recentRestaurantIds,
    }));
  };

  const handleApply = () => {
    onApply({
      preferredCuisines: draft.preferredCuisines,
      requiredDietary: draft.requiredDietary,
      excludedCategories: draft.excludedCategories,
      priceRanges: draft.priceRanges,
      mealSlot: draft.mealSlot,
      availableMinutes: draft.availableMinutes,
      spicePreference: draft.spicePreference,
      requiredFeatures: draft.requiredFeatures,
      maxPriceTwd:
        draft.priceRanges && draft.priceRanges.length === 1 && draft.priceRanges[0] === '$'
          ? 100
          : undefined,
    });
    onClose();
  };

  return (
    <AppModal
      visible={visible}
      title="篩選條件"
      leftActionLabel="重設"
      onLeftAction={handleReset}
      onClose={onClose}
      footer={
        <AppButton
          label="套用條件"
          variant="gold"
          size="lg"
          fullWidth
          onPress={handleApply}
        />
      }
    >
      <AppBox row align="center" justify="space-between" style={{ marginBottom: spacing.md }}>
        <AppBox bg="slateSurface" borderColor="slateBorder" borderWidth={1} radius={99} paddingH={10} paddingV={4}>
          <AppText variant="label" weight="bold">
            可複選
          </AppText>
        </AppBox>
        <AppText variant="caption" tone="muted">
          向下滑動查看更多條件
        </AppText>
      </AppBox>

      <GroupHeader index="01" title="各國料理" />
      <AppBox row wrap gap={spacing.xs} style={{ marginBottom: spacing.md }}>
        {CUISINE_OPTIONS.map((item) => (
          <AppChip
            key={item.value}
            label={item.label}
            selected={(draft.preferredCuisines ?? []).includes(item.value)}
            onPress={() =>
              setDraft((prev) => ({
                ...prev,
                preferredCuisines: toggleArrayItem<CuisineType>(
                  prev.preferredCuisines,
                  item.value,
                ),
              }))
            }
          />
        ))}
      </AppBox>

      <GroupHeader
        index="02"
        title="飲食禁忌"
        note="外縣市為推測標籤，過敏請依現場為準"
      />
      <AppBox row wrap gap={spacing.xs} style={{ marginBottom: spacing.md }}>
        {DIETARY_OPTIONS.map((item) => (
          <AppChip
            key={item.value}
            label={item.label}
            selected={draft.requiredDietary.includes(item.value)}
            onPress={() =>
              setDraft((prev) => ({
                ...prev,
                requiredDietary: toggleArrayItem<DietaryTag>(
                  prev.requiredDietary,
                  item.value,
                ),
              }))
            }
          />
        ))}
      </AppBox>

      <GroupHeader index="03" title="絕不吃（硬排除）" />
      <AppBox row wrap gap={spacing.xs} style={{ marginBottom: spacing.md }}>
        {EXCLUDED_CATEGORY_OPTIONS.map((item) => (
          <AppChip
            key={item.value}
            label={item.label}
            tone="danger"
            selected={draft.excludedCategories.includes(item.value)}
            onPress={() =>
              setDraft((prev) => ({
                ...prev,
                excludedCategories: toggleArrayItem<FoodCategory>(
                  prev.excludedCategories,
                  item.value,
                ),
              }))
            }
          />
        ))}
      </AppBox>

      <GroupHeader index="04" title="預算與餐期" />
      <AppBox row wrap gap={spacing.xs} style={{ marginBottom: spacing.xs }}>
        {PRICE_RANGE_OPTIONS.map((item) => (
          <AppChip
            key={item.value}
            label={item.label}
            selected={(draft.priceRanges ?? []).includes(item.value)}
            onPress={() =>
              setDraft((prev) => ({
                ...prev,
                priceRanges: toggleArrayItem<PriceRange>(
                  prev.priceRanges,
                  item.value,
                ),
              }))
            }
          />
        ))}
      </AppBox>
      <AppBox row wrap gap={spacing.xs} style={{ marginBottom: spacing.md }}>
        {MEAL_SLOT_OPTIONS.map((item) => (
          <AppChip
            key={item.value}
            label={item.label}
            tone="slate"
            selected={draft.mealSlot === item.value}
            onPress={() =>
              setDraft((prev) => ({
                ...prev,
                mealSlot: prev.mealSlot === item.value ? undefined : item.value,
              }))
            }
          />
        ))}
      </AppBox>

      <GroupHeader index="05" title="時間與辣度" />
      <AppBox row wrap gap={spacing.xs} style={{ marginBottom: spacing.xs }}>
        {AVAILABLE_MINUTES_OPTIONS.map((item) => {
          const isSelected =
            item.value === 0
              ? !draft.availableMinutes
              : draft.availableMinutes === item.value;
          return (
            <AppChip
              key={item.label}
              label={item.label}
              selected={isSelected}
              onPress={() =>
                setDraft((prev) => ({
                  ...prev,
                  availableMinutes: item.value === 0 ? undefined : item.value,
                }))
              }
            />
          );
        })}
      </AppBox>
      <AppBox row wrap gap={spacing.xs} style={{ marginBottom: spacing.md }}>
        {SPICE_OPTIONS.map((item) => (
          <AppChip
            key={item.value}
            label={item.label}
            tone="slate"
            selected={draft.spicePreference === item.value}
            onPress={() =>
              setDraft((prev) => ({
                ...prev,
                spicePreference:
                  prev.spicePreference === item.value ? 'any' : item.value,
              }))
            }
          />
        ))}
      </AppBox>

      <GroupHeader index="06" title="用餐環境與機能" />
      <AppBox row wrap gap={spacing.xs} style={{ marginBottom: spacing.sm }}>
        {FEATURE_OPTIONS.map((item) => (
          <AppChip
            key={item.value}
            label={item.label}
            selected={(draft.requiredFeatures ?? []).includes(item.value)}
            onPress={() =>
              setDraft((prev) => ({
                ...prev,
                requiredFeatures: toggleArrayItem<DiningFeature>(
                  prev.requiredFeatures,
                  item.value,
                ),
              }))
            }
          />
        ))}
      </AppBox>
    </AppModal>
  );
}
