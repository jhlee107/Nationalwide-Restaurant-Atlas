import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Layers, LocateFixed } from 'lucide-react';
import { REGIONS } from '../data/koreaMap';
import { FOOD_CATEGORIES } from '../data/catalog';
import { CulinaryTrail, RegionCode, Restaurant, UserNote } from '../types';
import { restaurantIsNaverStarred } from '../utils/naver';
import { UserLocation } from '../utils/geo';

interface NaverRoadMapProps {
  restaurants: Restaurant[];
  allRestaurants: Restaurant[];
  userNotes: Record<string, UserNote>;
  selectedRegion: RegionCode | 'all';
  selectedDistrict: string;
  selectedRestaurantId: string | null;
  activeTrail: CulinaryTrail | null;
  detailOpen?: boolean;
  /** 현재 위치(GPS). 값이 바뀌면 지도에 마커·정확도 원을 그리고 그곳으로 이동한다. */
  userLocation?: UserLocation | null;
  /** GPS 위치를 요청하는 중인지(버튼 로딩 표시) */
  locating?: boolean;
  onRequestLocation?: () => void;
  onSelectRestaurant: (restaurant: Restaurant) => void;
  onSelectRegion?: (region: RegionCode) => void;
  onSelectDistrict?: (district: string) => void;
  /** 지도 빈 곳을 우클릭(PC) / 길게 누르기(모바일)하면 그 좌표를 알려 준다. */
  onPickLocation?: (lat: number, lng: number) => void;
}

type BaseLayer = 'road' | 'satellite';

const CATEGORY_COLOR: Record<string, string> = Object.fromEntries(
  FOOD_CATEGORIES.map((c) => [c.id, c.color])
);

const TILE: Record<BaseLayer, { url: string; attribution: string; subdomains?: string }> = {
  // Permissively licensed Korean-language road tiles (no API key required).
  road: {
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap',
  },
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: '&copy; Esri World Imagery',
  },
};

const FALLBACK_ROAD = {
  url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png',
  attribution: '&copy; OpenStreetMap &copy; CARTO',
  subdomains: 'abcd',
};

const NATIONAL_CENTER: [number, number] = [36.35, 127.85];
const KOREA_BOUNDS = L.latLngBounds([
  [33.05, 124.4],
  [38.65, 132.0],
]);

function nationalZoom(): number {
  if (typeof window === 'undefined') return 7;
  return window.innerWidth >= 1000 ? 8 : 7;
}

/** Nudge the national view down a little so the floating top bar doesn't cover Seoul. */
function nationalOffsetY(): number {
  if (typeof window === 'undefined') return 0;
  return window.innerWidth >= 761 ? -64 : -28;
}
const METRO_REGIONS: RegionCode[] = [
  'seoul',
  'busan',
  'daegu',
  'daejeon',
  'gwangju',
  'incheon',
];

interface SpotCluster {
  lat: number;
  lng: number;
  items: Restaurant[];
}

/**
 * Single-pass grid clustering in screen space. O(n) instead of the old O(n²)
 * pairwise merge, which was the zoom-out bottleneck with ~2,800 spots.
 */
function clusterByGrid(
  items: Restaurant[],
  project: (r: Restaurant) => L.Point,
  cellPx: number
): { singles: Restaurant[]; clusters: SpotCluster[] } {
  const buckets = new Map<string, Restaurant[]>();
  for (const r of items) {
    const p = project(r);
    const key = `${Math.floor(p.x / cellPx)}:${Math.floor(p.y / cellPx)}`;
    const bucket = buckets.get(key);
    if (bucket) bucket.push(r);
    else buckets.set(key, [r]);
  }

  const singles: Restaurant[] = [];
  const clusters: SpotCluster[] = [];
  for (const bucket of buckets.values()) {
    if (bucket.length === 1) {
      singles.push(bucket[0]);
      continue;
    }
    let lat = 0;
    let lng = 0;
    for (const r of bucket) {
      lat += r.coordinates.lat;
      lng += r.coordinates.lng;
    }
    clusters.push({ lat: lat / bucket.length, lng: lng / bucket.length, items: bucket });
  }
  return { singles, clusters };
}

