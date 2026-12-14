import React, { useState } from 'react';
import { ActivityIndicator } from 'react-native';
import { searchLocationsByQuery } from '../../api/osmProvider';
import { YUNTECH_LANDMARKS } from '../../engine/geo';
import { spacing, useAppTheme } from '../../theme';
import type { GeoPoint } from '../../types/restaurant.dto';
import {
  AppBox,
  AppButton,
  AppCard,
  AppChip,
  AppInput,
  AppModal,
  AppText,
} from '../primitives';
import { DEMO_TAIWAN_LOCATIONS } from './filterOptions';

export interface LocationSearchModalProps {
  visible: boolean;
  currentOrigin: GeoPoint;
  onClose: () => void;
  onSelectOrigin: (point: GeoPoint) => void;
}

export function LocationSearchModal({
  visible,
  currentOrigin,
  onClose,
  onSelectOrigin,
}: LocationSearchModalProps): React.ReactElement {
  const theme = useAppTheme();
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [results, setResults] = useState<GeoPoint[] | null>(null);

  const handleSearch = async () => {
    const trimmed = query.trim();
    if (!trimmed) {
      return;
    }
    setSearching(true);
    setSearchError(null);
    try {
      const found = await searchLocationsByQuery(trimmed);
      setResults(found);
    } catch {
      setSearchError('搜尋服務暫時無法連線，請改選下方地標或稍後再試。');
      setResults([]);
    } finally {
      setSearching(false);
    }
  };

  const pickAndClose = (point: GeoPoint) => {
    onSelectOrigin(point);
    onClose();
  };

  return (
    <AppModal visible={visible} title="選擇出發起點" onClose={onClose}>
      <AppText variant="caption" tone="muted" style={{ marginBottom: spacing.sm }}>
        輸入全台任意地址、車站或地標，系統將免費抓取出發點周邊餐廳。
      </AppText>

      <AppBox row gap={spacing.xs} align="center" style={{ marginBottom: spacing.md }}>
        <AppBox flex={1}>
          <AppInput
            value={query}
            onChangeText={setQuery}
            placeholder="例：台北車站、逢甲大學、斗六火車站"
            returnKeyType="search"
            onSubmitEditing={handleSearch}
          />
        </AppBox>
        <AppButton
          label="搜尋"
          variant="gold"
          onPress={handleSearch}
          loading={searching}
          disabled={!query.trim()}
        />
      </AppBox>

      {searching ? (
        <AppBox row align="center" gap={spacing.sm} style={{ marginBottom: spacing.md }}>
          <ActivityIndicator size="small" color={theme.primary} />
          <AppText variant="caption" tone="muted">
            正在搜尋台灣地址...
          </AppText>
        </AppBox>
      ) : null}

      {searchError ? (
        <AppBox
          bg="primaryLight"
          borderColor="danger"
          borderWidth={1}
          radius={12}
          padding={spacing.sm}
          style={{ marginBottom: spacing.md }}
        >
          <AppText variant="caption" tone="danger">
            {searchError}
          </AppText>
        </AppBox>
      ) : null}

      {results !== null ? (
        <AppBox style={{ marginBottom: spacing.md }}>
          <AppText variant="label" tone="muted" style={{ marginBottom: spacing.xs }}>
            搜尋結果
          </AppText>
          {results.length === 0 && !searchError ? (
            <AppText variant="caption" tone="muted">
              找不到相符地點，請試試完整路名或知名地標。
            </AppText>
          ) : (
            <AppBox gap={spacing.xs}>
              {results.map((point, idx) => (
                <AppCard
                  key={`${point.latitude}-${point.longitude}-${idx}`}
                  elevated={false}
                  onPress={() => pickAndClose(point)}
                  style={{ padding: spacing.sm + 4 }}
                >
                  <AppText variant="body" weight="semibold" numberOfLines={2}>
                    {point.label}
                  </AppText>
                  <AppText variant="label" tone="muted">
                    {`${point.latitude.toFixed(4)}, ${point.longitude.toFixed(4)}`}
                  </AppText>
                </AppCard>
              ))}
            </AppBox>
          )}
        </AppBox>
      ) : null}

      <AppText variant="body" weight="bold" style={{ marginBottom: spacing.xs }}>
        雲科大常用起點（含精裝示範庫）
      </AppText>
      <AppBox row wrap gap={spacing.xs} style={{ marginBottom: spacing.md }}>
        {Object.values(YUNTECH_LANDMARKS).map((point) => (
          <AppChip
            key={point.label}
            label={point.label}
            selected={currentOrigin.label === point.label}
            onPress={() => pickAndClose(point)}
          />
        ))}
      </AppBox>

      <AppText variant="body" weight="bold" style={{ marginBottom: spacing.xs }}>
        全台外縣市快速測試（OSM 即時資料）
      </AppText>
      <AppBox row wrap gap={spacing.xs}>
        {DEMO_TAIWAN_LOCATIONS.map((point) => (
          <AppChip
            key={point.label}
            label={point.label}
            tone="slate"
            selected={currentOrigin.label === point.label}
            onPress={() => pickAndClose(point)}
          />
        ))}
      </AppBox>
    </AppModal>
  );
}
