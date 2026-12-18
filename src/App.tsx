import React, { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  Compass,
  Download,
  FileSpreadsheet,
  LocateFixed,
  Menu,
  Plus,
  RotateCcw,
  Search,
  Share2,
  Smartphone,
  Tv,
  Upload,
  Utensils,
  X,
} from 'lucide-react';
import { NaverRoadMap } from './components/NaverRoadMap';
import { RestaurantDetailDrawer } from './components/RestaurantDetailDrawer';
import { TrailsPanel } from './components/TrailsPanel';
import { InstallGuideModal } from './components/InstallGuideModal';
import { REGION_LIST, REGIONS } from './data/koreaMap';
import {
  FOOD_CATEGORIES,
  TV_PROGRAMS,
  YOUTUBE_CHANNELS,
  getTvTier,
  isMukbangChannel,
  isYouTubeChannel,
} from './data/catalog';
import { loadAtlasDataset } from './data/atlasData';
import { NAVER_STAR_LABEL, restaurantIsNaverStarred } from './utils/naver';
import { UserLocation, formatDistance, haversineMeters } from './utils/geo';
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

const AddRestaurantModal = lazy(() =>
  import('./components/AddRestaurantModal').then((m) => ({ default: m.AddRestaurantModal }))
);
const NaverBookmarkModal = lazy(() =>
  import('./components/NaverBookmarkModal').then((m) => ({ default: m.NaverBookmarkModal }))
);

type StatusFilter = 'all' | 'visited' | 'bookmarked' | 'naver';
type TvTierFilter = 'all' | 'legend' | 'verified' | 'local';
type SortKey = 'tvDesc' | 'tvAsc' | 'rating' | 'region' | 'priceAsc' | 'distance';
type SheetTab = 'list' | 'trails';

