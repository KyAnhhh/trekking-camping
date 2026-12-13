import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Calendar,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  MapPin,
  Mountain,
  RotateCcw,
  Search,
  Users,
} from 'lucide-react';
import api from '../../api/axiosClient';
import CompareButton from '../../components/tour/CompareButton';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import { useBookingSocket } from '../../hooks/useBookingSocket';
import { todayInVietnam, dateLabel, money, formatDifficulty, isBookable, errorMessage } from '../../utils/tour';
import { useLanguage } from '../../context/LanguageContext';
import '../../styles/departures.css';

const monthRange = (month) => {
  const [y, m] = month.split('-').map(Number);
  const lastDay = String(new Date(Date.UTC(y, m, 0)).getUTCDate()).padStart(2, '0');
  return { from: `${month}-01`, to: `${month}-${lastDay}` };
};

const shiftMonth = (month, delta) => {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
};

const initial = () => ({
  ...monthRange(todayInVietnam().slice(0, 7)),
  location: '',
  difficulty: '',
  people: 1,
  availableOnly: true,
});

function availabilityInfo(row, people, isEn) {
  if (row.status === 'CANCELLED') return { label: isEn ? 'Cancelled' : 'Đã hủy', tone: 'closed' };
  if (row.status === 'CLOSED') return { label: isEn ? 'Closed' : 'Đã đóng', tone: 'closed' };
  if (row.departureDate <= todayInVietnam()) return { label: isEn ? 'Departed' : 'Đã khởi hành', tone: 'closed' };
  if (row.status === 'FULL' || row.availableSlots === 0) return { label: isEn ? 'Fully Booked' : 'Hết chỗ', tone: 'warn' };
  if (row.status !== 'OPEN' || row.availableSlots == null) return { label: isEn ? 'Not yet open' : 'Chưa nhận khách', tone: 'warn' };
  if (row.availableSlots < people) return { label: isEn ? `Only ${row.availableSlots} left` : `Chỉ còn ${row.availableSlots} chỗ`, tone: 'warn' };
  return { label: isEn ? `${row.availableSlots} slots left` : `Còn ${row.availableSlots} chỗ`, tone: 'open' };
}

