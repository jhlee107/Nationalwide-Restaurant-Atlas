/** 현재 위치(GPS)와 맛집 좌표 사이의 거리 계산 유틸 */

export interface UserLocation {
  lat: number;
  lng: number;
  /** GPS 정확도 반경(m) — 기기가 알려 줄 때만 있다. */
  accuracy?: number;
}

export interface LatLng {
  lat: number;
  lng: number;
}

const EARTH_RADIUS_M = 6371000;

const toRad = (deg: number) => (deg * Math.PI) / 180;

/** 두 위경도 사이의 대원 거리(하버사인, 미터). 좌표가 잘못되면 Infinity. */
export function haversineMeters(a: LatLng, b: LatLng): number {
  if (
    !a ||
    !b ||
    !Number.isFinite(a.lat) ||
    !Number.isFinite(a.lng) ||
    !Number.isFinite(b.lat) ||
    !Number.isFinite(b.lng)
  ) {
    return Infinity;
  }
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** 거리(m)를 '320m' · '1.4km' 같은 짧은 한국어 표기로 바꾼다. */
export function formatDistance(meters: number): string {
  if (!Number.isFinite(meters) || meters < 0) return '';
  if (meters < 1000) {
    const rounded = meters < 100 ? Math.round(meters) : Math.round(meters / 10) * 10;
    return `${rounded}m`;
  }
  if (meters < 10000) {
    const km = meters / 1000;
    return `${km >= 9.95 ? Math.round(km) : km.toFixed(1)}km`;
  }
  return `${Math.round(meters / 1000)}km`;
}
