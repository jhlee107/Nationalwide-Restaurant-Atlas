import { Restaurant } from '../types';

/**
 * 네이버 지도 저장(별표) 목록에서 가져온 맛집.
 *
 * 이 파일은 `scripts/sync-naver-bookmarks.mjs`가 자동으로 다시 씁니다. 손으로 고치지 마세요.
 * 마지막 동기화: 2026-12-12T04:40:20.655Z · 원본: naver-bookmarks.json
 * 폴더: 포르코 멋집(59)
 * 총 59곳 (기존 데이터 매칭 10 · 신규 49)
 */
export interface NaverStarredPlace {
  placeId: string;
  name: string;
  folder: string;
  folderNames: string[];
  address: string;
  roadAddress?: string;
  category?: string;
  /** 네이버 지도가 준 좌표(WGS84). 매칭된 기존 식당도 이 좌표로 그린다. */
  lat?: number;
  lng?: number;
  memo?: string;
  placeUrl?: string;
  restaurantId: string;
  isNew: boolean;
  /** 기존 아틀라스 좌표에서 네이버 좌표로 옮긴 거리(m). 매칭된 곳만. */
  movedMeters?: number;
  /** 옮기기 전 아틀라스 좌표·주소(되돌릴 때 참고). */
  atlasBefore?: { lat?: number; lng?: number; address?: string };
  restaurant?: Restaurant;
}

export interface NaverStarredFile {
  syncedAt: string;
  source: string;
  folders: { name: string; count: number }[];
  places: NaverStarredPlace[];
}