function dominantRegions(items: Restaurant[]): string {
  const counts = new Map<RegionCode, number>();
  for (const r of items) counts.set(r.region, (counts.get(r.region) ?? 0) + 1);
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([code]) => REGIONS[code].shortName)
    .join('·');
}

export const NaverRoadMap: React.FC<NaverRoadMapProps> = ({
  restaurants,
  allRestaurants,
  userNotes,
  selectedRegion,
  selectedDistrict,
  selectedRestaurantId,
  activeTrail,
  detailOpen = false,
  userLocation = null,
  locating = false,
  onRequestLocation,
  onSelectRestaurant,
  onSelectRegion,
  onSelectDistrict,
  onPickLocation,
}) => {
  const [baseLayer, setBaseLayer] = useState<BaseLayer>('road');
  const [tileFallback, setTileFallback] = useState(false);
  const [showLayerMenu, setShowLayerMenu] = useState(false);

  const elRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileRef = useRef<L.TileLayer | null>(null);
  const markerLayerRef = useRef<L.LayerGroup | null>(null);
  const trailLayerRef = useRef<L.LayerGroup | null>(null);
  const userLayerRef = useRef<L.LayerGroup | null>(null);
  const frameRef = useRef<number | null>(null);
  const tileErrorRef = useRef(0);
  const tileLoadRef = useRef(0);

  // Keep the latest render inputs in refs so the map's event handler stays stable.
  const dataRef = useRef({
    restaurants,
    allRestaurants,
    userNotes,
    selectedRestaurantId,
    activeTrail,
    onSelectRestaurant,
  });
  dataRef.current = {
    restaurants,
    allRestaurants,
    userNotes,
    selectedRestaurantId,
    activeTrail,
    onSelectRestaurant,
  };

  // 지도 선택 콜백은 맵 이벤트 핸들러가 한 번만 등록되도록 ref로 최신값을 본다.
  const pickLocationRef = useRef(onPickLocation);
  pickLocationRef.current = onPickLocation;
  const lastPickAtRef = useRef(0);

  const isNarrow = () =>
    typeof window !== 'undefined' && window.matchMedia('(max-width: 700px)').matches;

  const markerStyle = useCallback((r: Restaurant, note?: UserNote) => {
    const isPorco = restaurantIsNaverStarred(r, note);
    const selected = dataRef.current.selectedRestaurantId === r.id;
    const order = dataRef.current.activeTrail?.restaurantIds.indexOf(r.id) ?? -1;
    const bg = isPorco ? '#03C75A' : CATEGORY_COLOR[r.category] || '#5C5449';
    const base = Math.min(32, Math.round(20 + Math.sqrt(r.tvCount) * 2.2));
    const size = selected ? base + 6 : isPorco ? Math.max(26, base) : base;
    const label = order >= 0 ? String(order + 1) : isPorco ? '★' : String(r.tvCount);
    const ring = selected
      ? 'box-shadow:0 0 0 4px rgba(200,75,49,.5),0 4px 12px rgba(0,0,0,.4);'
      : isPorco
        ? 'box-shadow:0 0 0 3px rgba(3,199,90,.35),0 3px 10px rgba(0,0,0,.3);'
        : note?.visited
          ? 'box-shadow:0 0 0 3px rgba(3,199,90,.85),0 3px 10px rgba(0,0,0,.28);'
          : '';
    const extra = [note?.bookmarked ? 'is-bookmarked' : '', selected ? 'is-selected' : '']
      .filter(Boolean)
      .join(' ');
    return { bg, size, label, ring, extra, isPorco };
  }, []);

  const renderMarkers = useCallback(() => {
    const map = mapRef.current;
    const layer = markerLayerRef.current;
    if (!map || !layer) return;

    const { restaurants: spots, userNotes: notes } = dataRef.current;
    layer.clearLayers();

    const zoom = map.getZoom();
    const bounds = map.getBounds().pad(0.05);
    const projectPoint = (r: Restaurant) =>
      map.project([r.coordinates.lat, r.coordinates.lng], zoom);

    // --- Tiers -------------------------------------------------------------
    // z<=8  : nationwide aggregate bubbles (grid, ~108px cells)
    // z9-10 : city/district bubbles, viewport only (grid, ~64px cells)
    // z11-12: dense grid clustering inside the viewport
    // z>=13 : individual pins inside the viewport (grid fallback above 400)
    let inPlay: Restaurant[];
    let cellPx: number;
    if (zoom <= 8) {
      inPlay = spots;
      cellPx = 150;
    } else if (zoom <= 10) {
      inPlay = spots.filter((r) => bounds.contains([r.coordinates.lat, r.coordinates.lng]));
      cellPx = zoom === 9 ? 130 : 110;
    } else if (zoom <= 12) {
      inPlay = spots.filter((r) => bounds.contains([r.coordinates.lat, r.coordinates.lng]));
      cellPx = zoom <= 11 ? 80 : 55;
    } else {
      inPlay = spots.filter((r) => bounds.contains([r.coordinates.lat, r.coordinates.lng]));
      cellPx = 0;
    }

    const selected = dataRef.current.selectedRestaurantId
      ? dataRef.current.allRestaurants.find(
          (r) => r.id === dataRef.current.selectedRestaurantId
        )
      : null;
    if (selected && !inPlay.some((r) => r.id === selected.id)) inPlay = [...inPlay, selected];

    let singles: Restaurant[] = [];
    let clusters: SpotCluster[] = [];
    if (cellPx === 0 && inPlay.length <= 260) {
      singles = inPlay;
    } else {
      // Hard cap on DOM nodes: widen the grid until the number of groups is sane.
      let cell = cellPx === 0 ? 44 : cellPx;
      let result = clusterByGrid(inPlay, projectPoint, cell);
      let groups = result.singles.length + result.clusters.length;
      let guard = 0;
      while (groups > 220 && guard < 3) {
        cell *= 1.8;
        result = clusterByGrid(inPlay, projectPoint, cell);
        groups = result.singles.length + result.clusters.length;
        guard += 1;
      }
      singles = result.singles;
      clusters = result.clusters;
    }

    // --- Cluster bubbles (one divIcon each, no canvas) ----------------------
    for (const c of clusters) {
      const count = c.items.length;
      const size =
        count < 5
          ? 30
          : Math.min(62, Math.round(34 + Math.sqrt(count) * 3.2));
      const areaName =
        zoom <= 10 ? dominantRegions(c.items) : c.items[0].city.split(' ')[0] || dominantRegions(c.items);
      const showName =
        zoom <= 8 ? count >= 45 : zoom <= 10 ? count >= 18 : true;
      const icon = L.divIcon({
        className: '',
        iconSize: [size, size + (showName ? 16 : 0)],
        iconAnchor: [size / 2, size / 2],
        html: `<div class="map-cluster-wrap">
            <div class="map-cluster" style="width:${size}px;height:${size}px;">
              <span class="map-cluster-count">${count.toLocaleString()}</span>
            </div>
            ${showName ? `<span class="map-cluster-name">${areaName}</span>` : ''}
          </div>`,
      });
      const marker = L.marker([c.lat, c.lng], {
        icon,
        keyboard: true,
        title: `${areaName} 맛집 ${count}곳`,
        zIndexOffset: count,
      })
        .addTo(layer)
        .on('click', () => {
          const targetZoom = Math.min(16, map.getZoom() + (zoom <= 8 ? 2 : 1));
          map.flyTo([c.lat, c.lng], targetZoom, { duration: 0.5 });
        });

      const names = c.items
        .slice()
        .sort((a, b) => b.tvCount - a.tvCount)
        .slice(0, 3)
        .map((r) => r.name)
        .join(' · ');
      marker.bindTooltip(
        `<strong>${areaName} ${count}곳</strong><br/><span class="map-tip-sub">${names}${
          count > 3 ? ' 외' : ''
        }</span>`,
        { direction: 'top', offset: [0, -size / 2 - 6], opacity: 1 }
      );
    }

    // --- Individual pins ----------------------------------------------------
    for (const r of singles) {
      const style = markerStyle(r, notes[r.id]);
      const icon = L.divIcon({
        className: '',
        iconSize: [style.size, style.size],
        iconAnchor: [style.size / 2, style.size / 2],
        html: `<div class="atlas-pin ${style.extra}" style="width:${style.size}px;height:${style.size}px;background:${style.bg};${style.ring}">${style.label}</div>`,
      });
      const marker = L.marker([r.coordinates.lat, r.coordinates.lng], {
        icon,
        title: `${r.name} · 방송 ${r.tvCount}회`,
        zIndexOffset: dataRef.current.selectedRestaurantId === r.id ? 1000 : r.tvCount * 2,
      })
        .addTo(layer)
        .on('click', () => dataRef.current.onSelectRestaurant(r));
      marker.bindTooltip(
        `<strong>${style.isPorco ? '★ ' : ''}${r.name}</strong> <span class="map-tip-sub">방송 ${r.tvCount}회</span>`,
        { direction: 'top', offset: [0, -style.size / 2 - 2], opacity: 1 }
      );
    }
  }, [markerStyle]);

  const scheduleRender = useCallback(() => {
    if (frameRef.current !== null) return;
    frameRef.current = window.requestAnimationFrame(() => {
      frameRef.current = null;
      renderMarkers();
    });
  }, [renderMarkers]);

  // --- Map bootstrap (once) ------------------------------------------------
  useEffect(() => {
    if (!elRef.current || mapRef.current) return;

    const initialZoom = nationalZoom();
    const map = L.map(elRef.current, {
      center: NATIONAL_CENTER,
      zoom: initialZoom,
      zoomControl: false,
      minZoom: 6,
      maxZoom: 17,
      preferCanvas: true,
      maxBounds: KOREA_BOUNDS.pad(0.35),
      maxBoundsViscosity: 0.7,
      attributionControl: true,
    });
    // place the peninsula a little lower so the floating bar doesn't hide Seoul
    const p0 = map.project(NATIONAL_CENTER, initialZoom).add([0, nationalOffsetY()]);
    map.setView(map.unproject(p0, initialZoom), initialZoom, { animate: false });

    L.control.zoom({ position: 'bottomright' }).addTo(map);
    map.attributionControl.setPosition('bottomright');

    markerLayerRef.current = L.layerGroup().addTo(map);
    trailLayerRef.current = L.layerGroup().addTo(map);
    userLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    map.on('moveend', scheduleRender);
    map.on('zoomend', scheduleRender);

    // --- Pick a spot on the map (right-click / long-press) ------------------
    // 한 번의 길게 누르기가 contextmenu와 터치 타이머 양쪽에서 올 수 있어 700ms 안쪽 중복은 버린다.
    const emitPick = (lat: number, lng: number) => {
      const cb = pickLocationRef.current;
      if (!cb) return;
      const now = Date.now();
      if (now - lastPickAtRef.current < 700) return;
      lastPickAtRef.current = now;
      cb(lat, lng);
    };

    // 마커·클러스터·지도 컨트롤 위에서 누른 것은 '지도 빈 곳'이 아니다.
    const hitsMapUi = (target: EventTarget | null) =>
      Boolean(
        (target as HTMLElement | null)?.closest?.(
          '.leaflet-marker-icon, .atlas-pin, .map-cluster, .leaflet-control, .map-corner-controls, .map-layer-control, .map-layer-menu, .map-gps-btn'
        )
      );

    const onContextMenu = (event: L.LeafletMouseEvent) => {
      const original = event.originalEvent as MouseEvent | undefined;
      original?.preventDefault?.();
      if (hitsMapUi(original?.target ?? null)) return;
      emitPick(event.latlng.lat, event.latlng.lng);
    };
    map.on('contextmenu', onContextMenu);

    // iOS Safari 등은 길게 눌러도 contextmenu가 오지 않으므로 터치 타이머로 직접 받는다.
    const container = map.getContainer();
    const LONG_PRESS_MS = 520;
    const MOVE_TOLERANCE_PX = 9;
    let pressTimer: number | null = null;
    let pressStart: { x: number; y: number } | null = null;

    const cancelPress = () => {
      if (pressTimer !== null) {
        window.clearTimeout(pressTimer);
        pressTimer = null;
      }
      pressStart = null;
    };

    const onTouchStart = (event: TouchEvent) => {
      cancelPress();
      if (event.touches.length !== 1) return; // 핀치 확대/축소는 길게 누르기가 아니다
      if (hitsMapUi(event.target)) return; // 마커·클러스터·컨트롤 클릭과 겹치지 않게
      const touch = event.touches[0];
      const rect = container.getBoundingClientRect();
      pressStart = { x: touch.clientX - rect.left, y: touch.clientY - rect.top };
      const point = L.point(pressStart.x, pressStart.y);
      pressTimer = window.setTimeout(() => {
        pressTimer = null;
        // 손가락을 계속 붙이고 있어도 지도가 끌리지 않게 잠시 이동을 막는다.
        map.dragging.disable();
        const latlng = map.containerPointToLatLng(point);
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          navigator.vibrate(12);
        }
        emitPick(latlng.lat, latlng.lng);
      }, LONG_PRESS_MS);
    };

    const onTouchMove = (event: TouchEvent) => {
      if (!pressStart || pressTimer === null) return;
      const touch = event.touches[0];
      if (!touch) {
        cancelPress();
        return;
      }
      const rect = container.getBoundingClientRect();
      const dx = touch.clientX - rect.left - pressStart.x;
      const dy = touch.clientY - rect.top - pressStart.y;
      if (Math.hypot(dx, dy) > MOVE_TOLERANCE_PX) cancelPress();
    };

    const onTouchEnd = () => {
      cancelPress();
      // 길게 누르기로 잠근 지도 이동을 반드시 풀어 둔다(잠긴 채 남으면 지도가 안 움직인다).
      window.setTimeout(() => {
        if (mapRef.current) mapRef.current.dragging.enable();
      }, 280);
    };

    container.addEventListener('touchstart', onTouchStart, { passive: true });
    container.addEventListener('touchmove', onTouchMove, { passive: true });
    container.addEventListener('touchend', onTouchEnd, { passive: true });
    container.addEventListener('touchcancel', onTouchEnd, { passive: true });

    const invalidate = () => map.invalidateSize({ animate: false });
    const timer = window.setTimeout(invalidate, 80);
    const ro = new ResizeObserver(invalidate);
    ro.observe(elRef.current);

    return () => {
      window.clearTimeout(timer);
      ro.disconnect();
      cancelPress();
      container.removeEventListener('touchstart', onTouchStart);
      container.removeEventListener('touchmove', onTouchMove);
      container.removeEventListener('touchend', onTouchEnd);
      container.removeEventListener('touchcancel', onTouchEnd);
      map.off('contextmenu', onContextMenu);
      map.off('moveend', scheduleRender);
      map.off('zoomend', scheduleRender);
      map.remove();
      mapRef.current = null;
      markerLayerRef.current = null;
      trailLayerRef.current = null;
      userLayerRef.current = null;
    };
  }, [scheduleRender]);

  // --- Tiles ---------------------------------------------------------------
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (tileRef.current) {
      map.removeLayer(tileRef.current);
      tileRef.current = null;
    }
    tileErrorRef.current = 0;
    tileLoadRef.current = 0;
    const cfg =
      baseLayer === 'road' && tileFallback
        ? FALLBACK_ROAD
        : TILE[baseLayer];
    const layer = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      subdomains: cfg.subdomains || 'abc',
      maxZoom: 19,
      crossOrigin: true,
    });
    layer.on('tileload', () => {
      tileLoadRef.current += 1;
    });
    layer.on('tileerror', () => {
      tileErrorRef.current += 1;
      // 확대·이동 중 취소된 타일 요청도 tileerror로 온다. 타일이 한 장이라도 정상 로드됐다면
      // 서버 장애가 아니므로 대체 타일로 넘어가지 않는다(0장만 성공했을 때만 전환).
      if (
        tileLoadRef.current === 0 &&
        tileErrorRef.current === 4 &&
        baseLayer === 'road' &&
        !tileFallback
      ) {
        setTileFallback(true);
      }
    });
    layer.addTo(map);
    tileRef.current = layer;
    return () => {
      if (mapRef.current) mapRef.current.removeLayer(layer);
    };
  }, [baseLayer, tileFallback]);

  // --- Re-render when the filtered data or marks change --------------------
  useEffect(() => {
    scheduleRender();
  }, [restaurants, userNotes, selectedRestaurantId, activeTrail, scheduleRender]);

  // --- Current location (GPS): blue dot + pulse ring + accuracy circle -------
  useEffect(() => {
    const map = mapRef.current;
    const layer = userLayerRef.current;
    if (!map || !layer) return;
    layer.clearLayers();
    if (!userLocation) return;
    const { lat, lng, accuracy } = userLocation;
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

    // 정확도 반경 — 아주 작아도 점이 보이도록 최소 20m, 정확도가 없으면 40m로 그린다.
    const radius = Math.max(20, accuracy && Number.isFinite(accuracy) ? accuracy : 40);
    L.circle([lat, lng], {
      radius,
      color: '#2563eb',
      weight: 1.5,
      opacity: 0.55,
      fillColor: '#3b82f6',
      fillOpacity: 0.14,
      interactive: false,
    }).addTo(layer);

    const icon = L.divIcon({
      className: 'user-loc-icon',
      iconSize: [26, 26],
      iconAnchor: [13, 13],
      html: '<div class="user-loc-marker"><span class="user-loc-pulse"></span><span class="user-loc-dot"></span></div>',
    });
    L.marker([lat, lng], {
      icon,
      title: '내 현재 위치',
      keyboard: false,
      zIndexOffset: 4000,
    }).addTo(layer);

    // 최소 15 확대 — 이미 더 가까이 보고 있으면 그 줌을 유지한다.
    map.flyTo([lat, lng], Math.max(map.getZoom(), 15), { duration: 0.7 });
  }, [userLocation]);

  // --- Trail polyline ------------------------------------------------------
  useEffect(() => {
    const map = mapRef.current;
    const trailLayer = trailLayerRef.current;
    if (!map || !trailLayer) return;
    trailLayer.clearLayers();
    if (!activeTrail) return;
    const byId = new Map(allRestaurants.map((r) => [r.id, r]));
    const latlngs = activeTrail.restaurantIds
      .map((id) => byId.get(id))
      .filter((r): r is Restaurant => Boolean(r))
      .map((r) => [r.coordinates.lat, r.coordinates.lng] as [number, number]);
    if (latlngs.length >= 2) {
      L.polyline(latlngs, {
        color: activeTrail.color,
        weight: 4,
        dashArray: '8 8',
        opacity: 0.9,
        interactive: false,
      }).addTo(trailLayer);
      map.flyToBounds(L.latLngBounds(latlngs).pad(0.22), { duration: 0.6 });
    }
  }, [activeTrail, allRestaurants]);

  // --- Focus: region / district / national --------------------------------
  const focusRegion = useCallback((region: RegionCode | 'all', district: string) => {
    const map = mapRef.current;
    if (!map) return;
    const byIdSpots = dataRef.current.restaurants;
    if (district && district !== 'all') {
      const inDistrict = byIdSpots.filter(
        (r) =>
          r.region === region &&
          (r.city.trim().split(/\s+/)[0] || r.city) === district
      );
      if (inDistrict.length) {
        const b = L.latLngBounds(
          inDistrict.map((r) => [r.coordinates.lat, r.coordinates.lng] as [number, number])
        );
        map.flyToBounds(b.pad(0.25), { duration: 0.6, maxZoom: 14 });
        return;
      }
    }
    if (region === 'all') {
      const zoom = nationalZoom();
      const point = map.project(NATIONAL_CENTER, zoom).add([0, nationalOffsetY()]);
      map.flyTo(map.unproject(point, zoom), zoom, { duration: 0.6 });
      return;
    }
    const meta = REGIONS[region];
    map.flyTo([meta.center.lat, meta.center.lng], METRO_REGIONS.includes(region) ? 11 : 9, {
      duration: 0.6,
    });
  }, []);

  useEffect(() => {
    focusRegion(selectedRegion, selectedDistrict);
  }, [selectedRegion, selectedDistrict, focusRegion]);

  // --- Focus: selected restaurant (offset above the mobile sheet) ----------
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedRestaurantId) return;
    const found = allRestaurants.find((r) => r.id === selectedRestaurantId);
    if (!found) return;
    const zoom = Math.max(map.getZoom(), 14);
    const offset = detailOpen && isNarrow() ? Math.round(window.innerHeight * 0.34) : 0;
    const point = map.project([found.coordinates.lat, found.coordinates.lng], zoom);
    const target = map.unproject(point.add([0, offset]), zoom);
    map.flyTo(target, zoom, { duration: 0.55 });
  }, [selectedRestaurantId, allRestaurants, detailOpen]);

  const naverSearchUrl = useMemo(() => {
    const regionShort = selectedRegion === 'all' ? '' : REGIONS[selectedRegion].shortName;
    return `https://map.naver.com/p/search/${encodeURIComponent(
      `${regionShort} 방송 맛집`.trim()
    )}`;
  }, [selectedRegion]);

  return (
    <div className={`naver-map ${detailOpen ? 'detail-open' : ''}`}>
      <div ref={elRef} className="naver-map-canvas" />

      {/* Bottom-right corner controls: my location (GPS) + map style switcher */}
      <div className="map-corner-controls">
        <button
          type="button"
          className={`map-gps-btn ${locating ? 'is-locating' : ''} ${
            userLocation ? 'is-active' : ''
          }`}
          onClick={() => onRequestLocation?.()}
          aria-label="내 위치 찾기 (GPS)"
          aria-busy={locating}
          title="내 현재 위치로 이동"
        >
          <LocateFixed size={15} />
          <span>{locating ? '확인 중' : '내 위치'}</span>
        </button>

        {/* Map style switcher (one control, two choices) */}
        <div className="map-layer-control">
          <button
            type="button"
            className="map-layer-btn"
            onClick={() => setShowLayerMenu((v) => !v)}
            aria-label="지도 스타일"
            aria-expanded={showLayerMenu}
          >
            <Layers size={15} />
            <span>{baseLayer === 'road' ? '일반' : '위성'}</span>
          </button>
          {showLayerMenu && (
            <div className="map-layer-menu">
              <button
                type="button"
                className={baseLayer === 'road' ? 'active' : ''}
                onClick={() => {
                  setBaseLayer('road');
                  setShowLayerMenu(false);
                }}
              >
                일반 지도
              </button>
              <button
                type="button"
                className={baseLayer === 'satellite' ? 'active' : ''}
                onClick={() => {
                  setBaseLayer('satellite');
                  setShowLayerMenu(false);
                }}
              >
                위성 지도
              </button>
              <a href={naverSearchUrl} target="_blank" rel="noopener noreferrer">
                네이버 지도에서 열기 ↗
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default NaverRoadMap;
