import { useCallback, useMemo, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import {
  ArrowUpRight,
  Award,
  Backpack,
  CalendarDays,
  CheckCircle2,
  Clock,
  Compass,
  CreditCard,
  Search,
  ShieldCheck,
  Ticket,
  Users,
  XCircle,
} from "lucide-react";
import { bookingService } from "../../api/bookingService";
import { gearService } from "../../api/gearService";
import { useLanguage } from "../../context/LanguageContext";
import useResource from "../../hooks/useResource";
import EmptyState from "../../components/common/EmptyState";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import Modal from "../../components/common/Modal";
import { dateLabel, errorMessage, money } from "../../utils/tour";
import "./gear-rental.css";
import "./my-bookings.css";

const loadBookings = async () => (await bookingService.getMyBookings()).data.data;
const loadRentals = async () => (await gearService.getMyOrders()).data.data;

const TRIP_STATUS_LABELS = {
  vi: {
    ALL: "Tất cả",
    PENDING: "Chờ xác nhận",
    CONFIRMED: "Đã xác nhận",
    COMPLETED: "Đã hoàn thành",
    CANCELLED: "Đã hủy",
  },
  en: {
    ALL: "All",
    PENDING: "Pending",
    CONFIRMED: "Confirmed",
    COMPLETED: "Completed",
    CANCELLED: "Cancelled",
  },
};

const RENTAL_STATUS_LABELS = {
  vi: {
    ALL: "Tất cả",
    PENDING_PAYMENT: "Chờ thanh toán (15p)",
    CONFIRMED: "Đã xác nhận",
    DELIVERED: "Đã bàn giao đồ",
    RETURNED: "Đã trả đồ",
    SETTLED: "Đã nghiệm thu",
    CANCELLED: "Đã hủy",
  },
  en: {
    ALL: "All",
    PENDING_PAYMENT: "Awaiting payment (15m)",
    CONFIRMED: "Confirmed",
    DELIVERED: "Delivered",
    RETURNED: "Returned",
    SETTLED: "Settled",
    CANCELLED: "Cancelled",
  },
};

function todayVnIso() {
  return new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);
}

function getTripDays(start, end) {
  if (!start || !end) return null;
  const diff = Math.round((new Date(end) - new Date(start)) / 86400000) + 1;
  return diff > 0 ? diff : 1;
}

