import { inferOsmRestaurantMetadata } from '../engine/filterEngine';
import { estimateTravelMinutes, haversineDistanceMeters } from '../engine/geo';
import type { GeoPoint, RestaurantCardDTO } from '../types/restaurant.dto';

const OVERPASS_ENDPOINT = 'https://overpass-api.de/api/interpreter';
const NOMINATIM_ENDPOINT = 'https://nominatim.openstreetmap.org/search';
const DEFAULT_TIMEOUT_MS = 8000;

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

function parseOverpassElements(payload: unknown): OverpassElement[] {
  if (!isRecord(payload) || !Array.isArray(payload.elements)) {
    return [];
  }
  const elements: OverpassElement[] = [];
  for (const raw of payload.elements) {
    if (!isRecord(raw) || typeof raw.id !== 'number' || typeof raw.type !== 'string') {
      continue;
    }
    const center = isRecord(raw.center) &&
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
    '[out:json][timeout:10];',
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

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  fetchImpl: typeof fetch,
  timeoutMs: number = DEFAULT_TIMEOUT_MS,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetchImpl(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchOsmNearbyRestaurants(
  origin: GeoPoint,
  radiusMeters: number = 1200,
  fetchImpl: typeof fetch = fetch,
): Promise<RestaurantCardDTO[]> {
  const query = buildOverpassQuery(origin, radiusMeters);
  const body = `data=${encodeURIComponent(query)}`;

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
  );

  if (!response.ok) {
    throw new Error(`Overpass API HTTP ${response.status}`);
  }

  const rawJson: unknown = await response.json();
  const elements = parseOverpassElements(rawJson);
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
      headers: {
        'User-Agent': 'What2Eat-App/1.0 (campus-project)',
      },
    },
    fetchImpl,
  );

  if (!response.ok) {
    throw new Error(`Nominatim HTTP ${response.status}`);
  }

  const rawJson: unknown = await response.json();
  if (!Array.isArray(rawJson)) {
    return [];
  }

  const results: GeoPoint[] = [];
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
      results.push({ latitude: lat, longitude: lon, label });
    }
  }
  return results;
}

export function buildGoogleMapsUrl(
  restaurant: Pick<RestaurantCardDTO, 'name' | 'latitude' | 'longitude'>,
): string {
  const query = encodeURIComponent(restaurant.name);
  return `https://www.google.com/maps/search/?api=1&query=${query}`;
}
