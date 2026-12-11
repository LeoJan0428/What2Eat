import type {
  CampusBuildingId,
  GeoPoint,
  TravelMode,
} from '../types/restaurant.dto';

export const YUNTECH_LANDMARKS: Record<CampusBuildingId, GeoPoint> = {
  management: {
    latitude: 23.6948,
    longitude: 120.5349,
    label: '雲科大管院',
  },
  engineering: {
    latitude: 23.6967,
    longitude: 120.5338,
    label: '雲科大工程學院',
  },
  design: {
    latitude: 23.6942,
    longitude: 120.5331,
    label: '雲科大設計學院',
  },
  humanities: {
    latitude: 23.6939,
    longitude: 120.5364,
    label: '雲科大人文學院',
  },
  dorm: {
    latitude: 23.6979,
    longitude: 120.5316,
    label: '雲科大宿舍區',
  },
  main_gate: {
    latitude: 23.6961,
    longitude: 120.5343,
    label: '雲科大校門口',
  },
};

export const YUNTECH_CENTER: GeoPoint = YUNTECH_LANDMARKS.main_gate;

const EARTH_RADIUS_METERS = 6_371_000;
const WALK_SPEED_METERS_PER_MIN = 75;
const SCOOTER_SPEED_METERS_PER_MIN = 350;

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function haversineDistanceMeters(
  a: Pick<GeoPoint, 'latitude' | 'longitude'>,
  b: Pick<GeoPoint, 'latitude' | 'longitude'>,
): number {
  const dLat = toRadians(b.latitude - a.latitude);
  const dLon = toRadians(b.longitude - a.longitude);
  const lat1 = toRadians(a.latitude);
  const lat2 = toRadians(b.latitude);

  const sinDLat = Math.sin(dLat / 2);
  const sinDLon = Math.sin(dLon / 2);
  const h =
    sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLon * sinDLon;

  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function estimateTravelMinutes(
  distanceMeters: number,
  mode: TravelMode = 'walk',
): number {
  const safeDistance = Math.max(0, distanceMeters);
  const speed =
    mode === 'scooter'
      ? SCOOTER_SPEED_METERS_PER_MIN
      : WALK_SPEED_METERS_PER_MIN;
  return Math.max(1, Math.round(safeDistance / speed));
}

export function isNearYunTech(
  point: Pick<GeoPoint, 'latitude' | 'longitude'>,
  radiusMeters: number = 3500,
): boolean {
  return haversineDistanceMeters(point, YUNTECH_CENTER) <= radiusMeters;
}

export function toGeoGridKey(
  point: Pick<GeoPoint, 'latitude' | 'longitude'>,
  radiusMeters: number = 1200,
): string {
  const latBucket = Math.round(point.latitude / 0.005) * 0.005;
  const lonBucket = Math.round(point.longitude / 0.005) * 0.005;
  return `${latBucket.toFixed(3)}_${lonBucket.toFixed(3)}_${radiusMeters}`;
}
