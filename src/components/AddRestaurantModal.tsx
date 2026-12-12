import React, { useState } from 'react';
import { MapPin, X } from 'lucide-react';
import { REGION_LIST, REGIONS, findNearestRegion } from '../data/koreaMap';
import {
  KOREA_PROVINCE_SHAPES,
  MAP_HEIGHT,
  MAP_WIDTH,
  project,
  unproject,
} from '../data/koreaShapes';
import { FOOD_CATEGORIES } from '../data/catalog';
import { FoodCategory, PriceTier, RegionCode, Restaurant } from '../types';

interface AddRestaurantModalProps {
  initial?: Restaurant | null;
  onClose: () => void;
  onSave: (restaurant: Restaurant) => void;
}

export const AddRestaurantModal: React.FC<AddRestaurantModalProps> = ({
  initial,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState(initial?.name || '');
  const [region, setRegion] = useState<RegionCode>(initial?.region || 'seoul');
  const [city, setCity] = useState(initial?.city || '');
  const [category, setCategory] = useState<FoodCategory>(initial?.category || '한식·향토');
  const [signatureMenu, setSignatureMenu] = useState(initial?.signatureMenu || '');
  const [priceRange, setPriceRange] = useState(initial?.priceRange || '12,000원 ~ 18,000원');
  const [priceTier, setPriceTier] = useState<PriceTier>(initial?.priceTier || 2);
  const [rating, setRating] = useState(initial?.rating || 4.7);
  const [address, setAddress] = useState(initial?.address || '');
  const [hours, setHours] = useState(initial?.hours || '11:00 - 21:00');
  const [closedDays, setClosedDays] = useState(initial?.closedDays || '연중무휴');
  const [bestSeason, setBestSeason] = useState<Restaurant['bestSeason']>(
    initial?.bestSeason || '사계절'
  );
  const [tagsText, setTagsText] = useState(initial?.tags.join(', ') || '나만의맛집, 현지인추천');
  const [tvCount, setTvCount] = useState<number>(initial?.tvCount ?? 3);
  const [tvShowsText, setTvShowsText] = useState(
    initial?.tvShows?.join(', ') || '풍자 또간집, 성시경의 먹을텐데, 수요미식회'
  );
  const [story, setStory] = useState(initial?.story || '');
  const [coords, setCoords] = useState(initial?.coordinates || REGIONS.seoul.center);

  const handleRegionChange = (nextRegion: RegionCode) => {
    setRegion(nextRegion);
    setCoords(REGIONS[nextRegion].center);
  };

  const handleMiniMapClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const svg = e.currentTarget;
    const rect = svg.getBoundingClientRect();
    const scaleX = MAP_WIDTH / rect.width;
    const scaleY = MAP_HEIGHT / rect.height;
    const scale = Math.max(scaleX, scaleY);
    const renderedW = MAP_WIDTH / scale;
    const renderedH = MAP_HEIGHT / scale;
    const offsetX = (rect.width - renderedW) / 2;
    const offsetY = (rect.height - renderedH) / 2;

    const svgX = (e.clientX - rect.left - offsetX) * scale;
    const svgY = (e.clientY - rect.top - offsetY) * scale;
    const nextCoords = unproject(svgX, svgY);
    setCoords(nextCoords);
    setRegion(findNearestRegion(nextCoords.lat, nextCoords.lng));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !signatureMenu.trim()) return;

    const tags = tagsText
      .split(',')
      .map((s) => s.trim().replace(/^#/, ''))
      .filter(Boolean);

    const tvShows = tvShowsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const payload: Restaurant = {
      id: initial?.id || `custom-${Date.now()}`,
      name: name.trim(),
      region,
      city: city.trim() || REGIONS[region].shortName,
      category,
      signatureMenu: signatureMenu.trim(),
      priceRange: priceRange.trim() || '10,000원 ~ 20,000원',
      priceTier,
      rating: Number(rating) || 4.5,
      coordinates: coords,
      address: address.trim() || `${REGIONS[region].name} ${city.trim()}`.trim(),
      hours: hours.trim() || '11:00 - 21:00',
      closedDays: closedDays.trim() || '정보 없음',
      story:
        story.trim() ||
        `${REGIONS[region].name}에서 꼭 들러봐야 할 나만의 추천 맛집. 대표 메뉴인 ${signatureMenu.trim()}의 풍미가 일품입니다.`,
      tags,
      bestSeason,
      tvCount: Math.max(1, Number(tvCount) || 1),
      tvShows,
      isCustom: true,
      createdAt: initial?.createdAt || new Date().toISOString(),
    };

    onSave(payload);
  };

  const [pinX, pinY] = project(coords.lat, coords.lng);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h3 className="modal-title">
              {initial ? '나만의 맛집 정보 수정' : '전국 맛집 아틀라스에 새 맛집 등록'}
            </h3>
            <p style={{ fontSize: 12, color: 'var(--ink-subtle)', marginTop: 2 }}>
              오른쪽 지도에서 위치를 직접 클릭해 핀을 찍을 수 있습니다.
            </p>
          </div>
          <button className="btn btn-ghost" onClick={onClose} aria-label="닫기">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-grid">
              <div className="form-field full">
                <label className="form-label">맛집 이름 *</label>
                <input
                  className="form-input"
                  required
                  placeholder="예: 을지로 평래옥"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div className="form-field">
                <label className="form-label">시·도 지역 *</label>
                <select
                  className="form-select"
                  value={region}
                  onChange={(e) => handleRegionChange(e.target.value as RegionCode)}
                >
                  {REGION_LIST.map((r) => (
                    <option key={r.code} value={r.code}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label className="form-label">세부 지역 (시/군/구)</label>
                <input
                  className="form-input"
                  placeholder="예: 중구 을지로3가"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                />
              </div>

              <div className="form-field">
                <label className="form-label">음식 카테고리</label>
                <select
                  className="form-select"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as FoodCategory)}
                >
                  {FOOD_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.emoji} {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label className="form-label">가격대 등급</label>
                <select
                  className="form-select"
                  value={priceTier}
                  onChange={(e) => setPriceTier(Number(e.target.value) as PriceTier)}
                >
                  <option value={1}>₩ (1만 원대 가성비)</option>
                  <option value={2}>₩₩ (1~3만 원대)</option>
                  <option value={3}>₩₩₩ (3~5만 원대)</option>
                  <option value={4}>₩₩₩₩ (5만 원 이상 프리미엄)</option>
                </select>
              </div>

              <div className="form-field full">
                <label className="form-label">대표 메뉴 *</label>
                <input
                  className="form-input"
                  required
                  placeholder="예: 초계탕 · 평양냉면 · 제육"
                  value={signatureMenu}
                  onChange={(e) => setSignatureMenu(e.target.value)}
                />
              </div>

              <div className="form-field">
                <label className="form-label">방송·유튜브 소개 횟수 (회) *</label>
                <input
                  className="form-input"
                  type="number"
                  min={1}
                  max={99}
                  value={tvCount}
                  onChange={(e) => setTvCount(Number(e.target.value))}
                />
              </div>

              <div className="form-field">
                <label className="form-label">평점 (1.0 ~ 5.0)</label>
                <input
                  className="form-input"
                  type="number"
                  min={1}
                  max={5}
                  step={0.1}
                  value={rating}
                  onChange={(e) => setRating(Number(e.target.value))}
                />
              </div>

              <div className="form-field full">
                <label className="form-label">소개된 TV 방송 · 유튜브 (쉼표로 구분)</label>
                <input
                  className="form-input"
                  placeholder="예: 풍자 또간집, 성시경의 먹을텐데, 쯔양 먹방, 수요미식회"
                  value={tvShowsText}
                  onChange={(e) => setTvShowsText(e.target.value)}
                />
              </div>

              <div className="form-field full">
                <label className="form-label">가격 범위</label>
                <input
                  className="form-input"
                  placeholder="예: 14,000원 ~ 32,000원"
                  value={priceRange}
                  onChange={(e) => setPriceRange(e.target.value)}
                />
              </div>

              <div className="form-field full">
                <label className="form-label">도로명 주소</label>
                <input
                  className="form-input"
                  placeholder="예: 서울특별시 중구 마른내로 21-1"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </div>

              <div className="form-field">
                <label className="form-label">영업시간</label>
                <input
                  className="form-input"
                  placeholder="11:30 - 21:00"
                  value={hours}
                  onChange={(e) => setHours(e.target.value)}
                />
              </div>

              <div className="form-field">
                <label className="form-label">휴무일 / 추천 계절</label>
                <div style={{ display: 'flex', gap: 6 }}>
                  <input
                    className="form-input"
                    style={{ flex: 1, minWidth: 0 }}
                    placeholder="매주 일요일"
                    value={closedDays}
                    onChange={(e) => setClosedDays(e.target.value)}
                  />
                  <select
                    className="form-select"
                    value={bestSeason}
                    onChange={(e) =>
                      setBestSeason(e.target.value as Restaurant['bestSeason'])
                    }
                  >
                    <option value="사계절">사계절</option>
                    <option value="봄">봄</option>
                    <option value="여름">여름</option>
                    <option value="가을">가을</option>
                    <option value="겨울">겨울</option>
                  </select>
                </div>
              </div>

              <div className="form-field full">
                <label className="form-label">태그 (쉼표로 구분)</label>
                <input
                  className="form-input"
                  placeholder="노포, 현지인추천, 혼밥가능"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                />
              </div>

              <div className="form-field full">
                <label className="form-label">미식 스토리 & 추천 이유</label>
                <textarea
                  className="form-textarea"
                  rows={3}
                  placeholder="이곳의 맛과 분위기, 추천하는 먹는 방법 등을 적어보세요."
                  value={story}
                  onChange={(e) => setStory(e.target.value)}
                />
              </div>
            </div>

            {/* Right Interactive Pin Picker Mini-Map */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                background: 'var(--bg-sea)',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border)',
                padding: 12,
                gap: 8,
              }}
            >
              <div
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  color: 'var(--celadon)',
                }}
              >
                <MapPin size={14} /> 지도 클릭으로 핀 위치 지정
              </div>
              <svg
                viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
                onClick={handleMiniMapClick}
                style={{
                  width: '100%',
                  height: 360,
                  cursor: 'crosshair',
                  background: 'rgba(255,253,248,0.4)',
                  borderRadius: 8,
                }}
              >
                {KOREA_PROVINCE_SHAPES.map((p) => (
                  <path
                    key={p.code}
                    d={p.pathD}
                    fillRule="evenodd"
                    fill={p.code === region ? '#EFE0C6' : '#FAF5EA'}
                    stroke={p.code === region ? '#C84B31' : '#7A7061'}
                    strokeWidth={p.code === region ? 2.2 : 0.9}
                  />
                ))}
                <circle
                  cx={pinX}
                  cy={pinY}
                  r={14}
                  fill="rgba(200, 75, 49, 0.25)"
                  stroke="#C84B31"
                  strokeWidth={2}
                />
                <circle cx={pinX} cy={pinY} r={7} fill="#C84B31" stroke="#FFFDF8" strokeWidth={2.5} />
              </svg>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: 11,
                  color: 'var(--ink-muted)',
                  fontFamily: 'monospace',
                }}
              >
                <span>위도: {coords.lat}</span>
                <span>경도: {coords.lng}</span>
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn" onClick={onClose}>
              취소
            </button>
            <button type="submit" className="btn btn-primary">
              {initial ? '수정 내용 저장' : '아틀라스에 등록하기'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
