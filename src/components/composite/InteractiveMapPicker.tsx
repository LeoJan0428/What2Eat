import React, { useEffect, useMemo, useRef } from 'react';
import { Platform } from 'react-native';
import { spacing, useAppTheme } from '../../theme';
import type { GeoPoint } from '../../types/restaurant.dto';
import { AppBox, AppText } from '../primitives';

export interface InteractiveMapPickerProps {
  center: GeoPoint;
  onPickCoordinates: (latitude: number, longitude: number) => void;
  height?: number;
}

interface MapIframeRef {
  contentWindow: {
    postMessage: (message: unknown, targetOrigin: string) => void;
  } | null;
}

function isMapMessageRecord(
  value: unknown,
): value is { source?: unknown; lat?: unknown; lon?: unknown } {
  return typeof value === 'object' && value !== null;
}

export function buildLeafletMapHtml(
  initialLat: number,
  initialLon: number,
  markerFillColor: string,
  inkColor: string,
): string {
  return `<!doctype html>
<html lang="zh-Hant">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <style>
    html, body, #map { margin: 0; padding: 0; width: 100%; height: 100%; }
    .pin-dot {
      width: 22px; height: 22px; border-radius: 50%;
      background: ${markerFillColor}; border: 3px solid ${inkColor};
      box-shadow: 0 3px 0 ${inkColor};
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <script>
    var map = L.map('map', { zoomControl: true }).setView([${initialLat}, ${initialLon}], 16);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap'
    }).addTo(map);
    var pinIcon = L.divIcon({ className: '', html: '<div class="pin-dot"></div>', iconSize: [22, 22], iconAnchor: [11, 11] });
    var marker = L.marker([${initialLat}, ${initialLon}], { draggable: true, icon: pinIcon }).addTo(map);
    function emitPick(latlng) {
      if (window.parent) {
        window.parent.postMessage({ source: 'what2eat-map', lat: latlng.lat, lon: latlng.lng }, '*');
      }
    }
    map.on('click', function(e) {
      marker.setLatLng(e.latlng);
      emitPick(e.latlng);
    });
    marker.on('dragend', function() {
      emitPick(marker.getLatLng());
    });
    window.addEventListener('message', function(ev) {
      if (!ev || !ev.data || ev.data.source !== 'what2eat-set-center') return;
      var lat = Number(ev.data.lat);
      var lon = Number(ev.data.lon);
      if (!isFinite(lat) || !isFinite(lon)) return;
      marker.setLatLng([lat, lon]);
      map.panTo([lat, lon], { animate: true });
    });
  </script>
</body>
</html>`;
}

export function InteractiveMapPicker({
  center,
  onPickCoordinates,
  height = 220,
}: InteractiveMapPickerProps): React.ReactElement {
  const theme = useAppTheme();
  const iframeRef = useRef<MapIframeRef | null>(null);
  const initialCenterRef = useRef({ lat: center.latitude, lon: center.longitude });

  const initialHtml = useMemo(
    () =>
      buildLeafletMapHtml(
        initialCenterRef.current.lat,
        initialCenterRef.current.lon,
        theme.primary,
        theme.ink,
      ),
    [theme.ink, theme.primary],
  );

  useEffect(() => {
    if (Platform.OS !== 'web') {
      return undefined;
    }
    const win = (
      globalThis as {
        window?: {
          addEventListener?: (
            type: string,
            cb: (ev: { data?: unknown }) => void,
          ) => void;
          removeEventListener?: (
            type: string,
            cb: (ev: { data?: unknown }) => void,
          ) => void;
        };
      }
    ).window;
    if (!win?.addEventListener || !win?.removeEventListener) {
      return undefined;
    }

    const handleMessage = (ev: { data?: unknown }) => {
      if (!isMapMessageRecord(ev.data) || ev.data.source !== 'what2eat-map') {
        return;
      }
      const lat = Number(ev.data.lat);
      const lon = Number(ev.data.lon);
      if (Number.isFinite(lat) && Number.isFinite(lon)) {
        onPickCoordinates(lat, lon);
      }
    };

    win.addEventListener('message', handleMessage);
    return () => {
      win.removeEventListener?.('message', handleMessage);
    };
  }, [onPickCoordinates]);

  useEffect(() => {
    if (Platform.OS !== 'web') {
      return;
    }
    iframeRef.current?.contentWindow?.postMessage(
      {
        source: 'what2eat-set-center',
        lat: center.latitude,
        lon: center.longitude,
      },
      '*',
    );
  }, [center.latitude, center.longitude]);

  if (Platform.OS !== 'web') {
    return (
      <AppBox
        bg="slateSurface"
        borderColor="slateBorder"
        borderWidth={1.5}
        radius={14}
        padding={spacing.md}
      >
        <AppText variant="caption" weight="bold">
          網頁版／PWA 支援直接點地圖選點
        </AppText>
        <AppText variant="label" tone="muted">
          手機瀏覽器開啟即可滑動地圖點擊大頭針；此處可直接搜尋地名、貼上座標或點下方地標。
        </AppText>
      </AppBox>
    );
  }

  return (
    <AppBox
      borderColor="ink"
      borderWidth={1.5}
      radius={14}
      bg="slateSurface"
      style={{ overflow: 'hidden', height }}
    >
      {React.createElement('iframe', {
        ref: iframeRef,
        title: '互動地圖選點',
        srcDoc: initialHtml,
        style: {
          width: '100%',
          height: '100%',
          border: 'none',
          display: 'block',
        },
      })}
    </AppBox>
  );
}
