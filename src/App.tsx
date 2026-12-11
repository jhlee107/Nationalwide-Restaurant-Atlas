import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Bookmark,
  Check,
  Compass,
  Database,
  Download,
  FileSpreadsheet,
  Globe,
  Map as MapIcon,
  Plus,
  RotateCcw,
  Route,
  Search,
  Star,
  Tv,
  Upload,
  Utensils,
  X,
  Youtube,
} from 'lucide-react';
import { AddRestaurantModal } from './components/AddRestaurantModal';
import { KoreaAtlasMap } from './components/KoreaAtlasMap';
import { NaverBookmarkModal, PORCO_LABEL } from './components/NaverBookmarkModal';
import { NaverRoadMap } from './components/NaverRoadMap';
import { RestaurantDetailDrawer } from './components/RestaurantDetailDrawer';
import { TrailsPanel } from './components/TrailsPanel';
import { REGION_LIST, REGIONS } from './data/koreaMap';
import {
  FOOD_CATEGORIES,
  INITIAL_RESTAURANTS,
  TV_PROGRAMS,
  YOUTUBE_CHANNELS,
  getTvTier,
  isMukbangChannel,
  isYouTubeChannel,
} from './data/restaurants';
import { CulinaryTrail, FoodCategory, RegionCode, Restaurant, UserNote } from './types';
import {
  DEFAULT_USER_NOTE,
  exportAtlasAsCSV,
  exportAtlasAsJSON,
  loadCustomRestaurants,
  loadUserNotes,
  parseImportedCSV,
  parseImportedJSON,
  saveCustomRestaurants,
  saveUserNotes,
} from './utils/storage';

type StatusFilter = 'all' | 'visited' | 'bookmarked' | 'porco';
type TvTierFilter = 'all' | 'legend' | 'verified' | 'local';
type SortKey = 'tvDesc' | 'tvAsc' | 'rating' | 'region' | 'priceAsc';
type MapMode = 'atlas' | 'street';

