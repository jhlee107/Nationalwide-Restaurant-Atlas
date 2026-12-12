export type RegionCode =
  | 'seoul'
  | 'gyeonggi'
  | 'incheon'
  | 'gangwon'
  | 'chungbuk'
  | 'chungnam'
  | 'daejeon'
  | 'sejong'
  | 'jeonbuk'
  | 'jeonnam'
  | 'gwangju'
  | 'gyeongbuk'
  | 'gyeongnam'
  | 'daegu'
  | 'ulsan'
  | 'busan'
  | 'jeju';

export type MacroZone = '수도권' | '강원' | '충청' | '호남' | '영남' | '제주';

export type FoodCategory =
  | '한식·향토'
  | '면·국수'
  | '구이·고기'
  | '국밥·탕'
  | '해산물'
  | '중식·분식'
  | '베이커리·디저트';

export type PriceTier = 1 | 2 | 3 | 4;

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface Restaurant {
  id: string;
  name: string;
  region: RegionCode;
  city: string;
  category: FoodCategory;
  signatureMenu: string;
  priceRange: string;
  priceTier: PriceTier;
  rating: number;
  coordinates: Coordinates;
  address: string;
  hours: string;
  closedDays: string;
  story: string;
  tags: string[];
  bestSeason: '사계절' | '봄' | '여름' | '가을' | '겨울';
  tvCount: number;
  tvShows: string[];
  personalLabels?: string[];
  isCustom?: boolean;
  createdAt?: string;
  /** 네이버 지도 저장(별표) 목록에서 온 맛집 */
  naverStarred?: boolean;
  /** 네이버 지도 저장 폴더명 (여러 개면 첫 폴더, 전체는 naverFolders) */
  naverFolder?: string;
  naverFolders?: string[];
  naverPlaceId?: string;
  naverPlaceUrl?: string;
  naverMemo?: string;
  /** 등록자/추천자 이름 또는 별명 (여러 사람이 모아 쓸 때) */
  addedBy?: string;
  addedAt?: string;
}

export interface UserNote {
  visited: boolean;
  bookmarked: boolean;
  personalRating: number; // 0 = unrated, 1~5
  visitDate?: string;
  memo: string;
  labels?: string[];
}

export interface CulinaryTrail {
  id: string;
  title: string;
  subtitle: string;
  duration: string;
  macroZone: MacroZone;
  description: string;
  color: string;
  restaurantIds: string[];
}

export interface RegionMeta {
  code: RegionCode;
  name: string;
  shortName: string;
  englishName: string;
  macroZone: MacroZone;
  specialty: string;
  center: Coordinates;
  labelOffset?: [number, number];
}
