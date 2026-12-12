import skoreaTopo from './skorea-topo.json';
import { Coordinates, RegionCode } from '../types';

// Heavy SVG shape data (218 KB TopoJSON + decoding) lives in its own module so it
// is only fetched when the "add restaurant" screen needs the mini map picker.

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

