import { Restaurant, UserNote } from '../types';

/** 네이버 지도 저장(별표) 맛집을 표시하는 공용 규칙. */
export const NAVER_STAR_LABEL = '네이버별표';
/** 이전 버전이 붙이던 라벨. 같은 별표 목록으로 취급한다. */
export const LEGACY_NAVER_LABEL = '포르코';

export const NAVER_STAR_COLOR = '#03C75A';

export function restaurantIsNaverStarred(r: Restaurant, note?: UserNote): boolean {
  if (r.naverStarred) return true;
  const labels = [...(r.personalLabels || []), ...(note?.labels || [])];
  return labels.includes(NAVER_STAR_LABEL) || labels.includes(LEGACY_NAVER_LABEL);
}

export function naverFoldersOf(r: Restaurant, note?: UserNote): string[] {
  const folders = new Set<string>(r.naverFolders || []);
  if (r.naverFolder) folders.add(r.naverFolder);
  for (const l of note?.labels || []) {
    if (l.startsWith('별표:')) folders.add(l.slice(3));
  }
  return [...folders];
}
