import { REGIONS, findNearestRegion } from '../data/koreaMap';
import { FoodCategory, RegionCode } from '../types';

/**
 * 장소 검색 결과(네이버 지도 저장 목록, OSM 검색 결과, 붙여넣기 텍스트)를
 * 아틀라스의 지역·시군구·카테고리로 옮기는 공용 규칙.
 */

export const REGION_KEYWORDS: [RegionCode, string[]][] = [
  ['seoul', ['서울', '강남구', '서초구', '마포구', '종로구', '용산구', '성동구', '송파구', '영등포구', '광진구', '동대문구', '성북구', '강북구', '도봉구', '노원구', '은평구', '서대문구', '양천구', '강서구', '구로구', '금천구', '동작구', '관악구', '강동구', '중랑구']],
  ['busan', ['부산', '해운대', '서면', '광안', '남포동', '기장군', '사하구', '연제구', '수영구', '동래구', '금정구', '사상구', '영도구']],
  ['incheon', ['인천', '송도', '부평', '계양', '연수구', '남동구', '미추홀', '강화군', '옹진군']],
  ['daegu', ['대구', '수성구', '달서구', '달성군', '군위군']],
  ['daejeon', ['대전', '유성구', '대덕구']],
  ['gwangju', ['광주광역시', '광주 동구', '광주 서구', '광주 남구', '광주 북구', '광산구']],
  ['ulsan', ['울산', '울주군']],
  ['sejong', ['세종']],
  ['jeju', ['제주', '서귀포']],
  ['gyeonggi', ['경기', '수원', '성남', '분당', '판교', '용인', '고양', '일산', '화성', '부천', '남양주', '안산', '안양', '평택', '시흥', '파주', '의정부', '김포', '광명', '군포', '오산', '이천', '안성', '구리', '포천', '의왕', '하남', '여주', '양평', '동두천', '과천', '가평', '연천', '양주']],
  ['gangwon', ['강원', '춘천', '원주', '강릉', '동해', '태백', '속초', '삼척', '홍천', '횡성', '영월', '평창', '정선', '철원', '화천', '양구', '인제', '고성군', '양양']],
  ['chungbuk', ['충북', '충청북도', '청주', '충주', '제천', '보은', '옥천', '영동', '증평', '진천', '괴산', '음성', '단양']],
  ['chungnam', ['충남', '충청남도', '천안', '공주', '보령', '아산', '서산', '논산', '계룡', '당진', '금산', '부여', '서천', '청양', '홍성', '예산', '태안']],
  ['jeonbuk', ['전북', '전라북도', '전주', '군산', '익산', '정읍', '남원', '김제', '완주', '진안', '무주', '장수', '임실', '순창', '고창', '부안']],
  ['jeonnam', ['전남', '전라남도', '목포', '여수', '순천', '나주', '광양', '담양', '곡성', '구례', '고흥', '보성', '화순', '장흥', '강진', '해남', '영암', '무안', '함평', '영광', '장성', '완도', '진도', '신안']],
  ['gyeongbuk', ['경북', '경상북도', '포항', '경주', '김천', '안동', '구미', '영주', '영천', '상주', '문경', '경산', '의성', '청송', '영양', '영덕', '청도', '고령', '성주', '칠곡', '예천', '봉화', '울진', '울릉']],
  ['gyeongnam', ['경남', '경상남도', '창원', '마산', '진해', '진주', '통영', '사천', '김해', '밀양', '거제', '양산', '의령', '함안', '창녕', '남해', '하동', '산청', '함양', '거창', '합천']],
];

const METRO_SIDO = ['서울특별시', '부산광역시', '대구광역시', '인천광역시', '광주광역시', '대전광역시', '울산광역시', '세종특별자치시'];

export function matchRegionInText(text: string): RegionCode | null {
  for (const [code, keywords] of REGION_KEYWORDS) {
    if (keywords.some((kw) => text.includes(kw))) return code;
  }
  return null;
}

export function guessRegionFromText(text: string): RegionCode {
  return matchRegionInText(text) || 'seoul';
}

