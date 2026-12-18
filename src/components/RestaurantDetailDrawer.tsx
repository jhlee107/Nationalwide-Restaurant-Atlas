import React, { useState } from 'react';
import {
  Bookmark,
  Calendar,
  Check,
  Clock,
  Copy,
  ExternalLink,
  LocateFixed,
  MapPin,
  Pencil,
  Sparkles,
  Star,
  Trash2,
  Tv,
  X,
  Youtube,
} from 'lucide-react';
import { REGIONS } from '../data/koreaMap';
import { isYouTubeChannel } from '../data/catalog';
import { Restaurant, UserNote } from '../types';
import { DEFAULT_USER_NOTE } from '../utils/storage';
import { NAVER_STAR_COLOR, NAVER_STAR_LABEL, naverFoldersOf, restaurantIsNaverStarred } from '../utils/naver';
import { UserLocation, formatDistance, haversineMeters } from '../utils/geo';

interface RestaurantDetailDrawerProps {
  restaurant: Restaurant;
  note?: UserNote;
  /** 현재 위치(GPS) — 있으면 식당까지의 거리를 보여 준다. */
  userLocation?: UserLocation | null;
  onClose: () => void;
  onUpdateNote: (id: string, next: UserNote) => void;
  onFilterByShow?: (showName: string) => void;
  onEditCustom?: (restaurant: Restaurant) => void;
  onDeleteCustom?: (id: string) => void;
  onShowToast: (msg: string) => void;
}

