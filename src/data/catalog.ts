import { FoodCategory } from '../types';

// Lightweight catalog constants — safe to import from the first paint bundle.
// The 2,800+ restaurant dataset itself is code-split (see data/atlasData.ts).

export const FOOD_CATEGORIES: {
  id: FoodCategory;
  label: string;
  emoji: string;
  color: string;
}[] = [
  { id: '한식·향토', label: '한식·향토', emoji: '🍚', color: '#B85D3B' },
  { id: '면·국수', label: '면·국수', emoji: '🍜', color: '#3E6B60' },
  { id: '구이·고기', label: '구이·고기', emoji: '🥩', color: '#A63429' },
  { id: '국밥·탕', label: '국밥·탕', emoji: '🍲', color: '#9E6B24' },
  { id: '해산물', label: '해산물', emoji: '🦀', color: '#2B5B7A' },
  { id: '중식·분식', label: '중식·분식', emoji: '🥟', color: '#8C4A68' },
  { id: '베이커리·디저트', label: '베이커리·디저트', emoji: '🥐', color: '#8F6240' },
];

export const YOUTUBE_CHANNELS = [
  '풍자 또간집',
  '성시경의 먹을텐데',
  '쯔양 먹방',
  '히밥 먹방',
  '입짧은햇님',
  '최자로드',
  '백종원의 님아 그 시장을 가오',
] as const;

export const TV_PROGRAMS = [
  '수요미식회',
  '식객 허영만의 백반기행',
  '생활의 달인',
  '백종원의 3대 천왕',
  '맛있는 녀석들',
  '한국인의 밥상',
  '전지적 참견 시점',
  '놀라운 토요일',
  '전현무계획',
  '생생정보',
] as const;

export const MAJOR_TV_SHOWS = [...YOUTUBE_CHANNELS, ...TV_PROGRAMS] as const;

const YOUTUBE_KEYWORDS = [
  '또간집',
  '먹을텐데',
  '쯔양',
  '히밥',
  '입짧은햇님',
  '최자로드',
  '님아 그 시장을 가오',
  '유튜브',
  '먹방',
];

export function isYouTubeChannel(showName: string): boolean {
  return YOUTUBE_KEYWORDS.some((kw) => showName.includes(kw));
}

export function isMukbangChannel(showName: string): boolean {
  return (
    showName.includes('쯔양') ||
    showName.includes('히밥') ||
    showName.includes('입짧은햇님') ||
    showName.includes('먹방')
  );
}

export function getTvTier(tvCount: number): {
  label: string;
  shortLabel: string;
  color: string;
  bg: string;
} {
  if (tvCount >= 18) {
    return {
      label: '방송·유튜브 전설',
      shortLabel: '전설',
      color: '#B8331B',
      bg: 'rgba(200, 75, 49, 0.14)',
    };
  }
  if (tvCount >= 10) {
    return {
      label: '미디어 다수 검증',
      shortLabel: '검증',
      color: '#9A6B16',
      bg: 'rgba(184, 132, 40, 0.15)',
    };
  }
  return {
    label: '로컬 방송·유튜브 소개',
    shortLabel: '로컬',
    color: '#2D5A4C',
    bg: 'rgba(45, 90, 76, 0.13)',
  };
}
