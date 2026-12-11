import React from 'react';
import { Check, Compass, Route, X } from 'lucide-react';
import { CULINARY_TRAILS } from '../data/restaurants';
import { CulinaryTrail, Restaurant, UserNote } from '../types';

interface TrailsPanelProps {
  allRestaurants: Restaurant[];
  userNotes: Record<string, UserNote>;
  activeTrail: CulinaryTrail | null;
  onSelectTrail: (trail: CulinaryTrail | null) => void;
  onSelectRestaurant: (restaurant: Restaurant) => void;
  onClose: () => void;
}

export const TrailsPanel: React.FC<TrailsPanelProps> = ({
  allRestaurants,
  userNotes,
  activeTrail,
  onSelectTrail,
  onSelectRestaurant,
  onClose,
}) => {
  const byId = new Map(allRestaurants.map((r) => [r.id, r]));

  return (
    <div className="trails-panel">
      <div className="trails-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <Compass size={16} color="#C84B31" />
          <div>
            <div style={{ fontFamily: 'var(--font-serif)', fontWeight: 800, fontSize: 14.5 }}>
              전국 추천 미식 여행 코스
            </div>
            <div style={{ fontSize: 11, color: 'var(--ink-subtle)' }}>
              코스를 선택하면 지도 위에 이동 루트가 그려집니다
            </div>
          </div>
        </div>
        <button className="btn btn-ghost" style={{ padding: 4 }} onClick={onClose}>
          <X size={15} />
        </button>
      </div>

      <div className="trails-list">
        {CULINARY_TRAILS.map((trail) => {
          const isActive = activeTrail?.id === trail.id;
          const stops = trail.restaurantIds
            .map((id) => byId.get(id))
            .filter((r): r is Restaurant => Boolean(r));
          const visitedCount = stops.filter((s) => userNotes[s.id]?.visited).length;

          return (
            <div
              key={trail.id}
              className={`trail-card ${isActive ? 'active' : ''}`}
              onClick={() => onSelectTrail(isActive ? null : trail)}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 6,
                  marginBottom: 4,
                }}
              >
                <span
                  style={{
                    fontSize: 10.5,
                    fontWeight: 700,
                    padding: '2px 7px',
                    borderRadius: 999,
                    background: `${trail.color}18`,
                    color: trail.color,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  <Route size={11} /> {trail.macroZone} · {trail.duration}
                </span>
                <span style={{ fontSize: 11, color: 'var(--ink-subtle)', fontWeight: 600 }}>
                  {visitedCount}/{stops.length} 정복
                </span>
              </div>

              <div
                style={{
                  fontFamily: 'var(--font-serif)',
                  fontSize: 14.5,
                  fontWeight: 700,
                  color: 'var(--ink)',
                }}
              >
                {trail.title}
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--accent)', fontWeight: 600, marginTop: 2 }}>
                {trail.subtitle}
              </div>
              <p
                style={{
                  fontSize: 11.5,
                  color: 'var(--ink-muted)',
                  lineHeight: 1.5,
                  marginTop: 5,
                }}
              >
                {trail.description}
              </p>

              {isActive && (
                <div
                  style={{
                    marginTop: 10,
                    paddingTop: 9,
                    borderTop: '1px dashed var(--border)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 5,
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  {stops.map((stop, idx) => {
                    const done = Boolean(userNotes[stop.id]?.visited);
                    return (
                      <button
                        key={stop.id}
                        onClick={() => onSelectRestaurant(stop)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          border: '1px solid var(--border)',
                          background: done ? 'var(--celadon-soft)' : 'var(--bg-paper)',
                          borderRadius: 7,
                          padding: '5px 8px',
                          textAlign: 'left',
                          fontSize: 12,
                        }}
                      >
                        <span
                          style={{
                            width: 18,
                            height: 18,
                            borderRadius: 999,
                            background: done ? 'var(--celadon)' : trail.color,
                            color: '#fff',
                            fontSize: 10,
                            fontWeight: 800,
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          {done ? <Check size={11} /> : idx + 1}
                        </span>
                        <span style={{ fontWeight: 700, flex: 1 }}>{stop.name}</span>
                        <span style={{ fontSize: 10.5, color: 'var(--ink-subtle)' }}>
                          {stop.city.split(' ')[0]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