export default function Departures() {
  const { language } = useLanguage();
  const isEn = language === 'en';
  const currentMonth = todayInVietnam().slice(0, 7);
  const nextMonth = shiftMonth(currentMonth, 1);

  const [draft, setDraft] = useState(initial);
  const [filters, setFilters] = useState(initial);
  const [view, setView] = useState('list');
  const [month, setMonth] = useState(currentMonth);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [retry, setRetry] = useState(0);
  const { subscribe } = useBookingSocket();

  useEffect(() => {
    const unsubscribe = subscribe((event) => {
      if (
        event?.type === 'SLOTS_UPDATED' ||
        event?.type === 'NEW_BOOKING' ||
        event?.type === 'BOOKING_CANCELLED'
      ) {
        setRetry((r) => r + 1);
      }
    });
    return unsubscribe;
  }, [subscribe]);

  useEffect(() => {
    const controller = new AbortController();
    setResult(null);
    setError('');
    api
      .get('/api/tours/departures', {
        params: { ...filters, difficulty: filters.difficulty || undefined },
        signal: controller.signal,
        timeout: 15000,
      })
      .then(({ data }) => {
        if (!controller.signal.aborted) setResult(data.data);
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(errorMessage(e));
      });
    return () => controller.abort();
  }, [filters, retry]);

  const update = (e) =>
    setDraft((v) => ({ ...v, [e.target.name]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const submit = (e) => {
    e.preventDefault();
    const spanDays = (Date.parse(draft.to) - Date.parse(draft.from)) / 86400000;
    if (!Number.isFinite(spanDays) || spanDays < 0 || spanDays > 92) {
      setFormError(isEn ? 'Please choose a valid range, up to 93 days.' : 'Chọn khoảng ngày hợp lệ, tối đa 93 ngày.');
      return;
    }
    setFormError('');
    setFilters({ ...draft, people: Number(draft.people) || 1 });
    setView('list');
  };

  const resetFilters = () => {
    const base = initial();
    setMonth(currentMonth);
    setDraft(base);
    setFilters(base);
    setFormError('');
  };

  const chooseMonth = (value, keepView = true) => {
    if (!/^\d{4}-\d{2}$/.test(value)) return;
    setMonth(value);
    const next = { ...draft, ...monthRange(value) };
    setDraft(next);
    setFilters({ ...next, people: Number(next.people) || 1 });
    setFormError('');
    if (!keepView) setView('list');
  };

  const items = result?.items || [];
  const openCount = items.filter((r) => isBookable(r) && r.availableSlots >= filters.people).length;
  const totalSlots = items.reduce(
    (sum, r) => sum + (isBookable(r) && typeof r.availableSlots === 'number' ? r.availableSlots : 0),
    0
  );

  const [year, mon] = month.split('-').map(Number);
  const offset = (new Date(Date.UTC(year, mon - 1, 1)).getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(year, mon, 0)).getUTCDate();

  const renderTrip = (row) => {
    const bookable = isBookable(row) && row.availableSlots >= filters.people;
    const status = availabilityInfo(row, filters.people, isEn);

    return (
      <article className="departure-card" key={row.id}>
        <div className="departure-card-head">
          <span className="departure-date-badge">
            <Calendar size={14} aria-hidden="true" />
            <span>
              {dateLabel(row.departureDate)} → {dateLabel(row.returnDate)}
            </span>
          </span>
          <span className={`departure-status-pill is-${status.tone}`}>{status.label}</span>
        </div>

        <h2 className="departure-card-title">
          <Link to={`/tours/${encodeURIComponent(row.tour.slug)}`}>{row.tour.title}</Link>
        </h2>

        {row.simulated && (
          <p className="departure-demo">
            {isEn ? 'PROJECT SIMULATION · Academic Demo Only' : 'MÔ PHỎNG ĐỒ ÁN · Không phải lịch mở bán thật'}
          </p>
        )}

        <div className="departure-meta-chips">
          <span>
            <MapPin size={14} aria-hidden="true" />
            {row.tour.location || (isEn ? 'Location updating' : 'Địa điểm chưa cập nhật')}
          </span>
          <span>
            <Mountain size={14} aria-hidden="true" />
            {formatDifficulty(row.tour.difficultyLevel, language)}
          </span>
        </div>

        <div className="departure-card-footer">
          <div className="departure-price-box">
            <small>{isEn ? 'Reference price / pax' : 'Giá tham khảo / người'}</small>
            <strong>{money(row.tour.pricePerPax)}</strong>
          </div>
          <div className="departure-actions">
            <CompareButton tour={row.tour} />
            {bookable ? (
              <Link
                className="btn btn-small"
                to={`/tours/${encodeURIComponent(row.tour.slug)}/booking?schedule=${row.id}&people=${filters.people}`}
              >
                {isEn ? 'Select date' : 'Chọn lịch này'}
                <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
            ) : (
              <Link className="btn btn-outline btn-small" to={`/tours/${encodeURIComponent(row.tour.slug)}`}>
                {isEn ? 'View tour' : 'Xem tour'}
              </Link>
            )}
          </div>
        </div>
      </article>
    );
  };

  const weekDays = isEn ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] : ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

  return (
    <section className="container departures-page">
      <header className="departures-hero-banner">
        <div className="departures-hero-copy">
          <h1>{isEn ? 'Upcoming Departures' : 'Lịch khởi hành'}</h1>
        </div>

        <aside className="departures-hero-aside" aria-label={isEn ? 'Schedule overview' : 'Tổng quan lịch khởi hành'}>
          <div className="departures-hero-stats">
            <div className="departures-stat-box">
              <strong>{result ? items.length : '--'}</strong>
              <span>{isEn ? 'Schedules' : 'Lịch phù hợp'}</span>
            </div>
            <div className="departures-stat-box">
              <strong>{result ? openCount : '--'}</strong>
              <span>{isEn ? 'Bookable now' : 'Đang nhận khách'}</span>
            </div>
            <div className="departures-stat-box">
              <strong>{result ? totalSlots : '--'}</strong>
              <span>{isEn ? 'Open slots' : 'Tổng chỗ trống'}</span>
            </div>
          </div>
          <div className="departures-quick-months">
            <button
              type="button"
              className={`departures-month-chip ${month === currentMonth && filters.from === monthRange(currentMonth).from ? 'is-active' : ''}`}
              onClick={() => chooseMonth(currentMonth, true)}
            >
              {isEn ? 'This Month' : 'Tháng này'}
            </button>
            <button
              type="button"
              className={`departures-month-chip ${month === nextMonth && filters.from === monthRange(nextMonth).from ? 'is-active' : ''}`}
              onClick={() => chooseMonth(nextMonth, true)}
            >
              {isEn ? 'Next Month' : 'Tháng sau'}
            </button>
            <Link className="departures-explore-link" to="/tours">
              {isEn ? 'All tours' : 'Khám phá tất cả tour'}
              <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          </div>
        </aside>
      </header>

      <form className="departure-filter-card" onSubmit={submit}>
        <div className="departure-filter-grid">
          <label className="departure-field">
            <span>{isEn ? 'From date' : 'Từ ngày'}</span>
            <input type="date" name="from" required value={draft.from} onChange={update} />
          </label>
          <label className="departure-field">
            <span>{isEn ? 'To date' : 'Đến ngày'}</span>
            <input type="date" name="to" required value={draft.to} onChange={update} />
          </label>
          <label className="departure-field">
            <span>{isEn ? 'Location' : 'Địa điểm'}</span>
            <input
              name="location"
              maxLength={100}
              placeholder={isEn ? 'e.g. Sa Pa, Da Lat' : 'VD: Sa Pa, Lâm Đồng'}
              value={draft.location}
              onChange={update}
            />
          </label>
          <label className="departure-field">
            <span>{isEn ? 'Difficulty' : 'Độ khó'}</span>
            <select name="difficulty" value={draft.difficulty} onChange={update}>
              <option value="">{isEn ? 'All tiers' : 'Tất cả độ khó'}</option>
              <option value="1">{isEn ? 'Easy' : 'Dễ'}</option>
              <option value="2">{isEn ? 'Moderate' : 'Trung bình'}</option>
              <option value="3">{isEn ? 'Adventurous' : 'Mạo hiểm'}</option>
            </select>
          </label>
          <label className="departure-field">
            <span>{isEn ? 'Travelers' : 'Số thành viên'}</span>
            <div className="departure-input-icon">
              <Users size={15} aria-hidden="true" />
              <input type="number" min="1" max="1000" required name="people" value={draft.people} onChange={update} />
            </div>
          </label>
        </div>

        <div className="departure-filter-footer">
          <label className="departure-check">
            <input type="checkbox" name="availableOnly" checked={draft.availableOnly} onChange={update} />
            <span>{isEn ? 'Available slots only' : 'Chỉ hiển thị lịch còn đủ chỗ'}</span>
          </label>
          <div className="departure-filter-btns">
            <button type="button" className="btn btn-outline btn-small" onClick={resetFilters}>
              <RotateCcw size={14} aria-hidden="true" />
              {isEn ? 'Reset' : 'Đặt lại'}
            </button>
            <button className="btn btn-small" type="submit">
              <Search size={14} aria-hidden="true" />
              {isEn ? 'Find Departures' : 'Tìm lịch'}
            </button>
          </div>
        </div>
      </form>

      {formError && (
        <p className="notice notice-error" role="alert">
          {formError}
        </p>
      )}

      <div className="departure-toolbar">
        <div className="departure-view-switch" role="group" aria-label={isEn ? 'View mode' : 'Chế độ xem'}>
          <button
            type="button"
            className={`departure-view-btn ${view === 'list' ? 'is-active' : ''}`}
            aria-pressed={view === 'list'}
            onClick={() => setView('list')}
          >
            <LayoutGrid size={15} aria-hidden="true" />
            <span>{isEn ? 'List View' : 'Danh sách'}</span>
          </button>
          <button
            type="button"
            className={`departure-view-btn ${view === 'calendar' ? 'is-active' : ''}`}
            aria-pressed={view === 'calendar'}
            onClick={() => {
              setView('calendar');
              chooseMonth(month, true);
            }}
          >
            <CalendarDays size={15} aria-hidden="true" />
            <span>{isEn ? 'Monthly Calendar' : 'Lịch tháng'}</span>
          </button>
        </div>

        <div className="departure-toolbar-right">
          {result && (
            <span className="departure-result-pill" role="status">
              {items.length} {isEn ? 'departures found' : 'lịch phù hợp'}
              {result.truncated ? (isEn ? ' (capped 500)' : ' (tối đa 500)') : ''}
            </span>
          )}
          {view === 'calendar' && (
            <div className="departure-month-picker">
              <button
                type="button"
                className="icon-btn"
                aria-label={isEn ? 'Previous month' : 'Tháng trước'}
                onClick={() => chooseMonth(shiftMonth(month, -1), true)}
              >
                <ChevronLeft size={16} />
              </button>
              <input
                aria-label={isEn ? 'Departure month' : 'Tháng khởi hành'}
                type="month"
                value={month}
                onChange={(e) => chooseMonth(e.target.value, true)}
              />
              <button
                type="button"
                className="icon-btn"
                aria-label={isEn ? 'Next month' : 'Tháng sau'}
                onClick={() => chooseMonth(shiftMonth(month, 1), true)}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          )}
        </div>
      </div>

      {error ? (
        <EmptyState
          error
          title={isEn ? 'Unable to load departures' : 'Chưa tải được lịch khởi hành'}
          description={error}
          onRetry={() => setRetry((n) => n + 1)}
        />
      ) : !result ? (
        <LoadingSpinner label={isEn ? 'Loading departures...' : 'Đang tải lịch khởi hành…'} />
      ) : (
        <>
          {view === 'list' ? (
            items.length ? (
              <div className="departures-grid">{items.map(renderTrip)}</div>
            ) : (
              <EmptyState
                title={isEn ? 'No departures found' : 'Chưa có lịch khởi hành phù hợp'}
                description={
                  isEn
                    ? 'Please adjust your date range, location, or group size.'
                    : 'Hãy thử đổi khoảng ngày, địa điểm hoặc số lượng thành viên.'
                }
              >
                <button type="button" className="btn btn-outline" onClick={resetFilters}>
                  {isEn ? 'Reset filters' : 'Đặt lại bộ lọc'}
                </button>
              </EmptyState>
            )
          ) : (
            <div className="departure-calendar-scroll" tabIndex={0} role="region" aria-label={isEn ? 'Monthly Calendar' : 'Lịch tháng'}>
              <div className="departure-calendar">
                {weekDays.map((day) => (
                  <strong className="departure-weekday" key={day}>
                    {day}
                  </strong>
                ))}
                {Array.from({ length: offset }, (_, i) => (
                  <div className="departure-day is-empty" key={'blank' + i} aria-hidden="true" />
                ))}
                {Array.from({ length: days }, (_, i) => {
                  const date = `${month}-${String(i + 1).padStart(2, '0')}`;
                  const rows = items.filter((r) => r.departureDate === date);
                  const isToday = date === todayInVietnam();
                  return (
                    <div className={`departure-day ${rows.length ? 'has-trips' : ''} ${isToday ? 'is-today' : ''}`} key={date}>
                      <div className="departure-day-num">
                        <strong>{i + 1}</strong>
                        {rows.length > 0 && <span className="departure-day-count">{rows.length}</span>}
                      </div>
                      {rows.map((row) => {
                        const ok = isBookable(row) && row.availableSlots >= filters.people;
                        return (
                          <a
                            key={row.id}
                            href={'#departure-' + row.id}
                            className={`departure-cal-chip ${ok ? 'is-open' : 'is-closed'}`}
                          >
                            <span>
                              {row.simulated ? (isEn ? '[Demo] ' : '[Mô phỏng] ') : ''}
                              {row.tour.title}
                            </span>
                            <small>{availabilityInfo(row, filters.people, isEn).label}</small>
                          </a>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {view === 'calendar' && items.length > 0 && (
            <div className="departures-calendar-list">
              <h2 className="departures-subhead">
                {isEn ? `Departures in ${month}` : `Chi tiết lịch khởi hành tháng ${month.split('-').reverse().join('/')}`}
              </h2>
              <div className="departures-grid">
                {items.map((row) => (
                  <div id={'departure-' + row.id} key={row.id}>
                    {renderTrip(row)}
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