export const NAVER_STARRED: NaverStarredFile = {
  "syncedAt": "2026-12-12T04:40:20.655Z",
  "source": "naver-bookmarks.json",
  "folders": [
    {
      "name": "포르코 멋집",
      "count": 59
    }
  ],
  "places": [
    {
      "placeId": "1095866822",
      "name": "짬뽕에미치다",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "경기 시흥시 복지로99번길 13",
      "roadAddress": "경기 시흥시 복지로99번길 13",
      "category": "중식당",
      "lat": 37.4485917,
      "lng": 126.7911139,
      "placeUrl": "https://map.naver.com/p/entry/place/1095866822",
      "restaurantId": "naver-1r5e4b",
      "isNew": true,
      "restaurant": {
        "id": "naver-1r5e4b",
        "name": "짬뽕에미치다",
        "region": "gyeonggi",
        "city": "시흥시",
        "category": "면·국수",
        "signatureMenu": "대표 메뉴",
        "priceRange": "매장 확인",
        "priceTier": 2,
        "rating": 4.5,
        "coordinates": {
          "lat": 37.4485917,
          "lng": 126.7911139
        },
        "address": "경기 시흥시 복지로99번길 13",
        "hours": "매장 확인",
        "closedDays": "정보 없음",
        "story": "네이버 지도 '포르코 멋집' 폴더에 저장한 맛집입니다.",
        "tags": [
          "포르코 멋집",
          "네이버별표"
        ],
        "bestSeason": "사계절",
        "tvCount": 1,
        "tvShows": [],
        "isCustom": true,
        "createdAt": "2026-12-12T04:41:05.864Z",
        "addedBy": "포르코",
        "addedAt": "2026-12-12T04:41:05.865Z"
      }
    },
    {
      "placeId": "11679461",
      "name": "조선옥",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "서울 중구 을지로15길 6-5",
      "roadAddress": "서울 중구 을지로15길 6-5",
      "category": "육류,고기요리",
      "lat": 37.5667917,
      "lng": 126.9934389,
      "placeUrl": "https://map.naver.com/p/entry/place/11679461",
      "restaurantId": "seoul-b1-15",
      "isNew": false,
      "movedMeters": 321,
      "atlasBefore": {
        "lat": 37.5666,
        "lng": 126.9898,
        "address": "서울특별시 중구 을지로15길 6-5"
      }
    },
    {
      "placeId": "1195425623",
      "name": "부암동 7번지 제빵소",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "서울 종로구 북악산로 147",
      "roadAddress": "서울 종로구 북악산로 147",
      "category": "베이커리",
      "lat": 37.59803,
      "lng": 126.97352,
      "placeUrl": "https://map.naver.com/p/entry/place/1195425623",
      "restaurantId": "naver-14xr2vw",
      "isNew": true,
      "restaurant": {
        "id": "naver-14xr2vw",
        "name": "부암동 7번지 제빵소",
        "region": "seoul",
        "city": "종로구",
        "category": "베이커리·디저트",
        "signatureMenu": "대표 메뉴",
        "priceRange": "매장 확인",
        "priceTier": 2,
        "rating": 4.5,
        "coordinates": {
          "lat": 37.59803,
          "lng": 126.97352
        },
        "address": "서울 종로구 북악산로 147",
        "hours": "매장 확인",
        "closedDays": "정보 없음",
        "story": "네이버 지도 '포르코 멋집' 폴더에 저장한 맛집입니다.",
        "tags": [
          "포르코 멋집",
          "네이버별표"
        ],
        "bestSeason": "사계절",
        "tvCount": 1,
        "tvShows": [],
        "isCustom": true,
        "createdAt": "2026-12-12T04:41:05.866Z",
        "addedBy": "포르코",
        "addedAt": "2026-12-12T04:41:05.866Z"
      }
    },
    {
      "placeId": "1259541214",
      "name": "희작",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "서울 종로구 백석동길 155",
      "roadAddress": "서울 종로구 백석동길 155",
      "category": "카페,디저트",
      "lat": 37.59551,
      "lng": 126.96773,
      "placeUrl": "https://map.naver.com/p/entry/place/1259541214",
      "restaurantId": "naver-pzwxd4",
      "isNew": true,
      "restaurant": {
        "id": "naver-pzwxd4",
        "name": "희작",
        "region": "seoul",
        "city": "종로구",
        "category": "베이커리·디저트",
        "signatureMenu": "대표 메뉴",
        "priceRange": "매장 확인",
        "priceTier": 2,
        "rating": 4.5,
        "coordinates": {
          "lat": 37.59551,
          "lng": 126.96773
        },
        "address": "서울 종로구 백석동길 155",
        "hours": "매장 확인",
        "closedDays": "정보 없음",
        "story": "네이버 지도 '포르코 멋집' 폴더에 저장한 맛집입니다.",
        "tags": [
          "포르코 멋집",
          "네이버별표"
        ],
        "bestSeason": "사계절",
        "tvCount": 1,
        "tvShows": [],
        "isCustom": true,
        "createdAt": "2026-12-12T04:41:05.866Z",
        "addedBy": "포르코",
        "addedAt": "2026-12-12T04:41:05.866Z"
      }
    },
    {
      "placeId": "1434781920",
      "name": "아이노가든키친",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "서울 종로구 경희궁2길 10",
      "roadAddress": "서울 종로구 경희궁2길 10",
      "category": "한식",
      "lat": 37.57283,
      "lng": 126.97127,
      "placeUrl": "https://map.naver.com/p/entry/place/1434781920",
      "restaurantId": "naver-1da38uj",
      "isNew": true,
      "restaurant": {
        "id": "naver-1da38uj",
        "name": "아이노가든키친",
        "region": "seoul",
        "city": "종로구",
        "category": "한식·향토",
        "signatureMenu": "대표 메뉴",
        "priceRange": "매장 확인",
        "priceTier": 2,
        "rating": 4.5,
        "coordinates": {
          "lat": 37.57283,
          "lng": 126.97127
        },
        "address": "서울 종로구 경희궁2길 10",
        "hours": "매장 확인",
        "closedDays": "정보 없음",
        "story": "네이버 지도 '포르코 멋집' 폴더에 저장한 맛집입니다.",
        "tags": [
          "포르코 멋집",
          "네이버별표"
        ],
        "bestSeason": "사계절",
        "tvCount": 1,
        "tvShows": [],
        "isCustom": true,
        "createdAt": "2026-12-12T04:41:05.866Z",
        "addedBy": "포르코",
        "addedAt": "2026-12-12T04:41:05.866Z"
      }
    },
    {
      "placeId": "1790521600",
      "name": "오덕새",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "서울 종로구 율곡로19길 57",
      "roadAddress": "서울 종로구 율곡로19길 57",
      "category": "카페,디저트",
      "lat": 37.57679,
      "lng": 127.00757,
      "placeUrl": "https://map.naver.com/p/entry/place/1790521600",
      "restaurantId": "naver-1rercv",
      "isNew": true,
      "restaurant": {
        "id": "naver-1rercv",
        "name": "오덕새",
        "region": "seoul",
        "city": "종로구",
        "category": "베이커리·디저트",
        "signatureMenu": "대표 메뉴",
        "priceRange": "매장 확인",
        "priceTier": 2,
        "rating": 4.5,
        "coordinates": {
          "lat": 37.57679,
          "lng": 127.00757
        },
        "address": "서울 종로구 율곡로19길 57",
        "hours": "매장 확인",
        "closedDays": "정보 없음",
        "story": "네이버 지도 '포르코 멋집' 폴더에 저장한 맛집입니다.",
        "tags": [
          "포르코 멋집",
          "네이버별표"
        ],
        "bestSeason": "사계절",
        "tvCount": 1,
        "tvShows": [],
        "isCustom": true,
        "createdAt": "2026-12-12T04:41:05.866Z",
        "addedBy": "포르코",
        "addedAt": "2026-12-12T04:41:05.866Z"
      }
    },
    {
      "placeId": "92673530",
      "name": "개뿔",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "서울 종로구 낙산성곽서1길 26",
      "roadAddress": "서울 종로구 낙산성곽서1길 26",
      "category": "갤러리카페",
      "lat": 37.57818,
      "lng": 127.00807,
      "placeUrl": "https://map.naver.com/p/entry/place/92673530",
      "restaurantId": "naver-1n7bd95",
      "isNew": true,
      "restaurant": {
        "id": "naver-1n7bd95",
        "name": "개뿔",
        "region": "seoul",
        "city": "종로구",
        "category": "베이커리·디저트",
        "signatureMenu": "대표 메뉴",
        "priceRange": "매장 확인",
        "priceTier": 2,
        "rating": 4.5,
        "coordinates": {
          "lat": 37.57818,
          "lng": 127.00807
        },
        "address": "서울 종로구 낙산성곽서1길 26",
        "hours": "매장 확인",
        "closedDays": "정보 없음",
        "story": "네이버 지도 '포르코 멋집' 폴더에 저장한 맛집입니다.",
        "tags": [
          "포르코 멋집",
          "네이버별표"
        ],
        "bestSeason": "사계절",
        "tvCount": 1,
        "tvShows": [],
        "isCustom": true,
        "createdAt": "2026-12-12T04:41:05.866Z",
        "addedBy": "포르코",
        "addedAt": "2026-12-12T04:41:05.866Z"
      }
    },
    {
      "placeId": "1619670163",
      "name": "책읽는고양이",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "서울 종로구 낙산성곽서1길 18-2",
      "roadAddress": "서울 종로구 낙산성곽서1길 18-2",
      "category": "북카페",
      "lat": 37.5778,
      "lng": 127.00816,
      "placeUrl": "https://map.naver.com/p/entry/place/1619670163",
      "restaurantId": "naver-4qzggc",
      "isNew": true,
      "restaurant": {
        "id": "naver-4qzggc",
        "name": "책읽는고양이",
        "region": "seoul",
        "city": "종로구",
        "category": "베이커리·디저트",
        "signatureMenu": "대표 메뉴",
        "priceRange": "매장 확인",
        "priceTier": 2,
        "rating": 4.5,
        "coordinates": {
          "lat": 37.5778,
          "lng": 127.00816
        },
        "address": "서울 종로구 낙산성곽서1길 18-2",
        "hours": "매장 확인",
        "closedDays": "정보 없음",
        "story": "네이버 지도 '포르코 멋집' 폴더에 저장한 맛집입니다.",
        "tags": [
          "포르코 멋집",
          "네이버별표"
        ],
        "bestSeason": "사계절",
        "tvCount": 1,
        "tvShows": [],
        "isCustom": true,
        "createdAt": "2026-12-12T04:41:05.866Z",
        "addedBy": "포르코",
        "addedAt": "2026-12-12T04:41:05.866Z"
      }
    },
    {
      "placeId": "1007476698",
      "name": "산1-1",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "서울 종로구 낙산성곽서1길 25",
      "roadAddress": "서울 종로구 낙산성곽서1길 25",
      "category": "카페,디저트",
      "lat": 37.57807,
      "lng": 127.00791,
      "placeUrl": "https://map.naver.com/p/entry/place/1007476698",
      "restaurantId": "naver-1hy56mg",
      "isNew": true,
      "restaurant": {
        "id": "naver-1hy56mg",
        "name": "산1-1",
        "region": "seoul",
        "city": "종로구",
        "category": "베이커리·디저트",
        "signatureMenu": "대표 메뉴",
        "priceRange": "매장 확인",
        "priceTier": 2,
        "rating": 4.5,
        "coordinates": {
          "lat": 37.57807,
          "lng": 127.00791
        },
        "address": "서울 종로구 낙산성곽서1길 25",
        "hours": "매장 확인",
        "closedDays": "정보 없음",
        "story": "네이버 지도 '포르코 멋집' 폴더에 저장한 맛집입니다.",
        "tags": [
          "포르코 멋집",
          "네이버별표"
        ],
        "bestSeason": "사계절",
        "tvCount": 1,
        "tvShows": [],
        "isCustom": true,
        "createdAt": "2026-12-12T04:41:05.866Z",
        "addedBy": "포르코",
        "addedAt": "2026-12-12T04:41:05.866Z"
      }
    },
    {
      "placeId": "1239241250",
      "name": "여수서대",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "서울 종로구 충신4나길 25",
      "roadAddress": "서울 종로구 충신4나길 25",
      "category": "한식",
      "lat": 37.57681,
      "lng": 127.00775,
      "placeUrl": "https://map.naver.com/p/entry/place/1239241250",
      "restaurantId": "naver-11yn64l",
      "isNew": true,
      "restaurant": {
        "id": "naver-11yn64l",
        "name": "여수서대",
        "region": "seoul",
        "city": "종로구",
        "category": "한식·향토",
        "signatureMenu": "대표 메뉴",
        "priceRange": "매장 확인",
        "priceTier": 2,
        "rating": 4.5,
        "coordinates": {
          "lat": 37.57681,
          "lng": 127.00775
        },
        "address": "서울 종로구 충신4나길 25",
        "hours": "매장 확인",
        "closedDays": "정보 없음",
        "story": "네이버 지도 '포르코 멋집' 폴더에 저장한 맛집입니다.",
        "tags": [
          "포르코 멋집",
          "네이버별표"
        ],
        "bestSeason": "사계절",
        "tvCount": 1,
        "tvShows": [],
        "isCustom": true,
        "createdAt": "2026-12-12T04:41:05.866Z",
        "addedBy": "포르코",
        "addedAt": "2026-12-12T04:41:05.866Z"
      }
    },
    {
      "placeId": "1747825105",
      "name": "타미",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "서울 종로구 율곡로23길 38-5",
      "roadAddress": "서울 종로구 율곡로23길 38-5",
      "category": "케이크전문",
      "lat": 37.5764,
      "lng": 127.00642,
      "placeUrl": "https://map.naver.com/p/entry/place/1747825105",
      "restaurantId": "naver-wudr0k",
      "isNew": true,
      "restaurant": {
        "id": "naver-wudr0k",
        "name": "타미",
        "region": "seoul",
        "city": "종로구",
        "category": "베이커리·디저트",
        "signatureMenu": "대표 메뉴",
        "priceRange": "매장 확인",
        "priceTier": 2,
        "rating": 4.5,
        "coordinates": {
          "lat": 37.5764,
          "lng": 127.00642
        },
        "address": "서울 종로구 율곡로23길 38-5",
        "hours": "매장 확인",
        "closedDays": "정보 없음",
        "story": "네이버 지도 '포르코 멋집' 폴더에 저장한 맛집입니다.",
        "tags": [
          "포르코 멋집",
          "네이버별표"
        ],
        "bestSeason": "사계절",
        "tvCount": 1,
        "tvShows": [],
        "isCustom": true,
        "createdAt": "2026-12-12T04:41:05.866Z",
        "addedBy": "포르코",
        "addedAt": "2026-12-12T04:41:05.866Z"
      }
    },
    {
      "placeId": "1066102759",
      "name": "코기토 cogito",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "서울 종로구 낙산4길 56",
      "roadAddress": "서울 종로구 낙산4길 56",
      "category": "카페",
      "lat": 37.57776,
      "lng": 127.00698,
      "placeUrl": "https://map.naver.com/p/entry/place/1066102759",
      "restaurantId": "naver-1wm7o6f",
      "isNew": true,
      "restaurant": {
        "id": "naver-1wm7o6f",
        "name": "코기토 cogito",
        "region": "seoul",
        "city": "종로구",
        "category": "베이커리·디저트",
        "signatureMenu": "대표 메뉴",
        "priceRange": "매장 확인",
        "priceTier": 2,
        "rating": 4.5,
        "coordinates": {
          "lat": 37.57776,
          "lng": 127.00698
        },
        "address": "서울 종로구 낙산4길 56",
        "hours": "매장 확인",
        "closedDays": "정보 없음",
        "story": "네이버 지도 '포르코 멋집' 폴더에 저장한 맛집입니다.",
        "tags": [
          "포르코 멋집",
          "네이버별표"
        ],
        "bestSeason": "사계절",
        "tvCount": 1,
        "tvShows": [],
        "isCustom": true,
        "createdAt": "2026-12-12T04:41:05.866Z",
        "addedBy": "포르코",
        "addedAt": "2026-12-12T04:41:05.866Z"
      }
    },
    {
      "placeId": "20001077",
      "name": "우정식육식당",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "전남 목포시 신흥로69번길 18-1",
      "roadAddress": "전남 목포시 신흥로69번길 18-1",
      "category": "육류,고기요리",
      "lat": 34.8057709,
      "lng": 126.4269839,
      "placeUrl": "https://map.naver.com/p/entry/place/20001077",
      "restaurantId": "jn-b1-3",
      "isNew": false,
      "movedMeters": 20,
      "atlasBefore": {
        "lat": 34.8058,
        "lng": 126.4272,
        "address": "전라남도 목포시 신흥로69번길 18-1"
      }
    },
    {
      "placeId": "1416812341",
      "name": "SUKSAN",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "전남 목포시 고하대로 588",
      "roadAddress": "전남 목포시 고하대로 588",
      "category": "카페,디저트",
      "lat": 34.8019423,
      "lng": 126.3658809,
      "placeUrl": "https://map.naver.com/p/entry/place/1416812341",
      "restaurantId": "naver-lcufzz",
      "isNew": true,
      "restaurant": {
        "id": "naver-lcufzz",
        "name": "SUKSAN",
        "region": "jeonnam",
        "city": "목포시",
        "category": "베이커리·디저트",
        "signatureMenu": "대표 메뉴",
        "priceRange": "매장 확인",
        "priceTier": 2,
        "rating": 4.5,
        "coordinates": {
          "lat": 34.8019423,
          "lng": 126.3658809
        },
        "address": "전남광주 목포시 고하대로 588",
        "hours": "매장 확인",
        "closedDays": "정보 없음",
        "story": "네이버 지도 '포르코 멋집' 폴더에 저장한 맛집입니다.",
        "tags": [
          "포르코 멋집",
          "네이버별표"
        ],
        "bestSeason": "사계절",
        "tvCount": 1,
        "tvShows": [],
        "isCustom": true,
        "createdAt": "2026-12-12T04:41:05.866Z",
        "addedBy": "포르코",
        "addedAt": "2026-12-12T04:41:05.866Z"
      }
    },
    {
      "placeId": "1918148960",
      "name": "중화백반 강남구청점",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "서울 강남구 언주로134길 6",
      "roadAddress": "서울 강남구 언주로134길 6",
      "category": "중식당",
      "lat": 37.5164758,
      "lng": 127.0361292,
      "placeUrl": "https://map.naver.com/p/entry/place/1918148960",
      "restaurantId": "naver-141qzvx",
      "isNew": true,
      "restaurant": {
        "id": "naver-141qzvx",
        "name": "중화백반 강남구청점",
        "region": "seoul",
        "city": "강남구",
        "category": "중식·분식",
        "signatureMenu": "대표 메뉴",
        "priceRange": "매장 확인",
        "priceTier": 2,
        "rating": 4.5,
        "coordinates": {
          "lat": 37.5164758,
          "lng": 127.0361292
        },
        "address": "서울 강남구 언주로134길 6",
        "hours": "매장 확인",
        "closedDays": "정보 없음",
        "story": "네이버 지도 '포르코 멋집' 폴더에 저장한 맛집입니다.",
        "tags": [
          "포르코 멋집",
          "네이버별표"
        ],
        "bestSeason": "사계절",
        "tvCount": 1,
        "tvShows": [],
        "isCustom": true,
        "createdAt": "2026-12-12T04:41:05.866Z",
        "addedBy": "포르코",
        "addedAt": "2026-12-12T04:41:05.866Z"
      }
    },
    {
      "placeId": "481624431",
      "name": "올드문래",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "서울 영등포구 도림로 433-6",
      "roadAddress": "서울 영등포구 도림로 433-6",
      "category": "맥주,호프",
      "lat": 37.5139396,
      "lng": 126.8942772,
      "placeUrl": "https://map.naver.com/p/entry/place/481624431",
      "restaurantId": "naver-nx8bnr",
      "isNew": true,
      "restaurant": {
        "id": "naver-nx8bnr",
        "name": "올드문래",
        "region": "seoul",
        "city": "영등포구",
        "category": "한식·향토",
        "signatureMenu": "대표 메뉴",
        "priceRange": "매장 확인",
        "priceTier": 2,
        "rating": 4.5,
        "coordinates": {
          "lat": 37.5139396,
          "lng": 126.8942772
        },
        "address": "서울 영등포구 도림로 433-6",
        "hours": "매장 확인",
        "closedDays": "정보 없음",
        "story": "네이버 지도 '포르코 멋집' 폴더에 저장한 맛집입니다.",
        "tags": [
          "포르코 멋집",
          "네이버별표"
        ],
        "bestSeason": "사계절",
        "tvCount": 1,
        "tvShows": [],
        "isCustom": true,
        "createdAt": "2026-12-12T04:41:05.866Z",
        "addedBy": "포르코",
        "addedAt": "2026-12-12T04:41:05.866Z"
      }
    },
    {
      "placeId": "12867531",
      "name": "부철이네",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "서울 강남구 논현로157길 9",
      "roadAddress": "서울 강남구 논현로157길 9",
      "category": "돼지고기구이",
      "lat": 37.522303,
      "lng": 127.027237,
      "placeUrl": "https://map.naver.com/p/entry/place/12867531",
      "restaurantId": "naver-16n9qu3",
      "isNew": true,
      "restaurant": {
        "id": "naver-16n9qu3",
        "name": "부철이네",
        "region": "seoul",
        "city": "강남구",
        "category": "구이·고기",
        "signatureMenu": "대표 메뉴",
        "priceRange": "매장 확인",
        "priceTier": 2,
        "rating": 4.5,
        "coordinates": {
          "lat": 37.522303,
          "lng": 127.027237
        },
        "address": "서울 강남구 논현로157길 9",
        "hours": "매장 확인",
        "closedDays": "정보 없음",
        "story": "네이버 지도 '포르코 멋집' 폴더에 저장한 맛집입니다.",
        "tags": [
          "포르코 멋집",
          "네이버별표"
        ],
        "bestSeason": "사계절",
        "tvCount": 1,
        "tvShows": [],
        "isCustom": true,
        "createdAt": "2026-12-12T04:41:05.866Z",
        "addedBy": "포르코",
        "addedAt": "2026-12-12T04:41:05.866Z"
      }
    },
    {
      "placeId": "17568715",
      "name": "상촌식당",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "충북 충주시 중산신촌길 99",
      "roadAddress": "충북 충주시 중산신촌길 99",
      "category": "중식당",
      "lat": 36.8846906,
      "lng": 127.995033,
      "placeUrl": "https://map.naver.com/p/entry/place/17568715",
      "restaurantId": "naver-17l0x7u",
      "isNew": true,
      "restaurant": {
        "id": "naver-17l0x7u",
        "name": "상촌식당",
        "region": "chungbuk",
        "city": "충주시",
        "category": "중식·분식",
        "signatureMenu": "대표 메뉴",
        "priceRange": "매장 확인",
        "priceTier": 2,
        "rating": 4.5,
        "coordinates": {
          "lat": 36.8846906,
          "lng": 127.995033
        },
        "address": "충북 충주시 중산신촌길 99",
        "hours": "매장 확인",
        "closedDays": "정보 없음",
        "story": "네이버 지도 '포르코 멋집' 폴더에 저장한 맛집입니다.",
        "tags": [
          "포르코 멋집",
          "네이버별표"
        ],
        "bestSeason": "사계절",
        "tvCount": 1,
        "tvShows": [],
        "isCustom": true,
        "createdAt": "2026-12-12T04:41:05.866Z",
        "addedBy": "포르코",
        "addedAt": "2026-12-12T04:41:05.866Z"
      }
    },
    {
      "placeId": "1755310639",
      "name": "리제로 서울 서촌 광화문 본점",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "서울 종로구 경희궁3길 3-5",
      "roadAddress": "서울 종로구 경희궁3길 3-5",
      "category": "카페,디저트",
      "lat": 37.5729523,
      "lng": 126.9680821,
      "placeUrl": "https://map.naver.com/p/entry/place/1755310639",
      "restaurantId": "naver-txcnww",
      "isNew": true,
      "restaurant": {
        "id": "naver-txcnww",
        "name": "리제로 서울 서촌 광화문 본점",
        "region": "seoul",
        "city": "종로구",
        "category": "베이커리·디저트",
        "signatureMenu": "대표 메뉴",
        "priceRange": "매장 확인",
        "priceTier": 2,
        "rating": 4.5,
        "coordinates": {
          "lat": 37.5729523,
          "lng": 126.9680821
        },
        "address": "서울 종로구 경희궁3길 3-5",
        "hours": "매장 확인",
        "closedDays": "정보 없음",
        "story": "네이버 지도 '포르코 멋집' 폴더에 저장한 맛집입니다.",
        "tags": [
          "포르코 멋집",
          "네이버별표"
        ],
        "bestSeason": "사계절",
        "tvCount": 1,
        "tvShows": [],
        "isCustom": true,
        "createdAt": "2026-12-12T04:41:05.866Z",
        "addedBy": "포르코",
        "addedAt": "2026-12-12T04:41:05.866Z"
      }
    },
    {
      "placeId": "1677615804",
      "name": "도토리브라더스 광화문본점",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "서울 종로구 경희궁길 41",
      "roadAddress": "서울 종로구 경희궁길 41",
      "category": "일식당",
      "lat": 37.5729255,
      "lng": 126.9692709,
      "placeUrl": "https://map.naver.com/p/entry/place/1677615804",
      "restaurantId": "naver-66i6uf",
      "isNew": true,
      "restaurant": {
        "id": "naver-66i6uf",
        "name": "도토리브라더스 광화문본점",
        "region": "seoul",
        "city": "종로구",
        "category": "중식·분식",
        "signatureMenu": "대표 메뉴",
        "priceRange": "매장 확인",
        "priceTier": 2,
        "rating": 4.5,
        "coordinates": {
          "lat": 37.5729255,
          "lng": 126.9692709
        },
        "address": "서울 종로구 경희궁길 41",
        "hours": "매장 확인",
        "closedDays": "정보 없음",
        "story": "네이버 지도 '포르코 멋집' 폴더에 저장한 맛집입니다.",
        "tags": [
          "포르코 멋집",
          "네이버별표"
        ],
        "bestSeason": "사계절",
        "tvCount": 1,
        "tvShows": [],
        "isCustom": true,
        "createdAt": "2026-12-12T04:41:05.866Z",
        "addedBy": "포르코",
        "addedAt": "2026-12-12T04:41:05.866Z"
      }
    },
    {
      "placeId": "1319662942",
      "name": "만배식당",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "제주 제주시 도두항길 4-4",
      "roadAddress": "제주 제주시 도두항길 4-4",
      "category": "돼지고기구이",
      "lat": 33.5060051,
      "lng": 126.4673329,
      "placeUrl": "https://map.naver.com/p/entry/place/1319662942",
      "restaurantId": "naver-ndp43z",
      "isNew": true,
      "restaurant": {
        "id": "naver-ndp43z",
        "name": "만배식당",
        "region": "jeju",
        "city": "제주시",
        "category": "구이·고기",
        "signatureMenu": "대표 메뉴",
        "priceRange": "매장 확인",
        "priceTier": 2,
        "rating": 4.5,
        "coordinates": {
          "lat": 33.5060051,
          "lng": 126.4673329
        },
        "address": "제주 제주시 도두항길 4-4",
        "hours": "매장 확인",
        "closedDays": "정보 없음",
        "story": "네이버 지도 '포르코 멋집' 폴더에 저장한 맛집입니다.",
        "tags": [
          "포르코 멋집",
          "네이버별표"
        ],
        "bestSeason": "사계절",
        "tvCount": 1,
        "tvShows": [],
        "isCustom": true,
        "createdAt": "2026-12-12T04:41:05.866Z",
        "addedBy": "포르코",
        "addedAt": "2026-12-12T04:41:05.866Z"
      }
    },
    {
      "placeId": "1019803001",
      "name": "탐나는식당몸국,고사리해장국 서호점",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "제주 서귀포시 중산간동로 8382",
      "roadAddress": "제주 서귀포시 중산간동로 8382",
      "category": "한식",
      "lat": 33.2613961,
      "lng": 126.5212933,
      "placeUrl": "https://map.naver.com/p/entry/place/1019803001",
      "restaurantId": "naver-16vq1y5",
      "isNew": true,
      "restaurant": {
        "id": "naver-16vq1y5",
        "name": "탐나는식당몸국,고사리해장국 서호점",
        "region": "jeju",
        "city": "서귀포시",
        "category": "국밥·탕",
        "signatureMenu": "대표 메뉴",
        "priceRange": "매장 확인",
        "priceTier": 2,
        "rating": 4.5,
        "coordinates": {
          "lat": 33.2613961,
          "lng": 126.5212933
        },
        "address": "제주 서귀포시 중산간동로 8382",
        "hours": "매장 확인",
        "closedDays": "정보 없음",
        "story": "네이버 지도 '포르코 멋집' 폴더에 저장한 맛집입니다.",
        "tags": [
          "포르코 멋집",
          "네이버별표"
        ],
        "bestSeason": "사계절",
        "tvCount": 1,
        "tvShows": [],
        "isCustom": true,
        "createdAt": "2026-12-12T04:41:05.866Z",
        "addedBy": "포르코",
        "addedAt": "2026-12-12T04:41:05.866Z"
      }
    },
    {
      "placeId": "36727922",
      "name": "수까락",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "제주 제주시 한천로 33",
      "roadAddress": "제주 제주시 한천로 33",
      "category": "한정식",
      "lat": 33.5020187,
      "lng": 126.5089577,
      "placeUrl": "https://map.naver.com/p/entry/place/36727922",
      "restaurantId": "naver-gen02o",
      "isNew": true,
      "restaurant": {
        "id": "naver-gen02o",
        "name": "수까락",
        "region": "jeju",
        "city": "제주시",
        "category": "한식·향토",
        "signatureMenu": "대표 메뉴",
        "priceRange": "매장 확인",
        "priceTier": 2,
        "rating": 4.5,
        "coordinates": {
          "lat": 33.5020187,
          "lng": 126.5089577
        },
        "address": "제주 제주시 한천로 33",
        "hours": "매장 확인",
        "closedDays": "정보 없음",
        "story": "네이버 지도 '포르코 멋집' 폴더에 저장한 맛집입니다.",
        "tags": [
          "포르코 멋집",
          "네이버별표"
        ],
        "bestSeason": "사계절",
        "tvCount": 1,
        "tvShows": [],
        "isCustom": true,
        "createdAt": "2026-12-12T04:41:05.866Z",
        "addedBy": "포르코",
        "addedAt": "2026-12-12T04:41:05.866Z"
      }
    },
    {
      "placeId": "37122562",
      "name": "주문진 백년횟집",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "강원 강릉시 해안로 1728",
      "roadAddress": "강원 강릉시 해안로 1728",
      "category": "생선회",
      "lat": 37.8891146,
      "lng": 128.8284823,
      "placeUrl": "https://map.naver.com/p/entry/place/37122562",
      "restaurantId": "naver-s8oa4k",
      "isNew": true,
      "restaurant": {
        "id": "naver-s8oa4k",
        "name": "주문진 백년횟집",
        "region": "gangwon",
        "city": "강릉시",
        "category": "해산물",
        "signatureMenu": "대표 메뉴",
        "priceRange": "매장 확인",
        "priceTier": 2,
        "rating": 4.5,
        "coordinates": {
          "lat": 37.8891146,
          "lng": 128.8284823
        },
        "address": "강원 강릉시 해안로 1728",
        "hours": "매장 확인",
        "closedDays": "정보 없음",
        "story": "네이버 지도 '포르코 멋집' 폴더에 저장한 맛집입니다.",
        "tags": [
          "포르코 멋집",
          "네이버별표"
        ],
        "bestSeason": "사계절",
        "tvCount": 1,
        "tvShows": [],
        "isCustom": true,
        "createdAt": "2026-12-12T04:41:05.866Z",
        "addedBy": "포르코",
        "addedAt": "2026-12-12T04:41:05.866Z"
      }
    },
    {
      "placeId": "15384057",
      "name": "형제칼국수",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "강원 강릉시 강릉대로204번길 2",
      "roadAddress": "강원 강릉시 강릉대로204번길 2",
      "category": "칼국수,만두",
      "lat": 37.7578683,
      "lng": 128.8930776,
      "placeUrl": "https://map.naver.com/p/entry/place/15384057",
      "restaurantId": "gangwon-hyeongje-jangkal",
      "isNew": false,
      "movedMeters": 319,
      "atlasBefore": {
        "lat": 37.7606,
        "lng": 128.8942,
        "address": "강원특별자치도 강릉시 교동광장로 116"
      }
    },
    {
      "placeId": "1854962812",
      "name": "테라로사 사천해변점",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "강원 강릉시 사천면 순포안길 6",
      "roadAddress": "강원 강릉시 사천면 순포안길 6",
      "category": "카페",
      "lat": 37.8223411,
      "lng": 128.8850233,
      "placeUrl": "https://map.naver.com/p/entry/place/1854962812",
      "restaurantId": "naver-1nb0fm2",
      "isNew": true,
      "restaurant": {
        "id": "naver-1nb0fm2",
        "name": "테라로사 사천해변점",
        "region": "gangwon",
        "city": "강릉시",
        "category": "베이커리·디저트",
        "signatureMenu": "대표 메뉴",
        "priceRange": "매장 확인",
        "priceTier": 2,
        "rating": 4.5,
        "coordinates": {
          "lat": 37.8223411,
          "lng": 128.8850233
        },
        "address": "강원 강릉시 사천면 순포안길 6",
        "hours": "매장 확인",
        "closedDays": "정보 없음",
        "story": "네이버 지도 '포르코 멋집' 폴더에 저장한 맛집입니다.",
        "tags": [
          "포르코 멋집",
          "네이버별표"
        ],
        "bestSeason": "사계절",
        "tvCount": 1,
        "tvShows": [],
        "isCustom": true,
        "createdAt": "2026-12-12T04:41:05.866Z",
        "addedBy": "포르코",
        "addedAt": "2026-12-12T04:41:05.866Z"
      }
    },
    {
      "placeId": "1838483274",
      "name": "순두부젤라또 2호점",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "강원 강릉시 경강로 2642",
      "roadAddress": "강원 강릉시 경강로 2642",
      "category": "아이스크림",
      "lat": 37.7713682,
      "lng": 128.9471026,
      "placeUrl": "https://map.naver.com/p/entry/place/1838483274",
      "restaurantId": "naver-1m18ma4",
      "isNew": true,
      "restaurant": {
        "id": "naver-1m18ma4",
        "name": "순두부젤라또 2호점",
        "region": "gangwon",
        "city": "강릉시",
        "category": "베이커리·디저트",
        "signatureMenu": "대표 메뉴",
        "priceRange": "매장 확인",
        "priceTier": 2,
        "rating": 4.5,
        "coordinates": {
          "lat": 37.7713682,
          "lng": 128.9471026
        },
        "address": "강원 강릉시 경강로 2642",
        "hours": "매장 확인",
        "closedDays": "정보 없음",
        "story": "네이버 지도 '포르코 멋집' 폴더에 저장한 맛집입니다.",
        "tags": [
          "포르코 멋집",
          "네이버별표"
        ],
        "bestSeason": "사계절",
        "tvCount": 1,
        "tvShows": [],
        "isCustom": true,
        "createdAt": "2026-12-12T04:41:05.866Z",
        "addedBy": "포르코",
        "addedAt": "2026-12-12T04:41:05.866Z"
      }
    },
    {
      "placeId": "34840409",
      "name": "주문진곰치국",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "강원 강릉시 주문진읍 주문로 150",
      "roadAddress": "강원 강릉시 주문진읍 주문로 150",
      "category": "해물,생선요리",
      "lat": 37.8951401,
      "lng": 128.8313813,
      "placeUrl": "https://map.naver.com/p/entry/place/34840409",
      "restaurantId": "naver-1mkz4iy",
      "isNew": true,
      "restaurant": {
        "id": "naver-1mkz4iy",
        "name": "주문진곰치국",
        "region": "gangwon",
        "city": "강릉시",
        "category": "해산물",
        "signatureMenu": "대표 메뉴",
        "priceRange": "매장 확인",
        "priceTier": 2,
        "rating": 4.5,
        "coordinates": {
          "lat": 37.8951401,
          "lng": 128.8313813
        },
        "address": "강원 강릉시 주문진읍 주문로 150",
        "hours": "매장 확인",
        "closedDays": "정보 없음",
        "story": "네이버 지도 '포르코 멋집' 폴더에 저장한 맛집입니다.",
        "tags": [
          "포르코 멋집",
          "네이버별표"
        ],
        "bestSeason": "사계절",
        "tvCount": 1,
        "tvShows": [],
        "isCustom": true,
        "createdAt": "2026-12-12T04:41:05.866Z",
        "addedBy": "포르코",
        "addedAt": "2026-12-12T04:41:05.866Z"
      }
    },
    {
      "placeId": "37072842",
      "name": "옛날삼교리막국수",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "강원 강릉시 주문진읍 신리천로 348-3",
      "roadAddress": "강원 강릉시 주문진읍 신리천로 348-3",
      "category": "막국수",
      "lat": 37.8785657,
      "lng": 128.7949739,
      "placeUrl": "https://map.naver.com/p/entry/place/37072842",
      "restaurantId": "naver-rudovj",
      "isNew": true,
      "restaurant": {
        "id": "naver-rudovj",
        "name": "옛날삼교리막국수",
        "region": "gangwon",
        "city": "강릉시",
        "category": "면·국수",
        "signatureMenu": "대표 메뉴",
        "priceRange": "매장 확인",
        "priceTier": 2,
        "rating": 4.5,
        "coordinates": {
          "lat": 37.8785657,
          "lng": 128.7949739
        },
        "address": "강원 강릉시 주문진읍 신리천로 348-3",
        "hours": "매장 확인",
        "closedDays": "정보 없음",
        "story": "네이버 지도 '포르코 멋집' 폴더에 저장한 맛집입니다.",
        "tags": [
          "포르코 멋집",
          "네이버별표"
        ],
        "bestSeason": "사계절",
        "tvCount": 1,
        "tvShows": [],
        "isCustom": true,
        "createdAt": "2026-12-12T04:41:05.866Z",
        "addedBy": "포르코",
        "addedAt": "2026-12-12T04:41:05.866Z"
      }
    },
    {
      "placeId": "66343890",
      "name": "강릉빵다방",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "강원 강릉시 남강초교1길 24",
      "roadAddress": "강원 강릉시 남강초교1길 24",
      "category": "베이커리",
      "lat": 37.7690079,
      "lng": 128.9181146,
      "placeUrl": "https://map.naver.com/p/entry/place/66343890",
      "restaurantId": "gw-b1-33",
      "isNew": false,
      "movedMeters": 715,
      "atlasBefore": {
        "lat": 37.7705,
        "lng": 128.9102,
        "address": "강원특별자치도 강릉시 남강초교1길 24"
      }
    },
    {
      "placeId": "11611665",
      "name": "해성집",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "강원 강릉시 금성로 21",
      "roadAddress": "강원 강릉시 금성로 21",
      "category": "생선회",
      "lat": 37.7540712,
      "lng": 128.8990169,
      "placeUrl": "https://map.naver.com/p/entry/place/11611665",
      "restaurantId": "naver-qxxfr3",
      "isNew": true,
      "restaurant": {
        "id": "naver-qxxfr3",
        "name": "해성집",
        "region": "gangwon",
        "city": "강릉시",
        "category": "해산물",
        "signatureMenu": "대표 메뉴",
        "priceRange": "매장 확인",
        "priceTier": 2,
        "rating": 4.5,
        "coordinates": {
          "lat": 37.7540712,
          "lng": 128.8990169
        },
        "address": "강원 강릉시 금성로 21",
        "hours": "매장 확인",
        "closedDays": "정보 없음",
        "story": "네이버 지도 '포르코 멋집' 폴더에 저장한 맛집입니다.",
        "tags": [
          "포르코 멋집",
          "네이버별표"
        ],
        "bestSeason": "사계절",
        "tvCount": 1,
        "tvShows": [],
        "isCustom": true,
        "createdAt": "2026-12-12T04:41:05.866Z",
        "addedBy": "포르코",
        "addedAt": "2026-12-12T04:41:05.866Z"
      }
    },
    {
      "placeId": "2064259008",
      "name": "테라로사 강릉 신라모노그램점",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "강원 강릉시 해안로 210",
      "roadAddress": "강원 강릉시 해안로 210",
      "category": "카페",
      "lat": 37.7851377,
      "lng": 128.9270242,
      "placeUrl": "https://map.naver.com/p/entry/place/2064259008",
      "restaurantId": "naver-10kc1we",
      "isNew": true,
      "restaurant": {
        "id": "naver-10kc1we",
        "name": "테라로사 강릉 신라모노그램점",
        "region": "gangwon",
        "city": "강릉시",
        "category": "베이커리·디저트",
        "signatureMenu": "대표 메뉴",
        "priceRange": "매장 확인",
        "priceTier": 2,
        "rating": 4.5,
        "coordinates": {
          "lat": 37.7851377,
          "lng": 128.9270242
        },
        "address": "강원 강릉시 해안로 210",
        "hours": "매장 확인",
        "closedDays": "정보 없음",
        "story": "네이버 지도 '포르코 멋집' 폴더에 저장한 맛집입니다.",
        "tags": [
          "포르코 멋집",
          "네이버별표"
        ],
        "bestSeason": "사계절",
        "tvCount": 1,
        "tvShows": [],
        "isCustom": true,
        "createdAt": "2026-12-12T04:41:05.866Z",
        "addedBy": "포르코",
        "addedAt": "2026-12-12T04:41:05.866Z"
      }
    },
    {
      "placeId": "1738635586",
      "name": "델피노 더엠브로시아",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "강원 고성군 토성면 미시령옛길 1153",
      "roadAddress": "강원 고성군 토성면 미시령옛길 1153",
      "category": "카페,디저트",
      "lat": 38.2092721,
      "lng": 128.4968821,
      "placeUrl": "https://map.naver.com/p/entry/place/1738635586",
      "restaurantId": "naver-hrm752",
      "isNew": true,
      "restaurant": {
        "id": "naver-hrm752",
        "name": "델피노 더엠브로시아",
        "region": "gangwon",
        "city": "고성군",
        "category": "베이커리·디저트",
        "signatureMenu": "대표 메뉴",
        "priceRange": "매장 확인",
        "priceTier": 2,
        "rating": 4.5,
        "coordinates": {
          "lat": 38.2092721,
          "lng": 128.4968821
        },
        "address": "강원 고성군 토성면 미시령옛길 1153",
        "hours": "매장 확인",
        "closedDays": "정보 없음",
        "story": "네이버 지도 '포르코 멋집' 폴더에 저장한 맛집입니다.",
        "tags": [
          "포르코 멋집",
          "네이버별표"
        ],
        "bestSeason": "사계절",
        "tvCount": 1,
        "tvShows": [],
        "isCustom": true,
        "createdAt": "2026-12-12T04:41:05.866Z",
        "addedBy": "포르코",
        "addedAt": "2026-12-12T04:41:05.866Z"
      }
    },
    {
      "placeId": "2077746639",
      "name": "요란한부엌",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "서울 동작구 상도로 152",
      "roadAddress": "서울 동작구 상도로 152",
      "category": "한식",
      "lat": 37.5029561,
      "lng": 126.9362533,
      "placeUrl": "https://map.naver.com/p/entry/place/2077746639",
      "restaurantId": "naver-14qnuld",
      "isNew": true,
      "restaurant": {
        "id": "naver-14qnuld",
        "name": "요란한부엌",
        "region": "seoul",
        "city": "동작구",
        "category": "한식·향토",
        "signatureMenu": "대표 메뉴",
        "priceRange": "매장 확인",
        "priceTier": 2,
        "rating": 4.5,
        "coordinates": {
          "lat": 37.5029561,
          "lng": 126.9362533
        },
        "address": "서울 동작구 상도로 152",
        "hours": "매장 확인",
        "closedDays": "정보 없음",
        "story": "네이버 지도 '포르코 멋집' 폴더에 저장한 맛집입니다.",
        "tags": [
          "포르코 멋집",
          "네이버별표"
        ],
        "bestSeason": "사계절",
        "tvCount": 1,
        "tvShows": [],
        "isCustom": true,
        "createdAt": "2026-12-12T04:41:05.866Z",
        "addedBy": "포르코",
        "addedAt": "2026-12-12T04:41:05.866Z"
      }
    },
    {
      "placeId": "19873602",
      "name": "고구려짬뽕집",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "경기 시흥시 수인로 3472-22",
      "roadAddress": "경기 시흥시 수인로 3472-22",
      "category": "중식당",
      "lat": 37.4440008,
      "lng": 126.774768,
      "placeUrl": "https://map.naver.com/p/entry/place/19873602",
      "restaurantId": "naver-3cavrg",
      "isNew": true,
      "restaurant": {
        "id": "naver-3cavrg",
        "name": "고구려짬뽕집",
        "region": "gyeonggi",
        "city": "시흥시",
        "category": "면·국수",
        "signatureMenu": "대표 메뉴",
        "priceRange": "매장 확인",
        "priceTier": 2,
        "rating": 4.5,
        "coordinates": {
          "lat": 37.4440008,
          "lng": 126.774768
        },
        "address": "경기 시흥시 수인로 3472-22",
        "hours": "매장 확인",
        "closedDays": "정보 없음",
        "story": "네이버 지도 '포르코 멋집' 폴더에 저장한 맛집입니다.",
        "tags": [
          "포르코 멋집",
          "네이버별표"
        ],
        "bestSeason": "사계절",
        "tvCount": 1,
        "tvShows": [],
        "isCustom": true,
        "createdAt": "2026-12-12T04:41:05.866Z",
        "addedBy": "포르코",
        "addedAt": "2026-12-12T04:41:05.866Z"
      }
    },
    {
      "placeId": "1722353483",
      "name": "청리움",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "경기 가평군 한서로 534",
      "roadAddress": "경기 가평군 한서로 534",
      "category": "복합문화공간",
      "lat": 37.662176,
      "lng": 127.5426802,
      "placeUrl": "https://map.naver.com/p/entry/place/1722353483",
      "restaurantId": "naver-15jrjz8",
      "isNew": true,
      "restaurant": {
        "id": "naver-15jrjz8",
        "name": "청리움",
        "region": "gyeonggi",
        "city": "가평군",
        "category": "베이커리·디저트",
        "signatureMenu": "대표 메뉴",
        "priceRange": "매장 확인",
        "priceTier": 2,
        "rating": 4.5,
        "coordinates": {
          "lat": 37.662176,
          "lng": 127.5426802
        },
        "address": "경기 가평군 한서로 534",
        "hours": "매장 확인",
        "closedDays": "정보 없음",
        "story": "네이버 지도 '포르코 멋집' 폴더에 저장한 맛집입니다.",
        "tags": [
          "포르코 멋집",
          "네이버별표"
        ],
        "bestSeason": "사계절",
        "tvCount": 1,
        "tvShows": [],
        "isCustom": true,
        "createdAt": "2026-12-12T04:41:05.866Z",
        "addedBy": "포르코",
        "addedAt": "2026-12-12T04:41:05.866Z"
      }
    },
    {
      "placeId": "1300792522",
      "name": "독천식당",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "전남 목포시 호남로64번길 3-1",
      "roadAddress": "전남 목포시 호남로64번길 3-1",
      "category": "낙지요리",
      "lat": 34.7939671,
      "lng": 126.3855965,
      "placeUrl": "https://map.naver.com/p/entry/place/1300792522",
      "restaurantId": "jeonnam-mokpo-dokcheon",
      "isNew": false,
      "movedMeters": 331,
      "atlasBefore": {
        "lat": 34.7916,
        "lng": 126.3834,
        "address": "전라남도 목포시 호남로64번길 3-1"
      }
    },
    {
      "placeId": "1646889228",
      "name": "남도술상 마포용강점",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "서울 마포구 토정로 280",
      "roadAddress": "서울 마포구 토정로 280",
      "category": "요리주점",
      "lat": 37.5417963,
      "lng": 126.9406237,
      "placeUrl": "https://map.naver.com/p/entry/place/1646889228",
      "restaurantId": "naver-1c5gtvq",
      "isNew": true,
      "restaurant": {
        "id": "naver-1c5gtvq",
        "name": "남도술상 마포용강점",
        "region": "seoul",
        "city": "마포구",
        "category": "한식·향토",
        "signatureMenu": "대표 메뉴",
        "priceRange": "매장 확인",
        "priceTier": 2,
        "rating": 4.5,
        "coordinates": {
          "lat": 37.5417963,
          "lng": 126.9406237
        },
        "address": "서울 마포구 토정로 280",
        "hours": "매장 확인",
        "closedDays": "정보 없음",
        "story": "네이버 지도 '포르코 멋집' 폴더에 저장한 맛집입니다.",
        "tags": [
          "포르코 멋집",
          "네이버별표"
        ],
        "bestSeason": "사계절",
        "tvCount": 1,
        "tvShows": [],
        "isCustom": true,
        "createdAt": "2026-12-12T04:41:05.866Z",
        "addedBy": "포르코",
        "addedAt": "2026-12-12T04:41:05.866Z"
      }
    },
    {
      "placeId": "31616625",
      "name": "수암풍천장어",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "경기 시흥시 동서로 865-21",
      "roadAddress": "경기 시흥시 동서로 865-21",
      "category": "장어,먹장어요리",
      "lat": 37.3821756,
      "lng": 126.8423246,
      "placeUrl": "https://map.naver.com/p/entry/place/31616625",
      "restaurantId": "naver-dk5iqk",
      "isNew": true,
      "restaurant": {
        "id": "naver-dk5iqk",
        "name": "수암풍천장어",
        "region": "gyeonggi",
        "city": "시흥시",
        "category": "해산물",
        "signatureMenu": "대표 메뉴",
        "priceRange": "매장 확인",
        "priceTier": 2,
        "rating": 4.5,
        "coordinates": {
          "lat": 37.3821756,
          "lng": 126.8423246
        },
        "address": "경기 시흥시 동서로 865-21",
        "hours": "매장 확인",
        "closedDays": "정보 없음",
        "story": "네이버 지도 '포르코 멋집' 폴더에 저장한 맛집입니다.",
        "tags": [
          "포르코 멋집",
          "네이버별표"
        ],
        "bestSeason": "사계절",
        "tvCount": 1,
        "tvShows": [],
        "isCustom": true,
        "createdAt": "2026-12-12T04:41:05.866Z",
        "addedBy": "포르코",
        "addedAt": "2026-12-12T04:41:05.866Z"
      }
    },
    {
      "placeId": "12034535",
      "name": "만수정",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "경기 용인시 기흥구 신정로 135",
      "roadAddress": "경기 용인시 기흥구 신정로 135",
      "category": "장어,먹장어요리",
      "lat": 37.2835864,
      "lng": 127.1026882,
      "placeUrl": "https://map.naver.com/p/entry/place/12034535",
      "restaurantId": "naver-12t7gxz",
      "isNew": true,
      "restaurant": {
        "id": "naver-12t7gxz",
        "name": "만수정",
        "region": "gyeonggi",
        "city": "용인시",
        "category": "해산물",
        "signatureMenu": "대표 메뉴",
        "priceRange": "매장 확인",
        "priceTier": 2,
        "rating": 4.5,
        "coordinates": {
          "lat": 37.2835864,
          "lng": 127.1026882
        },
        "address": "경기 용인시 기흥구 신정로 135",
        "hours": "매장 확인",
        "closedDays": "정보 없음",
        "story": "네이버 지도 '포르코 멋집' 폴더에 저장한 맛집입니다.",
        "tags": [
          "포르코 멋집",
          "네이버별표"
        ],
        "bestSeason": "사계절",
        "tvCount": 1,
        "tvShows": [],
        "isCustom": true,
        "createdAt": "2026-12-12T04:41:05.866Z",
        "addedBy": "포르코",
        "addedAt": "2026-12-12T04:41:05.866Z"
      }
    },
    {
      "placeId": "13420313",
      "name": "행화촌",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "경기 수원시 팔달구 권광로180번길 42-7",
      "roadAddress": "경기 수원시 팔달구 권광로180번길 42-7",
      "category": "중식당",
      "lat": 37.262562,
      "lng": 127.0353442,
      "placeUrl": "https://map.naver.com/p/entry/place/13420313",
      "restaurantId": "naver-1jd5uo5",
      "isNew": true,
      "restaurant": {
        "id": "naver-1jd5uo5",
        "name": "행화촌",
        "region": "gyeonggi",
        "city": "수원시",
        "category": "중식·분식",
        "signatureMenu": "대표 메뉴",
        "priceRange": "매장 확인",
        "priceTier": 2,
        "rating": 4.5,
        "coordinates": {
          "lat": 37.262562,
          "lng": 127.0353442
        },
        "address": "경기 수원시 팔달구 권광로180번길 42-7",
        "hours": "매장 확인",
        "closedDays": "정보 없음",
        "story": "네이버 지도 '포르코 멋집' 폴더에 저장한 맛집입니다.",
        "tags": [
          "포르코 멋집",
          "네이버별표"
        ],
        "bestSeason": "사계절",
        "tvCount": 1,
        "tvShows": [],
        "isCustom": true,
        "createdAt": "2026-12-12T04:41:05.866Z",
        "addedBy": "포르코",
        "addedAt": "2026-12-12T04:41:05.866Z"
      }
    },
    {
      "placeId": "1194803557",
      "name": "조조칼국수 광교점",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "경기 수원시 영통구 광교호수공원로 277",
      "roadAddress": "경기 수원시 영통구 광교호수공원로 277",
      "category": "칼국수,만두",
      "lat": 37.280645,
      "lng": 127.0590119,
      "placeUrl": "https://map.naver.com/p/entry/place/1194803557",
      "restaurantId": "naver-s4eeev",
      "isNew": true,
      "restaurant": {
        "id": "naver-s4eeev",
        "name": "조조칼국수 광교점",
        "region": "gyeonggi",
        "city": "수원시",
        "category": "면·국수",
        "signatureMenu": "대표 메뉴",
        "priceRange": "매장 확인",
        "priceTier": 2,
        "rating": 4.5,
        "coordinates": {
          "lat": 37.280645,
          "lng": 127.0590119
        },
        "address": "경기 수원시 영통구 광교호수공원로 277",
        "hours": "매장 확인",
        "closedDays": "정보 없음",
        "story": "네이버 지도 '포르코 멋집' 폴더에 저장한 맛집입니다.",
        "tags": [
          "포르코 멋집",
          "네이버별표"
        ],
        "bestSeason": "사계절",
        "tvCount": 1,
        "tvShows": [],
        "isCustom": true,
        "createdAt": "2026-12-12T04:41:05.866Z",
        "addedBy": "포르코",
        "addedAt": "2026-12-12T04:41:05.866Z"
      }
    },
    {
      "placeId": "12867061",
      "name": "군포해물탕",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "경기 수원시 영통구 동수원로513번길 11",
      "roadAddress": "경기 수원시 영통구 동수원로513번길 11",
      "category": "매운탕,해물탕",
      "lat": 37.2734611,
      "lng": 127.0463294,
      "placeUrl": "https://map.naver.com/p/entry/place/12867061",
      "restaurantId": "naver-16n9n77",
      "isNew": true,
      "restaurant": {
        "id": "naver-16n9n77",
        "name": "군포해물탕",
        "region": "gyeonggi",
        "city": "수원시",
        "category": "해산물",
        "signatureMenu": "대표 메뉴",
        "priceRange": "매장 확인",
        "priceTier": 2,
        "rating": 4.5,
        "coordinates": {
          "lat": 37.2734611,
          "lng": 127.0463294
        },
        "address": "경기 수원시 영통구 동수원로513번길 11",
        "hours": "매장 확인",
        "closedDays": "정보 없음",
        "story": "네이버 지도 '포르코 멋집' 폴더에 저장한 맛집입니다.",
        "tags": [
          "포르코 멋집",
          "네이버별표"
        ],
        "bestSeason": "사계절",
        "tvCount": 1,
        "tvShows": [],
        "isCustom": true,
        "createdAt": "2026-12-12T04:41:05.866Z",
        "addedBy": "포르코",
        "addedAt": "2026-12-12T04:41:05.866Z"
      }
    },
    {
      "placeId": "1026301238",
      "name": "노을조개 거북섬",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "경기 시흥시 거북섬1로 4",
      "roadAddress": "경기 시흥시 거북섬1로 4",
      "category": "조개요리",
      "lat": 37.3268186,
      "lng": 126.6742507,
      "placeUrl": "https://map.naver.com/p/entry/place/1026301238",
      "restaurantId": "gg-b2-54",
      "isNew": false,
      "movedMeters": 596,
      "atlasBefore": {
        "lat": 37.3248,
        "lng": 126.6805,
        "address": "경기도 시흥시 거북섬1로 4 1층 110호"
      }
    },
    {
      "placeId": "17888355",
      "name": "은희네손칼국수",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "경기 시흥시 복지로91번길 19-1",
      "roadAddress": "경기 시흥시 복지로91번길 19-1",
      "category": "칼국수,만두",
      "lat": 37.4480979,
      "lng": 126.7892619,
      "placeUrl": "https://map.naver.com/p/entry/place/17888355",
      "restaurantId": "gg-b2-52",
      "isNew": false,
      "movedMeters": 245,
      "atlasBefore": {
        "lat": 37.4472,
        "lng": 126.7918,
        "address": "경기도 시흥시 복지로91번길 19-1"
      }
    },
    {
      "placeId": "38724649",
      "name": "곤봉식객",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "경기 시흥시 대은로 13",
      "roadAddress": "경기 시흥시 대은로 13",
      "category": "찌개,전골",
      "lat": 37.4400788,
      "lng": 126.7927502,
      "placeUrl": "https://map.naver.com/p/entry/place/38724649",
      "restaurantId": "gg-b2-53",
      "isNew": false,
      "movedMeters": 506,
      "atlasBefore": {
        "lat": 37.4419,
        "lng": 126.7875,
        "address": "경기도 시흥시 대은로 13 1층"
      }
    },
    {
      "placeId": "19187513",
      "name": "향촌 매운탕",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "경기 파주시 장승배기로366번길 26",
      "roadAddress": "경기 파주시 장승배기로366번길 26",
      "category": "매운탕,해물탕",
      "lat": 37.8970946,
      "lng": 126.8198179,
      "placeUrl": "https://map.naver.com/p/entry/place/19187513",
      "restaurantId": "naver-1lutr",
      "isNew": true,
      "restaurant": {
        "id": "naver-1lutr",
        "name": "향촌 매운탕",
        "region": "gyeonggi",
        "city": "파주시",
        "category": "해산물",
        "signatureMenu": "대표 메뉴",
        "priceRange": "매장 확인",
        "priceTier": 2,
        "rating": 4.5,
        "coordinates": {
          "lat": 37.8970946,
          "lng": 126.8198179
        },
        "address": "경기 파주시 장승배기로366번길 26",
        "hours": "매장 확인",
        "closedDays": "정보 없음",
        "story": "네이버 지도 '포르코 멋집' 폴더에 저장한 맛집입니다.",
        "tags": [
          "포르코 멋집",
          "네이버별표"
        ],
        "bestSeason": "사계절",
        "tvCount": 1,
        "tvShows": [],
        "isCustom": true,
        "createdAt": "2026-12-12T04:41:05.866Z",
        "addedBy": "포르코",
        "addedAt": "2026-12-12T04:41:05.866Z"
      }
    },
    {
      "placeId": "11692414",
      "name": "고향집",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "강원 인제군 조침령로 115",
      "roadAddress": "강원 인제군 조침령로 115",
      "category": "두부요리",
      "lat": 37.9456814,
      "lng": 128.3290237,
      "placeUrl": "https://map.naver.com/p/entry/place/11692414",
      "restaurantId": "gw-b3-38",
      "isNew": false,
      "movedMeters": 1571,
      "atlasBefore": {
        "lat": 37.9585,
        "lng": 128.3215,
        "address": "강원특별자치도 인제군 기린면 조침령로 115"
      }
    },
    {
      "placeId": "11681808",
      "name": "용바위식당",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "강원 인제군 진부령로 107",
      "roadAddress": "강원 인제군 진부령로 107",
      "category": "해물,생선요리",
      "lat": 38.2239187,
      "lng": 128.3675817,
      "placeUrl": "https://map.naver.com/p/entry/place/11681808",
      "restaurantId": "gw-b3-37",
      "isNew": false,
      "movedMeters": 1688,
      "atlasBefore": {
        "lat": 38.2215,
        "lng": 128.3485,
        "address": "강원특별자치도 인제군 북면 진부령로 107"
      }
    },
    {
      "placeId": "1114403653",
      "name": "우대옥 사당본점",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "서울 서초구 방배천로4길 15-17",
      "roadAddress": "서울 서초구 방배천로4길 15-17",
      "category": "육류,고기요리",
      "lat": 37.4787973,
      "lng": 126.9833236,
      "placeUrl": "https://map.naver.com/p/entry/place/1114403653",
      "restaurantId": "naver-8qkb0g",
      "isNew": true,
      "restaurant": {
        "id": "naver-8qkb0g",
        "name": "우대옥 사당본점",
        "region": "seoul",
        "city": "서초구",
        "category": "구이·고기",
        "signatureMenu": "대표 메뉴",
        "priceRange": "매장 확인",
        "priceTier": 2,
        "rating": 4.5,
        "coordinates": {
          "lat": 37.4787973,
          "lng": 126.9833236
        },
        "address": "서울 서초구 방배천로4길 15-17",
        "hours": "매장 확인",
        "closedDays": "정보 없음",
        "story": "네이버 지도 '포르코 멋집' 폴더에 저장한 맛집입니다.",
        "tags": [
          "포르코 멋집",
          "네이버별표"
        ],
        "bestSeason": "사계절",
        "tvCount": 1,
        "tvShows": [],
        "isCustom": true,
        "createdAt": "2026-12-12T04:41:05.867Z",
        "addedBy": "포르코",
        "addedAt": "2026-12-12T04:41:05.867Z"
      }
    },
    {
      "placeId": "1306528547",
      "name": "모심정",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "경북 문경시 봉생1길 13",
      "roadAddress": "경북 문경시 봉생1길 13",
      "category": "한식",
      "lat": 36.6618998,
      "lng": 128.1190972,
      "placeUrl": "https://map.naver.com/p/entry/place/1306528547",
      "restaurantId": "naver-l0usjp",
      "isNew": true,
      "restaurant": {
        "id": "naver-l0usjp",
        "name": "모심정",
        "region": "gyeongbuk",
        "city": "문경시",
        "category": "한식·향토",
        "signatureMenu": "대표 메뉴",
        "priceRange": "매장 확인",
        "priceTier": 2,
        "rating": 4.5,
        "coordinates": {
          "lat": 36.6618998,
          "lng": 128.1190972
        },
        "address": "경북 문경시 봉생1길 13",
        "hours": "매장 확인",
        "closedDays": "정보 없음",
        "story": "네이버 지도 '포르코 멋집' 폴더에 저장한 맛집입니다.",
        "tags": [
          "포르코 멋집",
          "네이버별표"
        ],
        "bestSeason": "사계절",
        "tvCount": 1,
        "tvShows": [],
        "isCustom": true,
        "createdAt": "2026-12-12T04:41:05.867Z",
        "addedBy": "포르코",
        "addedAt": "2026-12-12T04:41:05.867Z"
      }
    },
    {
      "placeId": "1045912984",
      "name": "계림주막",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "경북 경주시 포석로1050번길 23-9",
      "roadAddress": "경북 경주시 포석로1050번길 23-9",
      "category": "요리주점",
      "lat": 35.8349397,
      "lng": 129.2119559,
      "placeUrl": "https://map.naver.com/p/entry/place/1045912984",
      "restaurantId": "naver-3h94r",
      "isNew": true,
      "restaurant": {
        "id": "naver-3h94r",
        "name": "계림주막",
        "region": "gyeongbuk",
        "city": "경주시",
        "category": "한식·향토",
        "signatureMenu": "대표 메뉴",
        "priceRange": "매장 확인",
        "priceTier": 2,
        "rating": 4.5,
        "coordinates": {
          "lat": 35.8349397,
          "lng": 129.2119559
        },
        "address": "경북 경주시 포석로1050번길 23-9",
        "hours": "매장 확인",
        "closedDays": "정보 없음",
        "story": "네이버 지도 '포르코 멋집' 폴더에 저장한 맛집입니다.",
        "tags": [
          "포르코 멋집",
          "네이버별표"
        ],
        "bestSeason": "사계절",
        "tvCount": 1,
        "tvShows": [],
        "isCustom": true,
        "createdAt": "2026-12-12T04:41:05.867Z",
        "addedBy": "포르코",
        "addedAt": "2026-12-12T04:41:05.867Z"
      }
    },
    {
      "placeId": "19797012",
      "name": "지장산막국수 본점",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "경기 포천시 창동로 895",
      "roadAddress": "경기 포천시 창동로 895",
      "category": "막국수",
      "lat": 38.0893691,
      "lng": 127.2069703,
      "placeUrl": "https://map.naver.com/p/entry/place/19797012",
      "restaurantId": "naver-2wfa2s",
      "isNew": true,
      "restaurant": {
        "id": "naver-2wfa2s",
        "name": "지장산막국수 본점",
        "region": "gyeonggi",
        "city": "포천시",
        "category": "면·국수",
        "signatureMenu": "대표 메뉴",
        "priceRange": "매장 확인",
        "priceTier": 2,
        "rating": 4.5,
        "coordinates": {
          "lat": 38.0893691,
          "lng": 127.2069703
        },
        "address": "경기 포천시 창동로 895",
        "hours": "매장 확인",
        "closedDays": "정보 없음",
        "story": "네이버 지도 '포르코 멋집' 폴더에 저장한 맛집입니다.",
        "tags": [
          "포르코 멋집",
          "네이버별표"
        ],
        "bestSeason": "사계절",
        "tvCount": 1,
        "tvShows": [],
        "isCustom": true,
        "createdAt": "2026-12-12T04:41:05.867Z",
        "addedBy": "포르코",
        "addedAt": "2026-12-12T04:41:05.867Z"
      }
    },
    {
      "placeId": "13575356",
      "name": "미미향",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "경기 포천시 화동로 2063",
      "roadAddress": "경기 포천시 화동로 2063",
      "category": "중식당",
      "lat": 38.031791,
      "lng": 127.3663156,
      "placeUrl": "https://map.naver.com/p/entry/place/13575356",
      "restaurantId": "naver-1jx1n2b",
      "isNew": true,
      "restaurant": {
        "id": "naver-1jx1n2b",
        "name": "미미향",
        "region": "gyeonggi",
        "city": "포천시",
        "category": "중식·분식",
        "signatureMenu": "대표 메뉴",
        "priceRange": "매장 확인",
        "priceTier": 2,
        "rating": 4.5,
        "coordinates": {
          "lat": 38.031791,
          "lng": 127.3663156
        },
        "address": "경기 포천시 화동로 2063",
        "hours": "매장 확인",
        "closedDays": "정보 없음",
        "story": "네이버 지도 '포르코 멋집' 폴더에 저장한 맛집입니다.",
        "tags": [
          "포르코 멋집",
          "네이버별표"
        ],
        "bestSeason": "사계절",
        "tvCount": 1,
        "tvShows": [],
        "isCustom": true,
        "createdAt": "2026-12-12T04:41:05.867Z",
        "addedBy": "포르코",
        "addedAt": "2026-12-12T04:41:05.867Z"
      }
    },
    {
      "placeId": "11688534",
      "name": "참나무쟁이",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "경기 포천시 금강로 2458",
      "roadAddress": "경기 포천시 금강로 2458",
      "category": "한정식",
      "lat": 37.7948599,
      "lng": 127.2335811,
      "placeUrl": "https://map.naver.com/p/entry/place/11688534",
      "restaurantId": "naver-r1wg00",
      "isNew": true,
      "restaurant": {
        "id": "naver-r1wg00",
        "name": "참나무쟁이",
        "region": "gyeonggi",
        "city": "포천시",
        "category": "한식·향토",
        "signatureMenu": "대표 메뉴",
        "priceRange": "매장 확인",
        "priceTier": 2,
        "rating": 4.5,
        "coordinates": {
          "lat": 37.7948599,
          "lng": 127.2335811
        },
        "address": "경기 포천시 금강로 2458",
        "hours": "매장 확인",
        "closedDays": "정보 없음",
        "story": "네이버 지도 '포르코 멋집' 폴더에 저장한 맛집입니다.",
        "tags": [
          "포르코 멋집",
          "네이버별표"
        ],
        "bestSeason": "사계절",
        "tvCount": 1,
        "tvShows": [],
        "isCustom": true,
        "createdAt": "2026-12-12T04:41:05.867Z",
        "addedBy": "포르코",
        "addedAt": "2026-12-12T04:41:05.867Z"
      }
    },
    {
      "placeId": "1738108340",
      "name": "고모리 민들레울",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "경기 포천시 죽엽산로 604-31",
      "roadAddress": "경기 포천시 죽엽산로 604-31",
      "category": "한식",
      "lat": 37.7811936,
      "lng": 127.1621335,
      "placeUrl": "https://map.naver.com/p/entry/place/1738108340",
      "restaurantId": "naver-fcskrl",
      "isNew": true,
      "restaurant": {
        "id": "naver-fcskrl",
        "name": "고모리 민들레울",
        "region": "gyeonggi",
        "city": "포천시",
        "category": "한식·향토",
        "signatureMenu": "대표 메뉴",
        "priceRange": "매장 확인",
        "priceTier": 2,
        "rating": 4.5,
        "coordinates": {
          "lat": 37.7811936,
          "lng": 127.1621335
        },
        "address": "경기 포천시 죽엽산로 604-31",
        "hours": "매장 확인",
        "closedDays": "정보 없음",
        "story": "네이버 지도 '포르코 멋집' 폴더에 저장한 맛집입니다.",
        "tags": [
          "포르코 멋집",
          "네이버별표"
        ],
        "bestSeason": "사계절",
        "tvCount": 1,
        "tvShows": [],
        "isCustom": true,
        "createdAt": "2026-12-12T04:41:05.867Z",
        "addedBy": "포르코",
        "addedAt": "2026-12-12T04:41:05.867Z"
      }
    },
    {
      "placeId": "12910109",
      "name": "무등산 식당",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "경기 수원시 팔달구 권광로180번길 42-6",
      "roadAddress": "경기 수원시 팔달구 권광로180번길 42-6",
      "category": "한식",
      "lat": 37.2626073,
      "lng": 127.0346245,
      "placeUrl": "https://map.naver.com/p/entry/place/12910109",
      "restaurantId": "naver-171fubn",
      "isNew": true,
      "restaurant": {
        "id": "naver-171fubn",
        "name": "무등산 식당",
        "region": "gyeonggi",
        "city": "수원시",
        "category": "한식·향토",
        "signatureMenu": "대표 메뉴",
        "priceRange": "매장 확인",
        "priceTier": 2,
        "rating": 4.5,
        "coordinates": {
          "lat": 37.2626073,
          "lng": 127.0346245
        },
        "address": "경기 수원시 팔달구 권광로180번길 42-6",
        "hours": "매장 확인",
        "closedDays": "정보 없음",
        "story": "네이버 지도 '포르코 멋집' 폴더에 저장한 맛집입니다.",
        "tags": [
          "포르코 멋집",
          "네이버별표"
        ],
        "bestSeason": "사계절",
        "tvCount": 1,
        "tvShows": [],
        "isCustom": true,
        "createdAt": "2026-12-12T04:41:05.867Z",
        "addedBy": "포르코",
        "addedAt": "2026-12-12T04:41:05.867Z"
      }
    },
    {
      "placeId": "19320424",
      "name": "송아네집",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "경기 여주시 가여로 276",
      "roadAddress": "경기 여주시 가여로 276",
      "category": "한식",
      "lat": 37.223762,
      "lng": 127.605854,
      "placeUrl": "https://map.naver.com/p/entry/place/19320424",
      "restaurantId": "naver-w9ufh",
      "isNew": true,
      "restaurant": {
        "id": "naver-w9ufh",
        "name": "송아네집",
        "region": "gyeonggi",
        "city": "여주시",
        "category": "한식·향토",
        "signatureMenu": "대표 메뉴",
        "priceRange": "매장 확인",
        "priceTier": 2,
        "rating": 4.5,
        "coordinates": {
          "lat": 37.223762,
          "lng": 127.605854
        },
        "address": "경기 여주시 가여로 276",
        "hours": "매장 확인",
        "closedDays": "정보 없음",
        "story": "네이버 지도 '포르코 멋집' 폴더에 저장한 맛집입니다.",
        "tags": [
          "포르코 멋집",
          "네이버별표"
        ],
        "bestSeason": "사계절",
        "tvCount": 1,
        "tvShows": [],
        "isCustom": true,
        "createdAt": "2026-12-12T04:41:05.867Z",
        "addedBy": "포르코",
        "addedAt": "2026-12-12T04:41:05.867Z"
      }
    },
    {
      "placeId": "11680462",
      "name": "시골집",
      "folder": "포르코 멋집",
      "folderNames": [
        "포르코 멋집"
      ],
      "address": "경기 광주시 남한산성면 남한산성로 398-13",
      "roadAddress": "경기 광주시 남한산성면 남한산성로 398-13",
      "category": "오리요리",
      "lat": 37.4597926,
      "lng": 127.2160397,
      "placeUrl": "https://map.naver.com/p/entry/place/11680462",
      "restaurantId": "naver-r1rbfm",
      "isNew": true,
      "restaurant": {
        "id": "naver-r1rbfm",
        "name": "시골집",
        "region": "gyeonggi",
        "city": "광주시",
        "category": "구이·고기",
        "signatureMenu": "대표 메뉴",
        "priceRange": "매장 확인",
        "priceTier": 2,
        "rating": 4.5,
        "coordinates": {
          "lat": 37.4597926,
          "lng": 127.2160397
        },
        "address": "경기 광주시 남한산성면 남한산성로 398-13",
        "hours": "매장 확인",
        "closedDays": "정보 없음",
        "story": "네이버 지도 '포르코 멋집' 폴더에 저장한 맛집입니다.",
        "tags": [
          "포르코 멋집",
          "네이버별표"
        ],
        "bestSeason": "사계절",
        "tvCount": 1,
        "tvShows": [],
        "isCustom": true,
        "createdAt": "2026-12-12T04:41:05.867Z",
        "addedBy": "포르코",
        "addedAt": "2026-12-12T04:41:05.867Z"
      }
    }
  ]
};
