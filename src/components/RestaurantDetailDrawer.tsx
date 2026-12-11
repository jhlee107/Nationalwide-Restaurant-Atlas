import React, { useState } from 'react';
import {
  Bookmark,
  Calendar,
  Check,
  Clock,
  Copy,
  ExternalLink,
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
import { getTvTier, isYouTubeChannel } from '../data/restaurants';
import { Restaurant, UserNote } from '../types';
import { DEFAULT_USER_NOTE } from '../utils/storage';

interface RestaurantDetailDrawerProps {
  restaurant: Restaurant;
  note?: UserNote;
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
  onClose,
  onUpdateNote,
  onFilterByShow,
  onEditCustom,
  onDeleteCustom,
  onShowToast,
}) => {
  const [copied, setCopied] = useState(false);
  const regionMeta = REGIONS[restaurant.region];
  const tvTier = getTvTier(restaurant.tvCount);

  const handleCopyAddress = async () => {
    try {
      await navigator.clipboard.writeText(restaurant.address);
      setCopied(true);
      onShowToast('주소를 클립보드에 복사했습니다.');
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
    onShowToast(
      nextVisited
        ? `'${restaurant.name}' 방문 도장을 찍었습니다!`
        : '방문 도장을 취소했습니다.'
    );
  };

  const toggleBookmarked = () => {
    const next = !note.bookmarked;
    onUpdateNote(restaurant.id, { ...note, bookmarked: next });
    onShowToast(
      next
        ? `'${restaurant.name}'을(를) 가고 싶은 곳에 저장했습니다.`
        : '가고 싶은 곳에서 해제했습니다.'
    );
  };

  const isPorco = Boolean(
    restaurant.personalLabels?.includes('포르코') || note.labels?.includes('포르코')
  );

  const togglePorco = () => {
    const curLabels = note.labels || [];
    const nextLabels = curLabels.includes('포르코')
      ? curLabels.filter((l) => l !== '포르코')
      : [...curLabels, '포르코'];
    onUpdateNote(restaurant.id, { ...note, labels: nextLabels });
    onShowToast(
      nextLabels.includes('포르코')
        ? `'${restaurant.name}'에 '포르코' 라벨을 표시했습니다.`
        : `'${restaurant.name}'의 '포르코' 라벨을 해제했습니다.`
    );
  };

  const naverSearchQuery = encodeURIComponent(`${regionMeta.shortName} ${restaurant.name}`);
  const kakaoSearchQuery = encodeURIComponent(`${regionMeta.shortName} ${restaurant.name}`);

  return (
    <aside className="detail-drawer" aria-label="맛집 상세 정보">
      {/* Editorial Hero Header */}
      <div className="drawer-hero">
        <button className="drawer-close" onClick={onClose} aria-label="닫기">
          <X size={16} />
        </button>

        <div className="drawer-kicker">
          <span>{regionMeta.name}</span>
          <span>·</span>
          <span>{restaurant.city}</span>
          <span>·</span>
          <span>{restaurant.category}</span>
        </div>

        <h2 className="drawer-title">{restaurant.name}</h2>

        <div className="drawer-meta-row">
          {isPorco && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                padding: '2px 8px',
                borderRadius: 999,
                background: '#03C75A',
                color: '#fff',
                fontWeight: 800,
              }}
            >
              N 포르코
            </span>
          )}
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              padding: '2px 8px',
              borderRadius: 999,
              background: 'rgba(200, 75, 49, 0.35)',
              color: '#FFD7B5',
              fontWeight: 700,
            }}
          >
            <Tv size={12} /> 방송 {restaurant.tvCount}회 소개
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <Star size={13} fill="#E7B34B" color="#E7B34B" />
            <strong>{restaurant.rating.toFixed(1)}</strong>
          </span>
          <span>{'₩'.repeat(restaurant.priceTier)}</span>
          <span>{restaurant.priceRange}</span>
        </div>

        {note.visited && <div className="visited-stamp">방문완료</div>}
      </div>

      {/* Scrollable Body */}
      <div className="drawer-body">
        {/* Broadcast & YouTube Appearances Card (Front & Center on Map Click) */}
        <div className="broadcast-card">
          <div className="broadcast-card-head">
            <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <span className="broadcast-icon-badge">
                <Tv size={14} />
              </span>
              <div>
                <div style={{ fontSize: 11, color: 'var(--ink-subtle)', fontWeight: 600 }}>
                  TV 방송 · 유튜브 소개 기록
                </div>
                <div className="broadcast-count-title">
                  총 <strong>{restaurant.tvCount}회</strong> 미디어 소개
                </div>
              </div>
            </div>
            <span
              className="tv-tier-pill"
              style={{ color: tvTier.color, background: tvTier.bg }}
            >
              {tvTier.label}
            </span>
          </div>

          <div className="broadcast-shows-section">
            <div style={{ fontSize: 11.5, color: 'var(--ink-muted)', marginBottom: 7 }}>
              소개된 유튜브 · TV 방송{' '}
              {onFilterByShow && (
                <span style={{ color: 'var(--ink-subtle)', fontSize: 10.5 }}>
                  (클릭 시 해당 채널 맛집 모아보기)
                </span>
              )}
            </div>
            {restaurant.tvShows.length > 0 ? (
              <div className="tv-show-list">
                {restaurant.tvShows.map((show) => {
                  const isYT = isYouTubeChannel(show);
                  return (
                    <button
                      key={show}
                      type="button"
                      className={`tv-show-chip ${isYT ? 'is-youtube' : ''}`}
                      onClick={() => onFilterByShow?.(show)}
                      title={`'${show}' 소개 맛집만 지도에 표시`}
                    >
                      {isYT ? <Youtube size={12} /> : <Tv size={11} />}
                      {show}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div style={{ fontSize: 12, color: 'var(--ink-subtle)' }}>
                등록된 방송·유튜브 상세 정보가 없습니다.
              </div>
            )}
          </div>
        </div>

        {/* Signature Menu */}
        <div className="signature-box">
          <div className="signature-label">Signature Menu · 대표 메뉴</div>
          <div className="signature-value">{restaurant.signatureMenu}</div>
        </div>

        {/* Editorial Story */}
        <div>
          <p className="story-section">{restaurant.story}</p>
          {restaurant.tags.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
              {restaurant.tags.map((tag) => (
                <span
                  key={tag}
                  style={{
                    fontSize: 11.5,
                    padding: '3px 8px',
                    borderRadius: 999,
                    background: 'var(--bg-surface-alt)',
                    color: 'var(--ink-muted)',
                  }}
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Practical Details */}
        <div className="info-grid">
          <div className="info-row">
            <MapPin size={14} />
            <div style={{ flex: 1 }}>
              <strong>{restaurant.address}</strong>
              <button
                onClick={handleCopyAddress}
                style={{
                  marginLeft: 8,
                  border: 'none',
                  background: 'transparent',
                  color: 'var(--accent)',
                  fontSize: 11.5,
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 3,
                }}
              >
                {copied ? <Check size={12} /> : <Copy size={12} />}
                {copied ? '복사됨' : '주소복사'}
              </button>
            </div>
          </div>
          <div className="info-row">
            <Clock size={14} />
            <span>
              영업시간 <strong>{restaurant.hours}</strong> · 휴무 {restaurant.closedDays}
            </span>
          </div>
        </div>

        {/* External Map Links */}
        <div className="external-links">
          <a
            href={`https://map.naver.com/p/search/${naverSearchQuery}`}
            target="_blank"
            rel="noopener noreferrer"
            className="ext-link-btn naver"
          >
            네이버지도 열기 <ExternalLink size={12} />
          </a>
          <a
            href={`https://map.kakao.com/link/search/${kakaoSearchQuery}`}
            target="_blank"
            rel="noopener noreferrer"
            className="ext-link-btn kakao"
          >
            카카오맵 열기 <ExternalLink size={12} />
          </a>
        </div>

        {/* Personal Tasting Notebook */}
        <div className="notebook-card">
          <div className="notebook-header">
            <div className="notebook-title">
              <Sparkles size={14} color="#C84B31" />
              나만의 미식 기록장
            </div>
            <span style={{ fontSize: 11, color: 'var(--ink-subtle)' }}>자동 저장</span>
          </div>

          <div className="notebook-actions">
            <button
              className={`btn ${note.visited ? 'btn-celadon' : ''}`}
              onClick={toggleVisited}
            >
              <Check size={14} />
              {note.visited ? '방문 도장 완료' : '방문 도장 찍기'}
            </button>
            <button
              className={`btn ${note.bookmarked ? 'btn-primary' : ''}`}
              onClick={toggleBookmarked}
            >
              <Bookmark size={14} fill={note.bookmarked ? 'currentColor' : 'none'} />
              {note.bookmarked ? '가고 싶은 곳 저장됨' : '가고 싶은 곳 찜'}
            </button>
            <button
              className="btn"
              style={
                isPorco
                  ? { background: '#03C75A', borderColor: '#03C75A', color: '#fff', fontWeight: 700 }
                  : { borderColor: '#03C75A', color: '#028A3D', fontWeight: 700 }
              }
              onClick={togglePorco}
            >
              N {isPorco ? '포르코 저장됨' : '포르코 라벨'}
            </button>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              flexWrap: 'wrap',
            }}
          >
            <div>
              <div style={{ fontSize: 11, color: 'var(--ink-subtle)', marginBottom: 3 }}>
                내 별점
              </div>
              <div className="star-row">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    className={`star-btn ${note.personalRating >= star ? 'filled' : ''}`}
                    onClick={() =>
                      onUpdateNote(restaurant.id, {
                        ...note,
                        personalRating: note.personalRating === star ? 0 : star,
                      })
                    }
                    aria-label={`${star}점`}
                  >
                    <Star
                      size={18}
                      fill={note.personalRating >= star ? 'currentColor' : 'none'}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div
                style={{
                  fontSize: 11,
                  color: 'var(--ink-subtle)',
                  marginBottom: 3,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <Calendar size={11} /> 방문일
              </div>
              <input
                type="date"
                value={note.visitDate || ''}
                onChange={(e) =>
                  onUpdateNote(restaurant.id, { ...note, visitDate: e.target.value })
                }
                style={{
                  padding: '4px 8px',
                  fontSize: 12,
                  borderRadius: 6,
                  border: '1px solid var(--border)',
                  background: 'var(--bg-surface)',
                }}
              />
            </div>
          </div>

          <div>
            <div style={{ fontSize: 11, color: 'var(--ink-subtle)', marginBottom: 4 }}>
              시식 메모 · 웨이팅 팁 · 추천 조합
            </div>
            <textarea
              className="memo-textarea"
              placeholder="예: 평일 11시 반 전에 가면 웨이팅 없이 입장 가능. 육전 꼭 추가할 것!"
              value={note.memo}
              onChange={(e) =>
                onUpdateNote(restaurant.id, { ...note, memo: e.target.value })
              }
            />
          </div>
        </div>

        {/* Custom Restaurant Management */}
        {restaurant.isCustom && (
          <div style={{ display: 'flex', gap: 8, paddingTop: 4 }}>
            <button
              className="btn"
              style={{ flex: 1 }}
              onClick={() => onEditCustom?.(restaurant)}
            >
              <Pencil size={13} /> 내 맛집 수정
            </button>
            <button
              className="btn"
              style={{ color: '#A63429', borderColor: 'rgba(166, 52, 41, 0.3)' }}
              onClick={() => {
                if (window.confirm(`'${restaurant.name}'을(를) 아틀라스에서 삭제할까요?`)) {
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
