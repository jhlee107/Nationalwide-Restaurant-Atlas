import seoulBatch1 from './seoul_batch1.json';
import seoulBatch2 from './seoul_batch2.json';
import seoulBatch3 from './seoul_batch3.json';
import seoulBatch4 from './seoul_batch4.json';
import seoulBatch5 from './seoul_batch5.json';
import busanBatch1 from './busan_batch1.json';
import busanBatch2 from './busan_batch2.json';
import busanBatch3 from './busan_batch3.json';
import incheonBatch1 from './incheon_batch1.json';
import incheonBatch2 from './incheon_batch2.json';
import gyeonggiBatch1 from './gyeonggi_batch1.json';
import gyeonggiBatch2 from './gyeonggi_batch2.json';
import gyeonggiBatch3 from './gyeonggi_batch3.json';
import gyeonggiBatch4 from './gyeonggi_batch4.json';
import gyeonggiBatch5 from './gyeonggi_batch5.json';
import gyeonggiBatch6 from './gyeonggi_batch6.json';
import daeguBatch1 from './daegu_batch1.json';
import daeguBatch2 from './daegu_batch2.json';
import daejeonAll from './daejeon_all.json';
import gwangjuAll from './gwangju_all.json';
import ulsanAll from './ulsan_all.json';
import sejongAll from './sejong_all.json';
import jejuAll from './jeju_all.json';
import gangwonBatch1 from './gangwon_batch1.json';
import gangwonBatch2 from './gangwon_batch2.json';
import gangwonBatch3 from './gangwon_batch3.json';
import chungbukBatch1 from './chungbuk_batch1.json';
import chungbukBatch2 from './chungbuk_batch2.json';
import chungnamBatch1 from './chungnam_batch1.json';
import chungnamBatch2 from './chungnam_batch2.json';
import chungnamBatch3 from './chungnam_batch3.json';
import jeonbukBatch1 from './jeonbuk_batch1.json';
import jeonbukBatch2 from './jeonbuk_batch2.json';
import jeonnamBatch1 from './jeonnam_batch1.json';
import jeonnamBatch2 from './jeonnam_batch2.json';
import jeonnamBatch3 from './jeonnam_batch3.json';
import jeonnamBatch4 from './jeonnam_batch4.json';
import gyeongbukBatch1 from './gyeongbuk_batch1.json';
import gyeongbukBatch2 from './gyeongbuk_batch2.json';
import gyeongbukBatch3 from './gyeongbuk_batch3.json';
import gyeongbukBatch4 from './gyeongbuk_batch4.json';
import gyeongnamBatch1 from './gyeongnam_batch1.json';
import gyeongnamBatch2 from './gyeongnam_batch2.json';
import gyeongnamBatch3 from './gyeongnam_batch3.json';
import { FoodCategory, PriceTier, RegionCode, Restaurant } from '../../types';

interface RawRegionalSpot {
  id?: string;
  name: string;
  district?: string;
  dong?: string;
  city?: string;
  category: string;
  signatureMenu: string;
  priceRange: string;
  priceTier: number;
  rating: number;
  lat?: number;
  lng?: number;
  coordinates?: { lat: number; lng: number };
  address: string;
  hours?: string;
  closedDays?: string;
  bestSeason?: '사계절' | '봄' | '여름' | '가을' | '겨울';
  tvCount: number;
  tvShows: string[];
  story: string;
  tags: string[];
}

const VALID_CATEGORIES = new Set<FoodCategory>([
  '한식·향토',
  '면·국수',
  '구이·고기',
  '국밥·탕',
  '해산물',
  '중식·분식',
  '베이커리·디저트',
]);

function normalizeShowName(name: string): string {
  const s = name.trim();
  if (s === '2TV 생생정보') return '생생정보';
  if (s === '생방송투데이') return '생방송 투데이';
  return s;
}

