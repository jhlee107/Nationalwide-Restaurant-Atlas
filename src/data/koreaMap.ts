import skoreaTopo from './skorea-topo.json';
import { Coordinates, RegionCode, RegionMeta } from '../types';

export const MAP_WIDTH = 860;
export const MAP_HEIGHT = 840;

const ORIGIN_LNG = 124.90;
const ORIGIN_LAT = 38.80;
const SCALE = 136;
const COS_LAT = 0.809; // cos(36°)
const PAD_X = 62;
const PAD_Y = 32;

export function project(lat: number, lng: number): [number, number] {
  const x = PAD_X + (lng - ORIGIN_LNG) * SCALE * COS_LAT;
  const y = PAD_Y + (ORIGIN_LAT - lat) * SCALE;
  return [Number(x.toFixed(1)), Number(y.toFixed(1))];
}

export function unproject(x: number, y: number): Coordinates {
  const lng = ORIGIN_LNG + (x - PAD_X) / (SCALE * COS_LAT);
  const lat = ORIGIN_LAT - (y - PAD_Y) / SCALE;
  return {
    lat: Number(lat.toFixed(4)),
    lng: Number(lng.toFixed(4)),
  };
}

export const REGIONS: Record<RegionCode, RegionMeta> = {
  seoul: {
    code: 'seoul',
    name: '서울특별시',
    shortName: '서울',
    englishName: 'Seoul',
    macroZone: '수도권',
    specialty: '평양냉면 · 설렁탕 · 돼지구이 · 전통시장',
    center: { lat: 37.5665, lng: 126.978 },
    labelOffset: [0, -2],
  },
  incheon: {
    code: 'incheon',
    name: '인천광역시',
    shortName: '인천',
    englishName: 'Incheon',
    macroZone: '수도권',
    specialty: '유니짜장 · 신포닭강정 · 꽃게탕 · 삼치',
    center: { lat: 37.4563, lng: 126.7052 },
    labelOffset: [-18, 4],
  },
  gyeonggi: {
    code: 'gyeonggi',
    name: '경기도',
    shortName: '경기',
    englishName: 'Gyeonggi',
    macroZone: '수도권',
    specialty: '수원왕갈비 · 이천쌀밥 · 양평냉면 · 이동갈비',
    center: { lat: 37.275, lng: 127.35 },
    labelOffset: [16, 16],
  },
  gangwon: {
    code: 'gangwon',
    name: '강원특별자치도',
    shortName: '강원',
    englishName: 'Gangwon',
    macroZone: '강원',
    specialty: '초당순두부 · 춘천닭갈비 · 막국수 · 꼬막비빔밥',
    center: { lat: 37.76, lng: 128.34 },
    labelOffset: [0, 2],
  },
  chungbuk: {
    code: 'chungbuk',
    name: '충청북도',
    shortName: '충북',
    englishName: 'Chungbuk',
    macroZone: '충청',
    specialty: '단양마늘정식 · 청주삼겹살 · 충주막국수',
    center: { lat: 36.78, lng: 127.78 },
    labelOffset: [6, -6],
  },
  chungnam: {
    code: 'chungnam',
    name: '충청남도',
    shortName: '충남',
    englishName: 'Chungnam',
    macroZone: '충청',
    specialty: '병천순대 · 공주짬뽕 · 태안게국지 · 예산국수',
    center: { lat: 36.55, lng: 126.78 },
    labelOffset: [-12, 4],
  },
  sejong: {
    code: 'sejong',
    name: '세종특별자치시',
    shortName: '세종',
    englishName: 'Sejong',
    macroZone: '충청',
    specialty: '조치원 파닭 · 참숯갈비 · 순대국밥',
    center: { lat: 36.55, lng: 127.27 },
    labelOffset: [0, -2],
  },
  daejeon: {
    code: 'daejeon',
    name: '대전광역시',
    shortName: '대전',
    englishName: 'Daejeon',
    macroZone: '충청',
    specialty: '성심당 빵 · 물총칼국수 · 두부두루치기 · 소국밥',
    center: { lat: 36.34, lng: 127.39 },
    labelOffset: [0, 3],
  },
  jeonbuk: {
    code: 'jeonbuk',
    name: '전북특별자치도',
    shortName: '전북',
    englishName: 'Jeonbuk',
    macroZone: '호남',
    specialty: '전주비빔밥 · 콩나물국밥 · 군산짬뽕 · 이성당',
    center: { lat: 35.76, lng: 127.18 },
    labelOffset: [0, 0],
  },
  gwangju: {
    code: 'gwangju',
    name: '광주광역시',
    shortName: '광주',
    englishName: 'Gwangju',
    macroZone: '호남',
    specialty: '송정떡갈비 · 오리탕 · 육전 · 상추튀김',
    center: { lat: 35.16, lng: 126.85 },
    labelOffset: [0, 2],
  },
  jeonnam: {
    code: 'jeonnam',
    name: '전라남도',
    shortName: '전남',
    englishName: 'Jeonnam',
    macroZone: '호남',
    specialty: '여수게장 · 담양떡갈비 · 나주곰탕 · 목포낙지',
    center: { lat: 34.86, lng: 126.95 },
    labelOffset: [10, 14],
  },
  gyeongbuk: {
    code: 'gyeongbuk',
    name: '경상북도',
    shortName: '경북',
    englishName: 'Gyeongbuk',
    macroZone: '영남',
    specialty: '안동찜닭 · 포항물회 · 경주황남빵 · 영덕대게',
    center: { lat: 36.45, lng: 128.75 },
    labelOffset: [6, -12],
  },
  daegu: {
    code: 'daegu',
    name: '대구광역시',
    shortName: '대구',
    englishName: 'Daegu',
    macroZone: '영남',
    specialty: '따로국밥 · 중화비빔밥 · 납작만두 · 안지랑곱창',
    center: { lat: 35.87, lng: 128.59 },
    labelOffset: [0, 2],
  },
  ulsan: {
    code: 'ulsan',
    name: '울산광역시',
    shortName: '울산',
    englishName: 'Ulsan',
    macroZone: '영남',
    specialty: '언양불고기 · 방어진물회 · 고래고기',
    center: { lat: 35.54, lng: 129.26 },
    labelOffset: [6, 2],
  },
  busan: {
    code: 'busan',
    name: '부산광역시',
    shortName: '부산',
    englishName: 'Busan',
    macroZone: '영남',
    specialty: '돼지국밥 · 밀면 · 동래파전 · 해운대갈비 · 피자',
    center: { lat: 35.17, lng: 129.06 },
    labelOffset: [8, 5],
  },
  gyeongnam: {
    code: 'gyeongnam',
    name: '경상남도',
    shortName: '경남',
    englishName: 'Gyeongnam',
    macroZone: '영남',
    specialty: '진주냉면 · 통영충무김밥 · 남해멸치쌈밥 · 마산아구찜',
    center: { lat: 35.35, lng: 128.22 },
    labelOffset: [-4, 0],
  },
  jeju: {
    code: 'jeju',
    name: '제주특별자치도',
    shortName: '제주',
    englishName: 'Jeju',
    macroZone: '제주',
    specialty: '흑돼지 · 고기국수 · 고사리육개장 · 갈치조림',
    center: { lat: 33.38, lng: 126.55 },
    labelOffset: [0, 4],
  },
};