export function App() {
  const [baseRestaurants, setBaseRestaurants] = useState<Restaurant[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [customRestaurants, setCustomRestaurants] = useState<Restaurant[]>(() =>
    loadCustomRestaurants()
  );
  const [userNotes, setUserNotes] = useState<Record<string, UserNote>>(() => loadUserNotes());

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRegion, setSelectedRegion] = useState<RegionCode | 'all'>('all');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<FoodCategory | 'all'>('all');
  const [selectedTvShow, setSelectedTvShow] = useState<string>('all');
  const [tvTierFilter, setTvTierFilter] = useState<TvTierFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sortKey, setSortKey] = useState<SortKey>('tvDesc');
  const [activeTrail, setActiveTrail] = useState<CulinaryTrail | null>(null);

  // Map & sheets
  const [selectedRestaurantId, setSelectedRestaurantId] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(min-width: 1100px)').matches
  );
  const [sheetTab, setSheetTab] = useState<SheetTab>('list');
  const [showMenu, setShowMenu] = useState(false);

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  /** 지도에서 고른 좌표. 값이 있으면 등록 창이 그 위치로 바로 열린다. */
  const [pickedLocation, setPickedLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [showPorcoModal, setShowPorcoModal] = useState(false);
  const [showInstallGuide, setShowInstallGuide] = useState(false);
  const [editingRestaurant, setEditingRestaurant] = useState<Restaurant | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(60);

  // 내 현재 위치(GPS) — 지도 마커·거리 표시·가까운 순 정렬에 함께 쓴다.
  const [userLocation, setUserLocation] = useState<UserLocation | null>(null);
  const [locating, setLocating] = useState(false);
  const locatingRef = useRef(false);
  const userLocationRef = useRef<UserLocation | null>(null);
  userLocationRef.current = userLocation;

  const fileInputRef = useRef<HTMLInputElement>(null);
  const toastTimerRef = useRef<number | null>(null);
  const headerRef = useRef<HTMLElement | null>(null);
  const [headerHeight, setHeaderHeight] = useState(132);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 2600);
  };

  /** GPS로 현재 위치를 받아 온다. 실패하면 원인을 한국어 토스트로 알린다. */
  const requestUserLocation = () => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      showToast('이 브라우저에서는 위치 기능을 사용할 수 없습니다.');
      return;
    }
    if (typeof window !== 'undefined' && window.isSecureContext === false) {
      showToast('위치 기능은 HTTPS(보안) 주소에서만 사용할 수 있습니다.');
      return;
    }
    if (locatingRef.current) return;
    locatingRef.current = true;
    setLocating(true);
    try {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          locatingRef.current = false;
          setLocating(false);
          setUserLocation({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracy: pos.coords.accuracy,
          });
        },
        (err) => {
          locatingRef.current = false;
          setLocating(false);
          if (err.code === 1) {
            showToast(
              '위치 권한이 거부되었습니다. 브라우저 설정에서 이 사이트의 위치 권한을 허용해 주세요.'
            );
          } else if (err.code === 2) {
            showToast(
              '현재 위치를 확인할 수 없습니다. 기기의 위치 서비스를 켜고 다시 시도해 주세요.'
            );
          } else if (err.code === 3) {
            showToast('위치 확인 시간이 초과되었습니다. 잠시 후 다시 시도해 주세요.');
          } else {
            showToast('현재 위치를 가져오지 못했습니다. 잠시 후 다시 시도해 주세요.');
          }
          // 위치 없이 '가까운 순'만 남으면 순서가 애매하므로 기본 정렬로 되돌린다.
          if (!userLocationRef.current) {
            setSortKey((cur) => (cur === 'distance' ? 'tvDesc' : cur));
          }
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
      );
    } catch {
      locatingRef.current = false;
      setLocating(false);
      showToast('현재 위치를 가져오지 못했습니다. 잠시 후 다시 시도해 주세요.');
    }
  };

  const handleSortChange = (value: SortKey) => {
    setSortKey(value);
    if (value === 'distance' && !userLocation) {
      showToast('현재 위치를 확인해 가까운 순으로 정렬합니다…');
      requestUserLocation();
    }
  };

  // Load the 2,800-spot dataset as a separate chunk after the map shell paints.
  useEffect(() => {
    let cancelled = false;
    loadAtlasDataset()
      .then((data) => {
        if (cancelled) return;
        setBaseRestaurants(data.restaurants);
        setDataLoading(false);
      })
      .catch(() => {
        if (!cancelled) {
          setDataLoading(false);
          setToastMessage('맛집 데이터를 불러오지 못했습니다. 새로고침해 주세요.');
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // PWA 바로가기(?action=add, ?filter=naver) 처리
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('filter') === 'naver') setStatusFilter('naver');
    if (params.get('action') === 'add') {
      setEditingRestaurant(null);
      setPickedLocation(null);
      setShowAddModal(true);
    }
  }, []);

  // Keep the map context pill right under the floating bar (it grows when a
  // province district row appears, shrinks on small phones).
  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setHeaderHeight(el.offsetHeight));
    ro.observe(el);
    setHeaderHeight(el.offsetHeight);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    saveCustomRestaurants(customRestaurants);
  }, [customRestaurants]);

  useEffect(() => {
    saveUserNotes(userNotes);
  }, [userNotes]);

  const allRestaurants = useMemo(
    () => [...customRestaurants, ...baseRestaurants],
    [customRestaurants, baseRestaurants]
  );

  const { youtubeOptions, tvOptions } = useMemo(() => {
    const ytSet = new Set<string>(YOUTUBE_CHANNELS);
    const tvSet = new Set<string>(TV_PROGRAMS);
    for (const r of allRestaurants) {
      for (const s of r.tvShows) {
        if (isYouTubeChannel(s)) ytSet.add(s);
        else tvSet.add(s);
      }
    }
    return { youtubeOptions: [...ytSet], tvOptions: [...tvSet] };
  }, [allRestaurants]);

  const stats = useMemo(() => {
    const visited = allRestaurants.filter((r) => userNotes[r.id]?.visited).length;
    const bookmarked = allRestaurants.filter((r) => userNotes[r.id]?.bookmarked).length;
    const municipalities = new Set(
      allRestaurants.map((r) => `${r.region}:${r.city.trim().split(/\s+/)[0] || r.city}`)
    ).size;
    return { total: allRestaurants.length, municipalities, visited, bookmarked };
  }, [allRestaurants, userNotes]);

  const countsByRegion = useMemo(() => {
    const map: Record<string, number> = {};
    for (const r of allRestaurants) map[r.region] = (map[r.region] || 0) + 1;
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

  const districtsInRegion = useMemo(() => {
    if (selectedRegion === 'all') return [];
    const counts = new Map<string, number>();
    for (const r of allRestaurants) {
      if (r.region !== selectedRegion) continue;
      const district = r.city.trim().split(/\s+/)[0] || r.city;
      counts.set(district, (counts.get(district) || 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [allRestaurants, selectedRegion]);

  useEffect(() => {
    setSelectedDistrict('all');
  }, [selectedRegion]);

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

  const naverStarCount = useMemo(
    () => allRestaurants.filter((r) => restaurantIsNaverStarred(r, userNotes[r.id])).length,
    [allRestaurants, userNotes]
  );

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
      if (statusFilter === 'visited' && !note?.visited) return false;
      if (statusFilter === 'bookmarked' && !note?.bookmarked) return false;
      if (statusFilter === 'naver' && !restaurantIsNaverStarred(r, note)) return false;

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
      return [...list].sort((a, b) => (orderMap.get(a.id) ?? 99) - (orderMap.get(b.id) ?? 99));
    }

    return [...list].sort((a, b) => {
      if (sortKey === 'tvDesc') return b.tvCount - a.tvCount || b.rating - a.rating;
      if (sortKey === 'tvAsc') return a.tvCount - b.tvCount || b.rating - a.rating;
      if (sortKey === 'rating') return b.rating - a.rating || b.tvCount - a.tvCount;
      if (sortKey === 'region') {
        return REGIONS[a.region].shortName.localeCompare(REGIONS[b.region].shortName, 'ko');
      }
      if (sortKey === 'priceAsc') return a.priceTier - b.priceTier || b.tvCount - a.tvCount;
      if (sortKey === 'distance' && userLocation) {
        const da = haversineMeters(userLocation, a.coordinates);
        const db = haversineMeters(userLocation, b.coordinates);
        return da - db || b.tvCount - a.tvCount;
      }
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
    userLocation,
  ]);

  const selectedRestaurant = useMemo(
    () => allRestaurants.find((r) => r.id === selectedRestaurantId) || null,
    [allRestaurants, selectedRestaurantId]
  );

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedRegion !== 'all' ||
    selectedDistrict !== 'all' ||
    selectedCategory !== 'all' ||
    selectedTvShow !== 'all' ||
    tvTierFilter !== 'all' ||
    statusFilter !== 'all' ||
    activeTrail !== null;

  const activeFilterCount = [
    selectedRegion !== 'all',
    selectedDistrict !== 'all',
    selectedCategory !== 'all',
    selectedTvShow !== 'all',
    tvTierFilter !== 'all',
    statusFilter !== 'all',
    activeTrail !== null,
  ].filter(Boolean).length;

  // --- handlers ------------------------------------------------------------
  const updateNote = (id: string, next: UserNote) => {
    setUserNotes((prev) => ({ ...prev, [id]: next }));
  };

  const toggleVisited = (r: Restaurant) => {
    const cur = userNotes[r.id] || DEFAULT_USER_NOTE;
    const nextVisited = !cur.visited;
    updateNote(r.id, {
      ...cur,
      visited: nextVisited,
      visitDate:
        nextVisited && !cur.visitDate ? new Date().toISOString().slice(0, 10) : cur.visitDate,
    });
    showToast(nextVisited ? `'${r.name}' 방문 도장!` : `'${r.name}' 방문 표시 해제`);
  };

  const toggleBookmarked = (r: Restaurant) => {
    const cur = userNotes[r.id] || DEFAULT_USER_NOTE;
    const next = !cur.bookmarked;
    updateNote(r.id, { ...cur, bookmarked: next });
    showToast(next ? `'${r.name}' 찜에 저장했습니다.` : `'${r.name}' 찜 해제`);
  };

  const handleSaveCustomRestaurant = (restaurant: Restaurant) => {
    setCustomRestaurants((prev) => {
      const exists = prev.some((item) => item.id === restaurant.id);
      if (exists) return prev.map((item) => (item.id === restaurant.id ? restaurant : item));
      return [restaurant, ...prev];
    });
    setShowAddModal(false);
    setEditingRestaurant(null);
    setPickedLocation(null);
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
    incomingSpots: Restaurant[],
    matchedIds: string[],
    memoById: Record<string, string>
  ) => {
    let newSpots = incomingSpots;
    if (newSpots.length > 0) {
      newSpots = newSpots.map((s) => ({
        ...s,
        naverStarred: true,
        naverMemo: s.story,
      }));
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
          const labels = Array.from(new Set([...(cur.labels || []), NAVER_STAR_LABEL]));
          next[id] = {
            ...cur,
            labels,
            memo: memoById[id]
              ? cur.memo
                ? `${cur.memo}\n[네이버 별표] ${memoById[id]}`
                : memoById[id]
              : cur.memo,
          };
        }
        return next;
      });
    }
    const total = newSpots.length + matchedIds.length;
    showToast(
      `네이버 별표 식당 ${total}곳 반영 완료! (신규 ${newSpots.length} · 병합 ${matchedIds.length})`
    );
  };

  const handleTogglePorcoLabel = (r: Restaurant) => {
    const cur = userNotes[r.id] || DEFAULT_USER_NOTE;
    const curLabels = cur.labels || [];
    const starred = restaurantIsNaverStarred(r, cur);
    const nextLabels = starred
      ? curLabels.filter((l) => l !== NAVER_STAR_LABEL && l !== '포르코')
      : Array.from(new Set([...curLabels, NAVER_STAR_LABEL]));
    updateNote(r.id, { ...cur, labels: nextLabels });
    showToast(
      starred
        ? `'${r.name}'을(를) 네이버 별표 목록에서 뺐습니다.`
        : `'${r.name}'을(를) 네이버 별표에 담았습니다.`
    );
  };

  const SITE_URL = 'https://jhlee107.github.io/Nationalwide-Restaurant-Atlas/';

  const handleShareLink = async () => {
    const payload = {
      title: '전국 맛집 아틀라스',
      text: '방송·유튜브에 소개된 전국 맛집 2,800여 곳을 한 장의 지도에서',
      url: SITE_URL,
    };
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share(payload);
        return;
      } catch {
        // 사용자가 취소했거나 공유 시트를 못 열었다 → 복사로 대체
      }
    }
    try {
      await navigator.clipboard.writeText(SITE_URL);
      showToast('링크를 복사했습니다. 카톡·문자에 붙여넣으세요.');
    } catch {
      showToast(`링크: ${SITE_URL}`);
    }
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
            const existingNames = new Set(
              [...prev, ...allRestaurants].map(
                (p) => `${p.region}:${p.name.replace(/\s+/g, '')}`
              )
            );
            const fresh = importedList.filter(
              (c) => !existingNames.has(`${c.region}:${c.name.replace(/\s+/g, '')}`)
            );
            return [...fresh, ...prev];
          });
          showToast(`CSV에서 맛집 ${importedList.length}곳을 불러왔습니다!`);
        } else {
          const result = parseImportedJSON(text);
          setCustomRestaurants((prev) => {
            const existingIds = new Set(prev.map((p) => p.id));
            const existingNames = new Set(
              [...prev, ...allRestaurants].map(
                (p) => `${p.region}:${p.name.replace(/\s+/g, '')}`
              )
            );
            const fresh = result.customRestaurants.filter(
              (c) =>
                !existingIds.has(c.id) &&
                !existingNames.has(`${c.region}:${c.name.replace(/\s+/g, '')}`)
            );
            return [...fresh, ...prev];
          });
          setUserNotes((prev) => ({ ...prev, ...result.userNotes }));
          showToast(`JSON 백업을 불러왔습니다! (커스텀 맛집 ${result.customRestaurants.length}곳)`);
        }
      } catch {
        showToast('지원되는 JSON 또는 CSV 파일 형식이 아닙니다.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
    setShowMenu(false);
  };

  const selectTrail = (trail: CulinaryTrail | null) => {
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
    showToast(`'${showName}' 소개 맛집만 표시합니다.`);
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

  const openList = (tab: SheetTab = 'list') => {
    setSheetTab(tab);
    setSheetOpen(true);
  };

  const pickRestaurant = (r: Restaurant) => {
    setSelectedRestaurantId(r.id);
    if (window.matchMedia('(max-width: 760px)').matches) setSheetOpen(false);
  };

  /** 지도 빈 곳 우클릭/길게 누르기 → 그 자리로 등록 창 열기 */
  const handlePickMapLocation = (lat: number, lng: number) => {
    setShowMenu(false);
    setEditingRestaurant(null);
    setPickedLocation({ lat, lng });
    setShowAddModal(true);
  };

  const closeAddModal = () => {
    setShowAddModal(false);
    setEditingRestaurant(null);
    setPickedLocation(null);
  };

  const contextLabel = activeTrail
    ? activeTrail.title
    : selectedTvShow !== 'all'
      ? selectedTvShow === '__youtube_all__'
        ? '유튜브 소개 맛집'
        : selectedTvShow === '__mukbang__'
          ? '유튜브 먹방'
          : selectedTvShow
      : selectedDistrict !== 'all'
        ? `${selectedDistrict}`
        : selectedRegion !== 'all'
          ? REGIONS[selectedRegion].shortName
          : null;

  return (
    <div
      className={`atlas-app ${sheetOpen ? 'has-sheet' : ''} ${
        selectedRestaurant ? 'has-detail' : ''
      }`}
    >
      <main className="map-stage">
        <NaverRoadMap
          restaurants={filteredRestaurants}
          allRestaurants={allRestaurants}
          userNotes={userNotes}
          selectedRegion={selectedRegion}
          selectedDistrict={selectedDistrict}
          selectedRestaurantId={selectedRestaurantId}
          activeTrail={activeTrail}
          detailOpen={Boolean(selectedRestaurant)}
          userLocation={userLocation}
          locating={locating}
          onRequestLocation={requestUserLocation}
          onSelectRestaurant={pickRestaurant}
          onPickLocation={handlePickMapLocation}
          onSelectRegion={(code) => {
            setActiveTrail(null);
            setSelectedRegion(code);
          }}
        />

        {/* ---------- Floating top bar ---------- */}
        <header className="atlas-topbar" ref={headerRef}>
          <div className="topbar-search-row">
            <div className="brand-seal" aria-hidden>
              味
            </div>
            <div className="brand-word">
              전국 맛집 아틀라스
              <span>
                {stats.total ? `방송·유튜브 ${stats.total.toLocaleString()}곳` : '전국 맛집 지도'}
              </span>
            </div>
            <div className="search-box">
              <Search size={16} className="search-icon" />
              <input
                className="search-input"
                type="search"
                placeholder="맛집·메뉴·지역·방송 검색"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="맛집 검색"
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
            <button
              className={`topbar-btn ${sheetOpen ? 'active' : ''}`}
              onClick={() => (sheetOpen ? setSheetOpen(false) : openList('list'))}
              aria-label="맛집 목록 열기"
            >
              <Menu size={17} />
              <span className="topbar-btn-count">{filteredRestaurants.length}</span>
            </button>
            <button
              className={`topbar-btn ${showMenu ? 'active' : ''}`}
              onClick={() => setShowMenu((v) => !v)}
              aria-label="더보기 메뉴"
              aria-expanded={showMenu}
            >
              <span className="dots">···</span>
            </button>
          </div>

          <div className="chip-row category-row" aria-label="음식 종류">
            <button
              className={`chip ${selectedCategory === 'all' ? 'active' : ''}`}
              onClick={() => setSelectedCategory('all')}
            >
              전체
              <span className="chip-count">
                {selectedRegion === 'all'
                  ? allRestaurants.length || '·'
                  : countsByRegion[selectedRegion] || 0}
              </span>
            </button>
            {FOOD_CATEGORIES.map((c) => {
              const isActive = selectedCategory === c.id;
              return (
                <button
                  key={c.id}
                  className={`chip ${isActive ? 'active' : ''}`}
                  style={isActive ? { background: c.color, borderColor: c.color } : undefined}
                  onClick={() => setSelectedCategory(isActive ? 'all' : c.id)}
                >
                  <span className="cat-dot" style={{ background: isActive ? '#fff' : c.color }} />
                  {c.label}
                </button>
              );
            })}
          </div>

          <div className="chip-row region-row" aria-label="지역">
            <button
              className={`chip ${selectedRegion === 'all' ? 'active' : ''}`}
              onClick={() => setSelectedRegion('all')}
            >
              전국
            </button>
            {REGION_LIST.map((r) => (
              <button
                key={r.code}
                className={`chip ${selectedRegion === r.code ? 'active' : ''}`}
                onClick={() => {
                  setActiveTrail(null);
                  setSelectedRegion(selectedRegion === r.code ? 'all' : r.code);
                }}
              >
                {r.shortName}
                {!dataLoading && (
                  <span className="chip-count">{countsByRegion[r.code] || 0}</span>
                )}
              </button>
            ))}
          </div>

          {(districtsInRegion.length > 0 || hasActiveFilters || naverStarCount > 0) && (
            <div className="chip-row status-row" aria-label="세부 필터">
              {districtsInRegion.length > 0 && (
                <>
                  <button
                    className={`chip small ${selectedDistrict === 'all' ? 'active' : ''}`}
                    onClick={() => setSelectedDistrict('all')}
                  >
                    {REGIONS[selectedRegion as RegionCode].shortName} 전체
                  </button>
                  {districtsInRegion.map(([dist, cnt]) => (
                    <button
                      key={dist}
                      className={`chip small ${selectedDistrict === dist ? 'active' : ''}`}
                      onClick={() => setSelectedDistrict(selectedDistrict === dist ? 'all' : dist)}
                    >
                      {dist} <span className="chip-count">{cnt}</span>
                    </button>
                  ))}
                  <span className="chip-sep" />
                </>
              )}
              <button
                className={`chip small porco-chip ${statusFilter === 'naver' ? 'on' : ''}`}
                onClick={() => setStatusFilter(statusFilter === 'naver' ? 'all' : 'naver')}
              >
                <strong>★</strong> 네이버 별표
                {naverStarCount > 0 && <span className="chip-count">{naverStarCount}</span>}
              </button>
              <button
                className={`chip small ${statusFilter === 'bookmarked' ? 'active' : ''}`}
                onClick={() =>
                  setStatusFilter(statusFilter === 'bookmarked' ? 'all' : 'bookmarked')
                }
              >
                <Bookmark size={11} /> 찜
              </button>
              <button
                className={`chip small ${statusFilter === 'visited' ? 'active' : ''}`}
                onClick={() => setStatusFilter(statusFilter === 'visited' ? 'all' : 'visited')}
              >
                <Check size={11} /> 방문
              </button>
              {hasActiveFilters && (
                <button className="chip small reset-chip" onClick={resetAllFilters}>
                  <RotateCcw size={11} /> 초기화
                  {activeFilterCount > 1 ? ` ${activeFilterCount}` : ''}
                </button>
              )}
            </div>
          )}
          {showMenu && (
            <div className="app-menu" role="menu">
              <div className="app-menu-stats">
                <strong>{stats.total.toLocaleString()}</strong>곳 ·{' '}
                {stats.municipalities}개 시·군·구
                <div className="app-menu-sub">
                  방문 {stats.visited} · 찜 {stats.bookmarked}
                </div>
              </div>
              <button
                className="app-menu-item"
                onClick={() => {
                  setShowMenu(false);
                  openList('trails');
                }}
              >
                <Compass size={15} /> 미식 코스
              </button>
              <button
                className="app-menu-item"
                onClick={() => {
                  setShowMenu(false);
                  setEditingRestaurant(null);
                  setPickedLocation(null);
                  setShowAddModal(true);
                }}
              >
                <Plus size={15} /> 내 맛집 등록
              </button>
              <button
                className="app-menu-item"
                onClick={() => {
                  setShowMenu(false);
                  setShowPorcoModal(true);
                }}
              >
                <span className="n-badge">★</span> 네이버 별표 불러오기 · 관리
                {naverStarCount > 0 ? ` (${naverStarCount})` : ''}
              </button>
              <button
                className="app-menu-item"
                onClick={() => {
                  setShowMenu(false);
                  void handleShareLink();
                }}
              >
                <Share2 size={15} /> 링크 공유하기
              </button>
              <button
                className="app-menu-item"
                onClick={() => {
                  setShowMenu(false);
                  setShowInstallGuide(true);
                }}
              >
                <Smartphone size={15} /> 홈 화면에 앱 설치
              </button>
              <div className="app-menu-sep" />
              <button
                className="app-menu-item"
                onClick={() => {
                  exportAtlasAsJSON(allRestaurants, userNotes);
                  setShowMenu(false);
                  showToast('JSON 백업 파일을 내려받았습니다.');
                }}
              >
                <Download size={15} /> JSON 백업
              </button>
              <button
                className="app-menu-item"
                onClick={() => {
                  exportAtlasAsCSV(allRestaurants, userNotes);
                  setShowMenu(false);
                  showToast('엑셀(CSV)을 내려받았습니다.');
                }}
              >
                <FileSpreadsheet size={15} /> 엑셀(CSV)
              </button>
              <button
                className="app-menu-item"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload size={15} /> 백업 불러오기
              </button>
              <div className="app-menu-sep" />
              <button
                className="app-menu-item muted"
                onClick={() => {
                  resetAllFilters();
                  setShowMenu(false);
                }}
              >
                <RotateCcw size={15} /> 필터 초기화
              </button>
            </div>
          )}
        </header>

        {showMenu && (
          <div className="menu-scrim" onClick={() => setShowMenu(false)} />
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,.csv,application/json,text/csv"
          style={{ display: 'none' }}
          onChange={handleImportFile}
        />

        {/* ---------- Map context pill ---------- */}
        {(contextLabel || dataLoading) && (
          <div
            className="map-context"
            style={{ top: `calc(${headerHeight + 16}px + var(--safe-top))` }}
          >
            {dataLoading ? (
              <span className="data-pill">
                <span className="spinner" /> 전국 맛집 데이터 불러오는 중…
              </span>
            ) : (
              <span className="context-pill">
                <Tv size={12} />
                {contextLabel}
                <strong>{filteredRestaurants.length.toLocaleString()}</strong>곳
                <button
                  className="context-clear"
                  onClick={() => {
                    if (activeTrail) selectTrail(null);
                    else if (selectedTvShow !== 'all') setSelectedTvShow('all');
                    else {
                      setSelectedDistrict('all');
                      setSelectedRegion('all');
                    }
                  }}
                  aria-label="필터 해제"
                >
                  <X size={11} />
                </button>
              </span>
            )}
          </div>
        )}
      </main>

      {/* ---------- Collapsible list / trails sheet ---------- */}
      {sheetOpen && (
        <section className={`side-sheet ${sheetTab === 'trails' ? 'is-trails' : ''}`}>
          <div className="sheet-handle" aria-hidden />
          <div className="sheet-head">
            <div className="sheet-tabs">
              <button
                className={sheetTab === 'list' ? 'active' : ''}
                onClick={() => setSheetTab('list')}
              >
                맛집 목록 <span>{filteredRestaurants.length.toLocaleString()}</span>
              </button>
              <button
                className={sheetTab === 'trails' ? 'active' : ''}
                onClick={() => setSheetTab('trails')}
              >
                미식 코스
              </button>
            </div>
            <button className="sheet-close" onClick={() => setSheetOpen(false)} aria-label="닫기">
              <X size={16} />
            </button>
          </div>

          {sheetTab === 'list' ? (
            <>
              <div className="sheet-tools">
                <select
                  className="mini-select"
                  value={selectedTvShow}
                  onChange={(e) => {
                    setActiveTrail(null);
                    setSelectedTvShow(e.target.value);
                  }}
                  aria-label="방송·유튜브 필터"
                >
                  <option value="all">전체 방송·유튜브</option>
                  <option value="__youtube_all__">▶ 유튜브 전체</option>
                  <option value="__mukbang__">▶ 유튜브 먹방</option>
                  <optgroup label="유튜브 채널">
                    {youtubeOptions.map((s) => (
                      <option key={s} value={s}>
                        ▶ {s}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="TV 방송">
                    {tvOptions.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </optgroup>
                </select>
                <select
                  className="mini-select"
                  value={sortKey}
                  onChange={(e) => handleSortChange(e.target.value as SortKey)}
                  aria-label="정렬"
                >
                  <option value="tvDesc">소개 많은순</option>
                  <option value="tvAsc">소개 적은순</option>
                  <option value="rating">평점순</option>
                  <option value="region">지역순</option>
                  <option value="priceAsc">가격순</option>
                  <option value="distance">가까운 순</option>
                </select>
              </div>
              <div className="sheet-pills">
                {(
                  [
                    ['all', '전체'],
                    ['legend', '18회+'],
                    ['verified', '10~17회'],
                    ['local', '9회 이하'],
                  ] as [TvTierFilter, string][]
                ).map(([key, label]) => (
                  <button
                    key={key}
                    className={`mini-pill ${tvTierFilter === key ? 'active' : ''}`}
                    onClick={() => setTvTierFilter(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="sheet-scroll">
                {dataLoading ? (
                  <div className="loading-rows" aria-label="맛집 데이터 불러오는 중">
                    <div className="loading-note">
                      <span className="spinner spinner-dark" /> 전국 2,800여 곳 맛집을
                      불러오고 있습니다…
                    </div>
                    {[0, 1, 2, 3, 4, 5].map((i) => (
                      <div key={i} className="skeleton-row">
                        <span className="skeleton-dot" />
                        <span className="skeleton-lines">
                          <span />
                          <span />
                        </span>
                      </div>
                    ))}
                  </div>
                ) : filteredRestaurants.length === 0 ? (
                  <div className="empty-state">
                    <Utensils size={24} opacity={0.45} />
                    <div>조건에 맞는 맛집이 없습니다</div>
                    <button className="btn" onClick={resetAllFilters}>
                      필터 초기화
                    </button>
                  </div>
                ) : (
                  <>
                    {filteredRestaurants.slice(0, visibleCount).map((r) => {
                      const note = userNotes[r.id];
                      const isNaverStar = restaurantIsNaverStarred(r, note);
                      const trailIdx = activeTrail
                        ? activeTrail.restaurantIds.indexOf(r.id)
                        : -1;
                      const distanceLabel = userLocation
                        ? formatDistance(haversineMeters(userLocation, r.coordinates))
                        : '';
                      return (
                        <div
                          key={r.id}
                          className={`list-row ${
                            selectedRestaurantId === r.id ? 'selected' : ''
                          }`}
                          onClick={() => pickRestaurant(r)}
                        >
                          <span
                            className="row-tv"
                            style={{ background: isNaverStar ? '#03C75A' : undefined }}
                          >
                            {trailIdx >= 0 ? trailIdx + 1 : isNaverStar ? '★' : r.tvCount}
                          </span>
                          <div className="row-main">
                            <div className="row-name">{r.name}</div>
                            <div className="row-sub">
                              {distanceLabel && (
                                <span className="row-distance">
                                  <LocateFixed size={10} /> {distanceLabel}
                                </span>
                              )}
                              {REGIONS[r.region].shortName} · {r.city.split(' ')[0]} ·{' '}
                              {r.category} · {r.signatureMenu}
                            </div>
                          </div>
                          <div className="row-actions">
                            <button
                              className={`icon-toggle ${note?.visited ? 'visited' : ''}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleVisited(r);
                              }}
                              aria-label="방문 표시"
                            >
                              <Check size={13} />
                            </button>
                            <button
                              className={`icon-toggle ${note?.bookmarked ? 'bookmarked' : ''}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleBookmarked(r);
                              }}
                              aria-label="찜"
                            >
                              <Bookmark
                                size={12}
                                fill={note?.bookmarked ? 'currentColor' : 'none'}
                              />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                    {visibleCount < filteredRestaurants.length && (
                      <button
                        className="btn more-btn"
                        onClick={() =>
                          setVisibleCount((c) =>
                            Math.min(filteredRestaurants.length, c + 80)
                          )
                        }
                      >
                        더 보기 ({visibleCount.toLocaleString()} /{' '}
                        {filteredRestaurants.length.toLocaleString()})
                      </button>
                    )}
                  </>
                )}
              </div>
            </>
          ) : (
            <TrailsPanel
              allRestaurants={allRestaurants}
              userNotes={userNotes}
              activeTrail={activeTrail}
              onSelectTrail={selectTrail}
              onSelectRestaurant={pickRestaurant}
              onClose={() => setSheetTab('list')}
            />
          )}
        </section>
      )}

      {/* ---------- Detail: bottom sheet on phones, side card on desktop ---------- */}
      {selectedRestaurant && (
        <RestaurantDetailDrawer
          restaurant={selectedRestaurant}
          note={userNotes[selectedRestaurant.id]}
          userLocation={userLocation}
          onClose={() => setSelectedRestaurantId(null)}
          onUpdateNote={updateNote}
          onFilterByShow={handleFilterByShowFromDrawer}
          onEditCustom={(r) => {
            setPickedLocation(null);
            setEditingRestaurant(r);
            setShowAddModal(true);
          }}
          onDeleteCustom={handleDeleteCustomRestaurant}
          onShowToast={showToast}
        />
      )}

      <Suspense fallback={null}>
        {showAddModal && (
          <AddRestaurantModal
            initial={editingRestaurant}
            pickedLocation={pickedLocation}
            allRestaurants={allRestaurants}
            onClose={closeAddModal}
            onSave={handleSaveCustomRestaurant}
            onOpenExisting={(r) => {
              setShowAddModal(false);
              setEditingRestaurant(null);
              setPickedLocation(null);
              setSelectedRestaurantId(r.id);
              showToast(`'${r.name}'은(는) 이미 아틀라스에 있습니다.`);
            }}
          />
        )}
        {showInstallGuide && (
          <InstallGuideModal
            onClose={() => setShowInstallGuide(false)}
            onShare={() => {
              setShowInstallGuide(false);
              void handleShareLink();
            }}
          />
        )}
        {showPorcoModal && (
          <NaverBookmarkModal
            allRestaurants={allRestaurants}
            userNotes={userNotes}
            onClose={() => setShowPorcoModal(false)}
            onImportPorcoSpots={handleImportPorcoSpots}
            onTogglePorcoLabel={handleTogglePorcoLabel}
            onSelectRestaurant={(r) => {
              setShowPorcoModal(false);
              pickRestaurant(r);
            }}
            onShowToast={showToast}
          />
        )}
      </Suspense>

      {toastMessage && <div className="toast">{toastMessage}</div>}
    </div>
  );
}

export default App;
