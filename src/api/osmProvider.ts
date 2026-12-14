import { inferOsmRestaurantMetadata } from '../engine/filterEngine';
import { estimateTravelMinutes, haversineDistanceMeters } from '../engine/geo';
import type { GeoPoint, RestaurantCardDTO } from '../types/restaurant.dto';

const OVERPASS_ENDPOINT = 'https://overpass-api.de/api/interpreter';
const NOMINATIM_ENDPOINT = 'https://nominatim.openstreetmap.org/search';
const NOMINATIM_REVERSE_ENDPOINT = 'https://nominatim.openstreetmap.org/reverse';
const OVERPASS_TIMEOUT_MS = 4500;
const NOMINATIM_TIMEOUT_MS = 9000;
const REVERSE_TIMEOUT_MS = 6000;

interface OverpassElement {
  type: string;
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function toStringRecord(value: unknown): Record<string, string> {
  if (!isRecord(value)) {
    return {};
  }
  const result: Record<string, string> = {};
  for (const [key, raw] of Object.entries(value)) {
    if (typeof raw === 'string') {
      result[key] = raw;
    }
  }
  return result;
}

function getOptionalRequestHeaders(): Record<string, string> | undefined {
  return typeof window === 'undefined'
    ? { 'User-Agent': 'What2Eat-CampusApp/1.0' }
    : undefined;
}

function parseOverpassElements(payload: unknown): OverpassElement[] {
  if (!isRecord(payload) || payload.error || !Array.isArray(payload.elements)) {
    return [];
  }
  const elements: OverpassElement[] = [];
  for (const raw of payload.elements) {
    if (!isRecord(raw) || typeof raw.id !== 'number' || typeof raw.type !== 'string') {
      continue;
    }
    const center =
      isRecord(raw.center) &&
      typeof raw.center.lat === 'number' &&
      typeof raw.center.lon === 'number'
        ? { lat: raw.center.lat, lon: raw.center.lon }
        : undefined;

    elements.push({
      type: raw.type,
      id: raw.id,
      lat: typeof raw.lat === 'number' ? raw.lat : undefined,
      lon: typeof raw.lon === 'number' ? raw.lon : undefined,
      center,
      tags: toStringRecord(raw.tags),
    });
  }
  return elements;
}

function buildOverpassQuery(origin: GeoPoint, radiusMeters: number): string {
  return [
    '[out:json][timeout:8];',
    '(',
    `  node["amenity"~"^(restaurant|fast_food|cafe|food_court)$"](around:${radiusMeters},${origin.latitude},${origin.longitude});`,
    `  way["amenity"~"^(restaurant|fast_food|cafe|food_court)$"](around:${radiusMeters},${origin.latitude},${origin.longitude});`,
    ');',
    'out center 60;',
  ].join('\n');
}

function formatOsmAddress(tags: Readonly<Record<string, string>>): string | undefined {
  const full = tags['addr:full'];
  if (full) {
    return full;
  }
  const parts = [
    tags['addr:city'],
    tags['addr:district'],
    tags['addr:street'],
    tags['addr:housenumber'],
  ].filter((part): part is string => Boolean(part));
  return parts.length > 0 ? parts.join('') : undefined;
}

function formatNominatimAddress(
  address: Readonly<Record<string, string>>,
): string | undefined {
  const city = address.city || address.county;
  const district = address.suburb || address.town || address.city_district;
  const parts = [city, district, address.road, address.house_number].filter(
    (part): part is string => Boolean(part),
  );
  return parts.length > 0 ? parts.join('') : undefined;
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  fetchImpl: typeof fetch,
  timeoutMs: number = NOMINATIM_TIMEOUT_MS,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetchImpl(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function mapOverpassElements(
  elements: readonly OverpassElement[],
  origin: GeoPoint,
): RestaurantCardDTO[] {
  const mapped: RestaurantCardDTO[] = [];
  for (const el of elements) {
    const tags = el.tags ?? {};
    const name = tags['name:zh'] || tags.name;
    const lat = el.lat ?? el.center?.lat;
    const lon = el.lon ?? el.center?.lon;
    if (!name || lat === undefined || lon === undefined) {
      continue;
    }

    const metadata = inferOsmRestaurantMetadata(name, tags);
    const meters = haversineDistanceMeters(origin, {
      latitude: lat,
      longitude: lon,
    });

    mapped.push({
      id: `osm-${el.type}-${el.id}`,
      name,
      walkingTimeMinutes: estimateTravelMinutes(meters, 'walk'),
      priceRange: metadata.priceRange,
      priceMinTwd: metadata.priceMinTwd,
      priceMaxTwd: metadata.priceMaxTwd,
      rating: null,
      reviewCount: null,
      tags: metadata.tags,
      cuisines: metadata.cuisines,
      categories: metadata.categories,
      dietaryTags: metadata.dietaryTags,
      diningFeatures: metadata.diningFeatures,
      mealSlots: metadata.mealSlots,
      isSpicy: metadata.isSpicy,
      openWindows: [],
      peakCrowdSlots: metadata.peakCrowdSlots,
      avgDiningMinutes: metadata.avgDiningMinutes,
      deliverySupported: false,
      imageUrl: null,
      sensoryProfile: metadata.sensoryProfile,
      dataSource: 'osm',
      dietaryConfidence: 'estimated',
      address: formatOsmAddress(tags),
      latitude: lat,
      longitude: lon,
    });
  }
  return mapped;
}

export async function fetchNominatimNearbyRestaurants(
  origin: GeoPoint,
  radiusMeters: number = 1200,
  fetchImpl: typeof fetch = fetch,
): Promise<RestaurantCardDTO[]> {
  const latDelta = Math.max(0.006, radiusMeters / 111_000);
  const cosLat = Math.max(0.2, Math.cos((origin.latitude * Math.PI) / 180));
  const lonDelta = Math.max(0.006, radiusMeters / (111_000 * cosLat));
  const viewbox = [
    (origin.longitude - lonDelta).toFixed(5),
    (origin.latitude + latDelta).toFixed(5),
    (origin.longitude + lonDelta).toFixed(5),
    (origin.latitude - latDelta).toFixed(5),
  ].join(',');

  const url =
    `${NOMINATIM_ENDPOINT}?format=jsonv2&limit=30&bounded=1&viewbox=${viewbox}` +
    `&q=restaurant&addressdetails=1&accept-language=zh-TW`;

  const response = await fetchWithTimeout(
    url,
    {
      method: 'GET',
      headers: getOptionalRequestHeaders(),
    },
    fetchImpl,
    NOMINATIM_TIMEOUT_MS,
  );

  if (!response.ok) {
    throw new Error(`Nominatim nearby HTTP ${response.status}`);
  }

  const rawJson: unknown = await response.json();
  if (!Array.isArray(rawJson)) {
    return [];
  }

  const mapped: RestaurantCardDTO[] = [];
  const seen = new Set<string>();

  for (const raw of rawJson) {
    if (!isRecord(raw)) {
      continue;
    }
    const rawName = typeof raw.name === 'string' ? raw.name.trim() : '';
    const lat = Number(raw.lat);
    const lon = Number(raw.lon);
    if (!rawName || !Number.isFinite(lat) || !Number.isFinite(lon)) {
      continue;
    }

    const addressObj = toStringRecord(raw.address);
    const category = typeof raw.category === 'string' ? raw.category : '';
    if (
      category === 'highway' ||
      category === 'boundary' ||
      rawName === addressObj.road ||
      rawName === addressObj.suburb
    ) {
      continue;
    }

    const dedupeKey = `${rawName}_${lat.toFixed(4)}_${lon.toFixed(4)}`;
    if (seen.has(dedupeKey)) {
      continue;
    }
    seen.add(dedupeKey);

    const amenity = typeof raw.type === 'string' ? raw.type : 'restaurant';
    const metadata = inferOsmRestaurantMetadata(rawName, { amenity });
    const meters = haversineDistanceMeters(origin, {
      latitude: lat,
      longitude: lon,
    });
    const osmId =
      typeof raw.place_id === 'number' || typeof raw.osm_id === 'number'
        ? String(raw.place_id ?? raw.osm_id)
        : dedupeKey;

    mapped.push({
      id: `osm-nom-${osmId}`,
      name: rawName,
      walkingTimeMinutes: estimateTravelMinutes(meters, 'walk'),
      priceRange: metadata.priceRange,
      priceMinTwd: metadata.priceMinTwd,
      priceMaxTwd: metadata.priceMaxTwd,
      rating: null,
      reviewCount: null,
      tags: metadata.tags,
      cuisines: metadata.cuisines,
      categories: metadata.categories,
      dietaryTags: metadata.dietaryTags,
      diningFeatures: metadata.diningFeatures,
      mealSlots: metadata.mealSlots,
      isSpicy: metadata.isSpicy,
      openWindows: [],
      peakCrowdSlots: metadata.peakCrowdSlots,
      avgDiningMinutes: metadata.avgDiningMinutes,
      deliverySupported: false,
      imageUrl: null,
      sensoryProfile: metadata.sensoryProfile,
      dataSource: 'osm',
      dietaryConfidence: 'estimated',
      address: formatNominatimAddress(addressObj),
      latitude: lat,
      longitude: lon,
    });
  }

  return mapped;
}

export async function fetchOsmNearbyRestaurants(
  origin: GeoPoint,
  radiusMeters: number = 1200,
  fetchImpl: typeof fetch = fetch,
): Promise<RestaurantCardDTO[]> {
  const query = buildOverpassQuery(origin, radiusMeters);
  const body = `data=${encodeURIComponent(query)}`;

  try {
    const response = await fetchWithTimeout(
      OVERPASS_ENDPOINT,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
        },
        body,
      },
      fetchImpl,
      OVERPASS_TIMEOUT_MS,
    );

    if (response.ok) {
      const rawJson: unknown = await response.json();
      const elements = parseOverpassElements(rawJson);
      const mapped = mapOverpassElements(elements, origin);
      if (mapped.length > 0) {
        return mapped;
      }
    }
  } catch {
    // Fall through to Nominatim bounded POI search
  }

  try {
    return await fetchNominatimNearbyRestaurants(origin, radiusMeters, fetchImpl);
  } catch {
    throw new Error(
      '開放地圖伺服器目前較忙或連線逾時，請稍後重試或切換回雲科示範區。',
    );
  }
}

export async function searchLocationsByQuery(
  query: string,
  fetchImpl: typeof fetch = fetch,
): Promise<GeoPoint[]> {
  const trimmed = query.trim();
  if (!trimmed) {
    return [];
  }

  const url =
    `${NOMINATIM_ENDPOINT}?format=json&countrycodes=tw&limit=5&accept-language=zh-TW&q=` +
    encodeURIComponent(trimmed);

  const response = await fetchWithTimeout(
    url,
    {
      method: 'GET',
      headers: getOptionalRequestHeaders(),
    },
    fetchImpl,
  );

  if (!response.ok) {
    throw new Error(`搜尋地點服務忙碌中 (HTTP ${response.status})，請稍後再試。`);
  }

  const rawJson: unknown = await response.json();
  if (!Array.isArray(rawJson)) {
    return [];
  }

  const results: GeoPoint[] = [];
  const seenKeys = new Set<string>();
  for (const item of rawJson) {
    if (!isRecord(item)) {
      continue;
    }
    const lat = Number(item.lat);
    const lon = Number(item.lon);
    const label =
      typeof item.display_name === 'string'
        ? item.display_name.split(',')[0].trim()
        : '';

    if (Number.isFinite(lat) && Number.isFinite(lon) && label) {
      const dedupeKey = `${label}_${lat.toFixed(3)}_${lon.toFixed(3)}`;
      if (seenKeys.has(dedupeKey)) {
        continue;
      }
      seenKeys.add(dedupeKey);
      results.push({ latitude: lat, longitude: lon, label });
    }
  }
  return results;
}

export function parseCoordinatesFromInput(input: string): GeoPoint | null {
  const trimmed = input.trim();
  if (!trimmed) {
    return null;
  }

  const atMatch = /@(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/.exec(trimmed);
  const queryMatch = /[?&]q=(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/.exec(trimmed);
  const plainMatch = /^(-?\d+(?:\.\d+)?)\s*[,，\s]\s*(-?\d+(?:\.\d+)?)$/.exec(trimmed);
  const matched = atMatch ?? queryMatch ?? plainMatch;
  if (!matched) {
    return null;
  }

  const lat = Number(matched[1]);
  const lon = Number(matched[2]);
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lon) ||
    lat < -90 ||
    lat > 90 ||
    lon < -180 ||
    lon > 180
  ) {
    return null;
  }

  return {
    latitude: lat,
    longitude: lon,
    label: `自訂座標 (${lat.toFixed(4)}, ${lon.toFixed(4)})`,
  };
}

export async function reverseGeocodeLocation(
  latitude: number,
  longitude: number,
  fetchImpl: typeof fetch = fetch,
): Promise<string> {
  const fallbackLabel = `地圖選點 (${latitude.toFixed(4)}, ${longitude.toFixed(4)})`;
  const url =
    `${NOMINATIM_REVERSE_ENDPOINT}?format=jsonv2&lat=${latitude}&lon=${longitude}` +
    `&accept-language=zh-TW`;

  try {
    const response = await fetchWithTimeout(
      url,
      {
        method: 'GET',
        headers: getOptionalRequestHeaders(),
      },
      fetchImpl,
      REVERSE_TIMEOUT_MS,
    );
    if (!response.ok) {
      return fallbackLabel;
    }
    const rawJson: unknown = await response.json();
    if (!isRecord(rawJson)) {
      return fallbackLabel;
    }
    const addressObj = toStringRecord(rawJson.address);
    const shortArea =
      formatNominatimAddress(addressObj) ||
      (typeof rawJson.name === 'string' && rawJson.name.trim()) ||
      (typeof rawJson.display_name === 'string'
        ? rawJson.display_name.split(',')[0].trim()
        : '');
    return shortArea || fallbackLabel;
  } catch {
    return fallbackLabel;
  }
}

export function buildGoogleMapsUrl(
  restaurant: Pick<RestaurantCardDTO, 'name' | 'latitude' | 'longitude'> & {
    address?: string;
  },
  areaHint?: string,
): string {
  const trimmedAddress = restaurant.address?.trim();
  const cleanArea =
    areaHint && !areaHint.startsWith('目前定位') && areaHint !== '目前 GPS 位置'
      ? areaHint.trim()
      : undefined;
  const searchQuery = trimmedAddress
    ? `${restaurant.name} ${trimmedAddress}`
    : cleanArea
      ? `${restaurant.name} ${cleanArea}`
      : restaurant.name;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(searchQuery)}`;
}