export const REGION_LIST: RegionMeta[] = Object.values(REGIONS);

const KOSTAT_CODE_TO_REGION: Record<string, RegionCode> = {
  '11': 'seoul',
  '21': 'busan',
  '22': 'daegu',
  '23': 'incheon',
  '24': 'gwangju',
  '25': 'daejeon',
  '26': 'ulsan',
  '29': 'sejong',
  '31': 'gyeonggi',
  '32': 'gangwon',
  '33': 'chungbuk',
  '34': 'chungnam',
  '35': 'jeonbuk',
  '36': 'jeonnam',
  '37': 'gyeongbuk',
  '38': 'gyeongnam',
  '39': 'jeju',
};

const METRO_CODES = new Set<RegionCode>([
  'seoul',
  'incheon',
  'sejong',
  'daejeon',
  'gwangju',
  'daegu',
  'ulsan',
  'busan',
]);

export interface DecodedProvinceShape {
  code: RegionCode;
  pathD: string;
  layer: 'province' | 'metro';
  bounds: { minX: number; maxX: number; minY: number; maxY: number };
}

interface RawTopo {
  transform: { scale: [number, number]; translate: [number, number] };
  arcs: [number, number][][];
  objects: {
    skorea_provinces_2018_geo: {
      geometries: Array<{
        type: 'Polygon' | 'MultiPolygon';
        arcs: number[][] | number[][][];
        properties: { code: string; name: string };
      }>;
    };
  };
}

