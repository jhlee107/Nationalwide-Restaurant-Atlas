import { Coordinates, RegionCode, RegionMeta } from '../types';

export const REGIONS: Record<RegionCode, RegionMeta> = {
  seoul: {
    code: 'seoul',
    name: '서울특별시',
    shortName: '서울',
    englishName: 'Seoul',
    macroZone: '수도권',
    specialty: '평양냉면 · 설렁탕 · 돼지구이 · 전통시장',
    center: { lat: 37.5665, lng: 126.978 },
    labelOffset: [0, -2],
  },
  incheon: {
    code: 'incheon',
    name: '인천광역시',
    shortName: '인천',
    englishName: 'Incheon',
    macroZone: '수도권',
    specialty: '유니짜장 · 신포닭강정 · 꽃게탕 · 삼치',
    center: { lat: 37.4563, lng: 126.7052 },
    labelOffset: [-18, 4],
  },
  gyeonggi: {
    code: 'gyeonggi',
    name: '경기도',
    shortName: '경기',
    englishName: 'Gyeonggi',
    macroZone: '수도권',
    specialty: '수원왕갈비 · 이천쌀밥 · 양평냉면 · 이동갈비',
    center: { lat: 37.275, lng: 127.35 },
    labelOffset: [16, 16],
  },
  gangwon: {
    code: 'gangwon',
    name: '강원특별자치도',
    shortName: '강원',
    englishName: 'Gangwon',
    macroZone: '강원',
    specialty: '초당순두부 · 춘천닭갈비 · 막국수 · 꼬막비빔밥',
    center: { lat: 37.76, lng: 128.34 },
    labelOffset: [0, 2],
  },
  chungbuk: {
    code: 'chungbuk',
    name: '충청북도',
    shortName: '충북',
    englishName: 'Chungbuk',
    macroZone: '충청',
    specialty: '단양마늘정식 · 청주삼겹살 · 충주막국수',
    center: { lat: 36.78, lng: 127.78 },
    labelOffset: [6, -6],
  },
  chungnam: {
    code: 'chungnam',
    name: '충청남도',
    shortName: '충남',
    englishName: 'Chungnam',
    macroZone: '충청',
    specialty: '병천순대 · 공주짬뽕 · 태안게국지 · 예산국수',
    center: { lat: 36.55, lng: 126.78 },
    labelOffset: [-12, 4],
  },
  sejong: {
    code: 'sejong',
    name: '세종특별자치시',
    shortName: '세종',
    englishName: 'Sejong',
    macroZone: '충청',
    specialty: '조치원 파닭 · 참숯갈비 · 순대국밥',
    center: { lat: 36.55, lng: 127.27 },
    labelOffset: [0, -2],
  },
  daejeon: {
    code: 'daejeon',
    name: '대전광역시',
    shortName: '대전',
    englishName: 'Daejeon',
    macroZone: '충청',
    specialty: '성심당 빵 · 물총칼국수 · 두부두루치기 · 소국밥',
    center: { lat: 36.34, lng: 127.39 },
    labelOffset: [0, 3],
  },
  jeonbuk: {
    code: 'jeonbuk',
    name: '전북특별자치도',
    shortName: '전북',
    englishName: 'Jeonbuk',
    macroZone: '호남',
    specialty: '전주비빔밥 · 콩나물국밥 · 군산짬뽕 · 이성당',
    center: { lat: 35.76, lng: 127.18 },
    labelOffset: [0, 0],
  },
  gwangju: {
    code: 'gwangju',
    name: '광주광역시',
    shortName: '광주',
    englishName: 'Gwangju',
    macroZone: '호남',
    specialty: '송정떡갈비 · 오리탕 · 육전 · 상추튀김',
    center: { lat: 35.16, lng: 126.85 },
    labelOffset: [0, 2],
  },
  jeonnam: {
    code: 'jeonnam',
    name: '전라남도',
    shortName: '전남',
    englishName: 'Jeonnam',
    macroZone: '호남',
    specialty: '여수게장 · 담양떡갈비 · 나주곰탕 · 목포낙지',
    center: { lat: 34.86, lng: 126.95 },
    labelOffset: [10, 14],
  },
  gyeongbuk: {
    code: 'gyeongbuk',
    name: '경상북도',
    shortName: '경북',
    englishName: 'Gyeongbuk',
    macroZone: '영남',
    specialty: '안동찜닭 · 포항물회 · 경주황남빵 · 영덕대게',
    center: { lat: 36.45, lng: 128.75 },
    labelOffset: [6, -12],
  },
  daegu: {
    code: 'daegu',
    name: '대구광역시',
    shortName: '대구',
    englishName: 'Daegu',
    macroZone: '영남',
    specialty: '따로국밥 · 중화비빔밥 · 납작만두 · 안지랑곱창',
    center: { lat: 35.87, lng: 128.59 },
    labelOffset: [0, 2],
  },
  ulsan: {
    code: 'ulsan',
    name: '울산광역시',
    shortName: '울산',
    englishName: 'Ulsan',
    macroZone: '영남',
    specialty: '언양불고기 · 방어진물회 · 고래고기',
    center: { lat: 35.54, lng: 129.26 },
    labelOffset: [6, 2],
  },
  busan: {
    code: 'busan',
    name: '부산광역시',
    shortName: '부산',
    englishName: 'Busan',
    macroZone: '영남',
    specialty: '돼지국밥 · 밀면 · 동래파전 · 해운대갈비 · 피자',
    center: { lat: 35.17, lng: 129.06 },
    labelOffset: [8, 5],
  },
  gyeongnam: {
    code: 'gyeongnam',
    name: '경상남도',
    shortName: '경남',
    englishName: 'Gyeongnam',
    macroZone: '영남',
    specialty: '진주냉면 · 통영충무김밥 · 남해멸치쌈밥 · 마산아구찜',
    center: { lat: 35.35, lng: 128.22 },
    labelOffset: [-4, 0],
  },
  jeju: {
    code: 'jeju',
    name: '제주특별자치도',
    shortName: '제주',
    englishName: 'Jeju',
    macroZone: '제주',
    specialty: '흑돼지 · 고기국수 · 고사리육개장 · 갈치조림',
    center: { lat: 33.38, lng: 126.55 },
    labelOffset: [0, 4],
  },
};

export const REGION_LIST: RegionMeta[] = Object.values(REGIONS);

const COS_LAT = 0.809; // cos(36°)

/** Nearest province centre for a coordinate — used when importing external lists. */
export function findNearestRegion(lat: number, lng: number): RegionCode {
  let nearest: RegionCode = 'seoul';
  let minDist = Infinity;
  for (const meta of REGION_LIST) {
    const dLat = meta.center.lat - lat;
    const dLng = (meta.center.lng - lng) * COS_LAT;
    const dist = dLat * dLat + dLng * dLng;
    if (dist < minDist) {
      minDist = dist;
      nearest = meta.code;
    }
  }
  return nearest;
}
