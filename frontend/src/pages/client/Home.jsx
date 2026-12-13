import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  Backpack,
  Camera,
  Check,
  Compass,
  Copy,
  HeartPulse,
  Leaf,
  MapPin,
  Mountain,
  Search,
  ShieldCheck,
  Sparkles,
  Tag,
  TentTree,
  Truck,
  Users,
} from 'lucide-react';
import { tourApi } from '../../api/tourService';
import { promotionService } from '../../api/promotionService';
import useResource from '../../hooks/useResource';
import TourCard from '../../components/tour/TourCard';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { campsite, forest } from '../../utils/tour';
import TimeHero from '../../components/home/TimeHero';
import HomeReviews from '../../components/home/HomeReviews';
import DestinationGrid from '../../components/tour/DestinationGrid';
import FieldMoments3D from '../../components/home/FieldMoments3D';
import Reveal from '../../components/common/Reveal';
import TravelFaq from '../../components/common/TravelFaq';
import useTimeTheme from '../../hooks/useTimeTheme';
import use3DTilt from '../../hooks/use3DTilt';
import { useLanguage } from '../../context/LanguageContext';
import '../../styles/home.css';

function ExperienceCardItem({ to, img, alt, eyebrow, title, desc }) {
  const cardRef = useRef(null);
  use3DTilt(cardRef, { maxTilt: 6, scale: 1.02 });
  return (
    <Link ref={cardRef} className="experience-card" to={to}>
      <img src={img} alt={alt} loading="lazy" />
      <div>
        <span className="eyebrow light">{eyebrow}</span>
        <h3>{title}</h3>
        <p>{desc}</p>
      </div>
      <div className="card-glare" aria-hidden="true" />
      <ArrowUpRight className="experience-arrow" />
    </Link>
  );
}

const loadTours = async () => (await tourApi.getAllTours()).data.data;

