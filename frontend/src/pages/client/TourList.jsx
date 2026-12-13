import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { ArrowUpRight, Sparkles, Tag } from 'lucide-react';
import { tourApi } from '../../api/tourService';
import useResource from '../../hooks/useResource';
import TourCard from '../../components/tour/TourCard';
import TourFilter from '../../components/tour/TourFilter';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import CardGridSkeleton from '../../components/common/CardGridSkeleton';
import Reveal from '../../components/common/Reveal';
import { useLanguage } from '../../context/LanguageContext';
import {
  buildDynamicHints,
  clearTourInterest,
  readTourInterest,
  TOUR_INTEREST_EVENT,
} from '../../utils/tourInterest';
import '../../components/chat/gear-vision.css';

const loadTours = async () => (await tourApi.getAllTours()).data.data;

const SEMANTIC_EXAMPLES_VI = [
  'Săn mây nhẹ nhàng cuối tuần cho người mới',
  'Rừng rêu ma mị mát mẻ',
  'Chinh phục đỉnh cao mạo hiểm 3 ngày',
];

const SEMANTIC_EXAMPLES_EN = [
  'Easy cloud-hunting weekend trek for beginners',
  'Mossy forest camping adventure',
  'Challenging summit expedition',
];

export default function TourList() {
  const { language } = useLanguage();
  const isEn = language === 'en';

  const { data, loading, error, reload } = useResource(loadTours, {
    key: 'tours',
    ttl: 300000,
    persist: true,
  });

  const [params, setParams] = useSearchParams();
  const query = params.get('q') || '',
    difficulty = params.get('difficulty') || '',
    length = params.get('duration') || '',
    price = params.get('price') || '',
    region = params.get('region') || '',
    sort = params.get('sort') || '',
    mode = params.get('mode') || 'semantic';

  const semanticMode = mode !== 'keyword';

  const [semanticResults, setSemanticResults] = useState(null);
  const [semanticBusy, setSemanticBusy] = useState(false);
  const [interestedTour, setInterestedTour] = useState(() => readTourInterest());

  useEffect(() => {
    const syncInterest = (e) => {
      setInterestedTour(e?.detail !== undefined ? e.detail : readTourInterest());
    };
    window.addEventListener(TOUR_INTEREST_EVENT, syncInterest);
    window.addEventListener('storage', syncInterest);
    return () => {
      window.removeEventListener(TOUR_INTEREST_EVENT, syncInterest);
      window.removeEventListener('storage', syncInterest);
    };
  }, []);

  const change = (key, value) => {
    const next = new URLSearchParams(params);
    value ? next.set(key, value) : next.delete(key);
    setParams(next, { replace: true });
  };

  const toggleSemantic = () => {
    const next = new URLSearchParams(params);
    if (semanticMode) {
      next.set('mode', 'keyword');
    } else {
      next.delete('mode');
    }
    setParams(next, { replace: true });
  };

  useEffect(() => {
    const trimmed = query.trim();
    if (!semanticMode || trimmed.length < 2) {
      setSemanticResults(null);
      setSemanticBusy(false);
      return;
    }

    const controller = new AbortController();
    setSemanticBusy(true);
    const timer = setTimeout(async () => {
      try {
        const res = await tourApi.semanticSearch({
          q: trimmed,
          difficulty,
          duration: length,
          signal: controller.signal,
        });
        if (!controller.signal.aborted) {
          setSemanticResults(res.data.data || []);
        }
      } catch (err) {
        if (!controller.signal.aborted && err?.name !== 'CanceledError') {
          setSemanticResults(null);
        }
      } finally {
        if (!controller.signal.aborted) {
          setSemanticBusy(false);
        }
      }
    }, 280);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, difficulty, length, semanticMode]);

  const matchesExtraFilters = (tour) => {
    const p = Number(tour.pricePerPax || 0);
    if (price === 'under-2m' && p >= 2000000) return false;
    if (price === '2m-3.5m' && (p < 2000000 || p > 3500000)) return false;
    if (price === 'over-3.5m' && p <= 3500000) return false;
    if (region) {
      const loc = (tour.location || '').toLocaleLowerCase('vi');
      const isNorth =
        loc.includes('sa pa') || loc.includes('lào cai') || loc.includes('y tý') || loc.includes('bát xát') || loc.includes('phong thổ') || loc.includes('hà giang') || loc.includes('yên bái');
      if (region === 'north' && !isNorth) return false;
      if (region === 'central' && isNorth) return false;
    }
    return true;
  };

  const keywordTours = (data || []).filter(
    (tour) =>
      (!difficulty || String(tour.difficultyLevel) === difficulty) &&
      (!query ||
        ((tour.title || '') + ' ' + (tour.location || '') + ' ' + (tour.summary || ''))
          .toLocaleLowerCase('vi')
          .includes(query.trim().toLocaleLowerCase('vi'))) &&
      (!length || (length === 'short' ? tour.durationDays <= 2 : tour.durationDays >= 3)) &&
      matchesExtraFilters(tour),
  );

  const activeEntries =
    semanticMode && query.trim().length >= 2 && semanticResults !== null
      ? semanticResults
          .filter((item) => matchesExtraFilters(item.tour))
          .map((item) => ({ tour: item.tour, aiMatch: item }))
      : keywordTours.map((tour) => ({ tour, aiMatch: null }));

  const sortedEntries = [...activeEntries];
  if (sort) {
    sortedEntries.sort((a, b) => {
      if (sort === 'price-asc') return a.tour.pricePerPax - b.tour.pricePerPax;
      if (sort === 'price-desc') return b.tour.pricePerPax - a.tour.pricePerPax;
      if (sort === 'duration-asc') return (a.tour.durationDays || 0) - (b.tour.durationDays || 0);
      return 0;
    });
  }

  const dynamicHints = buildDynamicHints(interestedTour, isEn);
  const examples = dynamicHints.length
    ? dynamicHints
    : isEn
      ? SEMANTIC_EXAMPLES_EN
      : SEMANTIC_EXAMPLES_VI;

  const totalCount = (data || []).length;
  const isSemanticActive = semanticMode && query.trim().length >= 2 && semanticResults !== null;
  const hasFilters = Boolean(query || difficulty || length || price || region || sort);

  return (
    <div className="container page-space tours-explore-page">
      <section className="tours-hero-banner" aria-labelledby="tours-explore-title">
        <div className="tours-hero-copy">
          <h1 id="tours-explore-title">
            {isEn ? 'Find your wilderness trail.' : 'Tìm cung đường của bạn.'}
          </h1>
        </div>

        <div className="tours-hero-aside">
          <div className="tours-hero-stats">
            <div className="tours-hero-stat">
              <strong>{totalCount || '18'}</strong>
              <span>{isEn ? 'Curated trails' : 'Cung đường chuẩn hóa'}</span>
            </div>
            <div className="tours-hero-stat">
              <strong>3</strong>
              <span>{isEn ? 'Difficulty tiers' : 'Cấp độ địa hình'}</span>
            </div>
            <div className="tours-hero-stat">
              <strong>AI</strong>
              <span>{isEn ? 'Semantic matching' : 'Tìm kiếm ngữ nghĩa'}</span>
            </div>
          </div>
          <div className="tours-hero-presets">
            <button
              type="button"
              className={`tours-preset-chip ${difficulty === '1' ? 'is-active' : ''}`}
              onClick={() => change('difficulty', difficulty === '1' ? '' : '1')}
            >
              {isEn ? 'Beginner Friendly' : 'Dễ · Người mới'}
            </button>
            <button
              type="button"
              className={`tours-preset-chip ${region === 'north' ? 'is-active' : ''}`}
              onClick={() => change('region', region === 'north' ? '' : 'north')}
            >
              {isEn ? 'Northwest Clouds' : 'Săn mây Tây Bắc'}
            </button>
            <Link className="tours-preset-link" to="/departures">
              {isEn ? 'View Departure Calendar' : 'Xem Lịch khởi hành'}
              <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <TourFilter
        query={query}
        difficulty={difficulty}
        length={length}
        price={price}
        region={region}
        sort={sort}
        semanticMode={semanticMode}
        onToggleSemantic={toggleSemantic}
        onChange={change}
        onReset={() => setParams({})}
        hints={examples}
        interestedTour={interestedTour}
        onClearInterest={() => clearTourInterest()}
      />

      {semanticBusy && semanticResults === null ? (
        <LoadingSpinner
          label={
            isEn
              ? 'Running AI semantic tour matching...'
              : 'Đang phân tích ngữ nghĩa & xếp hạng tour phù hợp...'
          }
        />
      ) : loading && !data ? (
        <CardGridSkeleton count={6} className="tour-grid" />
      ) : error ? (
        <EmptyState
          error
          title={isEn ? 'Unable to load expeditions' : 'Chưa tải được tour'}
          description={error}
          onRetry={reload}
        />
      ) : (
        <Reveal>
          <div className="tours-results-bar">
            <p className="tours-results-count">
              {isSemanticActive ? (
                <>
                  <Sparkles size={15} aria-hidden="true" />
                  <span>
                    {isEn
                      ? `AI matched ${sortedEntries.length} trail(s) for “${query.trim()}”`
                      : `AI xếp hạng ${sortedEntries.length} cung đường phù hợp nhất với “${query.trim()}”`}
                  </span>
                </>
              ) : (
                <span>
                  {isEn
                    ? `Showing ${sortedEntries.length} of ${totalCount} expeditions`
                    : `Hiển thị ${sortedEntries.length} / ${totalCount} cung đường`}
                </span>
              )}
            </p>
            <div className="tours-results-meta">
              {hasFilters && (
                <button type="button" className="tours-clear-inline" onClick={() => setParams({})}>
                  {isEn ? 'Reset filters' : 'Xóa bộ lọc'}
                </button>
              )}
              <Link className="tours-compare-link" to="/compare">
                {isEn ? 'Compare selected' : 'Trang so sánh tour'}
                <ArrowUpRight size={14} aria-hidden="true" />
              </Link>
            </div>
          </div>

          {sortedEntries.length ? (
            <div className="tour-grid" aria-label={isEn ? 'Tour catalog' : 'Danh sách tour'}>
              {sortedEntries.map(({ tour, aiMatch }) => (
                <TourCard key={tour.id} tour={tour} aiMatch={aiMatch} />
              ))}
            </div>
          ) : (
            <EmptyState
              title={isEn ? 'No expeditions match your criteria' : 'Không có chuyến đi phù hợp'}
              description={
                isEn
                  ? 'Try relaxing your filters or search keywords, or ask our trail assistant.'
                  : 'Thử bỏ bớt bộ lọc hoặc đổi mô tả tìm kiếm để khám phá thêm.'
              }
            >
              <button className="btn btn-outline" onClick={() => setParams({})}>
                {isEn ? 'Clear all filters' : 'Xóa bộ lọc'}
              </button>
            </EmptyState>
          )}
        </Reveal>
      )}

      <Reveal className="container section">
        <div className="tours-promo-strip">
          <span className="tours-promo-text">
            <Tag size={16} aria-hidden="true" />
            <span>
              {isEn
                ? <>Active tour vouchers: <strong>TREKNEW10</strong> (-10%) &amp; <strong>SUMMIT150K</strong> (-150.000đ)</>
                : <>Đang có mã ưu đãi đặt Tour: <strong>TREKNEW10</strong> (-10%) &amp; <strong>SUMMIT150K</strong> (-150.000 đ)</>}
            </span>
          </span>
          <Link className="btn btn-outline btn-small" to="/promotions">
            {isEn ? 'View all deals' : 'Săn thêm ưu đãi'}
            <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        </div>
      </Reveal>

      <Reveal className="container ai-banner">
        <div>
          <h2>{isEn ? 'Need help picking your trail?' : 'Chưa chắc chuyến đi nào phù hợp?'}</h2>
          <p>
            {isEn
              ? 'Tell us about your outdoor experience, available days, and physical endurance.'
              : 'Nêu thời gian dự kiến và kinh nghiệm trekking để trợ lý gợi ý hành trình sát nhất.'}
          </p>
        </div>
        <Link className="btn btn-lime" to="/chat">
          {isEn ? 'Ask AI Assistant' : 'Hỏi trợ lý'} <ArrowUpRight size={18} />
        </Link>
      </Reveal>
    </div>
  );
}