function toRestaurants(
  region: RegionCode,
  prefix: string,
  rawList: RawRegionalSpot[]
): Restaurant[] {
  return rawList.map((item, idx) => {
    const category: FoodCategory = VALID_CATEGORIES.has(item.category as FoodCategory)
      ? (item.category as FoodCategory)
      : '한식·향토';
    const priceTier = Math.max(1, Math.min(4, Math.round(item.priceTier || 2))) as PriceTier;
    const city = item.city
      ? item.city.trim()
      : item.dong
        ? `${item.district || ''} ${item.dong}`.trim()
        : (item.district || '').trim();
    const lat = item.coordinates?.lat ?? item.lat ?? 36.5;
    const lng = item.coordinates?.lng ?? item.lng ?? 127.8;

    return {
      id: item.id || `${prefix}-${idx + 1}`,
      name: item.name.trim(),
      region,
      city,
      category,
      signatureMenu: item.signatureMenu,
      priceRange: item.priceRange || '10,000원 ~ 20,000원',
      priceTier,
      rating: typeof item.rating === 'number' ? item.rating : 4.6,
      coordinates: { lat, lng },
      address: item.address,
      hours: item.hours || '11:00 - 21:30',
      closedDays: item.closedDays || '매장 별도 휴무',
      story: item.story,
      tags: Array.isArray(item.tags) ? item.tags : [],
      bestSeason: item.bestSeason || '사계절',
      tvCount: Math.max(1, item.tvCount || 1),
      tvShows: Array.from(new Set((item.tvShows || []).map(normalizeShowName))),
    };
  });
}