export function guessRegion(lat?: number, lng?: number, addressText = ''): RegionCode {
  // 주소가 있으면 주소의 시·도를 먼저 믿는다.
  // (경기 서부 도시는 좌표상 인천·서울 중심과 더 가까워 최근접 판정이 틀리기 쉽다)
  const byText = matchRegionInText(addressText);
  if (byText) return byText;
  if (typeof lat === 'number' && typeof lng === 'number' && Number.isFinite(lat) && Number.isFinite(lng)) {
    return findNearestRegion(lat, lng);
  }
  return 'seoul';
}

export function guessCityFromAddress(address: string, region: RegionCode): string {
  const match = address.match(/([가-힣]+(?:시|군|구))/);
  if (match && !METRO_SIDO.includes(match[1])) {
    return match[1];
  }
  const secondMatch = address.match(
    /(?:서울|부산|인천|대구|대전|광주|울산|경기|강원|충북|충남|전북|전남|경북|경남|제주)[^\s]*\s+([가-힣]+(?:시|군|구))/
  );
  if (secondMatch) return secondMatch[1];
  return REGIONS[region].shortName;
}

export function guessCategoryFromText(text: string): FoodCategory {
  if (/카페|베이커리|빵|디저트|케이크|도넛|커피|아이스크림|떡/.test(text)) return '베이커리·디저트';
  if (/횟집|회|해물|해산|초밥|스시|오마카세|장어|조개|대게|꽃게|생선|물회|아귀|복어|낙지/.test(text)) return '해산물';
  if (/면|국수|냉면|막국수|칼국수|라면|라멘|우동|파스타|짬뽕|짜장|소바|쌀국수/.test(text)) return '면·국수';
  if (/중식|중국집|분식|떡볶이|만두|김밥|순대|돈까스|돈가스|타코|버거|피자|양식|일식/.test(text)) return '중식·분식';
  if (/국밥|설렁탕|곰탕|순대국|해장국|감자탕|삼계탕|추어탕|갈비탕|찌개|전골|샤브/.test(text)) return '국밥·탕';
  if (/고기|갈비|삼겹|한우|소고기|돼지|곱창|막창|대창|양고기|불고기|숯불|구이|닭갈비|바비큐|오리|족발|보쌈/.test(text)) return '구이·고기';
  return '한식·향토';
}

const FOOD_CATEGORY_REGEX =
  /음식점|한식|중식|일식|양식|분식|고기|갈비|국밥|냉면|국수|횟집|초밥|스시|치킨|피자|버거|파스타|라멘|우동|돈까스|돈가스|만두|떡볶이|카페|베이커리|빵|디저트|주점|포차|이자카야|호프|막걸리|restaurant|cafe|fast_food|food_court|bar|pub|bakery|ice_cream/;
const NON_RESTAURANT_REGEX =
  /주차장|호텔|모텔|펜션|리조트|숙박|캠핑|글램핑|공원|해수욕장|박물관|미술관|전시관|도서관|약국|치과|한의원|마트|슈퍼|편의점|백화점|아울렛|쇼핑|미용실|헤어|네일|주유소|충전소|세차|정비|ATM|우체국|주민센터|구청|시청|학교|학원|유치원|부동산|공인중개|헬스|필라테스|골프|수영장|볼링|당구|노래방|PC방|영화관|극장|교회|성당|사찰|터미널|공항|항구|선착장/;

export function isNonRestaurantPlace(name: string, categoryText = ''): boolean {
  const combined = `${name} ${categoryText}`;
  if (FOOD_CATEGORY_REGEX.test(combined)) return false;
  return NON_RESTAURANT_REGEX.test(combined);
}

export function isFoodPlace(name: string, categoryText = ''): boolean {
  return !isNonRestaurantPlace(name, categoryText);
}

export function canonicalName(name: string): string {
  return name.replace(/\s+/g, '').replace(/본점$/, '').toLowerCase();
}

/** 두 좌표 사이 거리(m). 좌표가 없으면 Infinity. */
export function distanceMeters(
  a?: { lat?: number; lng?: number },
  b?: { lat?: number; lng?: number }
): number {
  const lat1 = a?.lat;
  const lng1 = a?.lng;
  const lat2 = b?.lat;
  const lng2 = b?.lng;
  if (
    typeof lat1 !== 'number' ||
    typeof lng1 !== 'number' ||
    typeof lat2 !== 'number' ||
    typeof lng2 !== 'number'
  ) {
    return Number.POSITIVE_INFINITY;
  }
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
}
