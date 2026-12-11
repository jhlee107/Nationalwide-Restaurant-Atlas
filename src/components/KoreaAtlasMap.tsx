import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Maximize2, Minus, Plus } from 'lucide-react';
import {
  KOREA_PROVINCE_SHAPES,
  MAP_HEIGHT,
  MAP_WIDTH,
  REGIONS,
  project,
} from '../data/koreaMap';
import { FOOD_CATEGORIES, isYouTubeChannel } from '../data/restaurants';
import { CulinaryTrail, RegionCode, Restaurant, UserNote } from '../types';

interface KoreaAtlasMapProps {
  restaurants: Restaurant[];
  allRestaurants: Restaurant[];
  userNotes: Record<string, UserNote>;
  selectedRegion: RegionCode | 'all';
  selectedRestaurantId: string | null;
  hoveredRestaurantId: string | null;
  activeTrail: CulinaryTrail | null;
  onSelectRegion: (region: RegionCode | 'all') => void;
  onSelectRestaurant: (restaurant: Restaurant) => void;
  onHoverRestaurant: (id: string | null) => void;
}

interface ViewBoxState {
  x: number;
  y: number;
  w: number;
  h: number;
}

// Frame mainland + Jeju + Ulleungdo/Dokdo crisply
const DEFAULT_VIEWBOX: ViewBoxState = {
  x: 10,
  y: 12,
  w: MAP_WIDTH - 20,
  h: MAP_HEIGHT - 16,
};

const CATEGORY_COLOR_MAP: Record<string, string> = Object.fromEntries(
  FOOD_CATEGORIES.map((c) => [c.id, c.color])
);

interface MapCluster {
  id: string;
  x: number;
  y: number;
  items: Restaurant[];
  totalTv: number;
}

