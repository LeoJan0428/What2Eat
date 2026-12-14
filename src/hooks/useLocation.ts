import { useCallback, useState } from 'react';
import * as Location from 'expo-location';
import type { GeoPoint } from '../types/restaurant.dto';

export interface UseLocationResult {
  locating: boolean;
  locationError: string | null;
  clearLocationError: () => void;
  requestCurrentLocation: () => Promise<GeoPoint | null>;
}

function formatReverseGeocodeLabel(
  item: Location.LocationGeocodedAddress | undefined,
): string {
  if (!item) {
    return '目前 GPS 位置';
  }
  const parts = [
    item.region || item.city,
    item.district || item.subregion,
  ].filter((part): part is string => Boolean(part));

  if (parts.length > 0) {
    return parts.join('');
  }
  return item.street || '目前 GPS 位置';
}

export function useLocation(): UseLocationResult {
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  const clearLocationError = useCallback(() => {
    setLocationError(null);
  }, []);

  const requestCurrentLocation = useCallback(async (): Promise<GeoPoint | null> => {
    setLocating(true);
    setLocationError(null);

    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== Location.PermissionStatus.GRANTED) {
        setLocationError('尚未開啟定位權限，可直接搜尋地址或選擇雲科地標出發。');
        return null;
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      let label = `目前定位 (${position.coords.latitude.toFixed(3)}, ${position.coords.longitude.toFixed(3)})`;
      try {
        const geocoded = await Location.reverseGeocodeAsync({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
        const formatted = formatReverseGeocodeLabel(geocoded[0]);
        if (formatted !== '目前 GPS 位置') {
          label = formatted;
        }
      } catch {
        // Retain coordinate label fallback when reverse geocode is unavailable (e.g. Web)
      }

      return {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        label,
      };
    } catch {
      setLocationError('無法取得 GPS 訊號，建議改用地址搜尋或預設地標。');
      return null;
    } finally {
      setLocating(false);
    }
  }, []);

  return {
    locating,
    locationError,
    clearLocationError,
    requestCurrentLocation,
  };
}
