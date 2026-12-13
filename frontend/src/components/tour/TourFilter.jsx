import { useEffect, useRef, useState } from 'react';
import { RotateCcw, Search, Sparkles, X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

export default function TourFilter({
  query,
  difficulty,
  length,
  price = '',
  region = '',
  sort,
  semanticMode = true,
  onToggleSemantic,
  onChange,
  onReset,
  hints = [],
  interestedTour = null,
  onClearInterest,
}) {
  const { language } = useLanguage();
  const isEn = language === 'en';

  const [draftQuery, setDraftQuery] = useState(query || '');
  const isComposingRef = useRef(false);
  const debounceRef = useRef(null);

  useEffect(() => {
    if (!isComposingRef.current && query !== draftQuery) {
      setDraftQuery(query || '');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  const commitQuery = (val, immediate = false) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (immediate) {
      onChange('q', val);
      return;
    }
    debounceRef.current = setTimeout(() => {
      onChange('q', val);
    }, 280);
  };

  const handleInputChange = (e) => {
    const val = e.target.value;
    setDraftQuery(val);
    if (!isComposingRef.current) {
      commitQuery(val, false);
    }
  };

  const handleCompositionStart = () => {
    isComposingRef.current = true;
    if (debounceRef.current) clearTimeout(debounceRef.current);
  };

  const handleCompositionEnd = (e) => {
    isComposingRef.current = false;
    const val = e.target.value;
    setDraftQuery(val);
    commitQuery(val, false);
  };

  const clearQuery = () => {
    setDraftQuery('');
    commitQuery('', true);
  };

  const hasActiveFilters = Boolean(draftQuery || difficulty || length || price || region || sort);

  return (
    <section className="tour-filter-card" aria-label={isEn ? 'Filter expeditions' : 'Bộ lọc chuyến đi'}>
      <div className="tour-filter-top">
        <div className="tour-search-box">
          <Search size={18} className="tour-search-icon" aria-hidden="true" />
          <input
            type="text"
            value={draftQuery}
            onChange={handleInputChange}
            onCompositionStart={handleCompositionStart}
            onCompositionEnd={handleCompositionEnd}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                commitQuery(draftQuery, true);
              }
            }}
            placeholder={
              semanticMode
                ? isEn
                  ? 'Describe your ideal trip (e.g. weekend cloud-hunting trek for beginners...)'
                  : 'Mô tả chuyến đi mong muốn (VD: đi săn mây nhẹ nhàng cuối tuần cho người mới...)'
                : isEn
                  ? 'Search tour name, location...'
                  : 'Tìm tên cung đường, địa điểm...'
            }
            aria-label={isEn ? 'Search tours' : 'Tìm kiếm tour'}
          />
          {draftQuery && (
            <button
              type="button"
              className="tour-search-clear"
              onClick={clearQuery}
              aria-label={isEn ? 'Clear search' : 'Xóa từ khóa'}
            >
              <X size={15} />
            </button>
          )}
        </div>

        {onToggleSemantic && (
          <button
            type="button"
            className={`tour-mode-toggle ${semanticMode ? 'is-active' : ''}`}
            onClick={onToggleSemantic}
            aria-pressed={semanticMode}
            title={
              isEn
                ? 'Semantic search understands natural intent & descriptions'
                : 'Tìm theo ngữ nghĩa hiểu ý định & mô tả tự nhiên'
            }
          >
            <Sparkles size={15} />
            <span>{isEn ? 'Smart Semantic' : 'Tìm theo ngữ nghĩa'}</span>
          </button>
        )}
      </div>

      <div className="tour-filter-grid">
        <label className="tour-filter-field">
          <span>{isEn ? 'Difficulty' : 'Độ khó'}</span>
          <select value={difficulty} onChange={(e) => onChange('difficulty', e.target.value)}>
            <option value="">{isEn ? 'All difficulties' : 'Mọi độ khó'}</option>
            <option value="1">{isEn ? 'Easy · Beginner' : 'Dễ · Người mới'}</option>
            <option value="2">{isEn ? 'Moderate' : 'Trung bình'}</option>
            <option value="3">{isEn ? 'Adventurous' : 'Mạo hiểm'}</option>
          </select>
        </label>

        <label className="tour-filter-field">
          <span>{isEn ? 'Duration' : 'Thời lượng'}</span>
          <select value={length} onChange={(e) => onChange('duration', e.target.value)}>
            <option value="">{isEn ? 'All durations' : 'Mọi thời lượng'}</option>
            <option value="short">{isEn ? '1–2 days' : '1–2 ngày'}</option>
            <option value="long">{isEn ? '3+ days' : 'Từ 3 ngày'}</option>
          </select>
        </label>

        <label className="tour-filter-field">
          <span>{isEn ? 'Budget' : 'Mức giá'}</span>
          <select value={price} onChange={(e) => onChange('price', e.target.value)}>
            <option value="">{isEn ? 'All budgets' : 'Mọi mức giá'}</option>
            <option value="under-2m">{isEn ? 'Under 2,000,000 đ' : 'Dưới 2.000.000 đ'}</option>
            <option value="2m-3.5m">{isEn ? '2 – 3.5 million đ' : '2 – 3,5 triệu đ'}</option>
            <option value="over-3.5m">{isEn ? 'Above 3,500,000 đ' : 'Trên 3.500.000 đ'}</option>
          </select>
        </label>

        <label className="tour-filter-field">
          <span>{isEn ? 'Region' : 'Khu vực'}</span>
          <select value={region} onChange={(e) => onChange('region', e.target.value)}>
            <option value="">{isEn ? 'All regions' : 'Mọi khu vực'}</option>
            <option value="north">{isEn ? 'Northwest (Sa Pa, Y Tý...)' : 'Tây Bắc (Sa Pa, Y Tý...)'}</option>
            <option value="central">{isEn ? 'Central Highlands (Đà Lạt, Lâm Đồng...)' : 'Tây Nguyên & Miền Trung'}</option>
          </select>
        </label>

        <label className="tour-filter-field">
          <span>{isEn ? 'Sort by' : 'Sắp xếp'}</span>
          <select value={sort} onChange={(e) => onChange('sort', e.target.value)}>
            <option value="">{isEn ? 'Recommended' : 'Mặc định'}</option>
            <option value="price-asc">{isEn ? 'Price: Low to High' : 'Giá: Thấp → Cao'}</option>
            <option value="price-desc">{isEn ? 'Price: High to Low' : 'Giá: Cao → Thấp'}</option>
            <option value="duration-asc">{isEn ? 'Duration: Shortest' : 'Thời lượng: Ngắn → Dài'}</option>
          </select>
        </label>
      </div>

      {(semanticMode && hints.length > 0) || hasActiveFilters ? (
        <div className="tour-filter-footer">
          {semanticMode && hints.length > 0 ? (
            <div className="tour-hints-inline">
              <span className="tour-hints-title">
                <Sparkles size={13} />{' '}
                {interestedTour?.title
                  ? isEn
                    ? `Based on “${interestedTour.title.split(':')[0].trim()}”:`
                    : `Gợi ý theo “${interestedTour.title.split(':')[0].trim()}”:`
                  : isEn
                    ? 'Suggestions:'
                    : 'Gợi ý nhanh:'}
              </span>
              {hints.map((sample) => (
                <button
                  key={sample}
                  type="button"
                  className="tour-hint-pill"
                  onClick={() => {
                    setDraftQuery(sample);
                    commitQuery(sample, true);
                  }}
                >
                  {sample}
                </button>
              ))}
              {interestedTour && onClearInterest && (
                <button
                  type="button"
                  className="text-btn small"
                  onClick={onClearInterest}
                  title={isEn ? 'Reset to general suggestions' : 'Quay về gợi ý mặc định'}
                  style={{ fontSize: '0.76rem' }}
                >
                  ×
                </button>
              )}
            </div>
          ) : (
            <div />
          )}

          {hasActiveFilters && (
            <button
              className="tour-filter-reset"
              type="button"
              onClick={() => {
                setDraftQuery('');
                onReset?.();
              }}
            >
              <RotateCcw size={14} />
              {isEn ? 'Clear filters' : 'Đặt lại bộ lọc'}
            </button>
          )}
        </div>
      ) : null}
    </section>
  );
}
