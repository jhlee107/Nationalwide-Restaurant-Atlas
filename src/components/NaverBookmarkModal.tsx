import React, { useMemo, useState } from 'react';
import { Check, Clipboard, MapPin, Plus, Sparkles, Tag, Trash2, Upload, X } from 'lucide-react';
import { REGION_LIST, REGIONS } from '../data/koreaMap';
import { FOOD_CATEGORIES } from '../data/restaurants';
import { FoodCategory, RegionCode, Restaurant, UserNote } from '../types';

export const PORCO_LABEL = '포르코';

interface NaverBookmarkModalProps {
  allRestaurants: Restaurant[];
  userNotes: Record<string, UserNote>;
  onClose: () => void;
  onImportPorcoSpots: (
    newSpots: Restaurant[],
    matchedIds: string[],
    memoById: Record<string, string>
  ) => void;
  onTogglePorcoLabel: (restaurant: Restaurant) => void;
  onSelectRestaurant: (restaurant: Restaurant) => void;
  onShowToast: (msg: string) => void;
}

type ModalTab = 'bulk' | 'single' | 'list';

const REGION_KEYWORDS: [RegionCode, string[]][] = [
  ['seoul', ['서울', '강남구', '서초구', '마포구', '종로구', '중구', '용산구', '성동구', '송파구', '영등포구', '광진구', '동대문구', '성북구', '강북구', '도봉구', '노원구', '은평구', '서대문구', '양천구', '강서구', '구로구', '금천구', '동작구', '관악구', '강동구', '중랑구']],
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

function guessRegionFromText(text: string): RegionCode {
  for (const [code, keywords] of REGION_KEYWORDS) {
    if (keywords.some((kw) => text.includes(kw))) return code;
  }
  return 'seoul';
}

function guessCityFromAddress(address: string, region: RegionCode): string {
  const match = address.match(/([가-힣]+(?:시|군|구))/);
  if (match && !['서울시', '부산시', '인천시', '대구시', '대전시', '광주시', '울산시'].includes(match[1])) {
    return match[1];
  }
  const secondMatch = address.match(/(?:서울|부산|인천|대구|대전|광주|울산|경기|강원|충북|충남|전북|전남|경북|경남|제주)[^\s]*\s+([가-힣]+(?:시|군|구))/);
  if (secondMatch) return secondMatch[1];
  return REGIONS[region].shortName;
}

function guessCategoryFromText(text: string): FoodCategory {
  if (/카페|베이커리|빵|디저트|케이크|도넛|커피|아이스크림|떡/.test(text)) return '베이커리·디저트';
  if (/횟집|회|해물|해산|초밥|스시|오마카세|장어|조개|대게|꽃게|생선|물회|아귀|복어|낙지/.test(text)) return '해산물';
  if (/면|국수|냉면|막국수|칼국수|라면|라멘|우동|파스타|짬뽕|짜장|소바|쌀국수/.test(text)) return '면·국수';
  if (/중식|중국집|분식|떡볶이|만두|김밥|순대|돈까스|돈가스|타코|버거|피자|양식|일식/.test(text)) return '중식·분식';
  if (/국밥|설렁탕|곰탕|순대국|해장국|감자탕|삼계탕|추어탕|갈비탕|찌개|전골|샤브/.test(text)) return '국밥·탕';
  if (/고기|갈비|삼겹|한우|소고기|돼지|곱창|막창|대창|양고기|불고기|숯불|구이|닭갈비|바비큐|오리|족발|보쌈/.test(text)) return '구이·고기';
  return '한식·향토';
}

const NON_RESTAURANT_REGEX =
  /주차장|호텔|모텔|펜션|리조트|게스트하우스|숙박|캠핑|글램핑|공원|해수욕장|관광|명소|박물관|미술관|전시관|도서관|병원|의원|약국|치과|한의원|마트|슈퍼|편의점|백화점|아울렛|쇼핑|미용실|헤어|네일|주유소|충전소|세차|정비|은행|ATM|우체국|주민센터|구청|시청|학교|학원|유치원|부동산|공인중개|헬스|필라테스|골프|수영장|볼링|당구|노래방|PC방|영화관|극장|교회|성당|사찰|절$|역$|터미널|공항|항구|선착장/;

export function isNonRestaurantPlace(name: string, categoryText = ''): boolean {
  const combined = `${name} ${categoryText}`;
  if (/식당|음식점|맛집|한식|중식|일식|양식|분식|고기|갈비|국밥|냉면|국수|횟집|초밥|스시|치킨|피자|버거|파스타|라멘|우동|돈까스|돈가스|만두|떡볶이|카페|베이커리|빵|디저트|주점|포차|이자카야|호프|막걸리/.test(combined)) {
    return false;
  }
  return NON_RESTAURANT_REGEX.test(combined);
}

function canonicalName(name: string): string {
  return name.replace(/\s+/g, '').replace(/본점$/, '').toLowerCase();
}

const CONSOLE_SNIPPET = `(() => {
  const items = [];
  document.querySelectorAll('li').forEach((li) => {
    const text = (li.innerText || '').trim();
    if (!text || text.length < 3 || text.length > 260) return;
    const lines = text.split('\\n').map(s => s.trim()).filter(Boolean);
    if (lines.length >= 2 && /서울|부산|인천|대구|대전|광주|울산|세종|경기|강원|충북|충남|전북|전남|경북|경남|제주|구 |시 |군 |동 |로 /.test(text)) {
      items.push({ name: lines[0], category: lines[1] || '', address: lines.find(l => /로 |길 |동 |시 |군 |구 /.test(l)) || lines[2] || '', memo: lines.slice(3).join(' ') });
    }
  });
  const uniq = Array.from(new Map(items.map(i => [i.name + i.address, i])).values());
  copy(JSON.stringify(uniq, null, 2));
  console.log('포르코 식당 ' + uniq.length + '곳 복사 완료! 아틀라스에 붙여넣기 하세요.');
})();`;

export const NaverBookmarkModal: React.FC<NaverBookmarkModalProps> = ({
  allRestaurants,
  userNotes,
  onClose,
  onImportPorcoSpots,
  onTogglePorcoLabel,
  onSelectRestaurant,
  onShowToast,
}) => {
  const [activeTab, setActiveTab] = useState<ModalTab>('bulk');
  const [bulkText, setBulkText] = useState('');
  const [copiedSnippet, setCopiedSnippet] = useState(false);

  // Single quick add form
  const [name, setName] = useState('');
  const [region, setRegion] = useState<RegionCode>('seoul');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [category, setCategory] = useState<FoodCategory>('한식·향토');
  const [signatureMenu, setSignatureMenu] = useState('');
  const [memo, setMemo] = useState('');
  const [latStr, setLatStr] = useState('');
  const [lngStr, setLngStr] = useState('');

  const porcoRestaurants = useMemo(
    () =>
      allRestaurants.filter(
        (r) =>
          r.personalLabels?.includes(PORCO_LABEL) ||
          userNotes[r.id]?.labels?.includes(PORCO_LABEL)
      ),
    [allRestaurants, userNotes]
  );

  // Index existing restaurants by canonical name for smart matching
  const existingByName = useMemo(() => {
    const map = new Map<string, Restaurant[]>();
    for (const r of allRestaurants) {
      const k = canonicalName(r.name);
      const list = map.get(k) || [];
      list.push(r);
      map.set(k, list);
    }
    return map;
  }, [allRestaurants]);

  const handleCopySnippet = async () => {
    try {
      await navigator.clipboard.writeText(CONSOLE_SNIPPET);
      setCopiedSnippet(true);
      onShowToast('네이버 지도 추출 스크립트를 복사했습니다.');
      setTimeout(() => setCopiedSnippet(false), 2000);
    } catch {
      onShowToast('클립보드 복사에 실패했습니다.');
    }
  };

  const handleParseAndImport = () => {
    const raw = bulkText.trim();
    if (!raw) {
      onShowToast('붙여넣기 내용이 비어 있습니다.');
      return;
    }

    type ParsedEntry = {
      name: string;
      address?: string;
      categoryText?: string;
      menu?: string;
      memo?: string;
      lat?: number;
      lng?: number;
    };

    const entries: ParsedEntry[] = [];

    // 1. Try JSON first
    if (raw.startsWith('[') || raw.startsWith('{')) {
      try {
        const parsed = JSON.parse(raw);
        const arr = Array.isArray(parsed)
          ? parsed
          : parsed.bookmarkList || parsed.places || parsed.items || [parsed];
        for (const item of arr) {
          const nm = String(item.name || item.title || item.placeName || '').trim();
          if (!nm) continue;
          const latVal = Number(item.lat ?? item.py ?? item.y ?? item.coordinates?.lat);
          const lngVal = Number(item.lng ?? item.px ?? item.x ?? item.coordinates?.lng);
          entries.push({
            name: nm,
            address: String(item.address || item.roadAddress || item.addr || '').trim(),
            categoryText: String(item.category || item.mcidName || item.type || '').trim(),
            menu: String(item.signatureMenu || item.menu || '').trim(),
            memo: String(item.memo || item.description || item.story || '').trim(),
            lat: Number.isFinite(latVal) && latVal > 30 && latVal < 40 ? latVal : undefined,
            lng: Number.isFinite(lngVal) && lngVal > 120 && lngVal < 135 ? lngVal : undefined,
          });
        }
      } catch {
        // Fall through to text parser
      }
    }

    // 2. Fallback: CSV / TSV / line-by-line text parser
    if (entries.length === 0) {
      const lines = raw
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => l.length > 0 && !/^(식당명|이름|상호|번호)/.test(l));

      for (const line of lines) {
        const parts = line.includes('\t')
          ? line.split('\t').map((p) => p.trim())
          : line.split(',').map((p) => p.trim());
        const nm = parts[0]?.replace(/^\d+[.)]\s*/, '').trim();
        if (!nm) continue;
        entries.push({
          name: nm,
          address: parts[1] || '',
          categoryText: parts[2] || '',
          memo: parts[3] || '',
        });
      }
    }

    if (entries.length === 0) {
      onShowToast('인식할 수 있는 식당 목록을 찾지 못했습니다.');
      return;
    }

    const newSpots: Restaurant[] = [];
    const matchedIds: string[] = [];
    const memoById: Record<string, string> = {};
    let skippedNonFood = 0;

    entries.forEach((entry, idx) => {
      if (isNonRestaurantPlace(entry.name, entry.categoryText)) {
        skippedNonFood += 1;
        return;
      }
      const cands = existingByName.get(canonicalName(entry.name)) || [];
      const addrText = `${entry.address || ''} ${entry.categoryText || ''}`;
      const guessedRegion = entry.address ? guessRegionFromText(addrText) : cands[0]?.region || 'seoul';

      const matched =
        cands.find((c) => !entry.address || c.region === guessedRegion) || cands[0];

      if (matched) {
        matchedIds.push(matched.id);
        if (entry.memo) memoById[matched.id] = entry.memo;
        return;
      }

      const regionMeta = REGIONS[guessedRegion];
      // Small deterministic spread around province center when exact GPS is absent
      const jitterLat = ((idx % 7) - 3) * 0.008;
      const jitterLng = ((Math.floor(idx / 7) % 7) - 3) * 0.009;
      const lat = entry.lat ?? Number((regionMeta.center.lat + jitterLat).toFixed(5));
      const lng = entry.lng ?? Number((regionMeta.center.lng + jitterLng).toFixed(5));
      const cityName = entry.address
        ? guessCityFromAddress(entry.address, guessedRegion)
        : regionMeta.shortName;
      const cat = guessCategoryFromText(`${entry.categoryText || ''} ${entry.name} ${entry.menu || ''}`);

      newSpots.push({
        id: `porco-${Date.now()}-${idx}`,
        name: entry.name,
        region: guessedRegion,
        city: cityName,
        category: cat,
        signatureMenu: entry.menu || entry.categoryText || '대표 메뉴',
        priceRange: '매장 확인',
        priceTier: 2,
        rating: 4.8,
        coordinates: { lat, lng },
        address: entry.address || `${regionMeta.name} (네이버 저장: 포르코)`,
        hours: '네이버 지도 확인',
        closedDays: '매장 별도 휴무',
        story: entry.memo || `네이버 지도 '${PORCO_LABEL}' 폴더에 개인적으로 저장한 맛집입니다.`,
        tags: [PORCO_LABEL, '네이버저장'],
        bestSeason: '사계절',
        tvCount: 1,
        tvShows: [`네이버 저장 · ${PORCO_LABEL}`],
        personalLabels: [PORCO_LABEL],
        isCustom: true,
        createdAt: new Date().toISOString(),
      });
    });

    onImportPorcoSpots(newSpots, matchedIds, memoById);
    if (skippedNonFood > 0) {
      onShowToast(`식당 외 장소 ${skippedNonFood}곳은 자동 제외하고 반영했습니다.`);
    }
    setBulkText('');
    setActiveTab('list');
  };

  const handleSingleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nm = name.trim();
    if (!nm) {
      onShowToast('식당 이름을 입력해 주세요.');
      return;
    }

    const cands = existingByName.get(canonicalName(nm)) || [];
    const matched = cands.find((c) => c.region === region);
    if (matched) {
      onImportPorcoSpots([], [matched.id], memo ? { [matched.id]: memo } : {});
      setName('');
      setMemo('');
      setActiveTab('list');
      return;
    }

    const detectedRegion = address.trim() ? guessRegionFromText(address) : region;
    const regionMeta = REGIONS[detectedRegion];
    const parsedLat = Number(latStr);
    const parsedLng = Number(lngStr);
    const lat = Number.isFinite(parsedLat) && parsedLat > 30 ? parsedLat : regionMeta.center.lat;
    const lng = Number.isFinite(parsedLng) && parsedLng > 120 ? parsedLng : regionMeta.center.lng;

    const spot: Restaurant = {
      id: `porco-${Date.now()}`,
      name: nm,
      region: detectedRegion,
      city: city.trim() || (address.trim() ? guessCityFromAddress(address, detectedRegion) : regionMeta.shortName),
      category,
      signatureMenu: signatureMenu.trim() || '대표 메뉴',
      priceRange: '매장 확인',
      priceTier: 2,
      rating: 4.8,
      coordinates: { lat, lng },
      address: address.trim() || `${regionMeta.name} (네이버 저장: ${PORCO_LABEL})`,
      hours: '네이버 지도 확인',
      closedDays: '매장 별도 휴무',
      story: memo.trim() || `네이버 지도 '${PORCO_LABEL}' 폴더에 등록한 나만의 맛집입니다.`,
      tags: [PORCO_LABEL, '네이버저장'],
      bestSeason: '사계절',
      tvCount: 1,
      tvShows: [`네이버 저장 · ${PORCO_LABEL}`],
      personalLabels: [PORCO_LABEL],
      isCustom: true,
      createdAt: new Date().toISOString(),
    };

    onImportPorcoSpots([spot], [], {});
    setName('');
    setCity('');
    setAddress('');
    setSignatureMenu('');
    setMemo('');
    setLatStr('');
    setLngStr('');
    setActiveTab('list');
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card"
        style={{ maxWidth: 660 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <span className="porco-badge-lg">N</span>
            <div>
              <h2 className="modal-title" style={{ marginBottom: 1 }}>
                네이버 내 저장 식당 연동 · <span style={{ color: '#03C75A' }}>{PORCO_LABEL}</span>
              </h2>
              <div style={{ fontSize: 11.5, color: 'var(--ink-subtle)' }}>
                네이버 계정의 &apos;{PORCO_LABEL}&apos; 폴더 식당을 지도에 초록색 전용 핀으로 표시합니다
              </div>
            </div>
          </div>
          <button className="drawer-close" style={{ position: 'static' }} onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        {/* Modal Tabs */}
        <div className="porco-tabs">
          <button
            className={`porco-tab ${activeTab === 'bulk' ? 'active' : ''}`}
            onClick={() => setActiveTab('bulk')}
          >
            <Upload size={13} /> 일괄 가져오기 (붙여넣기·JSON)
          </button>
          <button
            className={`porco-tab ${activeTab === 'single' ? 'active' : ''}`}
            onClick={() => setActiveTab('single')}
          >
            <Plus size={13} /> 빠른 개별 추가
          </button>
          <button
            className={`porco-tab ${activeTab === 'list' ? 'active' : ''}`}
            onClick={() => setActiveTab('list')}
          >
            <Tag size={13} /> 내 {PORCO_LABEL} ({porcoRestaurants.length})
          </button>
        </div>

        <div className="modal-body" style={{ display: 'block', maxHeight: '66vh', overflowY: 'auto' }}>
          {activeTab === 'bulk' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 10,
                  background: 'rgba(3, 199, 90, 0.08)',
                  border: '1px solid rgba(3, 199, 90, 0.3)',
                  fontSize: 12,
                  lineHeight: 1.6,
                  color: 'var(--ink)',
                }}
              >
                <div style={{ fontWeight: 700, color: '#028A3D', marginBottom: 4 }}>
                  <Sparkles size={13} style={{ verticalAlign: -2 }} /> 네이버 지도 &apos;{PORCO_LABEL}&apos; 목록 한 번에 옮기는 2가지 방법
                </div>
                <div>
                  1. <strong>간편 입력:</strong> 한 줄에 하나씩{' '}
                  <code>식당명, 주소, 음식종류, 메모</code> 형식으로 붙여넣기 (기존 방송 맛집과 이름이 같으면 자동으로 <strong>{PORCO_LABEL}</strong> 라벨이 합쳐집니다!)
                </div>
                <div style={{ marginTop: 4, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span>
                    2. <strong>네이버 지도 탭에서 전체 추출:</strong> <code>map.naver.com</code> → 저장 → <strong>{PORCO_LABEL}</strong> 열고 F12 콘솔에 아래 스크립트 실행 후 붙여넣기
                  </span>
                  <button
                    type="button"
                    className="btn"
                    style={{ padding: '4px 9px', fontSize: 11, borderColor: '#03C75A', color: '#028A3D' }}
                    onClick={handleCopySnippet}
                  >
                    {copiedSnippet ? <Check size={12} /> : <Clipboard size={12} />}
                    {copiedSnippet ? '복사됨!' : '콘솔 추출 스크립트 복사'}
                  </button>
                </div>
              </div>

              <textarea
                className="form-input"
                rows={9}
                style={{ fontFamily: 'monospace', fontSize: 12, lineHeight: 1.5 }}
                placeholder={`예시 (한 줄당 1곳 또는 JSON 배열):\n을밀대, 서울 마포구 숭문길 24, 평양냉면, 주말 점심 추천\n우래옥, 서울 중구 창경궁로 62-29, 냉면·불고기, 웨이팅 필수\n해운대암소갈비집, 부산 해운대구 중동2로10번길 32-10, 한우갈비`}
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
              />

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button className="btn" onClick={onClose}>
                  닫기
                </button>
                <button
                  className="btn"
                  style={{
                    background: '#03C75A',
                    borderColor: '#03C75A',
                    color: '#fff',
                    fontWeight: 700,
                  }}
                  onClick={handleParseAndImport}
                >
                  <Upload size={14} /> &apos;{PORCO_LABEL}&apos; 라벨로 지도에 반영
                </button>
              </div>
            </div>
          )}

          {activeTab === 'single' && (
            <form onSubmit={handleSingleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 10 }}>
                <label className="form-field">
                  <span>식당 이름 *</span>
                  <input
                    className="form-input"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="예: 몽탄, 을밀대, 성심당"
                  />
                </label>
                <label className="form-field">
                  <span>음식 종류</span>
                  <select
                    className="form-input"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as FoodCategory)}
                  >
                    {FOOD_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.emoji} {c.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <label className="form-field">
                  <span>시·도</span>
                  <select
                    className="form-input"
                    value={region}
                    onChange={(e) => setRegion(e.target.value as RegionCode)}
                  >
                    {REGION_LIST.map((r) => (
                      <option key={r.code} value={r.code}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="form-field">
                  <span>시·군·구 (선택)</span>
                  <input
                    className="form-input"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="예: 용산구, 해운대구"
                  />
                </label>
              </div>

              <label className="form-field">
                <span>주소 (입력 시 시·도/시·군·구 자동 인식)</span>
                <input
                  className="form-input"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="예: 서울 용산구 백범로99길 50"
                />
              </label>

              <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 0.8fr 0.8fr', gap: 10 }}>
                <label className="form-field">
                  <span>대표 메뉴</span>
                  <input
                    className="form-input"
                    value={signatureMenu}
                    onChange={(e) => setSignatureMenu(e.target.value)}
                    placeholder="예: 우대갈비, 평양냉면"
                  />
                </label>
                <label className="form-field">
                  <span>위도 (선택)</span>
                  <input
                    className="form-input"
                    value={latStr}
                    onChange={(e) => setLatStr(e.target.value)}
                    placeholder="37.535"
                  />
                </label>
                <label className="form-field">
                  <span>경도 (선택)</span>
                  <input
                    className="form-input"
                    value={lngStr}
                    onChange={(e) => setLngStr(e.target.value)}
                    placeholder="126.972"
                  />
                </label>
              </div>

              <label className="form-field">
                <span>네이버 저장 메모</span>
                <input
                  className="form-input"
                  value={memo}
                  onChange={(e) => setMemo(e.target.value)}
                  placeholder="예: 예약 필수, 저녁에 가기 좋음"
                />
              </label>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
                <button type="button" className="btn" onClick={onClose}>
                  닫기
                </button>
                <button
                  type="submit"
                  className="btn"
                  style={{
                    background: '#03C75A',
                    borderColor: '#03C75A',
                    color: '#fff',
                    fontWeight: 700,
                  }}
                >
                  <Plus size={14} /> &apos;{PORCO_LABEL}&apos; 식당 등록
                </button>
              </div>
            </form>
          )}

          {activeTab === 'list' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {porcoRestaurants.length === 0 ? (
                <div
                  style={{
                    textAlign: 'center',
                    padding: '32px 16px',
                    color: 'var(--ink-subtle)',
                    fontSize: 13,
                  }}
                >
                  아직 등록된 <strong>{PORCO_LABEL}</strong> 식당이 없습니다.
                  <br />
                  &apos;일괄 가져오기&apos;나 &apos;빠른 개별 추가&apos;로 추가하거나, 기존 맛집 상세창에서 <strong>N 포르코</strong> 버튼을 눌러 라벨을 달 수 있습니다.
                </div>
              ) : (
                porcoRestaurants.map((r) => (
                  <div
                    key={r.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      padding: '10px 12px',
                      borderRadius: 10,
                      border: '1px solid rgba(3, 199, 90, 0.35)',
                      background: 'rgba(3, 199, 90, 0.05)',
                    }}
                  >
                    <div
                      style={{ cursor: 'pointer', flex: 1 }}
                      onClick={() => {
                        onSelectRestaurant(r);
                        onClose();
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span className="porco-tag">N {PORCO_LABEL}</span>
                        <strong style={{ fontSize: 13.5 }}>{r.name}</strong>
                        <span style={{ fontSize: 11.5, color: 'var(--ink-subtle)' }}>
                          {REGIONS[r.region].shortName} {r.city} · {r.category}
                        </span>
                      </div>
                      <div style={{ fontSize: 11.5, color: 'var(--ink-muted)', marginTop: 3 }}>
                        {r.signatureMenu} · {r.address}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 5 }}>
                      <button
                        className="btn"
                        style={{ padding: '4px 8px', fontSize: 11 }}
                        onClick={() => {
                          onSelectRestaurant(r);
                          onClose();
                        }}
                      >
                        <MapPin size={12} /> 지도
                      </button>
                      <button
                        className="btn"
                        style={{ padding: '4px 8px', fontSize: 11, color: '#b91c1c' }}
                        title="포르코 라벨 해제"
                        onClick={() => onTogglePorcoLabel(r)}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
