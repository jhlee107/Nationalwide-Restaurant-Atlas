import { Restaurant } from '../types';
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
 * - 기존 식당과 매칭된 곳: `naverStarred` 표시만 얹는다(중복 등록 없음).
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
    return {
      ...r,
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
