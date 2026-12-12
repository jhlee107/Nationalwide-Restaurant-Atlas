import { Restaurant } from '../types';
import { guessCityFromAddress } from '../utils/placeMapping';
import { NAVER_STARRED } from './naverStarred';

export interface AtlasDataset {
  restaurants: Restaurant[];
}

/**
 * The nationwide dataset (2,800+ spots across 45 regional files) is ~600 KB
 * gzipped. Loading it as a separate chunk keeps the first paint of the map shell
 * quick on a phone; the map shows a small "불러오는 중" pill meanwhile.
 *
 * 네이버 지도 저장(별표) 맛집은 `src/data/naverStarred.ts`에 따로 있고
 * (`scripts/sync-naver-bookmarks.mjs`가 동기화), 여기서 본 데이터에 합친다.
 * - 기존 식당과 매칭된 곳: 네이버 좌표·도로명 주소로 바꿔 끼우고 `naverStarred` 표시를 얹는다.
 *   (아틀라스 좌표가 방송·기사 기준의 대략 좌표라 네이버 주소와 수백 m~1.7km 어긋나던 문제.
 *    핀은 이제 네이버 좌표에 찍히고, 상세창 주소·'네이버 지도' 링크와 같은 곳을 가리킨다.)
 * - 기존 데이터에 없던 곳: 별표 레코드를 그대로 목록에 더한다.
 */
export async function loadAtlasDataset(): Promise<AtlasDataset> {
  const mod = await import('./restaurants');
  const starred = NAVER_STARRED.places || [];

  if (starred.length === 0) {
    return { restaurants: mod.INITIAL_RESTAURANTS };
  }

  const byId = new Map(starred.map((p) => [p.restaurantId, p]));

  const base = mod.INITIAL_RESTAURANTS.map((r) => {
    const hit = byId.get(r.id);
    if (!hit) return r;

    // 네이버 지도가 준 좌표가 있으면 그 값을 정본으로 쓴다(핀·클러스터·경로선 모두 이 좌표 사용).
    const hasNaverCoords =
      typeof hit.lat === 'number' &&
      typeof hit.lng === 'number' &&
      Number.isFinite(hit.lat) &&
      Number.isFinite(hit.lng);
    const naverAddress = hit.roadAddress || hit.address || '';
    const addressChanged = Boolean(naverAddress) && naverAddress !== r.address;

    return {
      ...r,
      ...(hasNaverCoords ? { coordinates: { lat: hit.lat as number, lng: hit.lng as number } } : null),
      ...(addressChanged
        ? {
            address: naverAddress,
            city: guessCityFromAddress(naverAddress, r.region),
          }
        : null),
      naverStarred: true,
      naverFolder: hit.folder,
      naverFolders: hit.folderNames,
      naverPlaceId: hit.placeId,
      naverPlaceUrl: hit.placeUrl,
      naverMemo: hit.memo,
      addedBy: r.addedBy || '포르코',
    };
  });

  const extra = starred
    .filter((p) => p.isNew && p.restaurant)
    .map((p) => ({
      ...(p.restaurant as Restaurant),
      naverStarred: true,
      naverFolder: p.folder,
      naverFolders: p.folderNames,
      naverPlaceId: p.placeId,
      naverPlaceUrl: p.placeUrl,
      naverMemo: p.memo,
      addedBy: (p.restaurant as Restaurant).addedBy || '포르코',
    }));

  return { restaurants: [...extra, ...base] };
}

/** 앱 메뉴·필터가 쓰는 별표 요약. */
export function naverStarredSummary() {
  return {
    syncedAt: NAVER_STARRED.syncedAt,
    total: NAVER_STARRED.places.length,
    folders: NAVER_STARRED.folders,
  };
}
