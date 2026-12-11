import React, { useCallback, useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { ExternalLink, KeyRound, MapPin, Navigation, X } from 'lucide-react';
import { REGIONS } from '../data/koreaMap';
import { FOOD_CATEGORIES, isYouTubeChannel } from '../data/restaurants';
import { CulinaryTrail, RegionCode, Restaurant, UserNote } from '../types';

interface NaverRoadMapProps {
  restaurants: Restaurant[];
  allRestaurants: Restaurant[];
  userNotes: Record<string, UserNote>;
  selectedRegion: RegionCode | 'all';
  selectedRestaurantId: string | null;
  activeTrail: CulinaryTrail | null;
  onSelectRestaurant: (restaurant: Restaurant) => void;
  onShowToast?: (msg: string) => void;
}

type TileTheme = 'osm' | 'esriStreet' | 'satellite' | 'voyager' | 'dark';
type NaverMapType = 'NORMAL' | 'SATELLITE' | 'HYBRID' | 'TERRAIN';

const NAVER_KEY_STORAGE = 'korea-food-atlas:naver-map-client-id';

const TILE_CONFIGS: Record<
  TileTheme,
  { label: string; url: string; attribution: string; subdomains?: string }
> = {
  osm: {
    label: '한국어 도로',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
  },
  esriStreet: {
    label: '정밀 도로',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; Esri Street Map',
  },
  satellite: {
    label: '위성 사진',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; Esri World Imagery',
  },
  voyager: {
    label: '파스텔 지도',
    url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap &copy; CARTO',
    subdomains: 'abcd',
  },
  dark: {
    label: '다크 지도',
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap &copy; CARTO',
    subdomains: 'abcd',
  },
};

const CATEGORY_COLOR_MAP: Record<string, string> = Object.fromEntries(
  FOOD_CATEGORIES.map((c) => [c.id, c.color])
);

declare global {
  interface Window {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    naver?: any;
    navermap_authFailure?: () => void;
  }
}

function loadNaverMapsScript(clientId: string): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.naver?.maps) {
      resolve(true);
      return;
    }
    const existing = document.getElementById('naver-maps-sdk');
    if (existing) existing.remove();

    let settled = false;
    window.navermap_authFailure = () => {
      if (!settled) {
        settled = true;
        resolve(false);
      }
    };

    const script = document.createElement('script');
    script.id = 'naver-maps-sdk';
    // Support NCP Maps v3 (ncpKeyId is the current standard parameter)
    script.src = `https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId=${encodeURIComponent(clientId)}`;
    script.async = true;
    script.onload = () => {
      setTimeout(() => {
        if (!settled) {
          settled = true;
          resolve(Boolean(window.naver?.maps));
        }
      }, 300);
    };
    script.onerror = () => {
      if (!settled) {
        settled = true;
        resolve(false);
      }
    };
    document.head.appendChild(script);
  });
}

function buildPopupHtml(r: Restaurant, isPorco: boolean): string {
  const regionShort = REGIONS[r.region].shortName;
  const showsHtml = r.tvShows
    .map((show) => {
      const isYT = isYouTubeChannel(show);
      return `<span style="display:inline-block;padding:2px 6px;margin:2px 3px 0 0;border-radius:999px;background:${
        isYT ? '#fdecea' : '#f0e9db'
      };color:${isYT ? '#b91c1c' : '#1e1a16'};font-size:10.5px;font-weight:700;">${
        isYT ? '▶ ' : '📺 '
      }${show}</span>`;
    })
    .join('');

  const porcoBadge = isPorco
    ? `<span style="display:inline-block;padding:2px 7px;margin-right:5px;border-radius:999px;background:#03C75A;color:#fff;font-size:10.5px;font-weight:800;">N 포르코</span>`
    : '';
  const naverUrl = `https://map.naver.com/p/search/${encodeURIComponent(`${regionShort} ${r.name}`)}`;

  return `<div style="min-width:220px;max-width:270px;font-family:'Noto Sans KR',sans-serif;padding:2px;">
    <div style="font-size:11px;color:#8c8274;margin-bottom:2px;">${porcoBadge}${r.category} · ${regionShort} ${r.city}</div>
    <div style="font-weight:800;font-size:14.5px;color:#1e1a16;">${r.name}</div>
    <div style="font-size:11.5px;color:#5c5449;margin-top:2px;">${r.signatureMenu}</div>
    <div style="font-size:12px;font-weight:700;color:#c84b31;margin-top:5px;">📺 총 ${r.tvCount}회 방송·유튜브 소개</div>
    <div style="margin-top:4px;">${showsHtml}</div>
    <a href="${naverUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-flex;align-items:center;gap:4px;margin-top:8px;padding:5px 9px;border-radius:6px;background:#03C75A;color:#fff;font-size:11px;font-weight:700;text-decoration:none;">N 네이버 지도로 바로 열기 ↗</a>
  </div>`;
}

