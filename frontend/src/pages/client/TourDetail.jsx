import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowUpRight,
  Backpack,
  CalendarDays,
  Camera,
  Clock3,
  Compass,
  MapPin,
  Mountain,
  PackageCheck,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { tourApi } from "../../api/tourService";
import { useChat } from "../../context/ChatContext";
import { useLanguage } from "../../context/LanguageContext";
import useResource from "../../hooks/useResource";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import EmptyState from "../../components/common/EmptyState";
import Modal from "../../components/common/Modal";
import FavoriteButton from "../../components/tour/FavoriteButton";
import CompareButton from "../../components/tour/CompareButton";
import TourTimeline from "../../components/tour/TourTimeline";
import GuideTeam from "../../components/tour/GuideTeam";
import TourReviews from "../../components/tour/TourReviews";
import TourSummary from "../../components/tour/TourSummary";
import TourWeatherWidget from "../../components/tour/TourWeatherWidget";
import {
  dateLabel,
  duration,
  formatDifficulty,
  isBookable,
  mediaUrl,
  money,
  tourImage,
} from "../../utils/tour";
import { recordTourInterest } from "../../utils/tourInterest";
import "./tour-detail.css";

export default function TourDetail() {
  const { slug } = useParams();
  const { language } = useLanguage();
  const isEn = language === "en";
  const [lightboxSrc, setLightboxSrc] = useState("");

  const loader = useCallback(async () => {
    const tour = (await tourApi.getTourBySlug(slug)).data.data;
    const results = await Promise.allSettled([
      tourApi.getItineraries(tour.id),
      tourApi.getGears(tour.id),
      tourApi.getSchedules(tour.id),
      tourApi.getImages(tour.id),
    ]);
    const read = (index) =>
      results[index].status === "fulfilled"
        ? results[index].value.data.data
        : [];
    return {
      tour,
      itineraries: read(0),
      gears: read(1),
      schedules: read(2),
      images: read(3),
      partialError: results.some((r) => r.status === "rejected"),
    };
  }, [slug]);

  const { data, loading, error, reload } = useResource(loader, {
    key: ["tour", slug],
    ttl: 300000,
    persist: true,
    realtimeEvents: ["TOUR_", "BOOKING_", "SLOTS_UPDATED"],
  });

  const { setTourContext } = useChat() || {};

  useEffect(() => {
    if (data?.tour) {
      if (setTourContext) setTourContext(data.tour, "detail");
      recordTourInterest(data.tour);
    }
  }, [data?.tour, setTourContext]);

  if (loading) return <LoadingSpinner label={isEn ? "Opening trail..." : "Đang mở hành trình..."} />;
  if (error || !data) {
    return (
      <div className="container page-space">
        <EmptyState
          error
          title={isEn ? "Unable to open this trip" : "Không thể mở chuyến đi"}
          description={error}
          onRetry={reload}
        >
          <Link to="/tours" className="text-link">
            {isEn ? "Back to trails" : "Quay lại danh sách"}
          </Link>
        </EmptyState>
      </div>
    );
  }

  const { tour, itineraries, gears, schedules, images = [], partialError } = data;
  const openSchedules = schedules
    .filter(isBookable)
    .sort((a, b) => a.departureDate.localeCompare(b.departureDate));
  const nextSchedule = openSchedules[0];
  const mainCover = tourImage(tour);
  const thumbImages = images.slice(0, 4);
  const hasThumbs = thumbImages.length > 0;

  return (
    <div className="container page-space tour-detail-page">
      <Link className="back-link" to="/tours">
        <ArrowLeft size={16} /> {isEn ? "All expeditions" : "Tất cả hành trình"}
      </Link>

      <header className="td-top-head">
        <div className="td-title-block">
          <h1>{tour.title}</h1>
          <div className="td-spec-pills">
            {tour.location && (
              <span className="td-spec-pill">
                <MapPin size={15} /> {tour.location}
              </span>
            )}
            <span className="td-spec-pill">
              <Clock3 size={15} /> {duration(tour)}
            </span>
            <span className="td-spec-pill">
              <Mountain size={15} /> {formatDifficulty(tour.difficultyLevel)}
            </span>
            {tour.maxCapacity && (
              <span className="td-spec-pill">
                <Users size={15} /> {isEn ? `Max ${tour.maxCapacity} pax` : `Tối đa ${tour.maxCapacity} người`}
              </span>
            )}
          </div>
        </div>

        <div className="td-head-actions">
          <FavoriteButton tour={tour} />
          <CompareButton tour={tour} />
        </div>
      </header>

      <div className={`td-gallery ${hasThumbs ? "" : "is-single"}`}>
        <div
          className="td-gallery-main"
          role="button"
          tabIndex={0}
          onClick={() => setLightboxSrc(mainCover)}
          onKeyDown={(e) => e.key === "Enter" && setLightboxSrc(mainCover)}
        >
          <img
            src={mainCover}
            alt={tour.bannerUrl ? tour.title : "Phong cảnh núi — ảnh minh họa"}
          />
        </div>

        {hasThumbs && (
          <div className="td-gallery-thumbs" aria-label={isEn ? "Trip photos" : "Ảnh chuyến đi"}>
            {thumbImages.map((photo, idx) => {
              const src = mediaUrl(photo.imageUrl);
              const isLastMore = idx === 3 && images.length > 4;
              return (
                <button
                  key={photo.id}
                  type="button"
                  className="td-gallery-thumb"
                  onClick={() => setLightboxSrc(src)}
                >
                  <img src={src} alt={`${tour.title} ${idx + 1}`} loading="lazy" />
                  {isLastMore && (
                    <span className="td-gallery-more">+{images.length - 4}</span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <TourSummary tour={tour} />
      <TourWeatherWidget location={tour.location} title={tour.title} />

      <div className="td-layout">
        <div className="td-main-col">
          {partialError && (
            <div className="notice notice-error" role="alert">
              {isEn ? "Some itinerary or schedule data could not load." : "Một phần lịch trình hoặc lịch khởi hành chưa tải được."}{" "}
              <button className="text-btn" onClick={reload}>
                {isEn ? "Retry" : "Thử lại"}
              </button>
            </div>
          )}

          <nav className="td-nav-tabs" aria-label={isEn ? "Tour sections" : "Thông tin tour"}>
            <a href="#overview">{isEn ? "Overview" : "Tổng quan"}</a>
            <a href="#itinerary">{isEn ? "Itinerary" : "Lịch trình"}</a>
            <a href="#equipment">{isEn ? "Packing & Gear" : "Trang bị"}</a>
            <a href="#safety">{isEn ? "Safety" : "An toàn"}</a>
            <a href="#departures">{isEn ? "Departures" : "Lịch khởi hành"}</a>
            <a href="#reviews">{isEn ? "Reviews" : "Đánh giá"}</a>
          </nav>

          <section id="overview" className="td-section-card">
            <h2>
              <Compass size={20} /> {isEn ? "About this expedition" : "Tổng quan hành trình"}
            </h2>
            <p className="preserve-lines">
              {tour.description ||
                tour.summary ||
                (isEn ? "Trip details are being updated." : "Thông tin chuyến đi đang được cập nhật.")}
            </p>
          </section>

          <section id="itinerary" className="td-section-card">
            <h2>
              <CalendarDays size={20} /> {isEn ? "Day-by-day itinerary" : "Lịch trình từng ngày"}
            </h2>
            <TourTimeline items={itineraries} />
          </section>

          <section id="equipment" className="td-section-card">
            <h2>
              <Backpack size={20} /> {isEn ? "Packing & Gear Checklist" : "Gói ghém & Trang bị cho chuyến đi"}
            </h2>
            {tour.requiredGear && (
              <div className="soft-panel tour-required-gear-panel" style={{ marginBottom: "18px" }}>
                <div className="tour-required-gear-head">
                  <h3 style={{ margin: 0 }}>{isEn ? "What to bring" : "Bạn cần mang theo"}</h3>
                  <Link
                    to={`/gear-check?tourId=${tour.id}`}
                    className="tour-gear-ai-pill"
                    title={isEn ? "Upload gear photos for AI readiness check" : "Chụp ảnh đồ dùng để AI đối chiếu chuẩn bị cho tour này"}
                  >
                    <Camera size={14} />
                    <span>{isEn ? "AI Gear Check for this tour →" : "Dùng AI soát đồ cho tour này →"}</span>
                  </Link>
                </div>
                <p className="preserve-lines">{tour.requiredGear}</p>
              </div>
            )}
            <div className="gear-list">
              {gears.map((gear) => (
                <div key={gear.id}>
                  <PackageCheck size={20} />
                  <span>
                    <strong>{gear.gearName}</strong>
                    <small>
                      {gear.isProvided
                        ? isEn ? "Provided in tour" : "Được cung cấp trong tour"
                        : `${isEn ? "Optional rental:" : "Thuê thêm:"} ${money(gear.rentalPrice)}`}
                    </small>
                  </span>
                </div>
              ))}
            </div>
            {!gears.length && (
              <p className="muted">
                {isEn
                  ? "Provided gear list is being updated."
                  : "Danh sách trang bị được cung cấp đang cập nhật."}
              </p>
            )}
          </section>

          <section id="safety" className="td-section-card">
            <h2>
              <ShieldCheck size={20} /> {isEn ? "Trail safety & support" : "An toàn trên cung đường"}
            </h2>
            <p className="preserve-lines">
              {tour.safetyTips ||
                (isEn
                  ? "Please contact organizers to confirm safety requirements before departure."
                  : "Hãy liên hệ đơn vị tổ chức để xác nhận các yêu cầu an toàn trước chuyến đi.")}
            </p>
            {tour.insuranceInfo && (
              <div className="notice" style={{ marginTop: "12px" }}>
                <ShieldCheck size={20} />
                <span>{tour.insuranceInfo}</span>
              </div>
            )}
            {tour.emergencyHotline && (
              <p style={{ marginTop: "12px" }}>
                {isEn ? "Support hotline:" : "Liên hệ hỗ trợ:"}{" "}
                <a className="text-link" href={"tel:" + tour.emergencyHotline}>
                  {tour.emergencyHotline}
                </a>
              </p>
            )}
          </section>

          <section id="departures" className="td-section-card">
            <h2>
              <CalendarDays size={20} /> {isEn ? "Upcoming departures" : "Lịch khởi hành"}
            </h2>
            {openSchedules.length ? (
              <div className="departure-list">
                {openSchedules.map((schedule) => (
                  <div key={schedule.id}>
                    <CalendarDays size={22} />
                    <div>
                      <strong>
                        {dateLabel(schedule.departureDate)} — {dateLabel(schedule.returnDate)}
                      </strong>
                      <small>
                        {isEn ? `${schedule.availableSlots} slots left` : `Còn ${schedule.availableSlots} chỗ`}
                      </small>
                      {schedule.pickupAt && (
                        <small>
                          {isEn ? "Pickup" : "Đón"} {schedule.pickupAt.replace("T", " ")} (VN) ·{" "}
                          {schedule.pickupPoint}
                        </small>
                      )}
                      <GuideTeam members={schedule.guides} legacyName={schedule.guideName} />
                    </div>
                    <Link
                      className="btn btn-small btn-outline"
                      to={"/tours/" + tour.slug + "/booking?schedule=" + schedule.id}
                    >
                      {isEn ? "Select date" : "Chọn lịch"} <ArrowUpRight size={15} />
                    </Link>
                  </div>
                ))}
              </div>
            ) : (
              <p className="muted">
                {isEn
                  ? "No open departures available right now."
                  : "Chưa có lịch khởi hành còn chỗ. Bạn có thể quay lại sau để xem lịch mới."}
              </p>
            )}
          </section>

          <div id="reviews">
            <TourReviews tourId={tour.id} />
          </div>
        </div>

        <aside className="td-sidebar">
          <div className="td-booking-card">
            <div className="td-price-row">
              <div className="td-price-main">
                {money(tour.pricePerPax)}
                <small>{isEn ? "/ pax" : "/ người"}</small>
              </div>
              <span className="status-badge">
                {openSchedules.length
                  ? isEn
                    ? `${openSchedules.length} dates open`
                    : `${openSchedules.length} lịch mở`
                  : isEn
                  ? "No dates"
                  : "Chưa có lịch"}
              </span>
            </div>

            <div className="td-summary-list">
              <div className="td-summary-row">
                <span>{isEn ? "Duration" : "Thời gian"}</span>
                <strong>{duration(tour)}</strong>
              </div>
              <div className="td-summary-row">
                <span>{isEn ? "Difficulty" : "Độ khó"}</span>
                <strong>{formatDifficulty(tour.difficultyLevel)}</strong>
              </div>
              {tour.location && (
                <div className="td-summary-row">
                  <span>{isEn ? "Location" : "Địa điểm"}</span>
                  <strong>{tour.location}</strong>
                </div>
              )}
              {nextSchedule && (
                <div className="td-summary-row">
                  <span>{isEn ? "Next departure" : "Chuyến gần nhất"}</span>
                  <strong>{dateLabel(nextSchedule.departureDate)}</strong>
                </div>
              )}
            </div>

            <div className="td-sidebar-actions">
              {openSchedules.length > 0 ? (
                <Link className="btn" to={"/tours/" + tour.slug + "/booking"}>
                  {isEn ? "Pick date & book now" : "Chọn ngày & đặt tour"} <ArrowUpRight size={17} />
                </Link>
              ) : (
                <p className="notice">{isEn ? "No open schedules" : "Chưa có lịch khả dụng"}</p>
              )}

              <Link className="btn btn-outline" to={"/gear-check?tourId=" + tour.id}>
                <Camera size={16} /> {isEn ? "AI Gear Check" : "Soát đồ bằng AI"}
              </Link>

              <Link className="btn btn-outline" to="/gear-rental">
                <Backpack size={16} /> {isEn ? "Rent Missing Gear" : "Thuê thêm trang bị"}
              </Link>

              <Link
                className="btn btn-outline"
                to={"/chat?tour=" + encodeURIComponent(tour.title)}
              >
                <Sparkles size={16} /> {isEn ? "Ask AI Assistant" : "Hỏi trợ lý về tour này"}
              </Link>
            </div>

            <p className="small muted" style={{ margin: 0 }}>
              {isEn
                ? "Review the itinerary, health checklist, and packing guide before booking."
                : "Kiểm tra lịch trình, sức khỏe và trang bị trước khi đặt chỗ."}
            </p>
          </div>
        </aside>
      </div>

      {lightboxSrc && (
        <Modal title={tour.title} onClose={() => setLightboxSrc("")}>
          <img className="td-lightbox-img" src={lightboxSrc} alt={tour.title} />
        </Modal>
      )}
    </div>
  );
}
