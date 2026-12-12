import { FoodCategory, PriceTier, RegionCode, Restaurant, UserNote } from '../types';
import { findNearestRegion } from '../data/koreaMap';

const CUSTOM_RESTAURANTS_KEY = 'korea-food-atlas:custom-restaurants:v1';
const USER_NOTES_KEY = 'korea-food-atlas:user-notes:v1';

export const DEFAULT_USER_NOTE: UserNote = {
  visited: false,
  bookmarked: false,
  personalRating: 0,
  visitDate: '',
  memo: '',
};

export function loadCustomRestaurants(): Restaurant[] {
  try {
    const raw = localStorage.getItem(CUSTOM_RESTAURANTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item) => ({
      ...item,
      tvCount: typeof item.tvCount === 'number' ? item.tvCount : 1,
      tvShows: Array.isArray(item.tvShows) ? item.tvShows : [],
    }));
  } catch {
    return [];
  }
}

export function saveCustomRestaurants(list: Restaurant[]): void {
  try {
    localStorage.setItem(CUSTOM_RESTAURANTS_KEY, JSON.stringify(list));
  } catch {
    // Ignore quota errors
  }
}

export function loadUserNotes(): Record<string, UserNote> {
  try {
    const raw = localStorage.getItem(USER_NOTES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveUserNotes(notes: Record<string, UserNote>): void {
  try {
    localStorage.setItem(USER_NOTES_KEY, JSON.stringify(notes));
  } catch {
    // Ignore quota errors
  }
}

export function exportAtlasAsJSON(
  restaurants: Restaurant[],
  notes: Record<string, UserNote>
): void {
  const payload = {
    app: '전국 맛집 아틀라스 (Korea Culinary Atlas)',
    exportedAt: new Date().toISOString(),
    customRestaurants: restaurants.filter((r) => r.isCustom),
    userNotes: notes,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  downloadBlob(blob, `korea-food-atlas-${formatDateSlug()}.json`);
}

export function exportAtlasAsCSV(
  restaurants: Restaurant[],
  notes: Record<string, UserNote>
): void {
  const headers = [
    '이름',
    '지역코드',
    '시군구',
    '카테고리',
    '대표메뉴',
    '가격대',
    '방송소개횟수',
    '출연프로그램',
    '에디터평점',
    '방문여부',
    '북마크',
    '내평점',
    '방문일',
    '내메모',
    '주소',
    '위도',
    '경도',
    '태그',
    '등록자',
  ];
  const escape = (val: string | number | boolean | undefined) => {
    const s = String(val ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const rows = restaurants.map((r) => {
    const note = notes[r.id] || DEFAULT_USER_NOTE;
    return [
      r.name,
      r.region,
      r.city,
      r.category,
      r.signatureMenu,
      r.priceRange,
      r.tvCount,
      r.tvShows.join('|'),
      r.rating,
      note.visited ? '방문완료' : '미방문',
      note.bookmarked ? '찜' : '',
      note.personalRating || '',
      note.visitDate || '',
      note.memo || '',
      r.address,
      r.coordinates.lat,
      r.coordinates.lng,
      r.tags.join('|'),
      r.addedBy || '',
    ]
      .map(escape)
      .join(',');
  });

  // Add UTF-8 BOM for Excel Korean compatibility
  const csv = '\uFEFF' + [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  downloadBlob(blob, `korea-food-atlas-${formatDateSlug()}.csv`);
}

export interface ImportedAtlasData {
  customRestaurants: Restaurant[];
  userNotes: Record<string, UserNote>;
}

export function parseImportedJSON(text: string): ImportedAtlasData {
  const parsed = JSON.parse(text);
  const customRestaurants: Restaurant[] = Array.isArray(parsed.customRestaurants)
    ? parsed.customRestaurants.map((r: Partial<Restaurant>, idx: number) => ({
        id: r.id || `custom-import-${Date.now()}-${idx}`,
        name: r.name || '이름 없는 맛집',
        region: (r.region as RegionCode) || 'seoul',
        city: r.city || '',
        category: (r.category as FoodCategory) || '한식·향토',
        signatureMenu: r.signatureMenu || '',
        priceRange: r.priceRange || '10,000원 ~ 20,000원',
        priceTier: (r.priceTier as PriceTier) || 2,
        rating: typeof r.rating === 'number' ? r.rating : 4.5,
        coordinates: r.coordinates || { lat: 37.5665, lng: 126.978 },
        address: r.address || '',
        hours: r.hours || '11:00 - 21:00',
        closedDays: r.closedDays || '정보 없음',
        story: r.story || '',
        tags: Array.isArray(r.tags) ? r.tags : [],
        bestSeason: r.bestSeason || '사계절',
        tvCount: typeof r.tvCount === 'number' ? r.tvCount : 1,
        tvShows: Array.isArray(r.tvShows) ? r.tvShows : [],
        isCustom: true,
        createdAt: r.createdAt || new Date().toISOString(),
        addedBy: r.addedBy || '',
        addedAt: r.addedAt || '',
        naverStarred: r.naverStarred || false,
        naverFolder: r.naverFolder,
        naverPlaceId: r.naverPlaceId,
        naverPlaceUrl: r.naverPlaceUrl,
      }))
    : [];

  const userNotes: Record<string, UserNote> =
    parsed.userNotes && typeof parsed.userNotes === 'object'
      ? parsed.userNotes
      : {};

  return { customRestaurants, userNotes };
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cur += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        result.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
  }
  result.push(cur.trim());
  return result;
}

function guessCategoryFromText(text: string): FoodCategory {
  if (/국수|냉면|칼국수|밀면|막국수|라멘|우동|파스타/.test(text)) return '면·국수';
  if (/갈비|삼겹|흑돼지|한우|불고기|곱창|막창|돈까스|돈카츠|스테이크|닭갈비|구이/.test(text))
    return '구이·고기';
  if (/국밥|탕|해장국|찌개|전골|감자탕|순대국|곰탕|설렁탕|삼계탕|추어탕|육개장/.test(text))
    return '국밥·탕';
  if (/회|물회|게장|꽃게|낙지|전복|대게|장어|생선|해물|조개|멸치|아구|초밥|오징어/.test(text))
    return '해산물';
  if (/짜장|짬뽕|탕수육|중식|만두|떡볶이|분식|닭강정|통닭|파닭|치킨/.test(text))
    return '중식·분식';
  if (/빵|베이커리|케이크|도넛|호떡|꿀빵|디저트|카페|피자|베이글/.test(text))
    return '베이커리·디저트';
  return '한식·향토';
}

function detectRegionFromAddress(addr: string, lat: number, lng: number): RegionCode {
  if (/서울/.test(addr)) return 'seoul';
  if (/부산/.test(addr)) return 'busan';
  if (/대구/.test(addr)) return 'daegu';
  if (/인천/.test(addr)) return 'incheon';
  if (/광주/.test(addr)) return 'gwangju';
  if (/대전/.test(addr)) return 'daejeon';
  if (/울산/.test(addr)) return 'ulsan';
  if (/세종/.test(addr)) return 'sejong';
  if (/경기/.test(addr)) return 'gyeonggi';
  if (/강원/.test(addr)) return 'gangwon';
  if (/충북|충청북/.test(addr)) return 'chungbuk';
  if (/충남|충청남/.test(addr)) return 'chungnam';
  if (/전북|전라북/.test(addr)) return 'jeonbuk';
  if (/전남|전라남/.test(addr)) return 'jeonnam';
  if (/경북|경상북/.test(addr)) return 'gyeongbuk';
  if (/경남|경상남/.test(addr)) return 'gyeongnam';
  if (/제주/.test(addr)) return 'jeju';
  return findNearestRegion(lat, lng);
}

/**
 * Supports both Korea Food Atlas CSV exports AND
 * Culture Big Data Platform (문화빅데이터플랫폼) "TV반영된 전국 맛집정보" CSV format
 * (FCLTY_NM, RDNMADR_NM, FCLTY_LA, FCLTY_LO, REPRSNT_MENU_NM, MENU_PRC, etc.)
 */
export function parseImportedCSV(text: string): Restaurant[] {
  const cleanText = text.replace(/^\uFEFF/, '');
  const lines = cleanText.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];

  const headers = parseCsvLine(lines[0]).map((h) => h.trim());
  const idx = (candidates: string[]) =>
    headers.findIndex((h) => candidates.some((c) => h.toLowerCase() === c.toLowerCase()));

  const nameIdx = idx(['이름', '가게명', '상호', 'FCLTY_NM', 'store_name', 'name']);
  const addrIdx = idx(['주소', '도로명주소', 'RDNMADR_NM', 'address']);
  const latIdx = idx(['위도', 'FCLTY_LA', 'lat', 'latitude']);
  const lngIdx = idx(['경도', 'FCLTY_LO', 'lng', 'longitude']);
  const menuIdx = idx(['대표메뉴', 'REPRSNT_MENU_NM', 'menu', 'signatureMenu']);
  const priceIdx = idx(['가격대', 'MENU_PRC', 'priceRange']);
  const catIdx = idx(['카테고리', '음식종류', 'category']);
  const cityIdx = idx(['시군구', 'AREA_NM', 'district', 'city']);
  const tvCountIdx = idx(['방송소개횟수', 'tvCount']);
  const tvShowsIdx = idx(['출연프로그램', 'program', 'tvShows']);
  const addedByIdx = idx(['등록자', '추천자', 'addedBy']);

  if (nameIdx < 0) return [];

  const imported: Restaurant[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    const name = cols[nameIdx]?.trim();
    if (!name) continue;

    const address = addrIdx >= 0 ? cols[addrIdx] || '' : '';
    const lat = latIdx >= 0 ? parseFloat(cols[latIdx]) : NaN;
    const lng = lngIdx >= 0 ? parseFloat(cols[lngIdx]) : NaN;
    const validCoords = !Number.isNaN(lat) && !Number.isNaN(lng) && lat > 32 && lat < 39 && lng > 124 && lng < 132;
    const finalLat = validCoords ? lat : 37.5665;
    const finalLng = validCoords ? lng : 126.978;

    const region = detectRegionFromAddress(address, finalLat, finalLng);
    const cityMatch = address.match(/(?:시|도)\s+([가-힣]+(?:구|시|군))/);
    const city = (cityIdx >= 0 && cols[cityIdx]) || cityMatch?.[1] || address.split(' ')[1] || '';
    const menu = (menuIdx >= 0 && cols[menuIdx]) || '대표 메뉴';
    const rawCat = catIdx >= 0 ? cols[catIdx] : '';
    const validCats: FoodCategory[] = [
      '한식·향토',
      '면·국수',
      '구이·고기',
      '국밥·탕',
      '해산물',
      '중식·분식',
      '베이커리·디저트',
    ];
    const category: FoodCategory = validCats.includes(rawCat as FoodCategory)
      ? (rawCat as FoodCategory)
      : guessCategoryFromText(`${name} ${menu}`);

    const rawShows = tvShowsIdx >= 0 ? cols[tvShowsIdx] : '';
    const tvShows = rawShows
      ? rawShows
          .split(/[|,/]/)
          .map((s) => s.trim())
          .filter(Boolean)
      : ['TV 방송 소개'];

    const tvCountRaw = tvCountIdx >= 0 ? parseInt(cols[tvCountIdx], 10) : NaN;
    const tvCount = !Number.isNaN(tvCountRaw) && tvCountRaw > 0 ? tvCountRaw : Math.max(1, tvShows.length);

    imported.push({
      id: `csv-import-${Date.now()}-${i}`,
      name,
      region,
      city,
      category,
      signatureMenu: menu,
      priceRange: (priceIdx >= 0 && cols[priceIdx]) || '10,000원 ~ 20,000원',
      priceTier: 2,
      rating: 4.5,
      coordinates: { lat: finalLat, lng: finalLng },
      address: address || `${city}`,
      hours: '11:00 - 21:00',
      closedDays: '확인 필요',
      story: `${city}에 위치한 방송 소개 맛집 (${menu}).`,
      tags: ['CSV임포트', '방송맛집'],
      bestSeason: '사계절',
      tvCount,
      tvShows,
      isCustom: true,
      createdAt: new Date().toISOString(),
      addedBy: addedByIdx >= 0 ? (cols[addedByIdx] || '').trim() : '',
    });
  }
  return imported;
}

function formatDateSlug(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}${mm}${dd}`;
}

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
