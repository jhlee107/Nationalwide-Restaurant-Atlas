import { Restaurant } from '../types';

/**
 * 네이버 지도 저장(별표) 목록에서 가져온 맛집.
 *
 * 이 파일은 `scripts/sync-naver-bookmarks.mjs`가 자동으로 다시 씁니다.
 * 손으로 고치지 말고 `npm run sync:naver`(또는
 * `node scripts/sync-naver-bookmarks.mjs`)로 갱신하세요.
 */
export interface NaverStarredPlace {
  /** 네이버 플레이스 ID (없으면 이름+좌표로 만든 키) */
  placeId: string;
  name: string;
  /** 네이버 지도 저장 폴더명 */
  folder: string;
  folderNames: string[];
  address: string;
  roadAddress?: string;
  /** 네이버 업종 분류 (예: 음식점>한식>육류,고기) */
  category?: string;
  lat?: number;
  lng?: number;
  memo?: string;
  placeUrl?: string;
  /** 아틀라스에서 쓰는 식당 id (기존 데이터와 매칭됐으면 그 id) */
  restaurantId: string;
  /** 기존 2,800곳 데이터에 없어 새로 추가된 곳인지 */
  isNew: boolean;
  /** isNew일 때만 들어가는 완성된 식당 레코드 */
  restaurant?: Restaurant;
}

export interface NaverStarredFile {
  syncedAt: string;
  source: string;
  folders: { name: string; count: number }[];
  places: NaverStarredPlace[];
}

// 아직 네이버 저장 목록을 받지 못했다. 받은 뒤 `npm run sync:naver`를 실행하면 이 파일이 채워진다.
export const NAVER_STARRED: NaverStarredFile = {
  syncedAt: '',
  source: 'naver-map-saved',
  folders: [],
  places: [],
};