export const ALL_REGIONAL_RESTAURANTS: Restaurant[] = [
  // Wave 1: Seoul (25/25)
  ...toRestaurants('seoul', 'seoul-b1', seoulBatch1 as RawRegionalSpot[]),
  ...toRestaurants('seoul', 'seoul-b2', seoulBatch2 as RawRegionalSpot[]),
  ...toRestaurants('seoul', 'seoul-b3', seoulBatch3 as RawRegionalSpot[]),
  ...toRestaurants('seoul', 'seoul-b4', seoulBatch4 as RawRegionalSpot[]),
  ...toRestaurants('seoul', 'seoul-b5', seoulBatch5 as RawRegionalSpot[]),
  // Wave 2: Busan (16/16) & Incheon (10/10)
  ...toRestaurants('busan', 'busan-b1', busanBatch1 as RawRegionalSpot[]),
  ...toRestaurants('busan', 'busan-b2', busanBatch2 as RawRegionalSpot[]),
  ...toRestaurants('busan', 'busan-b3', busanBatch3 as RawRegionalSpot[]),
  ...toRestaurants('incheon', 'incheon-b1', incheonBatch1 as RawRegionalSpot[]),
  ...toRestaurants('incheon', 'incheon-b2', incheonBatch2 as RawRegionalSpot[]),
  // Wave 3: Gyeonggi (31/31)
  ...toRestaurants('gyeonggi', 'gg-b1', gyeonggiBatch1 as RawRegionalSpot[]),
  ...toRestaurants('gyeonggi', 'gg-b2', gyeonggiBatch2 as RawRegionalSpot[]),
  ...toRestaurants('gyeonggi', 'gg-b3', gyeonggiBatch3 as RawRegionalSpot[]),
  ...toRestaurants('gyeonggi', 'gg-b4', gyeonggiBatch4 as RawRegionalSpot[]),
  ...toRestaurants('gyeonggi', 'gg-b5', gyeonggiBatch5 as RawRegionalSpot[]),
  ...toRestaurants('gyeonggi', 'gg-b6', gyeonggiBatch6 as RawRegionalSpot[]),
  // Wave 4: Daegu (9), Daejeon (5), Gwangju (5), Ulsan (5), Sejong (1), Jeju (2)
  ...toRestaurants('daegu', 'daegu-b1', daeguBatch1 as RawRegionalSpot[]),
  ...toRestaurants('daegu', 'daegu-b2', daeguBatch2 as RawRegionalSpot[]),
  ...toRestaurants('daejeon', 'daejeon', daejeonAll as RawRegionalSpot[]),
  ...toRestaurants('gwangju', 'gwangju', gwangjuAll as RawRegionalSpot[]),
  ...toRestaurants('ulsan', 'ulsan', ulsanAll as RawRegionalSpot[]),
  ...toRestaurants('sejong', 'sejong', sejongAll as RawRegionalSpot[]),
  ...toRestaurants('jeju', 'jeju', jejuAll as RawRegionalSpot[]),
  // Wave 5: Gangwon (18/18) & Chungbuk (11/11)
  ...toRestaurants('gangwon', 'gw-b1', gangwonBatch1 as RawRegionalSpot[]),
  ...toRestaurants('gangwon', 'gw-b2', gangwonBatch2 as RawRegionalSpot[]),
  ...toRestaurants('gangwon', 'gw-b3', gangwonBatch3 as RawRegionalSpot[]),
  ...toRestaurants('chungbuk', 'cb-b1', chungbukBatch1 as RawRegionalSpot[]),
  ...toRestaurants('chungbuk', 'cb-b2', chungbukBatch2 as RawRegionalSpot[]),
  // Wave 6: Chungnam (15/15) & Jeonbuk (14/14)
  ...toRestaurants('chungnam', 'cn-b1', chungnamBatch1 as RawRegionalSpot[]),
  ...toRestaurants('chungnam', 'cn-b2', chungnamBatch2 as RawRegionalSpot[]),
  ...toRestaurants('chungnam', 'cn-b3', chungnamBatch3 as RawRegionalSpot[]),
  ...toRestaurants('jeonbuk', 'jb-b1', jeonbukBatch1 as RawRegionalSpot[]),
  ...toRestaurants('jeonbuk', 'jb-b2', jeonbukBatch2 as RawRegionalSpot[]),
  // Wave 7: Jeonnam (22/22)
  ...toRestaurants('jeonnam', 'jn-b1', jeonnamBatch1 as RawRegionalSpot[]),
  ...toRestaurants('jeonnam', 'jn-b2', jeonnamBatch2 as RawRegionalSpot[]),
  ...toRestaurants('jeonnam', 'jn-b3', jeonnamBatch3 as RawRegionalSpot[]),
  ...toRestaurants('jeonnam', 'jn-b4', jeonnamBatch4 as RawRegionalSpot[]),
  // Wave 8: Gyeongbuk (22/22) & Gyeongnam (18/18)
  ...toRestaurants('gyeongbuk', 'gb-b1', gyeongbukBatch1 as RawRegionalSpot[]),
  ...toRestaurants('gyeongbuk', 'gb-b2', gyeongbukBatch2 as RawRegionalSpot[]),
  ...toRestaurants('gyeongbuk', 'gb-b3', gyeongbukBatch3 as RawRegionalSpot[]),
  ...toRestaurants('gyeongbuk', 'gb-b4', gyeongbukBatch4 as RawRegionalSpot[]),
  ...toRestaurants('gyeongnam', 'gn-b1', gyeongnamBatch1 as RawRegionalSpot[]),
  ...toRestaurants('gyeongnam', 'gn-b2', gyeongnamBatch2 as RawRegionalSpot[]),
  ...toRestaurants('gyeongnam', 'gn-b3', gyeongnamBatch3 as RawRegionalSpot[]),
];

function canonicalName(name: string): string {
  return name.replace(/\s+/g, '').replace(/본점$/, '').toLowerCase();
}

export function mergeAndDeduplicate(lists: Restaurant[][]): Restaurant[] {
  const byKey = new Map<string, Restaurant>();
  for (const list of lists) {
    for (const item of list) {
      const dist = item.city.trim().split(/\s+/)[0] || '';
      const key = `${item.region}:${dist}:${canonicalName(item.name)}`;
      const existing = byKey.get(key);
      if (!existing) {
        byKey.set(key, {
          ...item,
          tvShows: Array.from(new Set(item.tvShows.map(normalizeShowName))),
        });
      } else {
        const mergedShows = Array.from(
          new Set([
            ...existing.tvShows.map(normalizeShowName),
            ...item.tvShows.map(normalizeShowName),
          ])
        );
        byKey.set(key, {
          ...existing,
          tvCount: Math.max(existing.tvCount, item.tvCount),
          tvShows: mergedShows,
          tags: Array.from(new Set([...existing.tags, ...item.tags])).slice(0, 6),
        });
      }
    }
  }
  return Array.from(byKey.values());
}