export const RestaurantDetailDrawer: React.FC<RestaurantDetailDrawerProps> = ({
  restaurant,
  note = DEFAULT_USER_NOTE,
  userLocation = null,
  onClose,
  onUpdateNote,
  onFilterByShow,
  onEditCustom,
  onDeleteCustom,
  onShowToast,
}) => {
  const [copied, setCopied] = useState(false);
  const regionMeta = REGIONS[restaurant.region];

  const handleCopyAddress = async () => {
    try {
      await navigator.clipboard.writeText(restaurant.address);
      setCopied(true);
      onShowToast('주소를 복사했습니다.');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      onShowToast('주소 복사에 실패했습니다.');
    }
  };

  const toggleVisited = () => {
    const nextVisited = !note.visited;
    onUpdateNote(restaurant.id, {
      ...note,
      visited: nextVisited,
      visitDate:
        nextVisited && !note.visitDate
          ? new Date().toISOString().slice(0, 10)
          : note.visitDate,
    });
    onShowToast(nextVisited ? `'${restaurant.name}' 방문 도장!` : '방문 표시를 해제했습니다.');
  };

  const toggleBookmarked = () => {
    const next = !note.bookmarked;
    onUpdateNote(restaurant.id, { ...note, bookmarked: next });
    onShowToast(next ? `'${restaurant.name}' 찜에 저장했습니다.` : '찜을 해제했습니다.');
  };

  const isNaverStar = restaurantIsNaverStarred(restaurant, note);
  const naverFolders = naverFoldersOf(restaurant, note);

  const toggleNaverStar = () => {
    const curLabels = note.labels || [];
    const nextLabels = isNaverStar
      ? curLabels.filter((l) => l !== NAVER_STAR_LABEL && l !== '포르코')
      : Array.from(new Set([...curLabels, NAVER_STAR_LABEL]));
    onUpdateNote(restaurant.id, { ...note, labels: nextLabels });
    onShowToast(
      isNaverStar
        ? `'${restaurant.name}'을(를) 네이버 별표에서 뺐습니다.`
        : `'${restaurant.name}'을(를) 네이버 별표에 담았습니다.`
    );
  };

  const distanceLabel = userLocation
    ? formatDistance(haversineMeters(userLocation, restaurant.coordinates))
    : '';

  // '네이버 지도'는 이 식당의 실제 위치로 열려야 한다.
  //  1) 네이버 장소 URL이 있으면 그 장소(정확한 핀)로
  //  2) 없으면 좌표로 지도를 열고(map.naver.com/p?c=lng,lat,zoom,…)
  //  3) 좌표도 없을 때만 이름 검색으로
  // 이름 검색(map.naver.com/p/search/…)은 같은 이름의 다른 지점·검색 목록으로 열려 핀과 어긋났다.
  const naver: { lat?: number; lng?: number } = restaurant.coordinates || {};
  const hasCoords =
    typeof naver.lat === 'number' &&
    typeof naver.lng === 'number' &&
    Number.isFinite(naver.lat) &&
    Number.isFinite(naver.lng);
  const naverUrl =
    restaurant.naverPlaceUrl ||
    (hasCoords
      ? `https://map.naver.com/p?c=${naver.lng},${naver.lat},17,0,0,0,dh`
      : `https://map.naver.com/p/search/${encodeURIComponent(
          `${regionMeta.shortName} ${restaurant.name}`
        )}`);
  // 위 버튼이 이미 이 장소 URL로 열리므로 아래 '장소 보기' 줄은 같은 곳을 가리킨다(둘 다 유지).

  return (
    <aside className="detail-drawer" aria-label="맛집 상세 정보">
      <div className="sheet-handle sheet-handle-dark" aria-hidden />
      <div className="drawer-hero">
        <button className="drawer-close" onClick={onClose} aria-label="닫기">
          <X size={16} />
        </button>

        <div className="drawer-kicker">
          {isNaverStar && (
            <span className="porco-tag" style={{ background: NAVER_STAR_COLOR, color: '#fff' }}>
              ★ 네이버 별표{naverFolders[0] ? ` · ${naverFolders[0]}` : ''}
            </span>
          )}
          <span>{regionMeta.shortName}</span>
          <span>·</span>
          <span>{restaurant.city}</span>
          <span>·</span>
          <span>{restaurant.category}</span>
        </div>

        <h2 className="drawer-title">{restaurant.name}</h2>

        <div className="drawer-meta-row">
          <span className="hero-tv">
            <Tv size={12} /> 방송·유튜브 {restaurant.tvCount}회
          </span>
          <span>
            <Star size={12} fill="#E7B34B" color="#E7B34B" /> {restaurant.rating.toFixed(1)}
          </span>
          <span>{'₩'.repeat(restaurant.priceTier)}</span>
          {distanceLabel && (
            <span className="hero-distance">
              <LocateFixed size={12} /> 내 위치에서 {distanceLabel}
            </span>
          )}
          {note.visited && <span className="hero-visited">방문완료</span>}
        </div>

        {(isNaverStar || restaurant.addedBy) && (
          <div className="drawer-meta-row" style={{ marginTop: 4 }}>
            <span className="added-by-badge">
              {isNaverStar ? `추천자 ${restaurant.addedBy || '포르코'}` : `등록자 ${restaurant.addedBy}`}
            </span>
          </div>
        )}

        <div className="hero-actions">
          <button
            className={`hero-action ${note.visited ? 'on-visited' : ''}`}
            onClick={toggleVisited}
          >
            <Check size={14} />
            {note.visited ? '방문' : '방문'}
          </button>
          <button
            className={`hero-action ${note.bookmarked ? 'on-bookmark' : ''}`}
            onClick={toggleBookmarked}
          >
            <Bookmark size={13} fill={note.bookmarked ? 'currentColor' : 'none'} />
            찜
          </button>
          <button
            className={`hero-action ${isNaverStar ? 'on-porco' : ''}`}
            onClick={toggleNaverStar}
          >
            ★ 네이버 별표
          </button>
          <a className="hero-action naver" href={naverUrl} target="_blank" rel="noopener noreferrer">
            네이버 지도 <ExternalLink size={11} />
          </a>
        </div>
      </div>

      <div className="drawer-body">
        <div className="signature-box">
          <div className="signature-label">대표 메뉴</div>
          <div className="signature-value">{restaurant.signatureMenu}</div>
        </div>

        {restaurant.tvShows.length > 0 && (
          <div className="broadcast-card">
            <div className="broadcast-card-head">
              <span>
                <Tv size={13} /> 소개된 방송·유튜브
              </span>
              <span className="broadcast-hint">탭하면 모아보기</span>
            </div>
            <div className="tv-show-list">
              {restaurant.tvShows.map((show) => {
                const isYT = isYouTubeChannel(show);
                return (
                  <button
                    key={show}
                    type="button"
                    className={`tv-show-chip ${isYT ? 'is-youtube' : ''}`}
                    onClick={() => onFilterByShow?.(show)}
                  >
                    {isYT ? <Youtube size={11} /> : <Tv size={10} />}
                    {show}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="info-grid">
          <div className="info-row">
            <MapPin size={14} />
            <div style={{ flex: 1 }}>
              <strong>{restaurant.address}</strong>
              <button className="copy-btn" onClick={handleCopyAddress}>
                {copied ? <Check size={12} /> : <Copy size={12} />}
                {copied ? '복사됨' : '주소복사'}
              </button>
            </div>
          </div>
          <div className="info-row">
            <Clock size={14} />
            <span>
              {restaurant.hours} · 휴무 {restaurant.closedDays}
            </span>
          </div>
        </div>

        {restaurant.naverPlaceUrl && (
          <a
            className="info-row"
            href={restaurant.naverPlaceUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{ textDecoration: 'none', color: 'inherit' }}
          >
            <MapPin size={14} />
            <span>
              네이버 지도 저장 장소 보기 <ExternalLink size={11} />
            </span>
          </a>
        )}

        <p className="story-section">{restaurant.story}</p>

        {restaurant.tags.length > 0 && (
          <div className="tag-row">
            {restaurant.tags.map((tag) => (
              <span key={tag} className="tag-chip">
                #{tag}
              </span>
            ))}
          </div>
        )}

        <div className="notebook-card">
          <div className="notebook-header">
            <div className="notebook-title">
              <Sparkles size={13} color="#C84B31" /> 나만의 기록
            </div>
            <span className="autosave">자동 저장</span>
          </div>

          <div className="notebook-meta">
            <div>
              <div className="meta-label">내 별점</div>
              <div className="star-row">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    className={`star-btn ${note.personalRating >= star ? 'filled' : ''}`}
                    onClick={() =>
                      onUpdateNote(restaurant.id, {
                        ...note,
                        visitDate: note.visitDate,
                        personalRating: note.personalRating === star ? 0 : star,
                      })
                    }
                    aria-label={`${star}점`}
                  >
                    <Star
                      size={17}
                      fill={note.personalRating >= star ? 'currentColor' : 'none'}
                    />
                  </button>
                ))}
              </div>
            </div>
            <div>
              <div className="meta-label">
                <Calendar size={10} /> 방문일
              </div>
              <input
                type="date"
                className="date-input"
                value={note.visitDate || ''}
                onChange={(e) => onUpdateNote(restaurant.id, { ...note, visitDate: e.target.value })}
              />
            </div>
          </div>

          <textarea
            className="memo-textarea"
            placeholder="예: 평일 11시 반 전에 가면 웨이팅 없음. 육전 추가!"
            value={note.memo}
            onChange={(e) => onUpdateNote(restaurant.id, { ...note, memo: e.target.value })}
          />
        </div>

        {restaurant.isCustom && (
          <div className="custom-row">
            <button className="btn" style={{ flex: 1 }} onClick={() => onEditCustom?.(restaurant)}>
              <Pencil size={13} /> 수정
            </button>
            <button
              className="btn danger"
              onClick={() => {
                if (window.confirm(`'${restaurant.name}'을(를) 삭제할까요?`)) {
                  onDeleteCustom?.(restaurant.id);
                }
              }}
            >
              <Trash2 size={13} /> 삭제
            </button>
          </div>
        )}
      </div>
    </aside>
  );
};