export default function Home() {
  const { theme, timeString } = useTimeTheme();
  const { t, language } = useLanguage();
  const isEn = language === 'en';
  const { data: tours, loading, error, reload } = useResource(loadTours, {
    key: 'tours',
    ttl: 300000,
    persist: true,
  });
  const [query, setQuery] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [vouchers, setVouchers] = useState([]);
  const [copiedVoucher, setCopiedVoucher] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    promotionService
      .getPublicVouchers()
      .then((res) => setVouchers((res.data?.data || []).slice(0, 3)))
      .catch(() => setVouchers([]));
  }, []);

  const copyVoucherCode = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // ignore clipboard errors
    }
    setCopiedVoucher(code);
    setTimeout(() => setCopiedVoucher(''), 1800);
  };

  function search(event) {
    event.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (difficulty) params.set('difficulty', difficulty);
    navigate('/tours?' + params);
  }

  return (
    <div className="home-page" data-time-theme={theme}>
      <TimeHero theme={theme} timeString={timeString} />
      <div className="container search-dock">
        <form className="trip-search" onSubmit={search}>
          <label>
            <span>
              <MapPin size={16} /> {t('search.destination_label')}
            </span>
            <input
              placeholder={t('search.destination_placeholder')}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <label>
            <span>
              <Mountain size={16} /> {t('search.difficulty_label')}
            </span>
            <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
              <option value="">{t('search.all_difficulties')}</option>
              <option value="1">{t('search.easy')}</option>
              <option value="2">{t('search.medium')}</option>
              <option value="3">{t('search.hard')}</option>
            </select>
          </label>
          <button className="btn" type="submit">
            <Search size={19} />
            {t('search.submit')}
          </button>
        </form>

        <div className="home-trust-strip" aria-label={isEn ? 'Expedition standards' : 'Tiêu chuẩn hành trình'}>
          <div className="trust-item">
            <div className="trust-icon"><Compass size={20} /></div>
            <div>
              <strong>{isEn ? '3 Adventure Tiers' : '3 Cấp độ Địa hình'}</strong>
              <span>{isEn ? 'Nature Walking, Hiking & Peak Trekking' : 'Nature Walking, Mountain Hiking & Trekking'}</span>
            </div>
          </div>
          <div className="trust-item">
            <div className="trust-icon"><HeartPulse size={20} /></div>
            <div>
              <strong>{isEn ? '5 Safety Criteria' : '5 Tiêu chí Y tế & Thể lực'}</strong>
              <span>{isEn ? 'Screened routes & medical access timing' : 'Đo lường độ dốc, độ cao & tiếp cận y tế'}</span>
            </div>
          </div>
          <div className="trust-item">
            <div className="trust-icon"><Users size={20} /></div>
            <div>
              <strong>{isEn ? '1:5 Guide Ratio' : 'HDV & Porter Chuyên trách'}</strong>
              <span>{isEn ? 'Certified leaders & local trail crew' : 'Dẫn đường thực địa & hỗ trợ hậu cần trọn gói'}</span>
            </div>
          </div>
          <div className="trust-item">
            <div className="trust-icon"><Leaf size={20} /></div>
            <div>
              <strong>Leave No Trace</strong>
              <span>{isEn ? '100% plastic-free trail commitment' : 'Cam kết không rác thải nhựa trên cung đường'}</span>
            </div>
          </div>
        </div>
      </div>

      <Reveal className="container section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">{t('home.featured_eyebrow')}</p>
            <h2>
              {t('home.featured_title')}
            </h2>
            <p className="muted">{t('home.featured_desc')}</p>
          </div>
          <Link className="text-link" to="/tours">
            {t('home.view_all_tours')} <ArrowRight size={18} />
          </Link>
        </div>
        {loading ? (
          <LoadingSpinner label={t('home.loading_tours')} />
        ) : error ? (
          <EmptyState
            error
            title="Chưa tải được các chuyến đi"
            description={error}
            onRetry={reload}
          />
        ) : !tours?.length ? (
          <EmptyState
            title={t('home.no_tours')}
            description={t('home.no_tours_desc')}
          >
            <Link className="btn btn-outline" to="/chat">
              {t('home.ask_ai_btn')}
            </Link>
          </EmptyState>
        ) : (
          <div className="tour-grid">
            {tours.slice(0, 3).map((tour) => (
              <TourCard key={tour.id} tour={tour} />
            ))}
          </div>
        )}
      </Reveal>

      <Reveal className="container section" aria-labelledby="home-destinations">
        <div className="section-heading">
          <div>
            <p className="eyebrow">{t('home.destinations_eyebrow')}</p>
            <h2 id="home-destinations">{t('home.destinations_title')}</h2>
            <p className="muted">{t('home.destinations_desc')}</p>
          </div>
          <Link className="text-link" to="/destinations">
            {t('home.all_destinations')} <ArrowRight size={18} />
          </Link>
        </div>
        {loading ? (
          <LoadingSpinner label={t('home.loading_destinations')} />
        ) : error ? (
          <p className="notice">Điểm đến sẽ xuất hiện khi danh sách tour tải thành công.</p>
        ) : (
          <DestinationGrid tours={tours || []} limit={4} />
        )}
      </Reveal>

      <Reveal>
        <FieldMoments3D />
      </Reveal>

      <Reveal className="experience-section">
        <div className="container section">
          <div className="section-heading">
            <div>
              <p className="eyebrow">{t('home.rhythm_eyebrow')}</p>
              <h2>{t('home.rhythm_title')}</h2>
            </div>
            <p className="heading-note">
              {t('home.rhythm_desc')}
            </p>
          </div>
          <div className="experience-grid">
            <ExperienceCardItem
              to="/tours?difficulty=1"
              img={forest}
              alt="Lối đi giữa cánh rừng xanh"
              eyebrow={t('home.card1_eyebrow')}
              title={t('home.card1_title')}
              desc={t('home.card1_desc')}
            />
            <ExperienceCardItem
              to="/tours?duration=short"
              img={campsite}
              alt="Lều cắm trại giữa thiên nhiên"
              eyebrow={t('home.card2_eyebrow')}
              title={t('home.card2_title')}
              desc={t('home.card2_desc')}
            />
          </div>
        </div>
      </Reveal>

      <Reveal className="container section">
        <div className="approach-grid">
          <div>
            <p className="eyebrow">{t('home.why_eyebrow')}</p>
            <h2>
              {t('home.why_title')}
            </h2>
            <Link className="text-link" to="/chat">
              {t('home.why_cta')} <ArrowRight size={18} />
            </Link>
          </div>
          <div className="principles">
            <article>
              <Mountain />
              <div>
                <h3>{t('home.p1_title')}</h3>
                <p>{t('home.p1_desc')}</p>
              </div>
            </article>
            <article>
              <TentTree />
              <div>
                <h3>{t('home.p2_title')}</h3>
                <p>{t('home.p2_desc')}</p>
              </div>
            </article>
            <article>
              <Leaf />
              <div>
                <h3>{t('home.p3_title')}</h3>
                <p>{t('home.p3_desc')}</p>
              </div>
            </article>
          </div>
        </div>
      </Reveal>

      <Reveal className="container section" aria-labelledby="booking-steps-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow">{t('home.steps_eyebrow')}</p>
            <h2 id="booking-steps-title">{t('home.steps_title')}</h2>
          </div>
          <Link className="text-link" to="/contact">
            {t('home.need_help')} <ArrowRight size={18} />
          </Link>
        </div>
        <ol className="booking-steps">
          <li>
            <span>01</span>
            <h3>{t('home.step1_title')}</h3>
            <p>{t('home.step1_desc')}</p>
          </li>
          <li>
            <span>02</span>
            <h3>{t('home.step2_title')}</h3>
            <p>{t('home.step2_desc')}</p>
          </li>
          <li>
            <span>03</span>
            <h3>{t('home.step3_title')}</h3>
            <p>{t('home.step3_desc')}</p>
          </li>
          <li>
            <span>04</span>
            <h3>{t('home.step4_title')}</h3>
            <p>{t('home.step4_desc')}</p>
          </li>
        </ol>
      </Reveal>

      <Reveal className="adventure-tiers-section">
        <div className="container section">
          <div className="section-heading">
            <div>
              <h2>{isEn ? 'Choose Your Adventure Level' : 'Phân Cấp Độ Mạo Hiểm Theo Thể Lực'}</h2>
              <p className="muted">
                {isEn
                  ? 'Every trail is graded across 5 scientific metrics: daily hours, distance, elevation gain, summit altitude, and medical access.'
                  : 'Mỗi cung đường được chuẩn hóa theo 5 tiêu chí khoa học: thời gian vận động, quãng đường, độ cao đỉnh, tổng độ dốc và tiếp cận y tế.'}
              </p>
            </div>
            <Link className="text-link" to="/tours">
              {isEn ? 'Explore all trails' : 'Xem toàn bộ cung đường'} <ArrowRight size={18} />
            </Link>
          </div>

          <div className="adventure-tiers-grid">
            <article className="tier-card tier-1">
              <div className="tier-card-top">
                <span className="tier-badge">{isEn ? 'Level 1 · Beginner' : 'Cấp 1 · Làm quen'}</span>
                <div className="tier-meter" aria-label="1/3">
                  <span className="is-filled" />
                  <span />
                  <span />
                </div>
              </div>
              <h3>Nature Walking</h3>
              <p className="tier-subtitle">
                {isEn
                  ? 'Gentle forest trails, rolling grasslands, and lakeside campsites designed for first-time hikers.'
                  : 'Đường mòn rừng dịu nhẹ, đồi cỏ thoáng đãng và bãi cắm trại ven hồ dành cho người mới bắt đầu.'}
              </p>
              <ul className="tier-specs">
                <li><span>{isEn ? 'Daily trek' : 'Vận động/ngày'}</span><strong>{isEn ? '< 5–6 hours' : '< 5–6 giờ'}</strong></li>
                <li><span>{isEn ? 'Summit altitude' : 'Độ cao đỉnh'}</span><strong>{'< 1.800 m'}</strong></li>
                <li><span>{isEn ? 'Terrain' : 'Địa hình'}</span><strong>{isEn ? 'Forest path, gentle hills' : 'Đường mòn, đồi cỏ thoai thoải'}</strong></li>
                <li><span>{isEn ? 'Best for' : 'Phù hợp'}</span><strong>{isEn ? 'Beginners, weekend reset' : 'Người mới, nhóm bạn, gia đình'}</strong></li>
              </ul>
              <Link className="btn btn-outline" to="/tours?difficulty=1">
                {isEn ? 'View Nature Walking tours' : 'Xem tour Cấp 1'} <ArrowRight size={16} />
              </Link>
            </article>

            <article className="tier-card tier-2">
              <div className="tier-card-top">
                <span className="tier-badge">{isEn ? 'Level 2 · Intermediate' : 'Cấp 2 · Trung bình'}</span>
                <div className="tier-meter" aria-label="2/3">
                  <span className="is-filled" />
                  <span className="is-filled" />
                  <span />
                </div>
              </div>
              <h3>Mountain Hiking</h3>
              <p className="tier-subtitle">
                {isEn
                  ? 'Multi-day ridge crossings, stream fords, and steady ascents for hikers building stamina.'
                  : 'Hành trình vượt nhiều con dốc nối tiếp, băng suối rừng và thử thách sức bền qua đêm giữa thiên nhiên.'}
              </p>
              <ul className="tier-specs">
                <li><span>{isEn ? 'Daily trek' : 'Vận động/ngày'}</span><strong>{isEn ? '6–8 hours' : '6–8 giờ'}</strong></li>
                <li><span>{isEn ? 'Summit altitude' : 'Độ cao đỉnh'}</span><strong>1.800 – 2.400 m</strong></li>
                <li><span>{isEn ? 'Terrain' : 'Địa hình'}</span><strong>{isEn ? 'Steep ridges, forest & streams' : 'Dốc rừng, suối đá & đồi cao'}</strong></li>
                <li><span>{isEn ? 'Best for' : 'Phù hợp'}</span><strong>{isEn ? 'Active travelers, runners' : 'Người tập thể thao định kỳ'}</strong></li>
              </ul>
              <Link className="btn btn-outline" to="/tours?difficulty=2">
                {isEn ? 'View Mountain Hiking tours' : 'Xem tour Cấp 2'} <ArrowRight size={16} />
              </Link>
            </article>

            <article className="tier-card tier-3">
              <div className="tier-card-top">
                <span className="tier-badge">{isEn ? 'Level 3 · Expedition' : 'Cấp 3 · Mạo hiểm'}</span>
                <div className="tier-meter" aria-label="3/3">
                  <span className="is-filled" />
                  <span className="is-filled" />
                  <span className="is-filled" />
                </div>
              </div>
              <h3>Peak Trekking</h3>
              <p className="tier-subtitle">
                {isEn
                  ? 'High-altitude cloud hunting, exposed granite ridges, and demanding summits above 2,500m.'
                  : 'Chinh phục các nóc nhà trên 2.500m, sống lưng khủng long, vách đá dựng đứng và biển mây Tây Bắc.'}
              </p>
              <ul className="tier-specs">
                <li><span>{isEn ? 'Daily trek' : 'Vận động/ngày'}</span><strong>{isEn ? '8–10+ hours' : '8–10+ giờ'}</strong></li>
                <li><span>{isEn ? 'Summit altitude' : 'Độ cao đỉnh'}</span><strong>2.500 – 3.143 m</strong></li>
                <li><span>{isEn ? 'Terrain' : 'Địa hình'}</span><strong>{isEn ? 'High ridges, bamboo & rock' : 'Vách đá, rừng trúc & dốc cao'}</strong></li>
                <li><span>{isEn ? 'Best for' : 'Phù hợp'}</span><strong>{isEn ? 'Experienced trekkers' : 'Trekker giàu kinh nghiệm'}</strong></li>
              </ul>
              <Link className="btn btn-outline" to="/tours?difficulty=3">
                {isEn ? 'View Peak Trekking tours' : 'Xem tour Cấp 3'} <ArrowRight size={16} />
              </Link>
            </article>
          </div>
        </div>
      </Reveal>

      <Reveal className="container section">
        <div className="section-heading">
          <div>
            <h2>{isEn ? 'Field Safety & Expedition Standards' : 'Chuẩn Mực An Toàn & Đồng Hành Thực Địa'}</h2>
            <p className="muted">
              {isEn
                ? 'Behind every summit photo is a tightly orchestrated safety, nutrition, and gear-readiness system.'
                : 'Đằng sau mỗi bức ảnh chạm đỉnh là quy trình vận hành an toàn, hậu cần và kiểm soát trang bị khép kín.'}
            </p>
          </div>
        </div>
        <div className="field-standards-grid">
          <article className="standard-card">
            <div className="standard-icon"><ShieldCheck size={22} /></div>
            <h3>{isEn ? 'Encrypted Health Screening' : 'Sàng lọc Y tế & Bảo hiểm'}</h3>
            <p>
              {isEn
                ? 'Every participant completes a pre-trip medical form reviewed by operations before departure, paired with adventure travel insurance.'
                : '100% thành viên khai báo tình trạng tim mạch, huyết áp, dị ứng và được duyệt điều kiện tham gia trước giờ khởi hành.'}
            </p>
          </article>
          <article className="standard-card">
            <div className="standard-icon"><Users size={22} /></div>
            <h3>{isEn ? 'Dedicated Lead & Tail Guides' : 'Đội ngũ Dẫn đường & Chốt đoàn'}</h3>
            <p>
              {isEn
                ? 'Every expedition maintains a lead guide, mid-pack support, and tail sweep with live QR attendance tracking.'
                : 'Mỗi đoàn luôn có HDV dẫn đầu, HDV chốt đoàn và Porter bản địa đồng hành cùng hệ thống điểm danh QR thực địa.'}
            </p>
          </article>
          <article className="standard-card">
            <div className="standard-icon"><TentTree size={22} /></div>
            <h3>{isEn ? 'Hot Trail Meals & Campsite' : 'Campsite & Bếp nóng giữa rừng'}</h3>
            <p>
              {isEn
                ? 'Weather-rated 2-layer tents, insulated sleeping pads, and freshly cooked mountain meals to restore energy every evening.'
                : 'Lều 2 lớp chống mưa gió, tấm cách nhiệt và thực đơn nóng hổi giàu dinh dưỡng được chuẩn bị ngay tại bãi trại.'}
            </p>
          </article>
          <article className="standard-card">
            <div className="standard-icon"><Award size={22} /></div>
            <h3>{isEn ? 'O2O Gear & Digital Summit' : 'Thuê đồ O2O & Chứng nhận QR'}</h3>
            <p>
              {isEn
                ? 'Rent missing boots, poles, or headlamps online, pick up at basecamp, and earn a QR-verified summit certificate.'
                : 'Thuê nhanh đồ thiếu tại điểm đón với hoàn cọc minh bạch và nhận Giấy chứng nhận Chinh phục xác thực mã QR.'}
            </p>
          </article>
        </div>
      </Reveal>

      {/* AI Gear Vision Spotlight Banner */}
      <Reveal className="container section">
        <div className="home-ai-vision-banner">
          <div className="home-ai-vision-content">
            <h2>
              {isEn
                ? 'Snap your backpack, get instant AI safety readiness check'
                : 'Chụp ảnh balo, AI thẩm định an toàn tức thì'}
            </h2>
            <p>
              {isEn
                ? 'Upload photos of your trekking boots, poles, backpack, or tent. Our local computer vision model detects gear readiness and compares it against your trail difficulty before departure.'
                : 'Tải lên hình ảnh giày trekking, gậy leo núi, balo hay lều cắm trại. Mô hình thị giác máy tính cục bộ sẽ tự động phát hiện vật thể, đo lường độ sẵn sàng và đối chiếu với độ khó của cung đường trước giờ khởi hành.'}
            </p>
            <div className="home-ai-vision-actions">
              <Link to="/gear-check" className="btn btn-lime">
                <Camera size={16} /> {isEn ? 'Try AI Gear Check' : 'Thử ngay AI Soát Đồ'} <ArrowRight size={15} />
              </Link>
              <Link to="/chat" className="btn btn-outline home-ai-ghost-btn">
                <Sparkles size={16} /> {isEn ? 'Ask Gemini Assistant' : 'Hỏi Trợ lý Gemini'}
              </Link>
            </div>
          </div>
          <div className="home-ai-vision-visual" aria-hidden="true">
            <div className="ai-vision-demo-card">
              <div className="demo-card-badge">
                <span>{isEn ? 'Gear Readiness Check' : 'Kiểm tra trang bị'}</span>
                <strong className="demo-score">92% Ready</strong>
              </div>
              <div className="demo-items-list">
                <div className="demo-item">
                  <span className="demo-item-label">
                    <Check size={14} /> {isEn ? 'Waterproof Trekking Boots' : 'Giày trekking bám đá'}
                  </span>
                  <span className="demo-conf">94%</span>
                </div>
                <div className="demo-item">
                  <span className="demo-item-label">
                    <Check size={14} /> {isEn ? 'Carbon Trekking Poles' : 'Gậy leo núi trợ lực'}
                  </span>
                  <span className="demo-conf">91%</span>
                </div>
                <div className="demo-item">
                  <span className="demo-item-label">
                    <Check size={14} /> {isEn ? '2-Layer Alpine Tent' : 'Lều cắm trại 2 lớp'}
                  </span>
                  <span className="demo-conf">89%</span>
                </div>
              </div>
              <div className="demo-card-footer">
                {isEn
                  ? 'Instant gear readiness check before departure'
                  : 'Kiểm tra nhanh độ sẵn sàng trước giờ khởi hành'}
              </div>
            </div>
          </div>
        </div>
      </Reveal>

      <Reveal className="container section">
        <div className="section-heading">
          <div>
            <p className="eyebrow" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
              <Tag size={14} /> {isEn ? 'DEALS & GEAR RENTAL HUB' : 'ƯU ĐÃI & THUÊ ĐỒ DÃ NGOẠI'}
            </p>
            <h2>{isEn ? 'Gear Up Smart & Save on Your Next Trek' : 'Săn Mã Giảm Giá & Thuê Đồ Chuẩn Bị Leo Núi'}</h2>
            <p className="muted">
              {isEn
                ? 'Combine seasonal promo codes with multi-day rental discounts, free 2-way shipping from 500k, and 24h gear sanitization.'
                : 'Kết hợp mã giảm giá theo mùa với ưu đãi thuê dài ngày, miễn phí ship 2 chiều từ 500k và quy trình vệ sinh khử khuẩn 24h.'}
            </p>
          </div>
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            <Link className="btn btn-outline" to="/promotions">
              {isEn ? 'All Vouchers' : 'Xem tất cả ưu đãi'} <ArrowRight size={16} />
            </Link>
            <Link className="btn" to="/gear-rental">
              <Backpack size={16} /> {isEn ? 'Browse Gear Rental' : 'Kho Thuê Đồ'}
            </Link>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem' }}>
          {(vouchers.length ? vouchers : [
            { id: 'v1', code: 'TREKNEW10', title: isEn ? '10% Off Sitewide' : 'Giảm 10% toàn sàn (Tour & Thuê đồ)', scope: 'ALL' },
            { id: 'v2', code: 'GEAR20', title: isEn ? '20% Off Gear Rental' : 'Giảm 20% đơn Thuê trang bị', scope: 'GEAR' },
            { id: 'v3', code: 'SUMMIT150K', title: isEn ? '150.000đ Off Tours' : 'Giảm 150.000 đ cho đơn Tour', scope: 'TOUR' },
          ]).map((v) => (
            <article
              key={v.id || v.code}
              className="panel"
              style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '0.75rem', border: '1px dashed var(--accent, #22c55e)' }}
            >
              <div>
                <span className="badge badge-info" style={{ marginBottom: '0.45rem', display: 'inline-block' }}>
                  {v.scope === 'TOUR' ? (isEn ? 'Tours' : 'Đặt Tour') : v.scope === 'GEAR' ? (isEn ? 'Gear Rental' : 'Thuê đồ') : (isEn ? 'Tours & Gear' : 'Tour & Thuê đồ')}
                </span>
                <h3 style={{ margin: '0 0 0.25rem', fontSize: '1.05rem' }}>{v.title}</h3>
                {v.description && <p className="small muted" style={{ margin: 0 }}>{v.description}</p>}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <code style={{ flex: 1, padding: '0.4rem 0.65rem', borderRadius: '8px', fontWeight: 700 }}>{v.code}</code>
                <button type="button" className="btn btn-outline btn-small" onClick={() => copyVoucherCode(v.code)} style={{ whiteSpace: 'nowrap' }}>
                  {copiedVoucher === v.code ? <><Check size={14} /> {isEn ? 'Copied' : 'Đã chép'}</> : <><Copy size={14} /> {isEn ? 'Copy' : 'Sao chép'}</>}
                </button>
              </div>
            </article>
          ))}
        </div>

        <div className="home-trust-strip" style={{ marginTop: '1rem' }}>
          <div className="trust-item">
            <div className="trust-icon"><Truck size={18} /></div>
            <div>
              <strong>{isEn ? 'Free 2-way Shipping' : 'Miễn phí ship 2 chiều'}</strong>
              <span>{isEn ? 'Orders from 500.000 đ' : 'Áp dụng đơn thuê đồ từ 500.000 đ'}</span>
            </div>
          </div>
          <div className="trust-item">
            <div className="trust-icon"><ShieldCheck size={18} /></div>
            <div>
              <strong>{isEn ? '24h Sanitized & Inspected' : 'Vệ sinh khử khuẩn 24h'}</strong>
              <span>{isEn ? 'Pre- & post-rental photo proof' : 'Đối chiếu ảnh hiện trạng lúc giao & nhận'}</span>
            </div>
          </div>
          <div className="trust-item">
            <div className="trust-icon"><Sparkles size={18} /></div>
            <div>
              <strong>{isEn ? 'Up to 25% Multi-day Off' : 'Thuê dài ngày giảm tới 25%'}</strong>
              <span>{isEn ? 'Stackable with promo vouchers' : 'Cộng dồn cùng mã giảm giá'}</span>
            </div>
          </div>
        </div>
      </Reveal>

      <Reveal className="home-stories">
        <div className="container section">
          <div className="section-heading">
            <div>
              <p className="eyebrow">{t('home.reviews_eyebrow')}</p>
              <h2>{t('home.reviews_title')}</h2>
              <p className="muted">{t('home.reviews_desc')}</p>
            </div>
          </div>
          {!loading && !error && tours?.length ? (
            <HomeReviews tours={tours} />
          ) : (
            <EmptyState
              title="Chưa có đánh giá để hiển thị"
              description="Hãy quay lại khi danh sách tour và chia sẻ của khách được cập nhật."
            />
          )}
        </div>
      </Reveal>

      <Reveal className="container section home-faq" aria-labelledby="home-faq-title">
        <div>
          <p className="eyebrow">{t('home.faq_eyebrow')}</p>
          <h2 id="home-faq-title">{t('home.faq_title')}</h2>
          <Link className="text-link" to="/handbook">
            {t('home.read_handbook')} <ArrowRight size={18} />
          </Link>
        </div>
        <TravelFaq />
      </Reveal>

      <Reveal className="container ai-banner">
        <div className="ai-banner-icon">
          <Sparkles size={34} strokeWidth={1.3} />
        </div>
        <div>
          <p className="eyebrow">{t('home.ai_eyebrow')}</p>
          <h2>{t('home.ai_title')}</h2>
          <p>{t('home.ai_desc')}</p>
        </div>
        <Link className="btn btn-lime" to="/chat">
          {t('home.ai_cta')} <ArrowUpRight size={20} />
        </Link>
      </Reveal>
    </div>
  );
}
