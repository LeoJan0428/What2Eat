import React from 'react';
import { StyleSheet } from 'react-native';
import { spacing } from '../../theme';
import { AppBox, AppText } from '../primitives';
import {
  BikeIcon,
  CheckIcon,
  ChevronRightIcon,
  GpsIcon,
  PinIcon,
  SearchIcon,
  WalkIcon,
} from './MunchIcons';
import type { TravelMode } from '../../types/restaurant.dto';

export interface HomeOriginSectionProps {
  originLabel: string;
  travelMode: TravelMode;
  locating: boolean;
  locationError: string | null;
  onUseGps: () => void;
  onOpenSearch: () => void;
  onSelectTravelMode: (mode: TravelMode) => void;
}

export function HomeOriginSection({
  originLabel,
  travelMode,
  locating,
  locationError,
  onUseGps,
  onOpenSearch,
  onSelectTravelMode,
}: HomeOriginSectionProps): React.ReactElement {
  return (
    <>
      <AppBox
        row
        align="center"
        justify="space-between"
        style={styles.sectionHeader}
      >
        <AppBox row align="center" gap={spacing.xs}>
          <AppBox
            bg="slateAccent"
            radius={8}
            align="center"
            justify="center"
            style={styles.stepBadge}
          >
            <AppText tone="ink" style={styles.stepBadgeText}>
              01
            </AppText>
          </AppBox>
          <AppText style={styles.sectionTitle}>選擇起點</AppText>
        </AppBox>
        <AppText style={styles.sectionHint}>從這裡出發</AppText>
      </AppBox>

      <AppBox
        bg="munchCardSurface"
        radius={28}
        padding={12}
        gap={9}
        style={styles.originCard}
      >
        <AppBox row align="center" justify="space-between" gap={9}>
          <AppBox
            bg="slateAccent"
            radius={18}
            align="center"
            justify="center"
            style={styles.iconSquircle}
          >
            <PinIcon size={21} />
          </AppBox>
          <AppBox flex={1} gap={1}>
            <AppText style={styles.originLabel}>目前位置</AppText>
            <AppText style={styles.originValue} numberOfLines={2}>
              {originLabel}
            </AppText>
          </AppBox>
          <AppBox
            row
            align="center"
            gap={5}
            onPress={onUseGps}
            disabled={locating}
            accessibilityLabel="GPS 定位"
            style={styles.gpsAction}
          >
            <GpsIcon size={17} />
            <AppText style={styles.gpsLabel}>
              {locating ? '定位中' : 'GPS 定位'}
            </AppText>
          </AppBox>
        </AppBox>

        {locationError ? (
          <AppBox
            bg="primaryLight"
            borderColor="warning"
            borderWidth={1}
            radius={12}
            paddingH={10}
            paddingV={7}
          >
            <AppText variant="caption" tone="warning" weight="semibold">
              {locationError}
            </AppText>
          </AppBox>
        ) : null}

        <AppBox
          row
          align="center"
          gap={8}
          radius={22}
          paddingH={11}
          onPress={onOpenSearch}
          accessibilityLabel="搜尋其他地址／地標"
          style={styles.searchRow}
        >
          <SearchIcon size={18} />
          <AppBox flex={1}>
            <AppText style={styles.searchRowText}>
              搜尋其他地址／地標
            </AppText>
          </AppBox>
          <ChevronRightIcon size={16} />
        </AppBox>

        <AppBox
          row
          bg="slateSurface"
          radius={26}
          padding={4}
          gap={4}
          style={styles.travelTrack}
        >
          <TravelModeButton
            label="步行"
            active={travelMode === 'walk'}
            icon={<WalkIcon size={18} />}
            onPress={() => onSelectTravelMode('walk')}
          />
          <TravelModeButton
            label="騎車"
            active={travelMode === 'scooter'}
            icon={<BikeIcon size={19} />}
            onPress={() => onSelectTravelMode('scooter')}
          />
        </AppBox>
      </AppBox>
    </>
  );
}

function TravelModeButton({
  label,
  active,
  icon,
  onPress,
}: {
  label: string;
  active: boolean;
  icon: React.ReactNode;
  onPress: () => void;
}): React.ReactElement {
  return (
    <AppBox
      flex={1}
      row
      align="center"
      justify="center"
      gap={5}
      bg={active ? 'munchWalkActiveBg' : 'munchCardSurface'}
      borderColor={active ? 'munchWalkActiveBorder' : undefined}
      borderWidth={active ? 1.5 : 0}
      radius={18}
      onPress={onPress}
      accessibilityLabel={label}
      style={styles.travelOption}
    >
      {icon}
      <AppText style={active ? styles.travelTextActive : styles.travelTextIdle}>
        {label}
      </AppText>
      {active ? <CheckIcon size={13} /> : null}
    </AppBox>
  );
}

const styles = StyleSheet.create({
  sectionHeader: {
    marginBottom: 8,
  },
  stepBadge: {
    width: 31,
    height: 25,
  },
  stepBadgeText: {
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '900',
    letterSpacing: 0.15,
  },
  sectionTitle: {
    fontSize: 21,
    lineHeight: 27,
    fontWeight: '900',
    letterSpacing: -0.25,
  },
  sectionHint: {
    fontSize: 11,
    lineHeight: 16,
    fontWeight: '700',
    letterSpacing: 0.35,
  },
  originCard: {
    marginBottom: 14,
  },
  iconSquircle: {
    width: 43,
    height: 43,
  },
  originLabel: {
    fontSize: 10,
    lineHeight: 14,
    fontWeight: '700',
    letterSpacing: 0.45,
  },
  originValue: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '900',
    letterSpacing: -0.1,
  },
  gpsAction: {
    minHeight: 44,
    paddingHorizontal: 8,
  },
  gpsLabel: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '700',
  },
  searchRow: {
    minHeight: 44,
  },
  searchRowText: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '700',
  },
  travelTrack: {
    width: '100%',
  },
  travelOption: {
    minHeight: 44,
  },
  travelTextActive: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '900',
  },
  travelTextIdle: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
  },
});
