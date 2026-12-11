import { isNearYunTech, toGeoGridKey } from '../engine/geo';
import type { GeoPoint, RestaurantCardDTO } from '../types/restaurant.dto';
import { fetchOsmNearbyRestaurants } from './osmProvider';
import { YUNTECH_SHOWCASE_RESTAURANTS } from './yuntechShowcase';

export interface RestaurantProvider {
  fetchNearby(origin: GeoPoint, radiusMeters?: number): Promise<RestaurantCardDTO[]>;
}

export interface ProviderFetchResult {
  restaurants: RestaurantCardDTO[];
  source: 'curated' | 'osm' | 'cache';
  errorMessage: string | null;
}

interface CacheEntry {
  restaurants: RestaurantCardDTO[];
  expiresAt: number;
}

export type OsmFetcher = (
  origin: GeoPoint,
  radiusMeters: number,
) => Promise<RestaurantCardDTO[]>;

const DEFAULT_CACHE_TTL_MS = 15 * 60 * 1000;

export class HybridRestaurantProvider implements RestaurantProvider {
  private readonly cache = new Map<string, CacheEntry>();
  private readonly osmFetcher: OsmFetcher;
  private readonly cacheTtlMs: number;
  private readonly nowFn: () => number;

  constructor(options?: {
    osmFetcher?: OsmFetcher;
    cacheTtlMs?: number;
    nowFn?: () => number;
  }) {
    this.osmFetcher =
      options?.osmFetcher ??
      ((origin, radius) => fetchOsmNearbyRestaurants(origin, radius));
    this.cacheTtlMs = options?.cacheTtlMs ?? DEFAULT_CACHE_TTL_MS;
    this.nowFn = options?.nowFn ?? (() => Date.now());
  }

  public clearCache(): void {
    this.cache.clear();
  }

  public async fetchNearby(
    origin: GeoPoint,
    radiusMeters: number = 1200,
  ): Promise<RestaurantCardDTO[]> {
    const result = await this.fetchNearbyWithStatus(origin, radiusMeters);
    if (result.errorMessage) {
      throw new Error(result.errorMessage);
    }
    return result.restaurants;
  }

  public async fetchNearbyWithStatus(
    origin: GeoPoint,
    radiusMeters: number = 1200,
  ): Promise<ProviderFetchResult> {
    if (isNearYunTech(origin)) {
      return {
        restaurants: [...YUNTECH_SHOWCASE_RESTAURANTS],
        source: 'curated',
        errorMessage: null,
      };
    }

    const key = toGeoGridKey(origin, radiusMeters);
    const now = this.nowFn();
    const cached = this.cache.get(key);
    if (cached && cached.expiresAt > now) {
      return {
        restaurants: cached.restaurants,
        source: 'cache',
        errorMessage: null,
      };
    }

    try {
      const osmRestaurants = await this.osmFetcher(origin, radiusMeters);
      this.cache.set(key, {
        restaurants: osmRestaurants,
        expiresAt: now + this.cacheTtlMs,
      });
      return {
        restaurants: osmRestaurants,
        source: 'osm',
        errorMessage: null,
      };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : '無法取得周邊餐廳資料';
      return {
        restaurants: [],
        source: 'osm',
        errorMessage: message,
      };
    }
  }
}