function decodeKoreaTopoJSON(): DecodedProvinceShape[] {
  const topo = skoreaTopo as unknown as RawTopo;
  const [sx, sy] = topo.transform.scale;
  const [tx, ty] = topo.transform.translate;

  // Decode all shared arcs into projected [x, y] SVG points once
  const decodedArcs: [number, number][][] = topo.arcs.map((arc) => {
    let accX = 0;
    let accY = 0;
    return arc.map(([dx, dy]) => {
      accX += dx;
      accY += dy;
      const lng = accX * sx + tx;
      const lat = accY * sy + ty;
      return project(lat, lng);
    });
  });

  const ringToSvg = (arcIndices: number[]): { d: string; minX: number; maxX: number; minY: number; maxY: number } => {
    const pts: [number, number][] = [];
    for (const rawIdx of arcIndices) {
      const reversed = rawIdx < 0;
      const arc = decodedArcs[reversed ? ~rawIdx : rawIdx];
      if (!arc) continue;
      const ordered = reversed ? [...arc].reverse() : arc;
      for (let i = pts.length > 0 ? 1 : 0; i < ordered.length; i++) {
        pts.push(ordered[i]);
      }
    }
    if (pts.length < 3) {
      return { d: '', minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity };
    }
    let minX = Infinity,
      maxX = -Infinity,
      minY = Infinity,
      maxY = -Infinity;
    const cmds: string[] = [];
    for (let i = 0; i < pts.length; i++) {
      const [px, py] = pts[i];
      if (px < minX) minX = px;
      if (px > maxX) maxX = px;
      if (py < minY) minY = py;
      if (py > maxY) maxY = py;
      cmds.push(`${i === 0 ? 'M' : 'L'}${px},${py}`);
    }
    cmds.push('Z');
    return { d: cmds.join(' '), minX, maxX, minY, maxY };
  };

  const results: DecodedProvinceShape[] = [];
  const geometries = topo.objects.skorea_provinces_2018_geo.geometries;

  for (const geom of geometries) {
    const code = KOSTAT_CODE_TO_REGION[geom.properties.code];
    if (!code) continue;

    const polygonRingsList: number[][][] =
      geom.type === 'Polygon'
        ? [geom.arcs as number[][]]
        : (geom.arcs as number[][][]);

    const parts: string[] = [];
    let minX = Infinity,
      maxX = -Infinity,
      minY = Infinity,
      maxY = -Infinity;

    for (const polyRings of polygonRingsList) {
      for (const ring of polyRings) {
        const res = ringToSvg(ring);
        if (!res.d) continue;
        // Skip microscopic sub-pixel islets (< 0.8px) for crisp rendering, keeping Dokdo & all real islands
        const spanX = res.maxX - res.minX;
        const spanY = res.maxY - res.minY;
        if (spanX < 0.7 && spanY < 0.7) continue;

        parts.push(res.d);
        if (res.minX < minX) minX = res.minX;
        if (res.maxX > maxX) maxX = res.maxX;
        if (res.minY < minY) minY = res.minY;
        if (res.maxY > maxY) maxY = res.maxY;
      }
    }

    results.push({
      code,
      pathD: parts.join(' '),
      layer: METRO_CODES.has(code) ? 'metro' : 'province',
      bounds: { minX, maxX, minY, maxY },
    });
  }

  // Render provinces first, then metropolitan cities cleanly on top
  return results.sort((a, b) => (a.layer === b.layer ? 0 : a.layer === 'province' ? -1 : 1));
}

export const KOREA_PROVINCE_SHAPES: DecodedProvinceShape[] = decodeKoreaTopoJSON();

export function findNearestRegion(lat: number, lng: number): RegionCode {
  let nearest: RegionCode = 'seoul';
  let minDist = Infinity;
  for (const meta of REGION_LIST) {
    const dLat = meta.center.lat - lat;
    const dLng = (meta.center.lng - lng) * COS_LAT;
    const dist = dLat * dLat + dLng * dLng;
    if (dist < minDist) {
      minDist = dist;
      nearest = meta.code;
    }
  }
  return nearest;
}
