import {
  buildGoogleMapsUrl,
  fetchOsmNearbyRestaurants,
  HybridRestaurantProvider,
  parseCoordinatesFromInput,
  reverseGeocodeLocation,
  searchLocationsByQuery,
} from '../src/api';
import { inferOsmRestaurantMetadata, YUNTECH_CENTER } from '../src/engine';
import type { GeoPoint } from '../src/types/restaurant.dto';

const TAIPEI_STATION: GeoPoint = {
  latitude: 25.0478,
  longitude: 121.517,
  label: '台北車站',
};

describe('OSM 免費資料源推斷與轉換 (osmProvider)', () => {
  it('從中文店名與 OSM tags 正確推斷料理菜系與飲食標籤', () => {
    const ramenMeta = inferOsmRestaurantMetadata('一蘭博多豚骨拉麵', {
      amenity: 'restaurant',
      cuisine: 'ramen',
    });
    expect(ramenMeta.cuisines).toContain('japanese');
    expect(ramenMeta.categories).toContain('noodle');

    const veganMeta = inferOsmRestaurantMetadata('淨心健康蔬食便當', {
      amenity: 'fast_food',
      'diet:vegetarian': 'yes',
    });
    expect(veganMeta.dietaryTags).toContain('vegetarian');
    expect(veganMeta.dietaryTags).toContain('low_fat');

    const brunchMeta = inferOsmRestaurantMetadata('晨間早午餐', {
      amenity: 'cafe',
    });
    expect(brunchMeta.mealSlots).toContain('brunch');

    const steakMeta = inferOsmRestaurantMetadata('王品牛排', {
      amenity: 'restaurant',
    });
    expect(steakMeta.priceRange).toBe('$$$');
    expect(steakMeta.priceMaxTwd).toBeGreaterThanOrEqual(400);
  });

  it('fetchOsmNearbyRestaurants 解析 Overpass 回應並誠實留空 rating 與 imageUrl', async () => {
    const mockFetch: typeof fetch = async () =>
      ({
        ok: true,
        status: 200,
        json: async () => ({
          elements: [
            {
              type: 'node',
              id: 1001,
              lat: 25.048,
              lon: 121.5175,
              tags: {
                name: '北車泰式酸辣河粉',
                amenity: 'restaurant',
                cuisine: 'thai',
              },
            },
          ],
        }),
      }) as Response;

    const list = await fetchOsmNearbyRestaurants(TAIPEI_STATION, 1000, mockFetch);
    expect(list).toHaveLength(1);
    expect(list[0].dataSource).toBe('osm');
    expect(list[0].dietaryConfidence).toBe('estimated');
    expect(list[0].rating).toBeNull();
    expect(list[0].imageUrl).toBeNull();
    expect(list[0].cuisines).toContain('southeast_asian');
    expect(list[0].isSpicy).toBe(true);
  });

  it('Overpass 回傳 HTTP 200 封鎖錯誤 JSON 時自動切換至 Nominatim 區域真店並過濾路名雜訊', async () => {
    const mockFetch: typeof fetch = async (input) => {
      const url = String(input);
      if (url.includes('overpass-api.de')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            error: 'Your queries are permanently banned from overpass-api.de.',
          }),
        } as Response;
      }
      return {
        ok: true,
        status: 200,
        json: async () => [
          {
            place_id: 101,
            name: '民族路一段',
            category: 'highway',
            type: 'residential',
            lat: '22.9971',
            lon: '120.2129',
            address: { city: '臺南市', suburb: '東區', road: '民族路一段' },
          },
          {
            place_id: 202,
            name: '八羽義大利麵',
            category: 'amenity',
            type: 'restaurant',
            lat: '25.0462',
            lon: '121.5098',
            address: { city: '臺北市', suburb: '萬華區', road: '中華路一段' },
          },
        ],
      } as Response;
    };

    const list = await fetchOsmNearbyRestaurants(TAIPEI_STATION, 1200, mockFetch);
    expect(list).toHaveLength(1);
    expect(list[0].name).toBe('八羽義大利麵');
    expect(list[0].address).toBe('臺北市萬華區中華路一段');
    expect(list[0].cuisines).toContain('italian');
  });

  it('searchLocationsByQuery 解析 Nominatim 地址清單、去重並編碼 Google Maps 連結', async () => {
    const mockFetch: typeof fetch = async () =>
      ({
        ok: true,
        status: 200,
        json: async () => [
          {
            lat: '25.0478',
            lon: '121.5170',
            display_name: '臺北車站, 中正區, 臺北市, 台灣',
          },
          {
            lat: '25.0478',
            lon: '121.5170',
            display_name: '臺北車站, 忠孝西路一段, 臺北市, 台灣',
          },
        ],
      }) as Response;

    const places = await searchLocationsByQuery('台北車站', mockFetch);
    expect(places).toHaveLength(1);
    expect(places[0].label).toBe('臺北車站');

    const mapsUrl = buildGoogleMapsUrl({
      name: '北車泰式酸辣河粉',
      address: '台北市中正區北平西路 3 號',
      latitude: 25.048,
      longitude: 121.5175,
    });
    expect(mapsUrl).toContain('https://www.google.com/maps/search/?api=1&query=');
    expect(mapsUrl).toContain(encodeURIComponent('北車泰式酸辣河粉 台北市中正區北平西路 3 號'));

    const areaFallbackUrl = buildGoogleMapsUrl(
      {
        name: '一蘭拉麵',
        latitude: 25.048,
        longitude: 121.5175,
      },
      '台北車站',
    );
    expect(areaFallbackUrl).toContain(encodeURIComponent('一蘭拉麵 台北車站'));

    const gpsSkippedUrl = buildGoogleMapsUrl(
      {
        name: '一蘭拉麵',
        latitude: 25.048,
        longitude: 121.5175,
      },
      '目前定位 (25.048, 121.517)',
    );
    expect(gpsSkippedUrl).toBe(
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('一蘭拉麵')}`,
    );
  });

  it('parseCoordinatesFromInput 與 reverseGeocodeLocation 支援直接座標與 Google Maps 網址解析', async () => {
    const plain = parseCoordinatesFromInput('25.0478, 121.5170');
    expect(plain?.latitude).toBeCloseTo(25.0478, 4);
    expect(plain?.longitude).toBeCloseTo(121.517, 4);

    const gmaps = parseCoordinatesFromInput(
      'https://www.google.com/maps/place/Test/@24.1788,120.6468,17z',
    );
    expect(gmaps?.latitude).toBeCloseTo(24.1788, 4);
    expect(gmaps?.longitude).toBeCloseTo(120.6468, 4);

    expect(parseCoordinatesFromInput('台北車站')).toBeNull();

    const mockReverseFetch: typeof fetch = async () =>
      ({
        ok: true,
        status: 200,
        json: async () => ({
          address: { city: '臺北市', suburb: '中正區', road: '忠孝西路一段' },
        }),
      }) as Response;

    const label = await reverseGeocodeLocation(25.0478, 121.517, mockReverseFetch);
    expect(label).toBe('臺北市中正區忠孝西路一段');

    const failFetch: typeof fetch = async () => {
      throw new Error('network down');
    };
    const fallback = await reverseGeocodeLocation(25.0478, 121.517, failFetch);
    expect(fallback).toContain('25.0478');
  });
});

describe('HybridRestaurantProvider 混合分流與地理格快取', () => {
  it('雲科周邊座標回傳精裝示範庫且不呼叫 OSM', async () => {
    let osmCalled = 0;
    const provider = new HybridRestaurantProvider({
      osmFetcher: async () => {
        osmCalled += 1;
        return [];
      },
    });

    const result = await provider.fetchNearbyWithStatus(YUNTECH_CENTER);
    expect(result.source).toBe('curated');
    expect(result.restaurants.length).toBeGreaterThanOrEqual(25);
    expect(osmCalled).toBe(0);
  });

  it('外縣市座標呼叫 OSM 並於同地理格命中快取', async () => {
    let osmCalled = 0;
    let fakeNow = 1_000_000;
    const provider = new HybridRestaurantProvider({
      nowFn: () => fakeNow,
      cacheTtlMs: 60_000,
      osmFetcher: async () => {
        osmCalled += 1;
        return [];
      },
    });

    const first = await provider.fetchNearbyWithStatus(TAIPEI_STATION, 1200);
    expect(first.source).toBe('osm');
    expect(osmCalled).toBe(1);

    fakeNow += 10_000;
    const second = await provider.fetchNearbyWithStatus(
      { latitude: 25.0481, longitude: 121.5172, label: '附近' },
      1200,
    );
    expect(second.source).toBe('cache');
    expect(osmCalled).toBe(1);
  });
});