export const KoreaAtlasMap: React.FC<KoreaAtlasMapProps> = ({
  restaurants,
  allRestaurants,
  userNotes,
  selectedRegion,
  selectedRestaurantId,
  hoveredRestaurantId,
  activeTrail,
  onSelectRegion,
  onSelectRestaurant,
  onHoverRestaurant,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [viewBox, setViewBox] = useState<ViewBoxState>(DEFAULT_VIEWBOX);
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ clientX: number; clientY: number; vb: ViewBoxState } | null>(
    null
  );
  const [hoveredRegion, setHoveredRegion] = useState<RegionCode | null>(null);
  const [hoveredCluster, setHoveredCluster] = useState<MapCluster | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number } | null>(null);

  // Region stats including total media count
  const regionStats = useMemo(() => {
    const stats: Record<string, { total: number; visited: number; tvSum: number }> = {};
    for (const r of allRestaurants) {
      if (!stats[r.region]) stats[r.region] = { total: 0, visited: 0, tvSum: 0 };
      stats[r.region].total += 1;
      stats[r.region].tvSum += r.tvCount;
      if (userNotes[r.id]?.visited) stats[r.region].visited += 1;
    }
    return stats;
  }, [allRestaurants, userNotes]);

  // Smoothly focus viewBox using exact KOSTAT province bounds when region changes
  useEffect(() => {
    if (selectedRegion === 'all') {
      setViewBox(DEFAULT_VIEWBOX);
      return;
    }
    const shape = KOREA_PROVINCE_SHAPES.find((s) => s.code === selectedRegion);
    if (!shape) return;

    const meta = REGIONS[selectedRegion];
    const [cx, cy] = project(meta.center.lat, meta.center.lng);

    const isMetro = shape.layer === 'metro';
    const rawW = shape.bounds.maxX - shape.bounds.minX;
    const rawH = shape.bounds.maxY - shape.bounds.minY;

    // For islands-heavy provinces like Incheon/Gyeongbuk/Jeonnam, focus nicely around core center
    const span = isMetro
      ? Math.max(95, Math.min(220, Math.max(rawW, rawH) * 1.9))
      : Math.max(240, Math.min(440, Math.max(rawW, rawH) * 1.25));

    const w = span;
    const h = (span / MAP_WIDTH) * MAP_HEIGHT;
    const targetX = selectedRegion === 'incheon' || selectedRegion === 'gyeongbuk' ? cx : (shape.bounds.minX + shape.bounds.maxX) / 2;
    const targetY = selectedRegion === 'incheon' || selectedRegion === 'gyeongbuk' ? cy : (shape.bounds.minY + shape.bounds.maxY) / 2;

    setViewBox({
      x: targetX - w / 2,
      y: targetY - h / 2,
      w,
      h,
    });
  }, [selectedRegion]);

  const zoomBy = (factor: number, focusX?: number, focusY?: number) => {
    setViewBox((prev) => {
      const nextW = Math.max(70, Math.min(MAP_WIDTH * 1.15, prev.w * factor));
      const nextH = (nextW / MAP_WIDTH) * MAP_HEIGHT;
      const cx = focusX ?? prev.x + prev.w / 2;
      const cy = focusY ?? prev.y + prev.h / 2;
      return {
        x: cx - nextW / 2,
        y: cy - nextH / 2,
        w: nextW,
        h: nextH,
      };
    });
  };

  const resetView = () => {
    setViewBox(DEFAULT_VIEWBOX);
    if (selectedRegion !== 'all') {
      onSelectRegion('all');
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const factor = e.deltaY > 0 ? 1.15 : 0.86;
    zoomBy(factor);
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    setIsDragging(true);
    dragStartRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      vb: viewBox,
    };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      setTooltipPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
    }
    if (!isDragging || !dragStartRef.current || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const dx = e.clientX - dragStartRef.current.clientX;
    const dy = e.clientY - dragStartRef.current.clientY;
    const scaleX = dragStartRef.current.vb.w / rect.width;
    const scaleY = dragStartRef.current.vb.h / rect.height;
    const scale = Math.max(scaleX, scaleY);
    setViewBox({
      ...dragStartRef.current.vb,
      x: dragStartRef.current.vb.x - dx * scale,
      y: dragStartRef.current.vb.y - dy * scale,
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };

  const trailStops = useMemo(() => {
    if (!activeTrail) return [];
    const mapById = new Map(allRestaurants.map((r) => [r.id, r]));
    return activeTrail.restaurantIds
      .map((id) => mapById.get(id))
      .filter((r): r is Restaurant => Boolean(r))
      .map((r, idx) => {
        const [x, y] = project(r.coordinates.lat, r.coordinates.lng);
        return { restaurant: r, x, y, order: idx + 1 };
      });
  }, [activeTrail, allRestaurants]);

  const trailPolylinePath = useMemo(() => {
    if (trailStops.length < 2) return '';
    return trailStops
      .map((stop, i) => `${i === 0 ? 'M' : 'L'}${stop.x},${stop.y}`)
      .join(' ');
  }, [trailStops]);

  const zoomScale = MAP_WIDTH / viewBox.w;
  const invScale = 1 / Math.pow(zoomScale, 0.72);

  // Smart Zoom-Adaptive Clustering for 130+ (or 2,000+) restaurants
  const { singles, clusters } = useMemo(() => {
    // When zoomed in deeply or viewing an active trail or very few restaurants, show all individual pins
    const shouldCluster = !activeTrail && restaurants.length > 22 && zoomScale < 4.5;
    const radiusThreshold = shouldCluster ? Math.max(6, 20 / zoomScale) : 0;

    const projected = restaurants.map((r) => {
      const [x, y] = project(r.coordinates.lat, r.coordinates.lng);
      return { r, x, y };
    });

    if (!shouldCluster) {
      return { singles: projected, clusters: [] as MapCluster[] };
    }

    const used = new Set<number>();
    const outSingles: { r: Restaurant; x: number; y: number }[] = [];
    const outClusters: MapCluster[] = [];

    // Always keep selected or hovered restaurant unclustered so user sees it clearly
    for (let i = 0; i < projected.length; i++) {
      const item = projected[i];
      if (item.r.id === selectedRestaurantId || item.r.id === hoveredRestaurantId) {
        used.add(i);
        outSingles.push(item);
      }
    }

    for (let i = 0; i < projected.length; i++) {
      if (used.has(i)) continue;
      const seed = projected[i];
      const members = [seed];
      used.add(i);

      for (let j = i + 1; j < projected.length; j++) {
        if (used.has(j)) continue;
        const cand = projected[j];
        const dist = Math.hypot(seed.x - cand.x, seed.y - cand.y);
        if (dist <= radiusThreshold) {
          used.add(j);
          members.push(cand);
        }
      }

      if (members.length === 1) {
        outSingles.push(seed);
      } else {
        const avgX = members.reduce((s, m) => s + m.x, 0) / members.length;
        const avgY = members.reduce((s, m) => s + m.y, 0) / members.length;
        const items = members.map((m) => m.r).sort((a, b) => b.tvCount - a.tvCount);
        outClusters.push({
          id: `cluster-${items[0].id}-${items.length}`,
          x: avgX,
          y: avgY,
          items,
          totalTv: items.reduce((s, r) => s + r.tvCount, 0),
        });
      }
    }

    return { singles: outSingles, clusters: outClusters };
  }, [restaurants, activeTrail, zoomScale, selectedRestaurantId, hoveredRestaurantId]);

  const latLines = [34, 35, 36, 37, 38];
  const lngLines = [125, 126, 127, 128, 129, 130, 131];

  const hoveredRestaurant = useMemo(
    () => restaurants.find((r) => r.id === hoveredRestaurantId) || null,
    [restaurants, hoveredRestaurantId]
  );

  // Warm archival choropleth shading by total broadcast/YouTube count
  const getProvinceFill = (code: RegionCode) => {
    const isSelected = selectedRegion === code;
    const isHovered = hoveredRegion === code;
    const stat = regionStats[code] || { total: 0, visited: 0, tvSum: 0 };

    if (isSelected) return '#EBD4B0';
    if (isHovered) return '#F1E1C6';
    if (stat.tvSum >= 180) return '#F1DEC3';
    if (stat.tvSum >= 110) return '#F5E7D2';
    if (stat.tvSum >= 65) return '#F8EFE0';
    return '#FCF8F0';
  };

  const orderedSingles = useMemo(() => {
    return [...singles].sort((a, b) => {
      if (a.r.id === selectedRestaurantId) return 1;
      if (b.r.id === selectedRestaurantId) return -1;
      if (a.r.id === hoveredRestaurantId) return 1;
      if (b.r.id === hoveredRestaurantId) return -1;
      return a.r.tvCount - b.r.tvCount;
    });
  }, [singles, selectedRestaurantId, hoveredRestaurantId]);

  return (
    <div
      ref={containerRef}
      className={`atlas-svg-wrapper ${isDragging ? 'dragging' : ''}`}
      onWheel={handleWheel}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={() => {
        handleMouseUp();
        setHoveredRegion(null);
        setHoveredCluster(null);
      }}
    >
      <svg
        viewBox={`${viewBox.x} ${viewBox.y} ${viewBox.w} ${viewBox.h}`}
        style={{ width: '100%', height: '100%' }}
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          <radialGradient id="oceanGlow" cx="48%" cy="46%" r="60%">
            <stop offset="0%" stopColor="#E6F0F2" />
            <stop offset="65%" stopColor="#D4E3E8" />
            <stop offset="100%" stopColor="#C1D5DC" />
          </radialGradient>
          <filter id="landRelief" x="-8%" y="-8%" width="116%" height="116%">
            <feDropShadow dx="0" dy="3.5" stdDeviation="4.5" floodColor="#1A2C32" floodOpacity="0.18" />
          </filter>
          <filter id="pinShadow" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="1.8" stdDeviation="1.8" floodColor="#1E1A16" floodOpacity="0.34" />
          </filter>
          <pattern id="oceanTexture" width="32" height="32" patternUnits="userSpaceOnUse">
            <path
              d="M0 16 Q8 13 16 16 T32 16"
              fill="none"
              stroke="rgba(45,90,104,0.045)"
              strokeWidth="0.9"
            />
          </pattern>
        </defs>

        {/* Cartographic Ocean Backdrop */}
        <rect
          x={-600}
          y={-600}
          width={MAP_WIDTH + 1200}
          height={MAP_HEIGHT + 1200}
          fill="url(#oceanGlow)"
        />
        <rect
          x={-600}
          y={-600}
          width={MAP_WIDTH + 1200}
          height={MAP_HEIGHT + 1200}
          fill="url(#oceanTexture)"
        />

        {/* Lat / Lng Graticule Lines */}
        <g opacity={0.55}>
          {latLines.map((lat) => {
            const [, y] = project(lat, 126);
            return (
              <g key={`lat-${lat}`}>
                <line
                  x1={-150}
                  x2={MAP_WIDTH + 150}
                  y1={y}
                  y2={y}
                  stroke="rgba(36, 78, 92, 0.14)"
                  strokeWidth={0.7 * invScale}
                  strokeDasharray="3 5"
                />
                <text x={22} y={y - 4} className="graticule-label" fontSize={9.5 * invScale}>
                  {lat}°N
                </text>
              </g>
            );
          })}
          {lngLines.map((lng) => {
            const [x] = project(36, lng);
            return (
              <g key={`lng-${lng}`}>
                <line
                  x1={x}
                  x2={x}
                  y1={-150}
                  y2={MAP_HEIGHT + 150}
                  stroke="rgba(36, 78, 92, 0.14)"
                  strokeWidth={0.7 * invScale}
                  strokeDasharray="3 5"
                />
                <text x={x + 4} y={24} className="graticule-label" fontSize={9.5 * invScale}>
                  {lng}°E
                </text>
              </g>
            );
          })}
        </g>

        {/* Sea Labels */}
        <text x={635} y={325} className="sea-label">
          동 해
        </text>
        <text x={78} y={405} className="sea-label">
          서 해
        </text>
        <text x={450} y={735} className="sea-label">
          남 해
        </text>

        {/* Bathymetric Coastal Water Depth Halos (National Geographic Style) */}
        <g pointerEvents="none" opacity={0.55}>
          {KOREA_PROVINCE_SHAPES.map((shape) => (
            <path
              key={`halo-outer-${shape.code}`}
              d={shape.pathD}
              fill="none"
              stroke="#B2CFD9"
              strokeWidth={18 * invScale}
              strokeLinejoin="round"
            />
          ))}
          {KOREA_PROVINCE_SHAPES.map((shape) => (
            <path
              key={`halo-inner-${shape.code}`}
              d={shape.pathD}
              fill="none"
              stroke="#C9E0E7"
              strokeWidth={8 * invScale}
              strokeLinejoin="round"
            />
          ))}
        </g>

        {/* High-Precision Official KOSTAT 17-Province Landmass */}
        <g filter="url(#landRelief)">
          {KOREA_PROVINCE_SHAPES.map((shape) => {
            const isSelected = selectedRegion === shape.code;
            const isDimmed = selectedRegion !== 'all' && !isSelected;
            return (
              <path
                key={shape.code}
                d={shape.pathD}
                fillRule="evenodd"
                className="province-path"
                opacity={isDimmed ? 0.52 : 1}
                fill={getProvinceFill(shape.code)}
                stroke={isSelected ? '#C84B31' : '#6A6154'}
                strokeWidth={(isSelected ? 1.8 : shape.layer === 'metro' ? 1.05 : 0.85) * invScale}
                strokeLinejoin="round"
                onMouseEnter={() => setHoveredRegion(shape.code)}
                onMouseLeave={() => setHoveredRegion(null)}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectRegion(selectedRegion === shape.code ? 'all' : shape.code);
                }}
              />
            );
          })}
        </g>

        {/* Ulleungdo & Dokdo Cartographic Labels */}
        {(() => {
          const [ux, uy] = project(37.50, 130.86);
          const [dx, dy] = project(37.24, 131.86);
          return (
            <g pointerEvents="none">
              <text x={ux} y={uy + 16 * invScale} fontSize={9 * invScale} fill="#4D5F66" textAnchor="middle" fontWeight={600}>
                울릉도
              </text>
              <text x={dx} y={dy + 14 * invScale} fontSize={8.5 * invScale} fill="#4D5F66" textAnchor="middle" fontWeight={600}>
                독도
              </text>
            </g>
          );
        })()}

        {/* Province Labels */}
        <g pointerEvents="none">
          {Object.values(REGIONS).map((meta) => {
            const [cx, cy] = project(meta.center.lat, meta.center.lng);
            const [ox, oy] = meta.labelOffset || [0, 0];
            const isSelected = selectedRegion === meta.code;
            return (
              <text
                key={`label-${meta.code}`}
                x={cx + ox}
                y={cy + oy}
                className="province-label"
                fontSize={(isSelected ? 12 : 9.8) * invScale}
                fill={isSelected ? '#B8331B' : 'rgba(30, 26, 22, 0.48)'}
                stroke="rgba(255, 253, 248, 0.72)"
                strokeWidth={2.2 * invScale}
                paintOrder="stroke"
              >
                {meta.shortName}
              </text>
            );
          })}
        </g>

        {/* Compass Rose */}
        <g transform="translate(745, 700)" opacity={0.7}>
          <circle r={26} fill="rgba(255,253,248,0.45)" stroke="#2D5A4C" strokeWidth={0.9} strokeDasharray="2 2" />
          <path d="M0,-23 L4.5,-4.5 L0,-9 L-4.5,-4.5 Z" fill="#C84B31" />
          <path d="M0,23 L4.5,4.5 L0,9 L-4.5,4.5 Z" fill="#2D5A4C" />
          <path d="M23,0 L4.5,4.5 L9,0 L4.5,-4.5 Z" fill="#2D5A4C" />
          <path d="M-23,0 L-4.5,4.5 L-9,0 L-4.5,-4.5 Z" fill="#2D5A4C" />
          <text
            x={0}
            y={-30}
            textAnchor="middle"
            fontSize={10.5}
            fontWeight={800}
            fill="#C84B31"
            fontFamily="Georgia, serif"
          >
            N
          </text>
        </g>

        {/* Scale Bar */}
        <g transform="translate(675, 770)" opacity={0.7}>
          <line x1={0} y1={0} x2={122} y2={0} stroke="#1E1A16" strokeWidth={1.3} />
          <line x1={0} y1={-4} x2={0} y2={4} stroke="#1E1A16" strokeWidth={1.3} />
          <line x1={61} y1={-3} x2={61} y2={3} stroke="#1E1A16" strokeWidth={1} />
          <line x1={122} y1={-4} x2={122} y2={4} stroke="#1E1A16" strokeWidth={1.3} />
          <text x={0} y={13} fontSize={8.5} fill="#445258">
            0
          </text>
          <text x={61} y={13} fontSize={8.5} textAnchor="middle" fill="#445258">
            50
          </text>
          <text x={122} y={13} fontSize={8.5} textAnchor="end" fill="#445258">
            100 km
          </text>
        </g>

        {/* Active Culinary Trail Route */}
        {activeTrail && trailPolylinePath && (
          <g>
            <path
              d={trailPolylinePath}
              fill="none"
              stroke="#FFFDF8"
              strokeWidth={5 * invScale}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={0.85}
            />
            <path
              d={trailPolylinePath}
              fill="none"
              stroke={activeTrail.color}
              strokeWidth={2.6 * invScale}
              strokeDasharray={`${7 * invScale} ${7 * invScale}`}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="trail-path-animated"
            />
          </g>
        )}

        {/* Smart Clusters (click to zoom in cleanly) */}
        <g filter="url(#pinShadow)">
          {clusters.map((cluster) => {
            const r = Math.min(18, 10.5 + Math.sqrt(cluster.items.length) * 1.9) * invScale;
            return (
              <g
                key={cluster.id}
                className="pin-group"
                onMouseEnter={() => setHoveredCluster(cluster)}
                onMouseLeave={() => setHoveredCluster(null)}
                onClick={(e) => {
                  e.stopPropagation();
                  setHoveredCluster(null);
                  zoomBy(0.45, cluster.x, cluster.y);
                }}
              >
                <circle
                  cx={cluster.x}
                  cy={cluster.y}
                  r={r + 3.2 * invScale}
                  fill="rgba(200, 75, 49, 0.22)"
                />
                <circle
                  cx={cluster.x}
                  cy={cluster.y}
                  r={r}
                  fill="#1E1A16"
                  stroke="#FFFDF8"
                  strokeWidth={2 * invScale}
                />
                <text
                  x={cluster.x}
                  y={cluster.y + 0.7 * invScale}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill="#FFFDF8"
                  fontSize={9.2 * invScale}
                  fontWeight={800}
                  pointerEvents="none"
                >
                  {cluster.items.length}
                </text>
              </g>
            );
          })}
        </g>

        {/* Individual Restaurant Pins */}
        <g filter="url(#pinShadow)">
          {orderedSingles.map(({ r, x, y }) => {
            const note = userNotes[r.id];
            const isVisited = Boolean(note?.visited);
            const isPorco = Boolean(
              r.personalLabels?.includes('포르코') || note?.labels?.includes('포르코')
            );
            const isSelected = selectedRestaurantId === r.id;
            const isHovered = hoveredRestaurantId === r.id;
            const trailStop = trailStops.find((s) => s.restaurant.id === r.id);

            const fillColor = isPorco ? '#03C75A' : CATEGORY_COLOR_MAP[r.category] || '#5C5449';
            const countSize = Math.min(10.8, 6.2 + Math.sqrt(r.tvCount) * 0.9);
            const baseRadius =
              (isSelected
                ? Math.max(countSize + 2.4, 11.4)
                : isHovered
                  ? countSize + 1.6
                  : isPorco
                    ? Math.max(countSize + 1.2, 8.6)
                    : countSize) * invScale;

            return (
              <g
                key={r.id}
                className="pin-group"
                onMouseEnter={() => onHoverRestaurant(r.id)}
                onMouseLeave={() => onHoverRestaurant(null)}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectRestaurant(r);
                }}
              >
                {(isSelected || isHovered) && (
                  <circle
                    cx={x}
                    cy={y}
                    r={baseRadius * 1.18}
                    fill="none"
                    stroke={isSelected ? '#C84B31' : fillColor}
                    strokeWidth={2 * invScale}
                    className="pin-pulse"
                  />
                )}

                {isPorco && (
                  <circle
                    cx={x}
                    cy={y}
                    r={baseRadius + 2.6 * invScale}
                    fill="none"
                    stroke="#03C75A"
                    strokeWidth={2 * invScale}
                    opacity={0.85}
                  />
                )}

                {isVisited && !isPorco && (
                  <circle
                    cx={x}
                    cy={y}
                    r={baseRadius + 2.3 * invScale}
                    fill="none"
                    stroke="#2D5A4C"
                    strokeWidth={1.8 * invScale}
                  />
                )}

                <circle
                  cx={x}
                  cy={y}
                  r={baseRadius}
                  fill={fillColor}
                  stroke="#FFFDF8"
                  strokeWidth={(isSelected || isHovered ? 2.4 : 1.7) * invScale}
                />

                <text
                  x={x}
                  y={y + 0.6 * invScale}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill="#FFFDF8"
                  fontSize={(r.tvCount >= 10 && !isPorco ? 6.8 : 7.5) * invScale}
                  fontWeight={800}
                  pointerEvents="none"
                >
                  {trailStop ? trailStop.order : isPorco ? 'N' : r.tvCount}
                </text>

                {(isSelected || isHovered || (zoomScale > 3.2 && orderedSingles.length <= 25)) && (
                  <g pointerEvents="none">
                    {(() => {
                      const labelText = `${r.name} · ${r.tvCount}회`;
                      const boxW = (labelText.length * 6.8 + 16) * invScale;
                      return (
                        <>
                          <rect
                            x={x - boxW / 2}
                            y={y - (baseRadius + 22 * invScale)}
                            width={boxW}
                            height={18 * invScale}
                            rx={4.5 * invScale}
                            fill={isSelected ? '#C84B31' : '#1E1A16'}
                            opacity={0.94}
                          />
                          <text
                            x={x}
                            y={y - (baseRadius + 13 * invScale)}
                            textAnchor="middle"
                            dominantBaseline="middle"
                            fill="#FFFDF8"
                            fontSize={8.6 * invScale}
                            fontWeight={700}
                          >
                            {labelText}
                          </text>
                        </>
                      );
                    })()}
                  </g>
                )}
              </g>
            );
          })}
        </g>
      </svg>

      {/* Hover Tooltip for Pin, Cluster, or Province */}
      {tooltipPos && !isDragging && (hoveredRestaurant || hoveredCluster || hoveredRegion) && (
        <div className="map-tooltip" style={{ left: tooltipPos.x, top: tooltipPos.y }}>
          {hoveredRestaurant ? (
            <>
              <div className="map-tooltip-title">
                {hoveredRestaurant.name}{' '}
                <span style={{ color: '#FFB86B', fontSize: 11.5 }}>
                  총 {hoveredRestaurant.tvCount}회
                </span>
              </div>
              <div className="map-tooltip-sub">
                {hoveredRestaurant.category} · {hoveredRestaurant.signatureMenu}
              </div>
              <div className="map-tooltip-sub" style={{ color: '#FFD6D6', marginTop: 3 }}>
                {hoveredRestaurant.tvShows
                  .slice(0, 3)
                  .map((s) => `${isYouTubeChannel(s) ? '▶' : '📺'}${s}`)
                  .join(' · ')}
                {hoveredRestaurant.tvShows.length > 3
                  ? ` 외 ${hoveredRestaurant.tvShows.length - 3}개`
                  : ''}
              </div>
            </>
          ) : hoveredCluster ? (
            <>
              <div className="map-tooltip-title">
                {REGIONS[hoveredCluster.items[0].region].shortName} 권역 맛집{' '}
                {hoveredCluster.items.length}곳
              </div>
              <div className="map-tooltip-sub" style={{ color: '#FFB86B' }}>
                누적 방송·유튜브 {hoveredCluster.totalTv}회
              </div>
              <div className="map-tooltip-sub" style={{ marginTop: 2 }}>
                대표: {hoveredCluster.items.slice(0, 3).map((r) => r.name).join(', ')}
              </div>
              <div className="map-tooltip-sub" style={{ color: '#AEE6D0', marginTop: 2 }}>
                클릭하여 확대 보기
              </div>
            </>
          ) : hoveredRegion ? (
            <>
              <div className="map-tooltip-title">
                {REGIONS[hoveredRegion].name} ({regionStats[hoveredRegion]?.total || 0}곳)
              </div>
              <div className="map-tooltip-sub" style={{ color: '#FFB86B' }}>
                📺 누적 방송·유튜브 {regionStats[hoveredRegion]?.tvSum || 0}회
              </div>
              <div className="map-tooltip-sub">
                대표 미식: {REGIONS[hoveredRegion].specialty}
              </div>
            </>
          ) : null}
        </div>
      )}

      {/* Map Zoom Controls */}
      <div className="map-zoom-controls">
        <button
          className="map-ctrl-btn"
          title="확대"
          onClick={() => zoomBy(0.75)}
          aria-label="확대"
        >
          <Plus size={16} />
        </button>
        <button
          className="map-ctrl-btn"
          title="축소"
          onClick={() => zoomBy(1.32)}
          aria-label="축소"
        >
          <Minus size={16} />
        </button>
        <button
          className="map-ctrl-btn"
          title="전국 전체 보기"
          onClick={resetView}
          aria-label="전국 전체 보기"
        >
          <Maximize2 size={15} />
        </button>
      </div>
    </div>
  );
};