export function App() {
  const [customRestaurants, setCustomRestaurants] = useState<Restaurant[]>(() =>
    loadCustomRestaurants()
  );
  const [userNotes, setUserNotes] = useState<Record<string, UserNote>>(() => loadUserNotes());

  // Filters & navigation state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRegion, setSelectedRegion] = useState<RegionCode | 'all'>('all');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<FoodCategory | 'all'>('all');
  const [selectedTvShow, setSelectedTvShow] = useState<string>('all');
  const [tvTierFilter, setTvTierFilter] = useState<TvTierFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sortKey, setSortKey] = useState<SortKey>('tvDesc');

  // Map & selection state
  const [mapMode, setMapMode] = useState<MapMode>('atlas');
  const [selectedRestaurantId, setSelectedRestaurantId] = useState<string | null>(null);
  const [hoveredRestaurantId, setHoveredRestaurantId] = useState<string | null>(null);
  const [activeTrail, setActiveTrail] = useState<CulinaryTrail | null>(null);
  const [showTrailsPanel, setShowTrailsPanel] = useState(false);

  // Modals & Menus
  const [showAddModal, setShowAddModal] = useState(false);
  const [showPorcoModal, setShowPorcoModal] = useState(false);
  const [editingRestaurant, setEditingRestaurant] = useState<Restaurant | null>(null);
  const [showDataMenu, setShowDataMenu] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(60);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 2600);
  };

  useEffect(() => {
    saveCustomRestaurants(customRestaurants);
  }, [customRestaurants]);

  useEffect(() => {
    saveUserNotes(userNotes);
  }, [userNotes]);

  const allRestaurants = useMemo(
    () => [...customRestaurants, ...INITIAL_RESTAURANTS],
    [customRestaurants]
  );

  // Collect grouped YouTube channels & TV programs across built-in + custom restaurants
  const { youtubeOptions, tvOptions } = useMemo(() => {
    const ytSet = new Set<string>(YOUTUBE_CHANNELS);
    const tvSet = new Set<string>(TV_PROGRAMS);
    for (const r of allRestaurants) {
      for (const s of r.tvShows) {
        if (isYouTubeChannel(s)) ytSet.add(s);
        else tvSet.add(s);
      }
    }
    return {
      youtubeOptions: Array.from(ytSet),
      tvOptions: Array.from(tvSet),
    };
  }, [allRestaurants]);

  // Overall broadcast & conquest progress stats
  const conquestStats = useMemo(() => {
    const visitedIds = new Set(
      Object.entries(userNotes)
        .filter(([, n]) => n.visited)
        .map(([id]) => id)
    );
    const visitedCount = allRestaurants.filter((r) => visitedIds.has(r.id)).length;
    const bookmarkedCount = allRestaurants.filter((r) => userNotes[r.id]?.bookmarked).length;
    const conqueredRegions = new Set(
      allRestaurants.filter((r) => visitedIds.has(r.id)).map((r) => r.region)
    ).size;
    const distinctMunicipalities = new Set(
      allRestaurants.map((r) => `${r.region}:${r.city.trim().split(/\s+/)[0] || r.city}`)
    ).size;
    const totalTvAppearances = allRestaurants.reduce((acc, r) => acc + r.tvCount, 0);
    const pct =
      allRestaurants.length > 0 ? Math.round((visitedCount / allRestaurants.length) * 100) : 0;
    return {
      visitedCount,
      bookmarkedCount,
      conqueredRegions,
      distinctMunicipalities,
      totalTvAppearances,
      total: allRestaurants.length,
      pct,
    };
  }, [allRestaurants, userNotes]);

  // Counts per region & per food category
  const countsByRegion = useMemo(() => {
    const map: Record<string, number> = {};
    for (const r of allRestaurants) {
      map[r.region] = (map[r.region] || 0) + 1;
    }
    return map;
  }, [allRestaurants]);

  const countsByCategory = useMemo(() => {
    const map: Record<string, number> = {};
    for (const r of allRestaurants) {
      if (selectedRegion !== 'all' && r.region !== selectedRegion) continue;
      map[r.category] = (map[r.category] || 0) + 1;
    }
    return map;
  }, [allRestaurants, selectedRegion]);

  // Extract municipality (시/군/구) list for the selected province
  const districtsInRegion = useMemo(() => {
    if (selectedRegion === 'all') return [];
    const counts = new Map<string, number>();
    for (const r of allRestaurants) {
      if (r.region !== selectedRegion) continue;
      const district = r.city.trim().split(/\s+/)[0] || r.city;
      counts.set(district, (counts.get(district) || 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [allRestaurants, selectedRegion]);

  // Reset district when province changes
  useEffect(() => {
    setSelectedDistrict('all');
  }, [selectedRegion]);

  // Reset visible card window when filter or sort changes
  useEffect(() => {
    setVisibleCount(60);
  }, [
    searchQuery,
    selectedRegion,
    selectedDistrict,
    selectedCategory,
    selectedTvShow,
    tvTierFilter,
    statusFilter,
    sortKey,
    activeTrail,
  ]);

  const porcoCount = useMemo(
    () =>
      allRestaurants.filter(
        (r) =>
          r.personalLabels?.includes(PORCO_LABEL) ||
          userNotes[r.id]?.labels?.includes(PORCO_LABEL)
      ).length,
    [allRestaurants, userNotes]
  );

  // Filtered & sorted list
  const filteredRestaurants = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const trailIdSet = activeTrail ? new Set(activeTrail.restaurantIds) : null;

    const list = allRestaurants.filter((r) => {
      if (trailIdSet && !trailIdSet.has(r.id)) return false;
      if (selectedRegion !== 'all' && r.region !== selectedRegion) return false;
      if (selectedDistrict !== 'all') {
        const district = r.city.trim().split(/\s+/)[0] || r.city;
        if (district !== selectedDistrict) return false;
      }
      if (selectedCategory !== 'all' && r.category !== selectedCategory) return false;
      if (selectedTvShow === '__youtube_all__') {
        if (!r.tvShows.some(isYouTubeChannel)) return false;
      } else if (selectedTvShow === '__mukbang__') {
        if (!r.tvShows.some(isMukbangChannel)) return false;
      } else if (selectedTvShow === '__tv_only__') {
        if (!r.tvShows.some((s) => !isYouTubeChannel(s))) return false;
      } else if (selectedTvShow !== 'all' && !r.tvShows.includes(selectedTvShow)) {
        return false;
      }

      if (tvTierFilter === 'legend' && r.tvCount < 18) return false;
      if (tvTierFilter === 'verified' && (r.tvCount < 10 || r.tvCount >= 18)) return false;
      if (tvTierFilter === 'local' && r.tvCount >= 10) return false;

      const note = userNotes[r.id];
      const isPorco = Boolean(
        r.personalLabels?.includes(PORCO_LABEL) || note?.labels?.includes(PORCO_LABEL)
      );
      if (statusFilter === 'visited' && !note?.visited) return false;
      if (statusFilter === 'bookmarked' && !note?.bookmarked) return false;
      if (statusFilter === 'porco' && !isPorco) return false;

      if (q) {
        const regionMeta = REGIONS[r.region];
        const haystack = [
          r.name,
          r.city,
          regionMeta.name,
          regionMeta.shortName,
          r.category,
          r.signatureMenu,
          r.story,
          r.address,
          ...r.tags,
          ...r.tvShows,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    if (activeTrail) {
      const orderMap = new Map(activeTrail.restaurantIds.map((id, idx) => [id, idx]));
      return [...list].sort(
        (a, b) => (orderMap.get(a.id) ?? 99) - (orderMap.get(b.id) ?? 99)
      );
    }

    return [...list].sort((a, b) => {
      if (sortKey === 'tvDesc') return b.tvCount - a.tvCount || b.rating - a.rating;
      if (sortKey === 'tvAsc') return a.tvCount - b.tvCount || b.rating - a.rating;
      if (sortKey === 'rating') return b.rating - a.rating || b.tvCount - a.tvCount;
      if (sortKey === 'region') {
        return REGIONS[a.region].shortName.localeCompare(REGIONS[b.region].shortName, 'ko');
      }
      if (sortKey === 'priceAsc') return a.priceTier - b.priceTier || b.tvCount - a.tvCount;
      return b.tvCount - a.tvCount;
    });
  }, [
    allRestaurants,
    searchQuery,
    selectedRegion,
    selectedDistrict,
    selectedCategory,
    selectedTvShow,
    tvTierFilter,
    statusFilter,
    sortKey,
    userNotes,
    activeTrail,
  ]);

  const filteredTvTotal = useMemo(
    () => filteredRestaurants.reduce((sum, r) => sum + r.tvCount, 0),
    [filteredRestaurants]
  );

  const selectedRestaurant = useMemo(
    () => allRestaurants.find((r) => r.id === selectedRestaurantId) || null,
    [allRestaurants, selectedRestaurantId]
  );

  // Handlers
  const handleUpdateNote = (id: string, next: UserNote) => {
    setUserNotes((prev) => ({ ...prev, [id]: next }));
  };

  const handleQuickToggleVisited = (e: React.MouseEvent, r: Restaurant) => {
    e.stopPropagation();
    const cur = userNotes[r.id] || DEFAULT_USER_NOTE;
    const nextVisited = !cur.visited;
    handleUpdateNote(r.id, {
      ...cur,
      visited: nextVisited,
      visitDate:
        nextVisited && !cur.visitDate
          ? new Date().toISOString().slice(0, 10)
          : cur.visitDate,
    });
    showToast(
      nextVisited ? `'${r.name}' 방문 도장을 찍었습니다!` : `'${r.name}' 방문 표시를 해제했습니다.`
    );
  };

  const handleQuickToggleBookmark = (e: React.MouseEvent, r: Restaurant) => {
    e.stopPropagation();
    const cur = userNotes[r.id] || DEFAULT_USER_NOTE;
    const next = !cur.bookmarked;
    handleUpdateNote(r.id, { ...cur, bookmarked: next });
    showToast(
      next
        ? `'${r.name}'을(를) 가고 싶은 곳에 저장했습니다.`
        : `'${r.name}' 찜을 해제했습니다.`
    );
  };

  const handleSaveCustomRestaurant = (restaurant: Restaurant) => {
    setCustomRestaurants((prev) => {
      const exists = prev.some((item) => item.id === restaurant.id);
      if (exists) {
        return prev.map((item) => (item.id === restaurant.id ? restaurant : item));
      }
      return [restaurant, ...prev];
    });
    setShowAddModal(false);
    setEditingRestaurant(null);
    setSelectedRestaurantId(restaurant.id);
    setSelectedRegion(restaurant.region);
    showToast(
      editingRestaurant
        ? `'${restaurant.name}' 정보를 수정했습니다.`
        : `'${restaurant.name}'을(를) 아틀라스에 등록했습니다!`
    );
  };

  const handleDeleteCustomRestaurant = (id: string) => {
    setCustomRestaurants((prev) => prev.filter((item) => item.id !== id));
    if (selectedRestaurantId === id) setSelectedRestaurantId(null);
    showToast('등록한 맛집을 삭제했습니다.');
  };

  const handleImportPorcoSpots = (
    newSpots: Restaurant[],
    matchedIds: string[],
    memoById: Record<string, string>
  ) => {
    if (newSpots.length > 0) {
      setCustomRestaurants((prev) => {
        const existingKeys = new Set(prev.map((p) => `${p.region}:${p.name.replace(/\s+/g, '')}`));
        const fresh = newSpots.filter(
          (s) => !existingKeys.has(`${s.region}:${s.name.replace(/\s+/g, '')}`)
        );
        return [...fresh, ...prev];
      });
    }
    if (matchedIds.length > 0) {
      setUserNotes((prev) => {
        const next = { ...prev };
        for (const id of matchedIds) {
          const cur = next[id] || { ...DEFAULT_USER_NOTE };
          const labels = Array.from(new Set([...(cur.labels || []), PORCO_LABEL]));
          next[id] = {
            ...cur,
            labels,
            memo: memoById[id] ? (cur.memo ? `${cur.memo}\n[포르코] ${memoById[id]}` : memoById[id]) : cur.memo,
          };
        }
        return next;
      });
    }
    const total = newSpots.length + matchedIds.length;
    showToast(
      `네이버 '${PORCO_LABEL}' 식당 ${total}곳 반영 완료! (신규 ${newSpots.length} · 기존 방송맛집 병합 ${matchedIds.length})`
    );
  };

  const handleTogglePorcoLabel = (r: Restaurant) => {
    if (r.isCustom && r.personalLabels?.includes(PORCO_LABEL)) {
      setCustomRestaurants((prev) => prev.filter((item) => item.id !== r.id));
      showToast(`'${r.name}'을(를) '${PORCO_LABEL}' 목록에서 제거했습니다.`);
      return;
    }
    const cur = userNotes[r.id] || DEFAULT_USER_NOTE;
    const curLabels = cur.labels || [];
    const nextLabels = curLabels.includes(PORCO_LABEL)
      ? curLabels.filter((l) => l !== PORCO_LABEL)
      : [...curLabels, PORCO_LABEL];
    handleUpdateNote(r.id, { ...cur, labels: nextLabels });
    showToast(
      nextLabels.includes(PORCO_LABEL)
        ? `'${r.name}'에 '${PORCO_LABEL}' 라벨을 추가했습니다.`
        : `'${r.name}'의 '${PORCO_LABEL}' 라벨을 해제했습니다.`
    );
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isCsv = file.name.toLowerCase().endsWith('.csv');
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = String(reader.result || '');
        if (isCsv) {
          const importedList = parseImportedCSV(text);
          if (importedList.length === 0) {
            showToast('CSV에서 유효한 맛집 데이터를 찾지 못했습니다.');
            return;
          }
          setCustomRestaurants((prev) => {
            const existingNames = new Set(prev.map((p) => `${p.region}:${p.name}`));
            const fresh = importedList.filter(
              (c) => !existingNames.has(`${c.region}:${c.name}`)
            );
            return [...fresh, ...prev];
          });
          showToast(`CSV에서 맛집 ${importedList.length}곳을 불러왔습니다!`);
        } else {
          const result = parseImportedJSON(text);
          setCustomRestaurants((prev) => {
            const existingIds = new Set(prev.map((p) => p.id));
            return [
              ...result.customRestaurants.filter((c) => !existingIds.has(c.id)),
              ...prev,
            ];
          });
          setUserNotes((prev) => ({ ...prev, ...result.userNotes }));
          showToast(
            `JSON 백업을 불러왔습니다! (커스텀 맛집 ${result.customRestaurants.length}곳)`
          );
        }
      } catch {
        showToast('지원되는 JSON 또는 CSV 파일 형식이 아닙니다.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
    setShowDataMenu(false);
  };

  const handleSelectTrail = (trail: CulinaryTrail | null) => {
    setActiveTrail(trail);
    if (trail) {
      setSelectedRegion('all');
      setSelectedCategory('all');
      setSelectedTvShow('all');
      setTvTierFilter('all');
      setStatusFilter('all');
      showToast(`'${trail.title}' 코스를 지도에 표시합니다.`);
    }
  };

  const handleFilterByShowFromDrawer = (showName: string) => {
    setActiveTrail(null);
    setSelectedRegion('all');
    setSelectedTvShow(showName);
    showToast(`'${showName}'에 소개된 전국 맛집만 표시합니다.`);
  };

  const resetAllFilters = () => {
    setSearchQuery('');
    setSelectedRegion('all');
    setSelectedDistrict('all');
    setSelectedCategory('all');
    setSelectedTvShow('all');
    setTvTierFilter('all');
    setStatusFilter('all');
    setActiveTrail(null);
  };

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedRegion !== 'all' ||
    selectedDistrict !== 'all' ||
    selectedCategory !== 'all' ||
    selectedTvShow !== 'all' ||
    tvTierFilter !== 'all' ||
    statusFilter !== 'all' ||
    activeTrail !== null;

  return (
    <div className="atlas-app">
      {/* Editorial Masthead */}
      <header className="atlas-header">
        <div className="brand-block">
          <div className="brand-seal">味</div>
          <div className="brand-titles">
            <h1 className="brand-title">전국 방송 맛집 아틀라스</h1>
            <span className="brand-subtitle">Korea Broadcast Culinary Atlas · 17 Provinces</span>
          </div>
        </div>

        {/* Nationwide Broadcast & Conquest Stats */}
        <div className="conquest-bar" title="전국 누적 방송 소개 횟수 및 방문 정복 현황">
          <div className="conquest-stat">
            <Tv size={14} color="#C84B31" />
            <span>
              <strong>{conquestStats.total.toLocaleString()}</strong>곳 ·{' '}
              <strong>{conquestStats.distinctMunicipalities}</strong>개 시·군·구 · 누적{' '}
              <strong>{conquestStats.totalTvAppearances.toLocaleString()}</strong>회
            </span>
          </div>
          <span style={{ color: 'var(--border-strong)' }}>|</span>
          <div className="conquest-stat">
            <Award size={14} color="#2D5A4C" />
            <span>
              방문 <strong>{conquestStats.visitedCount}</strong>/{conquestStats.total}
            </span>
          </div>
          <div className="conquest-meter">
            <div className="conquest-meter-fill" style={{ width: `${conquestStats.pct}%` }} />
          </div>
        </div>

        {/* Header Actions */}
        <div className="header-actions">
          <button
            className="btn"
            style={{
              borderColor: '#03C75A',
              color: '#028A3D',
              fontWeight: 800,
              background: porcoCount > 0 ? 'rgba(3,199,90,0.08)' : undefined,
            }}
            onClick={() => setShowPorcoModal(true)}
            title="네이버 지도 '포르코' 폴더 식당 연동 및 관리"
          >
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: 16,
                height: 16,
                borderRadius: 4,
                background: '#03C75A',
                color: '#fff',
                fontSize: 10,
                fontWeight: 900,
              }}
            >
              N
            </span>
            포르코 {porcoCount > 0 ? `(${porcoCount})` : '연동'}
          </button>

          <button
            className={`btn ${showTrailsPanel || activeTrail ? 'btn-active' : ''}`}
            onClick={() => setShowTrailsPanel((v) => !v)}
          >
            <Compass size={14} />
            미식 코스
          </button>

          <div className="dropdown-anchor">
            <button
              className="btn"
              onClick={() => setShowDataMenu((v) => !v)}
              aria-expanded={showDataMenu}
            >
              <Database size={14} />
              백업·내보내기
            </button>

            {showDataMenu && (
              <div className="dropdown-menu">
                <button
                  className="dropdown-item"
                  onClick={() => {
                    exportAtlasAsJSON(allRestaurants, userNotes);
                    setShowDataMenu(false);
                    showToast('아틀라스 JSON 백업 파일을 다운로드했습니다.');
                  }}
                >
                  <Download size={14} /> JSON 백업 내보내기
                </button>
                <button
                  className="dropdown-item"
                  onClick={() => {
                    exportAtlasAsCSV(allRestaurants, userNotes);
                    setShowDataMenu(false);
                    showToast('엑셀용 CSV 리스트를 다운로드했습니다.');
                  }}
                >
                  <FileSpreadsheet size={14} /> 엑셀(CSV) 내보내기
                </button>
                <button
                  className="dropdown-item"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload size={14} /> JSON / 공공CSV 불러오기
                </button>
              </div>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,.csv,application/json,text/csv"
              style={{ display: 'none' }}
              onChange={handleImportFile}
            />
          </div>

          <button
            className="btn btn-primary"
            onClick={() => {
              setEditingRestaurant(null);
              setShowAddModal(true);
            }}
          >
            <Plus size={15} />
            맛집 등록
          </button>
        </div>
      </header>

      {/* Main Split Workspace */}
      <main className="atlas-workspace">
        {/* Left Explorer Pane */}
        <section className="explorer-pane" aria-label="맛집 검색 및 분류">
          <div className="explorer-controls">
            {/* Search Input */}
            <div className="search-box">
              <Search size={15} className="search-icon" />
              <input
                className="search-input"
                type="text"
                placeholder="가게명, 또간집·먹을텐데·쯔양·백반기행, 메뉴, 지역 검색"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button
                  className="search-clear"
                  onClick={() => setSearchQuery('')}
                  aria-label="검색어 지우기"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Food Category Filter Strip (Primary Classification) */}
            <div>
              <div className="filter-section-label">음식 종류별 분류</div>
              <div className="chip-row" aria-label="음식 종류별 분류">
                <button
                  className={`chip ${selectedCategory === 'all' ? 'active' : ''}`}
                  onClick={() => setSelectedCategory('all')}
                >
                  전체{' '}
                  <span className="chip-count">
                    {selectedRegion === 'all'
                      ? allRestaurants.length
                      : countsByRegion[selectedRegion] || 0}
                  </span>
                </button>
                {FOOD_CATEGORIES.map((c) => {
                  const isActive = selectedCategory === c.id;
                  return (
                    <button
                      key={c.id}
                      className={`chip ${isActive ? 'active' : ''}`}
                      style={
                        isActive
                          ? { background: c.color, borderColor: c.color, color: '#fffdf8' }
                          : undefined
                      }
                      onClick={() => setSelectedCategory(isActive ? 'all' : c.id)}
                    >
                      <span
                        className="cat-dot"
                        style={{ background: isActive ? '#fffdf8' : c.color }}
                      />
                      <span>{c.emoji}</span> {c.label}
                      <span className="chip-count">{countsByCategory[c.id] || 0}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Region Filter Strip */}
            <div className="chip-row" role="tablist" aria-label="지역 필터">
              <button
                className={`chip ${selectedRegion === 'all' ? 'active' : ''}`}
                onClick={() => setSelectedRegion('all')}
              >
                전국 17시·도
              </button>
              {REGION_LIST.map((r) => (
                <button
                  key={r.code}
                  className={`chip ${selectedRegion === r.code ? 'accent-active' : ''}`}
                  onClick={() => {
                    setActiveTrail(null);
                    setSelectedRegion(selectedRegion === r.code ? 'all' : r.code);
                  }}
                >
                  {r.shortName}{' '}
                  <span className="chip-count">{countsByRegion[r.code] || 0}</span>
                </button>
              ))}
            </div>

            {/* Municipality (시/군/구) Drill-Down Strip when a province is selected */}
            {districtsInRegion.length > 0 && (
              <div className="chip-row" aria-label="기초자치단체 시군구 필터">
                <button
                  className={`chip ${selectedDistrict === 'all' ? 'active' : ''}`}
                  onClick={() => setSelectedDistrict('all')}
                >
                  {REGIONS[selectedRegion as RegionCode].shortName} 전체
                </button>
                {districtsInRegion.map(([dist, cnt]) => (
                  <button
                    key={dist}
                    className={`chip ${selectedDistrict === dist ? 'accent-active' : ''}`}
                    onClick={() =>
                      setSelectedDistrict(selectedDistrict === dist ? 'all' : dist)
                    }
                  >
                    {dist} <span className="chip-count">{cnt}</span>
                  </button>
                ))}
              </div>
            )}

            {/* Quick YouTube & Media Channel Chips */}
            <div className="chip-row" aria-label="유튜브 및 방송 빠른 필터">
              <button
                className={`chip porco-quick-chip ${statusFilter === 'porco' ? 'porco-active' : ''}`}
                onClick={() => {
                  setActiveTrail(null);
                  setStatusFilter(statusFilter === 'porco' ? 'all' : 'porco');
                }}
              >
                <strong>N</strong> {PORCO_LABEL}
                <span className="chip-count">{porcoCount}</span>
              </button>
              <button
                className={`chip yt-quick-chip ${selectedTvShow === '풍자 또간집' ? 'yt-active' : ''}`}
                onClick={() => {
                  setActiveTrail(null);
                  setSelectedTvShow(selectedTvShow === '풍자 또간집' ? 'all' : '풍자 또간집');
                }}
              >
                <Youtube size={12} /> 풍자 또간집
              </button>
              <button
                className={`chip yt-quick-chip ${
                  selectedTvShow === '성시경의 먹을텐데' ? 'yt-active' : ''
                }`}
                onClick={() => {
                  setActiveTrail(null);
                  setSelectedTvShow(
                    selectedTvShow === '성시경의 먹을텐데' ? 'all' : '성시경의 먹을텐데'
                  );
                }}
              >
                <Youtube size={12} /> 먹을텐데
              </button>
              <button
                className={`chip yt-quick-chip ${selectedTvShow === '__mukbang__' ? 'yt-active' : ''}`}
                onClick={() => {
                  setActiveTrail(null);
                  setSelectedTvShow(selectedTvShow === '__mukbang__' ? 'all' : '__mukbang__');
                }}
              >
                <Youtube size={12} /> 유튜브 먹방
              </button>
              <button
                className={`chip yt-quick-chip ${
                  selectedTvShow === '__youtube_all__' ? 'yt-active' : ''
                }`}
                onClick={() => {
                  setActiveTrail(null);
                  setSelectedTvShow(
                    selectedTvShow === '__youtube_all__' ? 'all' : '__youtube_all__'
                  );
                }}
              >
                <Youtube size={12} /> 유튜브 전체
              </button>
            </div>

            {/* Broadcast & YouTube Selector + Sort */}
            <div className="tv-filter-bar">
              <div className="tv-select-wrap">
                {selectedTvShow !== 'all' &&
                (selectedTvShow === '__youtube_all__' ||
                  selectedTvShow === '__mukbang__' ||
                  isYouTubeChannel(selectedTvShow)) ? (
                  <Youtube size={14} color="#CC181E" />
                ) : (
                  <Tv size={13} color="#C84B31" />
                )}
                <select
                  className="tv-select"
                  value={selectedTvShow}
                  onChange={(e) => {
                    setActiveTrail(null);
                    setSelectedTvShow(e.target.value);
                  }}
                  aria-label="유튜브 및 방송 프로그램 필터"
                >
                  <option value="all">전체 TV 방송 · 유튜브</option>
                  <option value="__youtube_all__">▶ 유튜브 전체 (또간집·먹을텐데·먹방)</option>
                  <option value="__mukbang__">▶ 유튜브 먹방 (쯔양·히밥·입짧은햇님)</option>
                  <optgroup label="▶ 유튜브 채널">
                    {youtubeOptions.map((show) => (
                      <option key={show} value={show}>
                        ▶ {show}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="📺 TV 방송 프로그램">
                    {tvOptions.map((show) => (
                      <option key={show} value={show}>
                        📺 {show}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </div>

              <select
                className="sort-select"
                value={sortKey}
                onChange={(e) => setSortKey(e.target.value as SortKey)}
                aria-label="정렬 기준"
              >
                <option value="tvDesc">소개 많은순</option>
                <option value="tvAsc">소개 적은순</option>
                <option value="rating">평점 높은순</option>
                <option value="region">지역순</option>
                <option value="priceAsc">가격 낮은순</option>
              </select>
            </div>

            {/* Broadcast Frequency & Personal Status Pills */}
            <div className="subfilter-bar">
              <div className="status-pills">
                <button
                  className={`mini-pill ${tvTierFilter === 'all' ? 'active' : ''}`}
                  onClick={() => setTvTierFilter('all')}
                >
                  횟수 전체
                </button>
                <button
                  className={`mini-pill ${tvTierFilter === 'legend' ? 'active' : ''}`}
                  onClick={() =>
                    setTvTierFilter(tvTierFilter === 'legend' ? 'all' : 'legend')
                  }
                >
                  18회+
                </button>
                <button
                  className={`mini-pill ${tvTierFilter === 'verified' ? 'active' : ''}`}
                  onClick={() =>
                    setTvTierFilter(tvTierFilter === 'verified' ? 'all' : 'verified')
                  }
                >
                  10~17회
                </button>
                <button
                  className={`mini-pill ${tvTierFilter === 'local' ? 'active' : ''}`}
                  onClick={() =>
                    setTvTierFilter(tvTierFilter === 'local' ? 'all' : 'local')
                  }
                >
                  9회 이하
                </button>
              </div>

              <div className="status-pills">
                <button
                  className={`mini-pill ${statusFilter === 'visited' ? 'active' : ''}`}
                  onClick={() =>
                    setStatusFilter(statusFilter === 'visited' ? 'all' : 'visited')
                  }
                >
                  <Check size={11} /> 방문
                </button>
                <button
                  className={`mini-pill ${statusFilter === 'bookmarked' ? 'active' : ''}`}
                  onClick={() =>
                    setStatusFilter(statusFilter === 'bookmarked' ? 'all' : 'bookmarked')
                  }
                >
                  <Bookmark size={11} /> 찜
                </button>
              </div>
            </div>
          </div>

          {/* Count & Reset Bar */}
          <div className="list-meta-bar">
            <span>
              맛집 <strong>{filteredRestaurants.length}</strong>곳 · 누적 방송{' '}
              <strong style={{ color: 'var(--accent)' }}>{filteredTvTotal}회</strong>
            </span>
            {hasActiveFilters && (
              <button
                onClick={resetAllFilters}
                style={{
                  border: 'none',
                  background: 'transparent',
                  color: 'var(--accent)',
                  fontSize: 11.5,
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <RotateCcw size={11} /> 초기화
              </button>
            )}
          </div>

          {/* Scrollable Editorial Restaurant Cards (Virtualized Window) */}
          <div
            className="restaurant-list"
            onScroll={(e) => {
              const el = e.currentTarget;
              if (
                visibleCount < filteredRestaurants.length &&
                el.scrollTop + el.clientHeight >= el.scrollHeight - 280
              ) {
                setVisibleCount((c) => Math.min(filteredRestaurants.length, c + 60));
              }
            }}
          >
            {filteredRestaurants.length === 0 ? (
              <div className="empty-state">
                <Utensils size={28} opacity={0.45} />
                <div style={{ fontWeight: 700, color: 'var(--ink-muted)' }}>
                  조건에 맞는 방송 맛집이 없습니다
                </div>
                <p style={{ fontSize: 12 }}>
                  필터를 초기화하거나 나만의 방송 맛집을 직접 등록해 보세요.
                </p>
                <button className="btn" onClick={resetAllFilters}>
                  전체 맛집 보기
                </button>
              </div>
            ) : (
              <>
                {filteredRestaurants.slice(0, visibleCount).map((r) => {
                const note = userNotes[r.id];
                const isSelected = selectedRestaurantId === r.id;
                const isHovered = hoveredRestaurantId === r.id;
                const trailIdx = activeTrail
                  ? activeTrail.restaurantIds.indexOf(r.id)
                  : -1;
                const tvTier = getTvTier(r.tvCount);
                const catMeta = FOOD_CATEGORIES.find((c) => c.id === r.category);

                return (
                  <article
                    key={r.id}
                    className={`restaurant-card ${isSelected ? 'selected' : ''} ${
                      isHovered ? 'hovered' : ''
                    }`}
                    onClick={() => setSelectedRestaurantId(r.id)}
                    onMouseEnter={() => setHoveredRestaurantId(r.id)}
                    onMouseLeave={() => setHoveredRestaurantId(null)}
                  >
                    <div className="card-top">
                      <div>
                        <div className="card-badges">
                          {trailIdx >= 0 && (
                            <span
                              style={{
                                fontSize: 10.5,
                                fontWeight: 800,
                                padding: '2px 7px',
                                borderRadius: 999,
                                background: activeTrail?.color || 'var(--accent)',
                                color: '#fff',
                              }}
                            >
                              코스 {trailIdx + 1}
                            </span>
                          )}
                          <span
                            className="tv-count-pill"
                            style={{ color: tvTier.color, background: tvTier.bg }}
                          >
                            <Tv size={10.5} /> 방송 {r.tvCount}회
                          </span>
                          <span className="region-tag">{REGIONS[r.region].shortName}</span>
                          <span
                            className="category-tag"
                            style={{
                              borderColor: `${catMeta?.color || '#888'}45`,
                              color: catMeta?.color,
                            }}
                          >
                            {catMeta?.emoji} {r.category}
                          </span>
                          {r.isCustom && <span className="custom-tag">내 등록</span>}
                          {(r.personalLabels?.includes(PORCO_LABEL) ||
                            note?.labels?.includes(PORCO_LABEL)) && (
                            <span className="porco-tag">N {PORCO_LABEL}</span>
                          )}
                        </div>
                        <h3 className="card-name">{r.name}</h3>
                        <div className="card-city">{r.city}</div>
                      </div>

                      <div className="card-actions-inline">
                        <button
                          className={`icon-toggle ${note?.visited ? 'visited' : ''}`}
                          title={note?.visited ? '방문 완료' : '방문 도장 찍기'}
                          onClick={(e) => handleQuickToggleVisited(e, r)}
                        >
                          <Check size={14} />
                        </button>
                        <button
                          className={`icon-toggle ${note?.bookmarked ? 'bookmarked' : ''}`}
                          title={note?.bookmarked ? '찜 해제' : '가고 싶은 곳 찜'}
                          onClick={(e) => handleQuickToggleBookmark(e, r)}
                        >
                          <Bookmark
                            size={13}
                            fill={note?.bookmarked ? 'currentColor' : 'none'}
                          />
                        </button>
                      </div>
                    </div>

                    <div className="card-menu">
                      <Utensils size={12} /> {r.signatureMenu}
                    </div>

                    {/* Broadcast & YouTube Preview Pills */}
                    {r.tvShows.length > 0 && (
                      <div className="card-tv-shows">
                        {r.tvShows.slice(0, 3).map((show) => {
                          const isYT = isYouTubeChannel(show);
                          return (
                            <span
                              key={show}
                              className={`card-tv-chip ${isYT ? 'is-youtube' : ''}`}
                            >
                              {isYT ? '▶ ' : ''}
                              {show}
                            </span>
                          );
                        })}
                        {r.tvShows.length > 3 && (
                          <span className="card-tv-more">+{r.tvShows.length - 3}</span>
                        )}
                      </div>
                    )}

                    <div className="card-footer">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span className="card-rating">
                          <Star size={12} fill="#C9963B" color="#C9963B" />
                          {r.rating.toFixed(1)}
                        </span>
                        <span>{'₩'.repeat(r.priceTier)}</span>
                        {note?.personalRating ? (
                          <span style={{ color: 'var(--celadon)', fontWeight: 700 }}>
                            내 평점 ★{note.personalRating}
                          </span>
                        ) : null}
                      </div>

                      <div className="card-tags">
                        {r.tags.slice(0, 2).map((tag) => (
                          <span key={tag} className="tiny-hash">
                            #{tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  </article>
                );
              })}
                {visibleCount < filteredRestaurants.length && (
                  <button
                    type="button"
                    className="btn"
                    style={{ width: '100%', padding: '10px 14px', marginTop: 4 }}
                    onClick={() =>
                      setVisibleCount((c) => Math.min(filteredRestaurants.length, c + 80))
                    }
                  >
                    맛집 더 보기 ({visibleCount.toLocaleString()} /{' '}
                    {filteredRestaurants.length.toLocaleString()}곳)
                  </button>
                )}
              </>
            )}
          </div>
        </section>

        {/* Right Interactive Map Canvas */}
        <section className="map-stage" aria-label="대한민국 방송 맛집 지도">
          {/* Top Floating Controls */}
          <div className="map-floating-top">
            <div className="map-mode-switch">
              <button
                className={`mode-btn ${mapMode === 'atlas' ? 'active' : ''}`}
                onClick={() => setMapMode('atlas')}
              >
                <MapIcon size={13} /> 에디토리얼 아틀라스
              </button>
              <button
                className={`mode-btn ${mapMode === 'street' ? 'active' : ''}`}
                onClick={() => setMapMode('street')}
              >
                <Globe size={13} /> 네이버·도로 지도
              </button>
            </div>

            {/* Active Context Banner (Trail / TV Show / Category / Region) */}
            {activeTrail ? (
              <div className="region-banner">
                <div>
                  <div className="region-banner-title">
                    <Route size={15} color={activeTrail.color} />
                    {activeTrail.title}
                  </div>
                  <div className="region-banner-sub">
                    {activeTrail.subtitle} · {activeTrail.duration}
                  </div>
                </div>
                <button
                  className="btn"
                  style={{ padding: '5px 9px', fontSize: 11.5 }}
                  onClick={() => setActiveTrail(null)}
                >
                  코스 종료
                </button>
              </div>
            ) : selectedTvShow !== 'all' ? (
              <div className="region-banner">
                <div>
                  <div className="region-banner-title">
                    {selectedTvShow === '__youtube_all__' ||
                    selectedTvShow === '__mukbang__' ||
                    isYouTubeChannel(selectedTvShow) ? (
                      <Youtube size={16} color="#CC181E" />
                    ) : (
                      <Tv size={15} color="#C84B31" />
                    )}
                    {selectedTvShow === '__youtube_all__'
                      ? '유튜브 소개 맛집 전체'
                      : selectedTvShow === '__mukbang__'
                        ? '유튜브 먹방 (쯔양·히밥·입짧은햇님)'
                        : selectedTvShow}
                  </div>
                  <div className="region-banner-sub">
                    소개된 맛집 {filteredRestaurants.length}곳 표시 중
                  </div>
                </div>
                <button
                  className="btn"
                  style={{ padding: '5px 9px', fontSize: 11.5 }}
                  onClick={() => setSelectedTvShow('all')}
                >
                  필터 해제
                </button>
              </div>
            ) : selectedRegion !== 'all' ? (
              <div className="region-banner">
                <div>
                  <div className="region-banner-title">
                    {REGIONS[selectedRegion].name}
                    <span className="region-banner-en">
                      {REGIONS[selectedRegion].englishName}
                    </span>
                  </div>
                  <div className="region-banner-sub">
                    누적 방송 {filteredTvTotal}회 · {REGIONS[selectedRegion].specialty}
                  </div>
                </div>
                <button
                  className="btn"
                  style={{ padding: '5px 9px', fontSize: 11.5 }}
                  onClick={() => setSelectedRegion('all')}
                >
                  전국 보기
                </button>
              </div>
            ) : null}
          </div>

          {/* Map Canvas Renderer */}
          {mapMode === 'atlas' ? (
            <KoreaAtlasMap
              restaurants={filteredRestaurants}
              allRestaurants={allRestaurants}
              userNotes={userNotes}
              selectedRegion={selectedRegion}
              selectedRestaurantId={selectedRestaurantId}
              hoveredRestaurantId={hoveredRestaurantId}
              activeTrail={activeTrail}
              onSelectRegion={(reg) => {
                setActiveTrail(null);
                setSelectedRegion(reg);
              }}
              onSelectRestaurant={(r) => setSelectedRestaurantId(r.id)}
              onHoverRestaurant={setHoveredRestaurantId}
            />
          ) : (
            <NaverRoadMap
              restaurants={filteredRestaurants}
              allRestaurants={allRestaurants}
              userNotes={userNotes}
              selectedRegion={selectedRegion}
              selectedRestaurantId={selectedRestaurantId}
              activeTrail={activeTrail}
              onSelectRestaurant={(r) => setSelectedRestaurantId(r.id)}
              onShowToast={showToast}
            />
          )}

          {/* Interactive Food Category Legend on Map */}
          <div className="map-legend map-legend-interactive">
            <span className="legend-hint">핀 숫자 = 방송 소개 횟수</span>
            <span className="legend-divider" />
            {FOOD_CATEGORIES.map((c) => {
              const isActive = selectedCategory === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`legend-cat-btn ${isActive ? 'active' : ''}`}
                  onClick={() => setSelectedCategory(isActive ? 'all' : c.id)}
                  title={`${c.label} 맛집만 보기`}
                >
                  <span className="legend-dot" style={{ background: c.color }} />
                  {c.label}
                </button>
              );
            })}
          </div>

          {/* Culinary Trails Floating Panel */}
          {showTrailsPanel && (
            <TrailsPanel
              allRestaurants={allRestaurants}
              userNotes={userNotes}
              activeTrail={activeTrail}
              onSelectTrail={handleSelectTrail}
              onSelectRestaurant={(r) => setSelectedRestaurantId(r.id)}
              onClose={() => setShowTrailsPanel(false)}
            />
          )}

          {/* Editorial Restaurant Detail Drawer */}
          {selectedRestaurant && (
            <RestaurantDetailDrawer
              restaurant={selectedRestaurant}
              note={userNotes[selectedRestaurant.id]}
              onClose={() => setSelectedRestaurantId(null)}
              onUpdateNote={handleUpdateNote}
              onFilterByShow={handleFilterByShowFromDrawer}
              onEditCustom={(r) => {
                setEditingRestaurant(r);
                setShowAddModal(true);
              }}
              onDeleteCustom={handleDeleteCustomRestaurant}
              onShowToast={showToast}
            />
          )}
        </section>
      </main>

      {/* Add / Edit Restaurant Modal */}
      {showAddModal && (
        <AddRestaurantModal
          initial={editingRestaurant}
          onClose={() => {
            setShowAddModal(false);
            setEditingRestaurant(null);
          }}
          onSave={handleSaveCustomRestaurant}
        />
      )}

      {/* Naver '포르코' Saved Restaurants Modal */}
      {showPorcoModal && (
        <NaverBookmarkModal
          allRestaurants={allRestaurants}
          userNotes={userNotes}
          onClose={() => setShowPorcoModal(false)}
          onImportPorcoSpots={handleImportPorcoSpots}
          onTogglePorcoLabel={handleTogglePorcoLabel}
          onSelectRestaurant={(r) => setSelectedRestaurantId(r.id)}
          onShowToast={showToast}
        />
      )}

      {/* Toast Feedback */}
      {toastMessage && <div className="toast">{toastMessage}</div>}
    </div>
  );
}

export default App;