function getCountdownLabel(booking, isEn) {
  if (!booking?.departureDate || booking.status === "CANCELLED" || booking.status === "COMPLETED") {
    return null;
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dep = new Date(booking.departureDate);
  dep.setHours(0, 0, 0, 0);
  const diffDays = Math.round((dep - today) / 86400000);
  if (diffDays > 0) {
    return { text: isEn ? `In ${diffDays}d` : `Còn ${diffDays} ngày`, soon: diffDays <= 7 };
  }
  if (diffDays === 0) {
    return { text: isEn ? "Departs today" : "Khởi hành hôm nay", soon: true };
  }
  return { text: isEn ? "Departed" : "Đã khởi hành", soon: false };
}

export default function MyBookings() {
  const { language } = useLanguage();
  const isEn = language === "en";
  const tripLabels = isEn ? TRIP_STATUS_LABELS.en : TRIP_STATUS_LABELS.vi;
  const rentalLabels = isEn ? RENTAL_STATUS_LABELS.en : RENTAL_STATUS_LABELS.vi;

  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get("tab") === "rentals" ? "rentals" : "trips";

  const { state } = useLocation();

  const bookingsRes = useResource(useCallback(loadBookings, []), {
    realtimeEvents: ["BOOKING_", "PAYMENT_", "CERTIFICATE_"],
  });
  const rentalsRes = useResource(useCallback(loadRentals, []), {
    realtimeEvents: ["GEAR_RENTAL_", "PAYMENT_"],
  });

  // Trips filters
  const [tripStatus, setTripStatus] = useState("ALL");
  const [tripKeyword, setTripKeyword] = useState("");

  // Rentals filters & actions
  const [rentalStatus, setRentalStatus] = useState("ALL");
  const [rentalKeyword, setRentalKeyword] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [refundBank, setRefundBank] = useState({
    refundBankName: "",
    refundAccountNumber: "",
    refundAccountName: "",
  });
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");

  const tripCounts = useMemo(() => {
    const list = bookingsRes.data || [];
    return {
      ALL: list.length,
      PENDING: list.filter((b) => b.status === "PENDING").length,
      CONFIRMED: list.filter((b) => b.status === "CONFIRMED").length,
      COMPLETED: list.filter((b) => b.status === "COMPLETED").length,
      CANCELLED: list.filter((b) => b.status === "CANCELLED").length,
    };
  }, [bookingsRes.data]);

  const filteredTrips = useMemo(() => {
    const list = bookingsRes.data || [];
    const q = tripKeyword.trim().toLowerCase();
    return list.filter((b) => {
      if (tripStatus !== "ALL" && b.status !== tripStatus) return false;
      if (!q) return true;
      return (
        (b.tourTitle || "").toLowerCase().includes(q) ||
        (b.bookingCode || "").toLowerCase().includes(q)
      );
    });
  }, [bookingsRes.data, tripStatus, tripKeyword]);

  const rentalCounts = useMemo(() => {
    const list = rentalsRes.data || [];
    return {
      ALL: list.length,
      PENDING_PAYMENT: list.filter((o) => o.status === "PENDING_PAYMENT").length,
      CONFIRMED: list.filter((o) => o.status === "CONFIRMED").length,
      DELIVERED: list.filter((o) => o.status === "DELIVERED").length,
      RETURNED: list.filter((o) => o.status === "RETURNED").length,
      SETTLED: list.filter((o) => o.status === "SETTLED").length,
      CANCELLED: list.filter((o) => o.status === "CANCELLED").length,
    };
  }, [rentalsRes.data]);

  const filteredRentals = useMemo(() => {
    const list = rentalsRes.data || [];
    const q = rentalKeyword.trim().toLowerCase();
    return list.filter((o) => {
      if (rentalStatus !== "ALL" && o.status !== rentalStatus) return false;
      if (!q) return true;
      return (
        (o.orderCode || "").toLowerCase().includes(q) ||
        (o.bookingCode || "").toLowerCase().includes(q) ||
        (o.items || []).some((it) => (it.gearName || "").toLowerCase().includes(q))
      );
    });
  }, [rentalsRes.data, rentalStatus, rentalKeyword]);

  const payRentalOrder = async (orderId) => {
    setBusyId(orderId);
    setActionError("");
    setNotice("");
    try {
      const res = await gearService.startVnpayPayment(orderId);
      const url = res.data?.data?.paymentUrl;
      if (url) window.location.href = url;
    } catch (e) {
      setActionError(errorMessage(e));
    } finally {
      setBusyId(null);
    }
  };

  const confirmCancelRental = async (e) => {
    e?.preventDefault?.();
    if (!cancelTarget) return;
    if (
      cancelTarget.status === "CONFIRMED" &&
      (!refundBank.refundBankName.trim() ||
        !refundBank.refundAccountNumber.trim() ||
        !refundBank.refundAccountName.trim())
    ) {
      setActionError(
        isEn
          ? "Please enter Bank Name, Account Number, and Account Holder Name for your refund."
          : "Vui lòng nhập đầy đủ Tên ngân hàng, Số tài khoản và Tên chủ tài khoản để nhận hoàn tiền."
      );
      return;
    }
    setBusyId(cancelTarget.id);
    setActionError("");
    setNotice("");
    try {
      const payload =
        cancelTarget.status === "CONFIRMED"
          ? {
              refundBankName: refundBank.refundBankName.trim(),
              refundAccountNumber: refundBank.refundAccountNumber.trim(),
              refundAccountName: refundBank.refundAccountName.trim().toUpperCase(),
            }
          : null;
      const res = (await gearService.cancelOrder(cancelTarget.id, payload)).data.data;
      setNotice(
        res.refundStatus === "REFUND_REQUIRED"
          ? isEn
            ? `Cancelled order ${res.orderCode}. A refund request (${money(res.finalRefundAmount || res.totalPayable)}) to ${res.refundBankName || ""} (${res.refundAccountNumber || ""}) has been sent to admins.`
            : `Đã hủy đơn ${res.orderCode}. Yêu cầu hoàn ${money(res.finalRefundAmount || res.totalPayable)} về ${res.refundBankName || ""} (${res.refundAccountNumber || ""}) đã được gửi tới quản trị viên.`
          : isEn
          ? `Cancelled rental order ${res.orderCode} and released stock.`
          : `Đã hủy đơn thuê ${res.orderCode} và giải phóng tồn kho.`
      );
      setCancelTarget(null);
      setRefundBank({ refundBankName: "", refundAccountNumber: "", refundAccountName: "" });
      rentalsRes.reload();
    } catch (e) {
      setActionError(errorMessage(e));
    } finally {
      setBusyId(null);
    }
  };

  const today = todayVnIso();

  return (
    <div className="container page-space my-bookings-page">
      <header className="mb-header">
        <div>
          <h1>{isEn ? "My Trips & Gear Rentals" : "Chuyến đi & Thuê đồ của tôi."}</h1>
        </div>
        <div className="mb-header-actions">
          <Link className="btn btn-outline btn-small" to="/certificate/verify">
            <Award size={16} /> {isEn ? "Verify Certificate" : "Tra cứu chứng nhận"}
          </Link>
          <Link className="btn btn-outline btn-small" to="/gear-rental">
            <Backpack size={16} /> {isEn ? "Rent Gear" : "Thuê thêm đồ"}
          </Link>
          <Link className="btn btn-small" to="/tours">
            <Compass size={16} /> {isEn ? "Explore Tours" : "Đặt thêm tour"}
          </Link>
        </div>
      </header>

      <div className="mb-main-tabs" role="tablist" aria-label={isEn ? "Account orders" : "Danh mục đơn của tôi"}>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "trips"}
          className={`mb-main-tab ${activeTab === "trips" ? "is-active" : ""}`}
          onClick={() => setSearchParams({ tab: "trips" })}
        >
          <Compass size={17} />
          <span>{isEn ? "Tour Bookings" : "Chuyến đi đã đặt"}</span>
          <span className="mb-main-tab-count">{tripCounts.ALL}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "rentals"}
          className={`mb-main-tab ${activeTab === "rentals" ? "is-active" : ""}`}
          onClick={() => setSearchParams({ tab: "rentals" })}
        >
          <Backpack size={17} />
          <span>{isEn ? "Gear Rentals" : "Đơn thuê đồ"}</span>
          <span className="mb-main-tab-count">{rentalCounts.ALL}</span>
        </button>
      </div>

      {state?.bookingCode && (
        <div className="notice notice-success" role="status" style={{ marginBottom: "18px" }}>
          <CheckCircle2 size={21} />
          <span>
            {isEn ? (
              <>
                Created booking <strong>{state.bookingCode}</strong>. Awaiting confirmation.
              </>
            ) : (
              <>
                Đã tạo đơn <strong>{state.bookingCode}</strong>. Đơn đang chờ xác nhận.
              </>
            )}
          </span>
        </div>
      )}

      {notice && <div className="notice notice-success" style={{ marginBottom: "16px" }}>{notice}</div>}
      {actionError && (
        <div className="notice notice-error" role="alert" style={{ marginBottom: "16px" }}>
          {actionError}
        </div>
      )}

      {activeTab === "trips" ? (
        bookingsRes.loading ? (
          <LoadingSpinner label={isEn ? "Loading your trips..." : "Đang tải danh sách chuyến đi..."} />
        ) : bookingsRes.error ? (
          <EmptyState
            error
            title={isEn ? "Unable to load bookings" : "Chưa tải được đơn đặt tour"}
            description={bookingsRes.error}
            onRetry={bookingsRes.reload}
          />
        ) : !bookingsRes.data?.length ? (
          <EmptyState
            title={isEn ? "Your first expedition awaits" : "Hành trình đầu tiên đang chờ bạn"}
            description={
              isEn
                ? "Explore curated trails and pick a departure date that fits your schedule."
                : "Khám phá các cung đường và chọn ngày khởi hành phù hợp."
            }
          >
            <Link className="btn" to="/tours">
              {isEn ? "Find a trip" : "Tìm chuyến đi"} <ArrowUpRight size={18} />
            </Link>
          </EmptyState>
        ) : (
          <>
            <section className="mb-stats-grid" aria-label={isEn ? "Trip summary" : "Tổng quan chuyến đi"}>
              <button
                type="button"
                className={`mb-stat-card ${tripStatus === "ALL" ? "is-selected" : ""}`}
                onClick={() => setTripStatus("ALL")}
              >
                <span className="mb-stat-icon"><Compass size={20} /></span>
                <div>
                  <strong className="mb-stat-val">{tripCounts.ALL}</strong>
                  <span className="mb-stat-label">{isEn ? "Total bookings" : "Tổng chuyến đi"}</span>
                </div>
              </button>
              <button
                type="button"
                className={`mb-stat-card tone-pending ${tripStatus === "PENDING" ? "is-selected" : ""}`}
                onClick={() => setTripStatus("PENDING")}
              >
                <span className="mb-stat-icon"><Clock size={20} /></span>
                <div>
                  <strong className="mb-stat-val">{tripCounts.PENDING}</strong>
                  <span className="mb-stat-label">{tripLabels.PENDING}</span>
                </div>
              </button>
              <button
                type="button"
                className={`mb-stat-card tone-confirmed ${tripStatus === "CONFIRMED" ? "is-selected" : ""}`}
                onClick={() => setTripStatus("CONFIRMED")}
              >
                <span className="mb-stat-icon"><Ticket size={20} /></span>
                <div>
                  <strong className="mb-stat-val">{tripCounts.CONFIRMED}</strong>
                  <span className="mb-stat-label">{tripLabels.CONFIRMED}</span>
                </div>
              </button>
              <button
                type="button"
                className={`mb-stat-card tone-completed ${tripStatus === "COMPLETED" ? "is-selected" : ""}`}
                onClick={() => setTripStatus("COMPLETED")}
              >
                <span className="mb-stat-icon"><Award size={20} /></span>
                <div>
                  <strong className="mb-stat-val">{tripCounts.COMPLETED}</strong>
                  <span className="mb-stat-label">{tripLabels.COMPLETED}</span>
                </div>
              </button>
            </section>

            <div className="mb-toolbar">
              <div className="mb-filter-tabs" role="tablist" aria-label={isEn ? "Filter by status" : "Lọc theo trạng thái"}>
                {["ALL", "PENDING", "CONFIRMED", "COMPLETED", "CANCELLED"].map((key) => (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={tripStatus === key}
                    className={`mb-filter-tab ${tripStatus === key ? "is-active" : ""}`}
                    onClick={() => setTripStatus(key)}
                  >
                    <span>{tripLabels[key]}</span>
                    <span className="mb-filter-count">{tripCounts[key]}</span>
                  </button>
                ))}
              </div>

              <div className="mb-search-wrap">
                <Search size={16} />
                <input
                  type="search"
                  value={tripKeyword}
                  onChange={(e) => setTripKeyword(e.target.value)}
                  placeholder={isEn ? "Search by tour name or code..." : "Tìm tên tour hoặc mã đơn..."}
                  aria-label={isEn ? "Search trips" : "Tìm kiếm chuyến đi"}
                />
              </div>
            </div>

            {!filteredTrips.length ? (
              <EmptyState
                title={isEn ? "No matching bookings" : "Không có chuyến đi nào khớp bộ lọc"}
                description={
                  isEn
                    ? "Try switching status tabs or clearing the search keyword."
                    : "Hãy thử chọn trạng thái khác hoặc xóa từ khóa tìm kiếm."
                }
              >
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => {
                    setTripStatus("ALL");
                    setTripKeyword("");
                  }}
                >
                  {isEn ? "Reset filters" : "Xem tất cả chuyến đi"}
                </button>
              </EmptyState>
            ) : (
              <div className="mb-grid">
                {filteredTrips.map((booking) => {
                  const days = getTripDays(booking.departureDate, booking.returnDate);
                  const countdown = getCountdownLabel(booking, isEn);

                  return (
                    <article className="mb-card" key={booking.id}>
                      <div className="mb-card-top">
                        <div className="mb-card-code-group">
                          <span className="mb-code-pill">{booking.bookingCode}</span>
                          {countdown && (
                            <span className={`mb-countdown-pill ${countdown.soon ? "is-soon" : ""}`}>
                              {countdown.text}
                            </span>
                          )}
                        </div>
                        <span className={"status-badge status-" + booking.status.toLowerCase()}>
                          {tripLabels[booking.status] || booking.status}
                        </span>
                      </div>

                      <h2 className="mb-card-title">
                        <Link to={"/tours/" + booking.tourSlug}>{booking.tourTitle}</Link>
                      </h2>

                      <div className="mb-meta-grid">
                        <div className="mb-meta-cell">
                          <span className="mb-meta-label">
                            <CalendarDays size={13} /> {isEn ? "Schedule" : "Lịch trình"}
                          </span>
                          <strong className="mb-meta-value">
                            {dateLabel(booking.departureDate)}
                            {days ? (isEn ? ` · ${days}d` : ` · ${days}N`) : ""}
                          </strong>
                        </div>
                        <div className="mb-meta-cell">
                          <span className="mb-meta-label">
                            <Users size={13} /> {isEn ? "Group" : "Số khách"}
                          </span>
                          <strong className="mb-meta-value">
                            {booking.numberOfPax} {isEn ? "pax" : "người"}
                          </strong>
                        </div>
                        <div className="mb-meta-cell">
                          <span className="mb-meta-label">
                            <Clock size={13} /> {isEn ? "Booked on" : "Ngày đặt"}
                          </span>
                          <strong className="mb-meta-value">
                            {booking.createdAt
                              ? new Date(booking.createdAt).toLocaleDateString(isEn ? "en-US" : "vi-VN")
                              : "—"}
                          </strong>
                        </div>
                      </div>

                      <div className="mb-card-footer">
                        <div className="mb-price-block">
                          <span>{isEn ? "Total amount" : "Tổng giá trị đơn"}</span>
                          <strong>{money(booking.totalAmount)}</strong>
                        </div>

                        <div className="mb-card-actions">
                          {booking.status === "CONFIRMED" && (
                            <>
                              <Link
                                className="btn btn-outline btn-small"
                                to={`/my-bookings/${booking.id}?ticket=open`}
                              >
                                <Ticket size={14} /> {isEn ? "E-Ticket" : "Vé QR"}
                              </Link>
                              <Link
                                className="btn btn-outline btn-small"
                                to={`/gear-rental?bookingId=${booking.id}`}
                              >
                                <Backpack size={14} /> {isEn ? "Rent Gear" : "Thuê đồ"}
                              </Link>
                            </>
                          )}

                          {booking.status === "COMPLETED" && (
                            <Link
                              className="btn btn-lime btn-small"
                              to={`/my-bookings/${booking.id}?certificate=open`}
                            >
                              <Award size={14} /> {isEn ? "Certificate" : "Chứng nhận"}
                            </Link>
                          )}

                          {booking.status === "PENDING" ? (
                            <Link className="btn btn-small" to={"/my-bookings/" + booking.id}>
                              <CreditCard size={14} /> {isEn ? "Manage & Pay" : "Xử lý & Thanh toán"}
                            </Link>
                          ) : (
                            <Link className="btn btn-outline btn-small" to={"/my-bookings/" + booking.id}>
                              {isEn ? "Details" : "Chi tiết"} <ArrowUpRight size={15} />
                            </Link>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )
      ) : rentalsRes.loading ? (
        <LoadingSpinner label={isEn ? "Loading your gear rentals..." : "Đang tải danh sách đơn thuê đồ..."} />
      ) : rentalsRes.error ? (
        <EmptyState
          error
          title={isEn ? "Unable to load gear rentals" : "Không tải được đơn thuê đồ"}
          description={rentalsRes.error}
          onRetry={rentalsRes.reload}
        />
      ) : !rentalsRes.data?.length ? (
        <EmptyState
          title={isEn ? "No gear rentals yet" : "Bạn chưa có đơn thuê đồ nào"}
          description={
            isEn
              ? "Browse tents, trekking poles, waterproof boots, and headlamps."
              : "Khám phá kho lều trại, gậy trekking, giày leo núi và đèn pin chuyên dụng."
          }
        >
          <Link className="btn" to="/gear-rental">
            <Backpack size={16} /> {isEn ? "Browse Gear" : "Thuê đồ ngay"}
          </Link>
        </EmptyState>
      ) : (
        <>
          <div className="mb-toolbar">
            <div className="mb-filter-tabs" role="tablist" aria-label={isEn ? "Filter gear orders" : "Lọc đơn thuê đồ"}>
              {["ALL", "PENDING_PAYMENT", "CONFIRMED", "DELIVERED", "SETTLED", "CANCELLED"].map((key) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={rentalStatus === key}
                  className={`mb-filter-tab ${rentalStatus === key ? "is-active" : ""}`}
                  onClick={() => setRentalStatus(key)}
                >
                  <span>{rentalLabels[key]}</span>
                  <span className="mb-filter-count">{rentalCounts[key] || 0}</span>
                </button>
              ))}
            </div>

            <div className="mb-search-wrap">
              <Search size={16} />
              <input
                type="search"
                value={rentalKeyword}
                onChange={(e) => setRentalKeyword(e.target.value)}
                placeholder={isEn ? "Search order code or item..." : "Tìm mã đơn hoặc tên đồ..."}
                aria-label={isEn ? "Search gear rentals" : "Tìm kiếm đơn thuê đồ"}
              />
            </div>
          </div>

          {!filteredRentals.length ? (
            <EmptyState
              title={isEn ? "No matching rental orders" : "Không có đơn thuê nào khớp bộ lọc"}
            >
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  setRentalStatus("ALL");
                  setRentalKeyword("");
                }}
              >
                {isEn ? "Reset filters" : "Xem tất cả đơn thuê"}
              </button>
            </EmptyState>
          ) : (
            <div className="mb-grid">
              {filteredRentals.map((order) => {
                const canCancel =
                  order.status === "PENDING_PAYMENT" ||
                  (order.status === "CONFIRMED" && order.rentalStartDate > today);

                return (
                  <article key={order.id} className="mb-card">
                    <div className="mb-card-top">
                      <div className="mb-card-code-group">
                        <span className="mb-code-pill">{order.orderCode}</span>
                        {order.bookingCode && (
                          <Link className="mb-countdown-pill" to={`/my-bookings/${order.bookingId}`}>
                            {isEn ? "Tour:" : "Kèm tour:"} {order.bookingCode}
                          </Link>
                        )}
                      </div>
                      <span className={`rental-status-badge rental-status-${order.status}`}>
                        {rentalLabels[order.status] || order.status}
                      </span>
                    </div>

                    <h2 className="mb-card-title">
                      {dateLabel(order.rentalStartDate)} – {dateLabel(order.rentalEndDate)} (
                      {order.rentalDays} {isEn ? "days" : "ngày"})
                    </h2>

                    <ul className="mb-rental-items">
                      {order.items?.map((item) => (
                        <li key={item.id}>
                          <span>
                            <strong>{item.gearName}</strong> × {item.quantity}
                          </span>
                          <span className="muted">
                            {money(item.unitPricePerDay)}/{isEn ? "d" : "ng"} · {isEn ? "Dep" : "Cọc"}{" "}
                            {money(item.unitDepositFee)}
                          </span>
                        </li>
                      ))}
                    </ul>

                    <div className="mb-meta-grid">
                      <div className="mb-meta-cell">
                        <span className="mb-meta-label">{isEn ? "Rental fee" : "Tiền thuê"}</span>
                        <strong className="mb-meta-value">{money(order.totalRentalFee)}</strong>
                      </div>
                      <div className="mb-meta-cell">
                        <span className="mb-meta-label">{isEn ? "Deposit" : "Tiền cọc"}</span>
                        <strong className="mb-meta-value">{money(order.totalDepositFee)}</strong>
                      </div>
                      <div className="mb-meta-cell">
                        <span className="mb-meta-label">{isEn ? "Refund status" : "Hoàn tiền/cọc"}</span>
                        <strong className="mb-meta-value">
                          {order.finalRefundAmount != null
                            ? order.refundStatus === "REFUNDED" || order.depositRefunded
                              ? `${isEn ? "Refunded" : "Đã hoàn"} ${money(order.finalRefundAmount)}`
                              : order.refundStatus === "REFUND_REQUIRED"
                              ? `${isEn ? "Pending" : "Chờ hoàn"} ${money(order.finalRefundAmount)}`
                              : money(order.finalRefundAmount)
                            : "—"}
                        </strong>
                      </div>
                    </div>

                    <div className="mb-card-footer">
                      <div className="mb-price-block">
                        <span>{isEn ? "Total payable" : "Tổng thanh toán"}</span>
                        <strong>{money(order.totalPayable)}</strong>
                      </div>

                      <div className="mb-card-actions">
                        {order.status === "PENDING_PAYMENT" && (
                          <button
                            type="button"
                            className="btn btn-small"
                            disabled={busyId === order.id}
                            onClick={() => payRentalOrder(order.id)}
                          >
                            <CreditCard size={14} />
                            {busyId === order.id
                              ? isEn ? "Redirecting..." : "Đang chuyển VNPAY..."
                              : isEn ? "Pay VNPAY" : "Thanh toán VNPAY"}
                          </button>
                        )}
                        {canCancel && (
                          <button
                            type="button"
                            className="btn btn-outline btn-small"
                            disabled={busyId === order.id}
                            onClick={() => setCancelTarget(order)}
                          >
                            <XCircle size={14} /> {isEn ? "Cancel" : "Hủy đơn"}
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {cancelTarget && (
        <Modal
          title={
            isEn
              ? `Cancel rental order ${cancelTarget.orderCode}?`
              : `Hủy đơn thuê ${cancelTarget.orderCode}?`
          }
          onClose={() => busyId == null && setCancelTarget(null)}
        >
          <form onSubmit={confirmCancelRental} style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
            <p style={{ margin: 0 }}>
              {cancelTarget.status === "CONFIRMED"
                ? isEn
                  ? `This order is paid (${money(cancelTarget.totalPayable)}). Cancelling before the pickup date (${dateLabel(cancelTarget.rentalStartDate)}) releases inventory and requests a 100% refund.`
                  : `Đơn thuê đã thanh toán ${money(cancelTarget.totalPayable)}. Vì bạn hủy trước ngày nhận đồ (${dateLabel(cancelTarget.rentalStartDate)}), hệ thống sẽ giải phóng tồn kho và chuyển giao dịch sang trạng thái Chờ hoàn 100% tiền thuê + cọc.`
                : isEn
                ? "This unpaid hold will be cancelled immediately and items returned to stock."
                : "Đơn đang giữ chỗ chưa thanh toán sẽ được hủy ngay và giải phóng số lượng đồ về kho."}
            </p>
            {cancelTarget.status === "CONFIRMED" && (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.6rem",
                  padding: "0.75rem",
                  borderRadius: "10px",
                  background: "rgba(16, 185, 129, 0.06)",
                  border: "1px solid var(--line)",
                }}
              >
                <strong style={{ fontSize: "0.9rem" }}>
                  {isEn ? "Refund Bank Account Details" : "Thông tin tài khoản ngân hàng nhận hoàn tiền"}
                </strong>
                <label className="field">
                  {isEn ? "Bank Name *" : "Tên ngân hàng *"}
                  <input
                    required
                    maxLength={120}
                    placeholder="VD: Vietcombank, MB Bank, Techcombank..."
                    value={refundBank.refundBankName}
                    onChange={(e) => setRefundBank((prev) => ({ ...prev, refundBankName: e.target.value }))}
                  />
                </label>
                <label className="field">
                  {isEn ? "Account Number *" : "Số tài khoản *"}
                  <input
                    required
                    maxLength={60}
                    placeholder="VD: 0123456789"
                    value={refundBank.refundAccountNumber}
                    onChange={(e) => setRefundBank((prev) => ({ ...prev, refundAccountNumber: e.target.value }))}
                  />
                </label>
                <label className="field">
                  {isEn ? "Account Holder Name *" : "Tên chủ tài khoản (không dấu) *"}
                  <input
                    required
                    maxLength={150}
                    placeholder="VD: NGUYEN VAN A"
                    value={refundBank.refundAccountName}
                    onChange={(e) => setRefundBank((prev) => ({ ...prev, refundAccountName: e.target.value }))}
                  />
                </label>
              </div>
            )}
            {actionError && (
              <p role="alert" className="notice notice-error" style={{ margin: 0 }}>
                {actionError}
              </p>
            )}
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.6rem" }}>
              <button
                type="button"
                className="btn btn-outline"
                disabled={busyId != null}
                onClick={() => setCancelTarget(null)}
              >
                {isEn ? "Keep order" : "Giữ lại đơn"}
              </button>
              <button
                type="submit"
                className="btn"
                disabled={busyId != null}
              >
                {busyId != null
                  ? isEn ? "Cancelling..." : "Đang hủy..."
                  : isEn ? "Confirm cancellation" : "Xác nhận hủy đơn"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
