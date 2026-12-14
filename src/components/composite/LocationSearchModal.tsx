import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator } from 'react-native';
import {
  parseCoordinatesFromInput,
  reverseGeocodeLocation,
  searchLocationsByQuery,
} from '../../api/osmProvider';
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
import { InteractiveMapPicker } from './InteractiveMapPicker';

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
  const [draftPoint, setDraftPoint] = useState<GeoPoint>(currentOrigin);
  const [resolvingPin, setResolvingPin] = useState(false);
  const pickSeqRef = useRef(0);

  useEffect(() => {
    if (visible) {
      setDraftPoint(currentOrigin);
      setSearchError(null);
      setResolvingPin(false);
    }
  }, [currentOrigin, visible]);

  const resolvePinAddress = useCallback(async (lat: number, lon: number) => {
    const seq = pickSeqRef.current + 1;
    pickSeqRef.current = seq;
    setResolvingPin(true);
    setDraftPoint({
      latitude: lat,
      longitude: lon,
      label: `地圖選點 (${lat.toFixed(4)}, ${lon.toFixed(4)})`,
    });

    const addressLabel = await reverseGeocodeLocation(lat, lon);
    if (pickSeqRef.current === seq) {
      setDraftPoint({
        latitude: lat,
        longitude: lon,
        label: addressLabel,
      });
      setResolvingPin(false);
    }
  }, []);

  const handleMapPick = useCallback(
    (lat: number, lon: number) => {
      setSearchError(null);
      void resolvePinAddress(lat, lon);
    },
    [resolvePinAddress],
  );

  const handleSearch = async () => {
    const trimmed = query.trim();
    if (!trimmed) {
      return;
    }

    const parsedCoords = parseCoordinatesFromInput(trimmed);
    if (parsedCoords) {
      setSearchError(null);
      setResults(null);
      void resolvePinAddress(parsedCoords.latitude, parsedCoords.longitude);
      return;
    }

    setSearching(true);
    setSearchError(null);
    try {
      const found = await searchLocationsByQuery(trimmed);
      setResults(found);
      if (found.length > 0) {
        setDraftPoint(found[0]);
      }
    } catch {
      setSearchError('搜尋服務暫時無法連線，請直接點擊地圖或改選下方地標。');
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
    <AppModal
      visible={visible}
      title="選擇出發起點"
      onClose={onClose}
      footer={
        <AppBox gap={spacing.xs}>
          <AppBox row align="center" justify="space-between" gap={spacing.xs}>
            <AppText
              variant="caption"
              weight="bold"
              numberOfLines={1}
              style={{ flex: 1 }}
            >
              {`目前選點：${draftPoint.label}`}
            </AppText>
            {resolvingPin ? (
              <AppText variant="label" tone="muted">
                查詢路名中...
              </AppText>
            ) : null}
          </AppBox>
          <AppButton
            label="確認使用此位置"
            variant="gold"
            size="lg"
            fullWidth
            onPress={() => pickAndClose(draftPoint)}
          />
        </AppBox>
      }
    >
      <AppText variant="caption" tone="muted" style={{ marginBottom: spacing.sm }}>
        可直接點擊下方互動地圖插針、輸入台灣地址，或貼上 Google Maps 座標。
      </AppText>

      <AppBox row gap={spacing.xs} align="center" style={{ marginBottom: spacing.sm }}>
        <AppBox flex={1}>
          <AppInput
            value={query}
            onChangeText={setQuery}
            placeholder="例：台北車站、25.0478, 121.5170"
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

      <AppBox gap={4} style={{ marginBottom: spacing.md }}>
        <InteractiveMapPicker
          center={draftPoint}
          onPickCoordinates={handleMapPick}
          height={210}
        />
        <AppText variant="label" tone="muted">
          提示：點一下地圖任何位置或拖動橘色大頭針，即可選定出發點。
        </AppText>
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
            搜尋結果（點擊即可直接定位）
          </AppText>
          {results.length === 0 && !searchError ? (
            <AppText variant="caption" tone="muted">
              找不到相符地點，建議改點上方地圖或試試知名地標。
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
            selected={draftPoint.label === point.label}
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
            selected={draftPoint.label === point.label}
            onPress={() => pickAndClose(point)}
          />
        ))}
      </AppBox>
    </AppModal>
  );
}
