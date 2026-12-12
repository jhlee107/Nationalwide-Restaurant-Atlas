import { CulinaryTrail } from '../types';

// Curated multi-stop food routes. Kept apart from the restaurant dataset so it
// stays in the small initial bundle (ids are resolved against loaded data).
export const CULINARY_TRAILS: CulinaryTrail[] = [
  {
    id: 'trail-honam-classic',
    title: '호남 노포 & 빵지순례 종주',
    subtitle: '군산 · 전주 · 담양 · 광주 · 목포',
    duration: '2박 3일',
    macroZone: '호남',
    description:
      '한국 최고령 빵집 이성당과 짬뽕 명가에서 시작해 전주 비빔밥·콩나물국밥, 담양 떡갈비, 광주 오리탕을 거쳐 목포 바게트까지 호남 미식의 정점을 잇는 로드트립입니다.',
    color: '#C84B31',
    restaurantIds: [
      'jeonbuk-iseongdang',
      'jeonbuk-bokseongru',
      'jeonbuk-hangukjip',
      'jeonnam-damyang-deokin',
      'gwangju-yeongmi',
      'jeonnam-mokpo-clb',
    ],
  },
  {
    id: 'trail-east-coast',
    title: '동해안 미식 & 메밀 로드',
    subtitle: '춘천 · 속초 · 강릉 · 평창',
    duration: '1박 2일',
    macroZone: '강원',
    description:
      '춘천 철판 닭갈비로 출발해 속초 아바이순대, 강릉 원조 짬뽕순두부를 맛보고 돌아오는 길 평창 봉평의 순메밀 막국수로 마무리하는 강원도 사계절 미식 코스입니다.',
    color: '#2D5A4C',
    restaurantIds: [
      'gangwon-chuncheon-dak',
      'gangwon-sokcho-abai',
      'gangwon-donghwa',
      'gangwon-bongpyeong',
    ],
  },
  {
    id: 'trail-south-sea',
    title: '영남 바다 & 항구 미식 여정',
    subtitle: '포항 · 경주 · 울산 · 부산 · 통영 · 남해',
    duration: '2박 3일',
    macroZone: '영남',
    description:
      '포항 살얼음 물회와 경주 황남빵, 울산 언양불고기를 지나 부산 돼지국밥·해운대 갈비, 통영 충무김밥과 남해 멸치쌈밥까지 동남해안을 따라 내려가는 바다 미식 아틀라스입니다.',
    color: '#2B5B7A',
    restaurantIds: [
      'gyeongbuk-pohang-hwanyeo',
      'gyeongbuk-gyeongju-hwangnam',
      'ulsan-giwajip',
      'busan-haeundae-amso',
      'busan-ssangdungi',
      'gyeongnam-tongyeong-gimbap',
      'gyeongnam-namhae-anchovy',
    ],
  },
  {
    id: 'trail-jeju-complete',
    title: '제주 향토 미식 완주 코스',
    subtitle: '제주시 원도심 · 노형 · 구좌 해안',
    duration: '1박 2일',
    macroZone: '제주',
    description:
      '아침 우진해장국 고사리육개장으로 문을 열고, 점심 올래국수 고기국수, 오후 평대리 해안도로 명진전복 돌솥밥, 저녁 숙성도 흑돼지로 완성하는 완벽한 제주 미식 루트입니다.',
    color: '#9E6B24',
    restaurantIds: [
      'jeju-woojin',
      'jeju-ollae',
      'jeju-myeongjin',
      'jeju-sukseongdo',
    ],
  },
  {
    id: 'trail-central-bread-noodle',
    title: '중부권 면·국밥·빵 정복 투어',
    subtitle: '서울 · 수원 · 천안 · 공주 · 대전',
    duration: '1박 2일',
    macroZone: '충청',
    description:
      '서울 우래옥 평양냉면과 수원 왕갈비에서 남하해 천안 병천순대, 공주 5대 짬뽕을 거쳐 대전 성심당과 물총칼국수로 대미를 장식하는 경부·호남선 미식 종단입니다.',
    color: '#7A4966',
    restaurantIds: [
      'seoul-woolaeok',
      'gyeonggi-yeonpo',
      'chungnam-byeongcheon',
      'chungnam-donghaewon',
      'daejeon-sungsimdang',
      'daejeon-ossi',
    ],
  },
];