export const NaverRoadMap: React.FC<NaverRoadMapProps> = ({
  restaurants,
  allRestaurants,
  userNotes,
  selectedRegion,
  selectedRestaurantId,
  activeTrail,
  onSelectRestaurant,
  onShowToast,
}) => {
  const envKey = (import.meta.env.VITE_NAVER_MAP_CLIENT_ID as string | undefined) || '';
  const [naverClientId, setNaverClientId] = useState<string>(() => {
    try {
      return localStorage.getItem(NAVER_KEY_STORAGE) || envKey;
    } catch {
      return envKey;
    }
  });
  const [naverStatus, setNaverStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>(
    naverClientId ? 'loading' : 'idle'
  );
  const [naverMapType, setNaverMapType] = useState<NaverMapType>('NORMAL');
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [keyDraft, setKeyDraft] = useState(naverClientId);

  // Leaflet fallback state (always works immediately with zero API key!)
  const [tileTheme, setTileTheme] = useState<TileTheme>('osm');
  const tileErrorCountRef = useRef(0);

  // DOM & Map Refs
  const leafletElRef = useRef<HTMLDivElement>(null);
  const leafletMapRef = useRef<L.Map | null>(null);
  const leafletTileRef = useRef<L.TileLayer | null>(null);
  const leafletMarkersRef = useRef<L.LayerGroup | null>(null);
  const leafletTrailRef = useRef<L.LayerGroup | null>(null);

  const naverElRef = useRef<HTMLDivElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const naverMapRef = useRef<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const naverMarkersRef = useRef<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const naverPolylineRef = useRef<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const naverInfoWinRef = useRef<any>(null);

  // Load Naver Maps JS SDK if Client ID is provided
  useEffect(() => {
    if (!naverClientId.trim()) {
      setNaverStatus('idle');
      return;
    }
    let cancelled = false;
    setNaverStatus('loading');
    loadNaverMapsScript(naverClientId.trim()).then((ok) => {
      if (cancelled) return;
      if (ok) {
        setNaverStatus('ready');
        onShowToast?.('네이버 지도 API가 연결되었습니다!');
      } else {
        setNaverStatus('error');
        onShowToast?.(
          '네이버 지도 API 인증에 실패했습니다. Client ID와 서비스 URL(127.0.0.1:5173)을 확인해 주세요.'
        );
      }
    });
    return () => {
      cancelled = true;
    };
  }, [naverClientId, onShowToast]);

  // =========================================================================
  // ENGINE A: NATIVE NAVER MAPS JS API v3 (when Client ID is active)
  // =========================================================================
  const renderNaverMarkers = useCallback(() => {
    const map = naverMapRef.current;
    const naverMaps = window.naver?.maps;
    if (!map || !naverMaps) return;

    // Clear previous markers
    naverMarkersRef.current.forEach((m) => m.setMap(null));
    naverMarkersRef.current = [];

    const bounds = map.getBounds();
    const zoom = map.getZoom();

    const trailOrderMap = new Map<string, number>();
    if (activeTrail) {
      activeTrail.restaurantIds.forEach((id, idx) => trailOrderMap.set(id, idx + 1));
    }

    const inView = restaurants.filter((r) => {
      if (r.id === selectedRestaurantId) return true;
      if (!bounds) return true;
      return bounds.hasLatLng(new naverMaps.LatLng(r.coordinates.lat, r.coordinates.lng));
    });

    // Screen-space clustering for 2,300+ spots
    const proj = map.getProjection();
    const shouldCluster = !activeTrail && zoom < 13 && inView.length > 45;
    const clusterThreshold = zoom <= 8 ? 0.14 : zoom <= 10 ? 0.045 : 0.015;

    const singles: Restaurant[] = [];
    const clusters: { lat: number; lng: number; items: Restaurant[] }[] = [];

    if (!shouldCluster || !proj) {
      singles.push(...inView);
    } else {
      const used = new Set<number>();
      for (let i = 0; i < inView.length; i++) {
        if (inView[i].id === selectedRestaurantId) {
          used.add(i);
          singles.push(inView[i]);
        }
      }
      for (let i = 0; i < inView.length; i++) {
        if (used.has(i)) continue;
        const seed = inView[i];
        const members = [seed];
        used.add(i);
        for (let j = i + 1; j < inView.length; j++) {
          if (used.has(j)) continue;
          const cand = inView[j];
          const dLat = seed.coordinates.lat - cand.coordinates.lat;
          const dLng = (seed.coordinates.lng - cand.coordinates.lng) * 0.81;
          if (Math.hypot(dLat, dLng) <= clusterThreshold) {
            used.add(j);
            members.push(cand);
          }
        }
        if (members.length === 1) {
          singles.push(seed);
        } else {
          clusters.push({
            lat: members.reduce((s, m) => s + m.coordinates.lat, 0) / members.length,
            lng: members.reduce((s, m) => s + m.coordinates.lng, 0) / members.length,
            items: members,
          });
        }
      }
    }

    clusters.forEach((c) => {
      const size = Math.min(44, Math.round(28 + Math.sqrt(c.items.length) * 3.2));
      const marker = new naverMaps.Marker({
        position: new naverMaps.LatLng(c.lat, c.lng),
        map,
        icon: {
          content: `<div class="atlas-leaflet-pin" style="width:${size}px;height:${size}px;background:#1e1a16;border:2.5px solid #fffdf8;box-shadow:0 0 0 4px rgba(3,199,90,0.35), 0 4px 12px rgba(0,0,0,0.35);font-size:12px;">${c.items.length}</div>`,
          anchor: new naverMaps.Point(size / 2, size / 2),
        },
      });
      naverMaps.Event.addListener(marker, 'click', () => {
        map.morph(new naverMaps.LatLng(c.lat, c.lng), Math.min(16, map.getZoom() + 2));
      });
      naverMarkersRef.current.push(marker);
    });

    singles.forEach((r) => {
      const note = userNotes[r.id];
      const isVisited = Boolean(note?.visited);
      const isPorco = Boolean(
        r.personalLabels?.includes('포르코') || note?.labels?.includes('포르코')
      );
      const isSelected = selectedRestaurantId === r.id;
      const trailOrder = trailOrderMap.get(r.id);

      const bg = isPorco ? '#03C75A' : CATEGORY_COLOR_MAP[r.category] || '#5C5449';
      const baseSize = Math.min(34, Math.round(21 + Math.sqrt(r.tvCount) * 2.1));
      const size = isSelected ? baseSize + 5 : isPorco ? Math.max(26, baseSize) : baseSize;
      const label = trailOrder ? String(trailOrder) : isPorco ? 'N' : String(r.tvCount);

      const marker = new naverMaps.Marker({
        position: new naverMaps.LatLng(r.coordinates.lat, r.coordinates.lng),
        map,
        zIndex: isSelected ? 220 : isPorco ? 150 : r.tvCount,
        icon: {
          content: `<div class="atlas-leaflet-pin" title="${isPorco ? '[포르코] ' : ''}${r.name} (${r.tvCount}회)" style="width:${size}px;height:${size}px;background:${bg};${
            isSelected
              ? 'box-shadow:0 0 0 4px rgba(200,75,49,0.45), 0 4px 12px rgba(0,0,0,0.4);'
              : isPorco
                ? 'box-shadow:0 0 0 3px rgba(3,199,90,0.4), 0 3px 10px rgba(0,0,0,0.35);'
                : isVisited
                  ? 'box-shadow:0 0 0 3px #03C75A, 0 3px 10px rgba(0,0,0,0.3);'
                  : ''
          }">${label}</div>`,
          anchor: new naverMaps.Point(size / 2, size / 2),
        },
      });

      naverMaps.Event.addListener(marker, 'click', () => {
        onSelectRestaurant(r);
        if (naverInfoWinRef.current) {
          naverInfoWinRef.current.setContent(buildPopupHtml(r, isPorco));
          naverInfoWinRef.current.open(map, marker);
        }
      });

      naverMarkersRef.current.push(marker);
    });
  }, [restaurants, userNotes, selectedRestaurantId, activeTrail, onSelectRestaurant]);

  useEffect(() => {
    if (naverStatus !== 'ready' || !naverElRef.current || !window.naver?.maps) return;
    const naverMaps = window.naver.maps;
    const map = new naverMaps.Map(naverElRef.current, {
      center: new naverMaps.LatLng(36.35, 127.85),
      zoom: 7,
      zoomControl: true,
      zoomControlOptions: { position: naverMaps.Position.RIGHT_BOTTOM },
    });
    naverInfoWinRef.current = new naverMaps.InfoWindow({
      borderWidth: 1,
      borderColor: '#d8cfc0',
      backgroundColor: '#fffdf8',
      anchorSize: new naverMaps.Size(12, 10),
    });
    naverMapRef.current = map;

    const listener = naverMaps.Event.addListener(map, 'idle', () => {
      renderNaverMarkers();
    });

    return () => {
      naverMaps.Event.removeListener(listener);
      naverMarkersRef.current.forEach((m) => m.setMap(null));
      naverMarkersRef.current = [];
      if (naverPolylineRef.current) naverPolylineRef.current.setMap(null);
      map.destroy();
      naverMapRef.current = null;
    };
  }, [naverStatus, renderNaverMarkers]);

  useEffect(() => {
    if (naverStatus === 'ready') renderNaverMarkers();
  }, [naverStatus, renderNaverMarkers]);

  useEffect(() => {
    const map = naverMapRef.current;
    const naverMaps = window.naver?.maps;
    if (!map || !naverMaps) return;
    map.setMapTypeId(naverMaps.MapTypeId[naverMapType]);
  }, [naverMapType]);

  // Naver trail polyline
  useEffect(() => {
    const map = naverMapRef.current;
    const naverMaps = window.naver?.maps;
    if (!map || !naverMaps) return;
    if (naverPolylineRef.current) {
      naverPolylineRef.current.setMap(null);
      naverPolylineRef.current = null;
    }
    if (!activeTrail) return;
    const byId = new Map(allRestaurants.map((r) => [r.id, r]));
    const path = activeTrail.restaurantIds
      .map((id) => byId.get(id))
      .filter((r): r is Restaurant => Boolean(r))
      .map((r) => new naverMaps.LatLng(r.coordinates.lat, r.coordinates.lng));
    if (path.length >= 2) {
      naverPolylineRef.current = new naverMaps.Polyline({
        map,
        path,
        strokeColor: activeTrail.color,
        strokeWeight: 4,
        strokeStyle: 'shortdash',
      });
    }
  }, [activeTrail, allRestaurants, naverStatus]);

  // Naver region & restaurant focus
  useEffect(() => {
    const map = naverMapRef.current;
    const naverMaps = window.naver?.maps;
    if (!map || !naverMaps) return;
    if (selectedRegion === 'all') {
      map.morph(new naverMaps.LatLng(36.35, 127.85), 7);
    } else {
      const meta = REGIONS[selectedRegion];
      const zoom =
        ['seoul', 'busan', 'daegu', 'daejeon', 'gwangju', 'incheon'].includes(selectedRegion)
          ? 11
          : 9;
      map.morph(new naverMaps.LatLng(meta.center.lat, meta.center.lng), zoom);
    }
  }, [selectedRegion, naverStatus]);

  useEffect(() => {
    const map = naverMapRef.current;
    const naverMaps = window.naver?.maps;
    if (!map || !naverMaps || !selectedRestaurantId) return;
    const found = allRestaurants.find((r) => r.id === selectedRestaurantId);
    if (found) {
      map.morph(
        new naverMaps.LatLng(found.coordinates.lat, found.coordinates.lng),
        Math.max(map.getZoom(), 14)
      );
    }
  }, [selectedRestaurantId, allRestaurants, naverStatus]);

  // =========================================================================
  // ENGINE B: INSTANT KOREAN ROAD MAP (Leaflet + OSM/Esri/Carto with fallback)
  // =========================================================================
  const renderLeafletMarkers = useCallback(() => {
    const map = leafletMapRef.current;
    const markersLayer = leafletMarkersRef.current;
    if (!map || !markersLayer) return;

    markersLayer.clearLayers();

    const bounds = map.getBounds().pad(0.2);
    const zoom = map.getZoom();

    const trailOrderMap = new Map<string, number>();
    if (activeTrail) {
      activeTrail.restaurantIds.forEach((id, idx) => trailOrderMap.set(id, idx + 1));
    }

    const inView = restaurants.filter(
      (r) =>
        r.id === selectedRestaurantId ||
        bounds.contains([r.coordinates.lat, r.coordinates.lng])
    );

    const shouldCluster = !activeTrail && zoom < 13 && inView.length > 45;
    const clusterPixelRadius = zoom <= 8 ? 38 : zoom <= 10 ? 34 : 28;

    const singles: Restaurant[] = [];
    const clusters: { lat: number; lng: number; items: Restaurant[] }[] = [];

    if (!shouldCluster) {
      singles.push(...inView);
    } else {
      const projected = inView.map((r) => ({
        r,
        pt: map.latLngToLayerPoint([r.coordinates.lat, r.coordinates.lng]),
      }));
      const used = new Set<number>();

      for (let i = 0; i < projected.length; i++) {
        if (projected[i].r.id === selectedRestaurantId) {
          used.add(i);
          singles.push(projected[i].r);
        }
      }

      for (let i = 0; i < projected.length; i++) {
        if (used.has(i)) continue;
        const seed = projected[i];
        const members = [seed];
        used.add(i);

        for (let j = i + 1; j < projected.length; j++) {
          if (used.has(j)) continue;
          const cand = projected[j];
          const dx = seed.pt.x - cand.pt.x;
          const dy = seed.pt.y - cand.pt.y;
          if (dx * dx + dy * dy <= clusterPixelRadius * clusterPixelRadius) {
            used.add(j);
            members.push(cand);
          }
        }

        if (members.length === 1) {
          singles.push(seed.r);
        } else {
          clusters.push({
            lat: members.reduce((s, m) => s + m.r.coordinates.lat, 0) / members.length,
            lng: members.reduce((s, m) => s + m.r.coordinates.lng, 0) / members.length,
            items: members.map((m) => m.r),
          });
        }
      }
    }

    clusters.forEach((c) => {
      const size = Math.min(44, Math.round(28 + Math.sqrt(c.items.length) * 3.2));
      const icon = L.divIcon({
        className: '',
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
        html: `<div class="atlas-leaflet-pin" style="width:${size}px;height:${size}px;background:#1e1a16;border:2.5px solid #fffdf8;box-shadow:0 0 0 4px rgba(200,75,49,0.28), 0 4px 12px rgba(0,0,0,0.35);font-size:12px;">${c.items.length}</div>`,
      });
      const marker = L.marker([c.lat, c.lng], { icon })
        .addTo(markersLayer)
        .on('click', () => {
          map.flyTo([c.lat, c.lng], Math.min(15, map.getZoom() + 2), { duration: 0.45 });
        });
      marker.bindTooltip(
        `<strong>${REGIONS[c.items[0].region].shortName} 일대 ${c.items.length}곳</strong><br/><span style="font-size:11px;opacity:0.85">클릭하여 확대 보기</span>`,
        { direction: 'top', offset: [0, -14] }
      );
    });

    singles.forEach((r) => {
      const note = userNotes[r.id];
      const isVisited = Boolean(note?.visited);
      const isPorco = Boolean(
        r.personalLabels?.includes('포르코') || note?.labels?.includes('포르코')
      );
      const isSelected = selectedRestaurantId === r.id;
      const trailOrder = trailOrderMap.get(r.id);

      const bg = isPorco ? '#03C75A' : CATEGORY_COLOR_MAP[r.category] || '#5C5449';
      const baseSize = Math.min(34, Math.round(21 + Math.sqrt(r.tvCount) * 2.1));
      const size = isSelected ? baseSize + 5 : isPorco ? Math.max(26, baseSize) : baseSize;
      const label = trailOrder ? String(trailOrder) : isPorco ? 'N' : String(r.tvCount);

      const icon = L.divIcon({
        className: '',
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
        html: `<div class="atlas-leaflet-pin" style="width:${size}px;height:${size}px;background:${bg};${
          isSelected
            ? 'box-shadow:0 0 0 4px rgba(200,75,49,0.45), 0 4px 12px rgba(0,0,0,0.4);'
            : isPorco
              ? 'box-shadow:0 0 0 3px rgba(3,199,90,0.4), 0 3px 10px rgba(0,0,0,0.35);'
              : isVisited
                ? 'box-shadow:0 0 0 3px #2D5A4C, 0 3px 10px rgba(0,0,0,0.3);'
                : ''
        }">${label}</div>`,
      });

      const marker = L.marker([r.coordinates.lat, r.coordinates.lng], {
        icon,
        zIndexOffset: isSelected ? 500 : isPorco ? 250 : 0,
      })
        .addTo(markersLayer)
        .on('click', () => onSelectRestaurant(r));

      marker.bindPopup(buildPopupHtml(r, isPorco), { closeButton: false });
      marker.bindTooltip(
        `${isPorco ? '<span style="color:#03C75A;font-weight:800">[N 포르코]</span> ' : ''}<strong>${r.name}</strong> <span style="color:#c84b31;font-weight:700">${r.tvCount}회</span><br/><span style="font-size:11px;opacity:0.85">${r.tvShows.slice(0, 3).join(', ')}</span>`,
        { direction: 'top', offset: [0, -12] }
      );
    });
  }, [restaurants, userNotes, selectedRestaurantId, activeTrail, onSelectRestaurant]);

  // Initialize Leaflet only when native Naver SDK is not active
  useEffect(() => {
    if (naverStatus === 'ready' || !leafletElRef.current) return;

    const map = L.map(leafletElRef.current, {
      center: [36.25, 127.85],
      zoom: 7,
      zoomControl: false,
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    leafletMarkersRef.current = L.layerGroup().addTo(map);
    leafletTrailRef.current = L.layerGroup().addTo(map);
    leafletMapRef.current = map;

    // Guarantee crisp tile layout after flex mount / container resize
    const resizeTimer = window.setTimeout(() => map.invalidateSize(), 120);
    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(leafletElRef.current);

    return () => {
      window.clearTimeout(resizeTimer);
      ro.disconnect();
      leafletTileRef.current = null;
      leafletMarkersRef.current = null;
      leafletTrailRef.current = null;
      map.remove();
      leafletMapRef.current = null;
    };
  }, [naverStatus]);

  // Attach tile layer with automatic fallback if a tile server is blocked
  useEffect(() => {
    const map = leafletMapRef.current;
    if (!map || naverStatus === 'ready') return;

    if (leafletTileRef.current) {
      map.removeLayer(leafletTileRef.current);
      leafletTileRef.current = null;
    }

    tileErrorCountRef.current = 0;
    const cfg = TILE_CONFIGS[tileTheme];
    const layer = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      subdomains: cfg.subdomains || 'abc',
      maxZoom: 19,
      crossOrigin: true,
    });

    layer.on('tileerror', () => {
      tileErrorCountRef.current += 1;
      if (tileErrorCountRef.current === 4 && tileTheme === 'osm') {
        setTileTheme('esriStreet');
      } else if (tileErrorCountRef.current === 4 && tileTheme === 'esriStreet') {
        setTileTheme('voyager');
      }
    });

    layer.addTo(map);
    leafletTileRef.current = layer;
    map.invalidateSize();

    return () => {
      if (leafletMapRef.current && layer) {
        leafletMapRef.current.removeLayer(layer);
      }
    };
  }, [tileTheme, naverStatus]);

  useEffect(() => {
    const map = leafletMapRef.current;
    if (!map || naverStatus === 'ready') return;
    renderLeafletMarkers();
    map.on('moveend zoomend', renderLeafletMarkers);
    return () => {
      map.off('moveend zoomend', renderLeafletMarkers);
    };
  }, [renderLeafletMarkers, naverStatus]);

  useEffect(() => {
    const map = leafletMapRef.current;
    const trailLayer = leafletTrailRef.current;
    if (!map || !trailLayer || naverStatus === 'ready') return;
    trailLayer.clearLayers();
    if (!activeTrail) return;

    const byId = new Map(allRestaurants.map((r) => [r.id, r]));
    const latlngs: [number, number][] = [];
    activeTrail.restaurantIds.forEach((id) => {
      const r = byId.get(id);
      if (r) latlngs.push([r.coordinates.lat, r.coordinates.lng]);
    });
    if (latlngs.length >= 2) {
      L.polyline(latlngs, {
        color: activeTrail.color,
        weight: 4,
        dashArray: '8 8',
        opacity: 0.9,
      }).addTo(trailLayer);
      map.fitBounds(L.latLngBounds(latlngs).pad(0.25), { duration: 0.6 });
    }
  }, [activeTrail, allRestaurants, naverStatus]);

  useEffect(() => {
    const map = leafletMapRef.current;
    if (!map || naverStatus === 'ready') return;
    if (selectedRegion === 'all') {
      map.flyTo([36.25, 127.85], 7, { duration: 0.6 });
    } else {
      const meta = REGIONS[selectedRegion];
      const zoom = ['seoul', 'busan', 'daegu', 'daejeon', 'gwangju', 'incheon'].includes(
        selectedRegion
      )
        ? 11
        : 9;
      map.flyTo([meta.center.lat, meta.center.lng], zoom, { duration: 0.6 });
    }
  }, [selectedRegion, naverStatus]);

  useEffect(() => {
    const map = leafletMapRef.current;
    if (!map || !selectedRestaurantId || naverStatus === 'ready') return;
    const found = allRestaurants.find((r) => r.id === selectedRestaurantId);
    if (found) {
      map.flyTo([found.coordinates.lat, found.coordinates.lng], Math.max(map.getZoom(), 14), {
        duration: 0.55,
      });
    }
  }, [selectedRestaurantId, allRestaurants, naverStatus]);

  // Build direct Naver Map URL for current selection or region
  const activeRestaurant = selectedRestaurantId
    ? allRestaurants.find((r) => r.id === selectedRestaurantId)
    : null;
  const naverDirectUrl = activeRestaurant
    ? `https://map.naver.com/p/search/${encodeURIComponent(
        `${REGIONS[activeRestaurant.region].shortName} ${activeRestaurant.name}`
      )}`
    : selectedRegion !== 'all'
      ? `https://map.naver.com/p/search/${encodeURIComponent(
          `${REGIONS[selectedRegion].name} 방송 맛집`
        )}`
      : 'https://map.naver.com/p/';

  const handleSaveNaverKey = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = keyDraft.trim();
    try {
      if (cleaned) localStorage.setItem(NAVER_KEY_STORAGE, cleaned);
      else localStorage.removeItem(NAVER_KEY_STORAGE);
    } catch {
      // ignore
    }
    setNaverClientId(cleaned);
    setShowKeyModal(false);
    if (!cleaned) {
      onShowToast?.('네이버 지도 API 키를 해제하고 기본 한국어 도로 지도로 전환했습니다.');
    }
  };

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      {naverStatus === 'ready' ? (
        <div ref={naverElRef} style={{ width: '100%', height: '100%' }} />
      ) : (
        <div ref={leafletElRef} style={{ width: '100%', height: '100%' }} />
      )}

      {/* Map Style & Naver Map Integration Toolbar */}
      <div className="street-style-bar">
        {naverStatus === 'ready' ? (
          <>
            <span className="naver-live-badge">N 네이버 지도 연동됨</span>
            {(['NORMAL', 'SATELLITE', 'HYBRID', 'TERRAIN'] as NaverMapType[]).map((t) => (
              <button
                key={t}
                type="button"
                className={`street-style-btn ${naverMapType === t ? 'active' : ''}`}
                onClick={() => setNaverMapType(t)}
              >
                {t === 'NORMAL'
                  ? '일반'
                  : t === 'SATELLITE'
                    ? '위성'
                    : t === 'HYBRID'
                      ? '겹쳐보기'
                      : '지형'}
              </button>
            ))}
          </>
        ) : (
          <>
            {(Object.keys(TILE_CONFIGS) as TileTheme[]).map((theme) => (
              <button
                key={theme}
                type="button"
                className={`street-style-btn ${tileTheme === theme ? 'active' : ''}`}
                onClick={() => setTileTheme(theme)}
              >
                {TILE_CONFIGS[theme].label}
              </button>
            ))}
          </>
        )}

        <span className="street-divider" />

        <button
          type="button"
          className={`street-naver-btn ${naverStatus === 'ready' ? 'connected' : ''}`}
          onClick={() => {
            setKeyDraft(naverClientId);
            setShowKeyModal(true);
          }}
          title="네이버 클라우드 플랫폼(NCP) Maps Client ID를 입력해 공식 네이버 지도를 직접 띄웁니다"
        >
          <KeyRound size={12} />
          {naverStatus === 'ready' ? '네이버 키 변경' : 'N 네이버 지도 키 연동'}
        </button>

        <a
          href={naverDirectUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="street-naver-link"
          title="현재 선택한 맛집/지역을 네이버 지도에서 바로 열기"
        >
          <Navigation size={11} />
          네이버 지도 열기
          <ExternalLink size={10} />
        </a>
      </div>

      {/* Naver Map API Key Setup Modal */}
      {showKeyModal && (
        <div className="modal-backdrop" onClick={() => setShowKeyModal(false)}>
          <div
            className="modal-card"
            style={{ width: 520 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: 6,
                    background: '#03C75A',
                    color: '#fff',
                    fontWeight: 900,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 14,
                  }}
                >
                  N
                </span>
                <h3 className="modal-title" style={{ fontSize: 16 }}>
                  공식 네이버 지도 API 연동 설정
                </h3>
              </div>
              <button
                className="btn btn-ghost"
                onClick={() => setShowKeyModal(false)}
                aria-label="닫기"
              >
                <X size={17} />
              </button>
            </div>

            <form onSubmit={handleSaveNaverKey}>
              <div style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                <p style={{ fontSize: 12.5, lineHeight: 1.6, color: 'var(--ink-muted)' }}>
                  네이버 클라우드 플랫폼(NCP)에서 발급받은 <strong>Maps Client ID</strong>를
                  입력하면 앱 화면 안에서 <strong>공식 네이버 지도(일반·위성·하이브리드·지형)</strong>가
                  즉시 실행됩니다. (키는 브라우저 로컬에만 안전하게 저장됩니다.)
                </p>

                <div
                  style={{
                    background: 'var(--bg-paper)',
                    border: '1px solid var(--border)',
                    borderRadius: 10,
                    padding: '10px 12px',
                    fontSize: 12,
                    color: 'var(--ink-muted)',
                    lineHeight: 1.65,
                  }}
                >
                  <div style={{ fontWeight: 700, color: 'var(--ink)', marginBottom: 4 }}>
                    <MapPin size={12} style={{ verticalAlign: -1, marginRight: 4 }} />
                    1분 발급 방법 (무료 월 600만 건 제공)
                  </div>
                  1. Naver Cloud Platform 콘솔 → <strong>AI·NAVER API → Maps → Web Dynamic Map</strong> 신청
                  <br />
                  2. Web 서비스 URL에 <code>http://127.0.0.1:5173</code> 및{' '}
                  <code>http://localhost:5173</code> 등록
                  <br />
                  3. 발급된 <strong>Client ID</strong>를 아래에 붙여넣기
                </div>

                <div className="form-field">
                  <label className="form-label">Naver Maps Client ID (ncpKeyId)</label>
                  <input
                    className="form-input"
                    placeholder="예: ab12cd34ef (비우고 저장하면 기본 한국어 도로 지도 사용)"
                    value={keyDraft}
                    onChange={(e) => setKeyDraft(e.target.value)}
                  />
                </div>

                {naverStatus === 'error' && (
                  <div
                    style={{
                      fontSize: 12,
                      color: '#b4161b',
                      background: '#fff5f5',
                      border: '1px solid rgba(204,24,30,0.25)',
                      padding: '8px 10px',
                      borderRadius: 8,
                    }}
                  >
                    인증에 실패했습니다. Client ID가 정확한지, 그리고 Web 서비스 URL에{' '}
                    <code>http://127.0.0.1:5173</code>가 등록되어 있는지 확인해 주세요.
                  </div>
                )}
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn"
                  onClick={() => setShowKeyModal(false)}
                >
                  닫기
                </button>
                <button
                  type="submit"
                  className="btn"
                  style={{ background: '#03C75A', borderColor: '#03C75A', color: '#fff' }}
                >
                  네이버 지도 적용하기
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
