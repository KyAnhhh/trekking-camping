import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  Backpack,
  CalendarDays,
  CheckCircle2,
  CreditCard,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import { AuthContext } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import { matchesRealtimeEvent, subscribeRealtime } from "../../context/BookingSocketContext";
import { gearService } from "../../api/gearService";
import { bookingService } from "../../api/bookingService";
import { promotionService } from "../../api/promotionService";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import EmptyState from "../../components/common/EmptyState";
import { clearGearCart, readGearCart, writeGearCart } from "../../utils/gearCart";
import { errorMessage, mediaUrl, money } from "../../utils/tour";
import "./gear-rental.css";

function toIsoDate(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

export default function GearOrder() {
  const { user } = useContext(AuthContext);
  const { language } = useLanguage();
  const isEn = language === "en";
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const initialStart = searchParams.get("startDate") || toIsoDate(1);
  const initialEnd = searchParams.get("endDate") || (initialStart > toIsoDate(2) ? initialStart : toIsoDate(2));

  const [rentalMode, setRentalMode] = useState(
    searchParams.get("bookingId") ? "TOUR_LINKED" : "STANDALONE"
  );
  const [bookings, setBookings] = useState([]);
  const [selectedBookingId, setSelectedBookingId] = useState(searchParams.get("bookingId") || "");
  const [startDate, setStartDate] = useState(initialStart);
  const [endDate, setEndDate] = useState(initialEnd);
  const [pickupMethod, setPickupMethod] = useState(
    searchParams.get("bookingId") ? "BASECAMP" : "WAREHOUSE"
  );
  const [pickupLocation, setPickupLocation] = useState("Kho trung tâm Hà Nội (12 Hàng Bông)");
  const [pickupNote, setPickupNote] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [recipientPhone, setRecipientPhone] = useState("");
  const [voucherCode, setVoucherCode] = useState("");
  const [appliedVoucher, setAppliedVoucher] = useState(null);
  const [voucherError, setVoucherError] = useState("");
  const [checkingVoucher, setCheckingVoucher] = useState(false);

  const [gears, setGears] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [qtyMap, setQtyMap] = useState(() => readGearCart()); // { [gearId]: number }
  const [preselectApplied, setPreselectApplied] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [createdOrder, setCreatedOrder] = useState(null);

  useEffect(() => {
    document.title = isEn
      ? "Gear Rental Order | Trek & Camp"
      : "Đơn Thuê Trang Bị | Trek & Camp";
  }, [isEn]);

  useEffect(() => {
    if (!user) return;
    bookingService
      .getMyBookings()
      .then((res) => {
        const list = (res.data?.data || []).filter((b) => b.status !== "CANCELLED");
        setBookings(list);
        const paramBookingId = searchParams.get("bookingId");
        if (paramBookingId) {
          const matched = list.find((b) => String(b.id) === String(paramBookingId));
          if (matched) {
            setRentalMode("TOUR_LINKED");
            setSelectedBookingId(String(matched.id));
            if (matched.departureDate) setStartDate(matched.departureDate);
            if (matched.returnDate) setEndDate(matched.returnDate);
          }
        }
      })
      .catch(() => {});
  }, [user, searchParams]);

  const loadGears = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await gearService.getGears({ startDate, endDate });
      setGears(res.data?.data || []);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate]);

  useEffect(() => {
    loadGears();
  }, [loadGears]);

  useEffect(() => {
    let timer = null;
    const unsub = subscribeRealtime((ev) => {
      if (matchesRealtimeEvent(ev?.type, ["GEAR_CATALOG_UPDATED", "GEAR_STOCK_UPDATED", "GEAR_RENTAL_"])) {
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => {
          loadGears();
        }, 250);
      }
    });
    return () => {
      if (timer) clearTimeout(timer);
      unsub();
    };
  }, [loadGears]);

  useEffect(() => {
    if (preselectApplied || !gears.length) return;
    const raw = searchParams.get("preselect");
    if (!raw) {
      setPreselectApplied(true);
      return;
    }
    const ids = raw
      .split(",")
      .map((s) => Number(s.trim()))
      .filter((n) => n > 0);
    if (ids.length) {
      setQtyMap((prev) => {
        const next = { ...prev };
        for (const id of ids) {
          const g = gears.find((item) => item.id === id);
          if (!g) continue;
          const vList = g.variants || [];
          const chosen =
            vList.find((v) => Number(v.availableStock ?? 0) > 0 && v.conditionStatus !== "MAINTENANCE") ||
            vList[0];
          const avail = chosen ? Number(chosen.availableStock ?? 0) : 0;
          if (chosen && avail > 0 && !next[String(chosen.id)]) {
            next[String(chosen.id)] = { gearId: g.id, variantId: chosen.id, quantity: 1 };
          }
        }
        writeGearCart(next);
        return next;
      });
    }
    setPreselectApplied(true);
  }, [gears, searchParams, preselectApplied]);

  const rentalDays = useMemo(() => {
    if (!startDate || !endDate) return 1;
    const diff = Math.round((new Date(endDate) - new Date(startDate)) / 86400000) + 1;
    return diff > 0 ? diff : 1;
  }, [startDate, endDate]);

  const handleSelectBooking = (bookingIdVal) => {
    setSelectedBookingId(bookingIdVal);
    const found = bookings.find((b) => String(b.id) === String(bookingIdVal));
    if (found) {
      if (found.departureDate) setStartDate(found.departureDate);
      if (found.returnDate) setEndDate(found.returnDate);
    }
  };

  const updateQty = (gearId, variantId, nextQty, maxStock) => {
    setCreatedOrder(null);
    const key = String(variantId);
    setQtyMap((prev) => {
      const next = { ...prev };
      if (nextQty <= 0) {
        delete next[key];
      } else {
        next[key] = {
          gearId: Number(gearId),
          variantId: Number(variantId),
          quantity: Math.min(nextQty, Math.max(1, maxStock)),
        };
      }
      writeGearCart(next);
      return next;
    });
  };

  const cartItems = useMemo(() => {
    return Object.values(qtyMap)
      .map((entry) => {
        const gear = gears.find((g) => String(g.id) === String(entry?.gearId));
        if (!gear || !entry?.variantId || Number(entry.quantity) <= 0) return null;
        const variant = (gear.variants || []).find((v) => String(v.id) === String(entry.variantId));
        if (!variant) return null;
        const avail = Number(variant.availableStock ?? 0);
        return {
          gear,
          variant,
          quantity: avail > 0 ? Math.min(Number(entry.quantity), avail) : 0,
          available: avail,
        };
      })
      .filter((item) => item && item.quantity > 0);
  }, [qtyMap, gears]);

  const totals = useMemo(() => {
    let grossRentalFee = 0;
    let depositFee = 0;
    for (const { variant, quantity } of cartItems) {
      grossRentalFee += Number(variant.rentalPricePerDay || 0) * quantity * rentalDays;
      depositFee += Number(variant.depositFee || 0) * quantity;
    }
    const discountRate = rentalDays >= 5 ? 0.25 : rentalDays >= 3 ? 0.15 : 0;
    const durationDiscount = Math.round(grossRentalFee * discountRate);
    const afterDuration = Math.max(0, grossRentalFee - durationDiscount);
    const voucherDiscount = appliedVoucher ? Math.min(afterDuration, Number(appliedVoucher.discountAmount || 0)) : 0;
    const rentalFee = Math.max(0, afterDuration - voucherDiscount);
    const shippingFee = pickupMethod === "DELIVERY" ? (rentalFee >= 500000 ? 0 : 40000) : 0;
    return {
      grossRentalFee,
      discountRate,
      discountAmount: durationDiscount,
      voucherDiscount,
      rentalFee,
      depositFee,
      shippingFee,
      totalPayable: rentalFee + depositFee + shippingFee,
    };
  }, [cartItems, rentalDays, pickupMethod, appliedVoucher]);

  const handleApplyVoucher = async () => {
    const code = voucherCode.trim().toUpperCase();
    if (!code) return;
    setCheckingVoucher(true);
    setVoucherError("");
    try {
      const baseAmount = Math.max(0, totals.grossRentalFee - totals.discountAmount);
      const res = await promotionService.validateVoucher(code, "GEAR", baseAmount);
      setAppliedVoucher(res.data?.data || null);
    } catch (err) {
      setAppliedVoucher(null);
      setVoucherError(errorMessage(err));
    } finally {
      setCheckingVoucher(false);
    }
  };

  const handleCreateOrder = async () => {
    if (!user) {
      navigate("/login", { state: { from: `${location.pathname}${location.search}` } });
      return;
    }
    if (!cartItems.length || submitting) return;
    if (pickupMethod === "DELIVERY" && (!shippingAddress.trim() || !recipientPhone.trim())) {
      setSubmitError(
        isEn
          ? "Please enter delivery address and recipient phone number."
          : "Vui lòng nhập đầy đủ địa chỉ giao hàng và số điện thoại người nhận."
      );
      return;
    }
    setSubmitting(true);
    setSubmitError("");
    try {
      const payload = {
        bookingId: rentalMode === "TOUR_LINKED" && selectedBookingId ? Number(selectedBookingId) : null,
        startDate,
        endDate,
        pickupMethod,
        pickupLocation: pickupMethod === "BASECAMP" ? null : (pickupMethod === "DELIVERY" ? shippingAddress.trim() : pickupLocation.trim()) || null,
        pickupNote: pickupNote.trim() || null,
        shippingAddress: pickupMethod === "DELIVERY" ? shippingAddress.trim() : null,
        recipientPhone: pickupMethod === "DELIVERY" ? recipientPhone.trim() : null,
        voucherCode: appliedVoucher?.code || null,
        items: cartItems.map(({ gear, variant, quantity }) => ({
          gearItemId: gear.id,
          gearVariantId: variant.id,
          quantity,
        })),
      };
      const res = await gearService.createOrder(payload);
      setCreatedOrder(res.data?.data);
      setQtyMap({});
      clearGearCart();
      loadGears();
    } catch (e) {
      setSubmitError(errorMessage(e));
    } finally {
      setSubmitting(false);
    }
  };

  const handlePayVnpay = async () => {
    if (!createdOrder || submitting) return;
    setSubmitting(true);
    setSubmitError("");
    try {
      const res = await gearService.startVnpayPayment(createdOrder.id);
      const result = res.data?.data;
      if (result?.paymentUrl) {
        window.location.href = result.paymentUrl;
      }
    } catch (e) {
      setSubmitError(errorMessage(e));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="gear-rental-page">
      <section className="gear-rental-hero">
        <div className="container">
          <Link className="back-link" to="/gear-rental" style={{ marginBottom: "0.75rem", display: "inline-flex" }}>
            <ArrowLeft size={16} /> {isEn ? "Back to gear catalog" : "Quay lại kho thuê đồ"}
          </Link>
          <p className="eyebrow">
            <ShoppingBag size={15} />{" "}
            {isEn ? "RENTAL ORDER CHECKOUT" : "XÁC NHẬN ĐƠN THUÊ TRANG BỊ"}
          </p>
          <h1>{isEn ? "Complete Your Gear Rental Order" : "Đặt Thuê Trang Bị Dã Ngoại"}</h1>
          <p className="lead">
            {isEn
              ? "Choose your rental mode, dates, and quantities. Stock is held for 15 minutes upon order creation."
              : "Chọn hình thức thuê, ngày nhận trả và số lượng trang bị. Hệ thống giữ chỗ tồn kho trong 15 phút để bạn thanh toán."}
          </p>
        </div>
      </section>

      <div className="container">
        <section className="panel gear-mode-bar">
          <div>
            <span className="small muted" style={{ display: "block", marginBottom: "0.4rem" }}>
              {isEn ? "Rental mode" : "Hình thức thuê"}
            </span>
            <div className="gear-mode-tabs">
              <button
                type="button"
                className={`gear-mode-tab ${rentalMode === "STANDALONE" ? "is-active" : ""}`}
                onClick={() => {
                  setRentalMode("STANDALONE");
                  setSelectedBookingId("");
                }}
              >
                {isEn ? "Standalone rental" : "Thuê lẻ tự do"}
              </button>
              <button
                type="button"
                className={`gear-mode-tab ${rentalMode === "TOUR_LINKED" ? "is-active" : ""}`}
                onClick={() => setRentalMode("TOUR_LINKED")}
              >
                {isEn ? "Link to booked tour" : "Thuê kèm Tour đã đặt"}
              </button>
            </div>
          </div>

          {rentalMode === "TOUR_LINKED" && (
            <label className="field">
              {isEn ? "Select your trip" : "Chọn chuyến đi của bạn"}
              <select
                value={selectedBookingId}
                onChange={(e) => handleSelectBooking(e.target.value)}
              >
                <option value="">{isEn ? "-- Select tour booking --" : "-- Chọn đơn đặt tour --"}</option>
                {bookings.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.bookingCode} · {b.tourTitle} ({b.departureDate})
                  </option>
                ))}
              </select>
            </label>
          )}

          <label className="field">
            {isEn ? "Pickup date" : "Ngày nhận đồ"}
            <input
              type="date"
              min={toIsoDate(0)}
              value={startDate}
              disabled={rentalMode === "TOUR_LINKED" && Boolean(selectedBookingId)}
              onChange={(e) => {
                setStartDate(e.target.value);
                if (e.target.value > endDate) setEndDate(e.target.value);
              }}
            />
          </label>

          <label className="field">
            {isEn ? `Return date (${rentalDays} ${rentalDays === 1 ? "day" : "days"})` : `Ngày trả đồ (${rentalDays} ngày)`}
            <input
              type="date"
              min={startDate}
              value={endDate}
              disabled={rentalMode === "TOUR_LINKED" && Boolean(selectedBookingId)}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </label>
        </section>

        <div className="gear-workspace-grid">
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            <section className="panel" style={{ padding: "1.25rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.75rem", flexWrap: "wrap", marginBottom: "1rem" }}>
                <h2 style={{ margin: 0, fontSize: "1.15rem" }}>
                  {isEn
                    ? `Selected Equipment (${createdOrder ? (createdOrder.items || []).length : cartItems.length})`
                    : `Trang bị đã chọn (${createdOrder ? (createdOrder.items || []).length : cartItems.length})`}
                </h2>
                <Link className="btn btn-outline btn-small" to="/gear-rental">
                  <Backpack size={15} /> {isEn ? "Browse more gear" : "Xem thêm trang bị"}
                </Link>
              </div>

              {loading ? (
                <LoadingSpinner label={isEn ? "Checking stock..." : "Đang kiểm tra tồn kho..."} />
              ) : error ? (
                <EmptyState
                  error
                  title={isEn ? "Unable to load gear data" : "Không tải được dữ liệu trang bị"}
                  description={error}
                  onRetry={loadGears}
                />
              ) : createdOrder ? (
                <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
                  <div className="notice" style={{ background: "rgba(16, 185, 129, 0.08)", borderColor: "#86efac", color: "#166534", margin: 0 }}>
                    <strong>
                      {isEn ? `Reservation ${createdOrder.orderCode} created` : `Đã tạo đơn giữ chỗ ${createdOrder.orderCode}`}
                    </strong>
                    <p className="small" style={{ margin: "0.25rem 0 0" }}>
                      {isEn
                        ? "Please complete VNPAY payment on the right panel within 15 minutes to confirm your gear."
                        : "Vui lòng bấm Thanh toán VNPAY Sandbox ở khung bên phải trong vòng 15 phút để xác nhận giữ đồ."}
                    </p>
                  </div>
                  {(createdOrder.items || []).map((item) => {
                    const orderDays = Number(createdOrder.rentalDays || rentalDays || 1);
                    const unitPrice = Number(item.unitPricePerDay ?? item.rentalPricePerDay ?? 0);
                    const unitDeposit = Number(item.unitDepositFee ?? item.depositFee ?? 0);
                    const qty = Number(item.quantity || 1);
                    const lineRental =
                      item.subtotalRental != null
                        ? Number(item.subtotalRental)
                        : unitPrice * qty * orderDays;
                    const matchedGear = gears.find(
                      (g) => g.id === item.gearItemId || g.name === item.gearName
                    );
                    const thumbUrl = item.gearImageUrl || item.imageUrl || matchedGear?.imageUrl;
                    return (
                      <div
                        key={item.id || `${item.gearItemId}-${item.gearVariantId}`}
                        style={{
                          display: "grid",
                          gridTemplateColumns: "64px minmax(0, 1fr) auto",
                          alignItems: "center",
                          gap: "0.85rem",
                          padding: "0.75rem 0.9rem",
                          border: "1px solid var(--line, #e0e7dd)",
                          borderRadius: "12px",
                        }}
                      >
                        <div
                          style={{
                            width: "64px",
                            height: "64px",
                            borderRadius: "10px",
                            overflow: "hidden",
                            background: "rgba(16, 185, 129, 0.08)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            flexShrink: 0,
                          }}
                        >
                          {thumbUrl ? (
                            <img
                              src={mediaUrl(thumbUrl)}
                              alt={item.gearName}
                              style={{ width: "100%", height: "100%", objectFit: "cover" }}
                            />
                          ) : (
                            <Backpack size={22} className="muted" />
                          )}
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <strong>{item.gearName}</strong>
                          <div className="small muted">
                            {item.variantLabel ? `${item.variantLabel} · ` : ""}
                            {isEn ? "Qty" : "SL"}: {qty}
                            {unitPrice > 0 && ` · ${money(unitPrice)}/${isEn ? "day" : "ngày"}`}
                            {unitDeposit > 0 && ` · ${isEn ? "Deposit" : "Cọc"}: ${money(unitDeposit * qty)}`}
                          </div>
                        </div>
                        <strong>{money(lineRental)}</strong>
                      </div>
                    );
                  })}
                </div>
              ) : !cartItems.length ? (
                <EmptyState
                  title={isEn ? "Your rental order is empty" : "Chưa có trang bị nào trong đơn"}
                  description={
                    isEn
                      ? "Pick an item below or browse the gear catalog to view details and select gear."
                      : "Hãy chọn nhanh bên dưới hoặc quay lại kho đồ để xem chi tiết và chọn trang bị cần thuê."
                  }
                >
                  <Link className="btn" to="/gear-rental">
                    {isEn ? "Go to gear catalog" : "Mở kho thuê đồ"}
                  </Link>
                </EmptyState>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
                  {cartItems.map(({ gear, variant, quantity, available }) => (
                    <div
                      key={variant.id}
                      style={{
                        display: "grid",
                        gridTemplateColumns: "72px minmax(0, 1fr) auto",
                        gap: "0.9rem",
                        alignItems: "center",
                        padding: "0.85rem",
                        border: "1px solid var(--line, #e0e7dd)",
                        borderRadius: "12px",
                      }}
                    >
                      <Link
                        to={`/gear-rental/${gear.id}`}
                        style={{
                          width: "72px",
                          height: "72px",
                          borderRadius: "10px",
                          overflow: "hidden",
                          background: "rgba(16, 185, 129, 0.08)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        {gear.imageUrl ? (
                          <img
                            src={mediaUrl(gear.imageUrl)}
                            alt={gear.name}
                            style={{ width: "100%", height: "100%", objectFit: "cover" }}
                          />
                        ) : (
                          <Backpack size={26} color="#059669" />
                        )}
                      </Link>

                      <div style={{ minWidth: 0 }}>
                        <Link
                          to={`/gear-rental/${gear.id}`}
                          style={{ fontWeight: 700, color: "inherit", textDecoration: "none", display: "block" }}
                        >
                          {gear.name}
                        </Link>
                        <div className="small" style={{ marginTop: "0.18rem", fontWeight: 600, color: "#059669" }}>
                          {variant.label} · <code>{variant.sku}</code>
                        </div>
                        <div className="small muted" style={{ marginTop: "0.15rem" }}>
                          {money(variant.rentalPricePerDay)}/{isEn ? "day" : "ngày"} · {isEn ? "Deposit" : "Cọc"}:{" "}
                          {money(variant.depositFee)} · {isEn ? `${available} left` : `Còn ${available}`}
                        </div>
                      </div>

                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <div className="gear-qty-stepper">
                          <button
                            type="button"
                            className="btn btn-outline btn-small"
                            onClick={() => updateQty(gear.id, variant.id, quantity - 1, available)}
                            disabled={submitting}
                            aria-label={isEn ? `Decrease ${gear.name}` : `Giảm ${gear.name}`}
                          >
                            <Minus size={14} />
                          </button>
                          <span className="gear-qty-val">{quantity}</span>
                          <button
                            type="button"
                            className="btn btn-outline btn-small"
                            onClick={() => updateQty(gear.id, variant.id, quantity + 1, available)}
                            disabled={submitting || quantity >= available}
                            aria-label={isEn ? `Increase ${gear.name}` : `Tăng ${gear.name}`}
                          >
                            <Plus size={14} />
                          </button>
                        </div>
                        <button
                          type="button"
                          className="text-btn"
                          aria-label={isEn ? `Remove ${gear.name}` : `Xóa ${gear.name}`}
                          onClick={() => updateQty(gear.id, variant.id, 0, available)}
                          disabled={submitting}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

            </section>
          </div>

          <aside className="panel gear-cart-sidebar">
            <h2 style={{ display: "flex", alignItems: "center", gap: "0.5rem", margin: 0 }}>
              <ShoppingBag size={19} /> {isEn ? "Order Summary" : "Tóm Tắt Đơn Thuê"}
            </h2>
            <p className="small muted" style={{ marginTop: "0.35rem" }}>
              <CalendarDays size={13} /> {startDate} → {endDate} (
              {isEn ? `${rentalDays} ${rentalDays === 1 ? "day" : "days"}` : `${rentalDays} ngày`})
            </p>

            {createdOrder ? (
              <div className="notice" style={{ marginTop: "0.75rem" }}>
                <p style={{ display: "flex", alignItems: "center", gap: "0.4rem", fontWeight: 700, margin: "0 0 0.4rem" }}>
                  <CheckCircle2 size={17} color="#059669" />{" "}
                  {isEn ? `Reserved order ${createdOrder.orderCode}` : `Đã giữ chỗ đơn ${createdOrder.orderCode}`}
                </p>
                <p className="small" style={{ margin: "0 0 0.75rem" }}>
                  {isEn ? "Total payable:" : "Tổng thanh toán:"} <strong>{money(createdOrder.totalPayable)}</strong>{" "}
                  {isEn ? "(15-minute hold)." : "(giữ chỗ 15 phút)."}
                </p>
                {submitError && <p className="small" style={{ color: "#dc2626" }}>{submitError}</p>}
                <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                  <button
                    type="button"
                    className="btn"
                    disabled={submitting}
                    onClick={handlePayVnpay}
                  >
                    <CreditCard size={16} />{" "}
                    {submitting
                      ? isEn ? "Redirecting to VNPAY..." : "Đang chuyển VNPAY..."
                      : isEn ? "Pay with VNPAY Sandbox" : "Thanh toán VNPAY Sandbox"}
                  </button>
                  <Link className="btn btn-outline" to="/my-bookings?tab=rentals">
                    {isEn ? "View my rental orders" : "Xem đơn thuê của tôi"}
                  </Link>
                </div>
              </div>
            ) : !cartItems.length ? (
              <p className="small muted" style={{ margin: "1rem 0" }}>
                {isEn
                  ? "Select at least one gear item on the left to calculate rental and deposit fees."
                  : "Hãy chọn ít nhất 1 trang bị bên trái để tính tiền thuê & tiền cọc."}
              </p>
            ) : (
              <>
                <ul className="gear-cart-list">
                  {cartItems.map(({ gear, variant, quantity }) => (
                    <li key={variant.id} className="gear-cart-item">
                      <div>
                        <strong>{gear.name}</strong>
                        <div className="small muted">
                          {variant.label} · {quantity} x {money(variant.rentalPricePerDay)}/{isEn ? "day" : "ngày"}
                        </div>
                      </div>
                      <span className="small" style={{ fontWeight: 600 }}>
                        {money(Number(variant.rentalPricePerDay || 0) * quantity * rentalDays)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="gear-cart-totals">
                  <div className="gear-cart-row">
                    <span>
                      {isEn
                        ? `Rental fee (${rentalDays} ${rentalDays === 1 ? "day" : "days"})`
                        : `Tiền thuê (${rentalDays} ngày)`}
                    </span>
                    <strong>{money(totals.grossRentalFee)}</strong>
                  </div>
                  {totals.discountAmount > 0 && (
                    <div className="gear-cart-row" style={{ color: "#059669" }}>
                      <span>
                        {isEn
                          ? `Multi-day discount (-${Math.round(totals.discountRate * 100)}%)`
                          : `Ưu đãi thuê dài ngày (-${Math.round(totals.discountRate * 100)}%)`}
                      </span>
                      <strong>-{money(totals.discountAmount)}</strong>
                    </div>
                  )}
                  {totals.voucherDiscount > 0 && (
                    <div className="gear-cart-row" style={{ color: "#059669" }}>
                      <span>{isEn ? `Voucher (${appliedVoucher?.code})` : `Mã giảm giá (${appliedVoucher?.code})`}</span>
                      <strong>-{money(totals.voucherDiscount)}</strong>
                    </div>
                  )}
                  <div className="gear-cart-row">
                    <span>{isEn ? "Deposit (100% refundable)" : "Tiền cọc (hoàn lại 100%)"}</span>
                    <strong>{money(totals.depositFee)}</strong>
                  </div>
                  {pickupMethod === "DELIVERY" && (
                    <div className="gear-cart-row">
                      <span>{isEn ? "2-way shipping (free >= 500k)" : "Phí ship 2 chiều (miễn phí từ 500k)"}</span>
                      <strong>{totals.shippingFee === 0 ? (isEn ? "Free" : "Miễn phí") : money(totals.shippingFee)}</strong>
                    </div>
                  )}
                  <div className="gear-cart-row gear-cart-total-pay">
                    <span>{isEn ? "Total payable" : "Tổng thanh toán"}</span>
                    <span>{money(totals.totalPayable)}</span>
                  </div>
                </div>

                <div style={{ marginBottom: "0.75rem" }}>
                  <div style={{ display: "flex", gap: "0.4rem", alignItems: "center" }}>
                    <input
                      type="text"
                      placeholder={isEn ? "Promo code (e.g. GEAR20)" : "Nhập mã giảm giá (VD: GEAR20)"}
                      value={voucherCode}
                      onChange={(e) => {
                        setVoucherCode(e.target.value.toUpperCase());
                        if (appliedVoucher) setAppliedVoucher(null);
                        if (voucherError) setVoucherError("");
                      }}
                      style={{ flex: 1, height: "38px" }}
                    />
                    <button
                      type="button"
                      className="btn btn-outline btn-small"
                      disabled={checkingVoucher || !voucherCode.trim()}
                      onClick={handleApplyVoucher}
                      style={{ whiteSpace: "nowrap", height: "38px" }}
                    >
                      {checkingVoucher ? "..." : (isEn ? "Apply" : "Áp dụng")}
                    </button>
                  </div>
                  {appliedVoucher && (
                    <div className="small" style={{ color: "#059669", marginTop: "0.25rem" }}>
                      Đã áp dụng <strong>{appliedVoucher.code}</strong> (-{money(totals.voucherDiscount)})
                    </div>
                  )}
                  {voucherError && (
                    <div className="small" style={{ color: "#dc2626", marginTop: "0.25rem" }}>
                      {voucherError}
                    </div>
                  )}
                </div>

                <label className="field" style={{ marginBottom: "0.65rem" }}>
                  {isEn ? "Pickup method" : "Hình thức nhận đồ"}
                  <select
                    value={pickupMethod}
                    onChange={(e) => {
                      const val = e.target.value;
                      setPickupMethod(val);
                      if (val === "WAREHOUSE") setPickupLocation("Kho trung tâm Hà Nội (12 Hàng Bông)");
                      else if (val === "DELIVERY") setPickupLocation("");
                    }}
                  >
                    <option value="BASECAMP">
                      {isEn ? "Pickup at trailhead basecamp (with guide)" : "Nhận tại điểm tập kết / Trailhead"}
                    </option>
                    <option value="WAREHOUSE">
                      {isEn ? "Pickup at Trek & Camp warehouse" : "Nhận trực tiếp tại kho Trek & Camp"}
                    </option>
                    <option value="DELIVERY">
                      {isEn ? "Door-to-door delivery" : "Giao nhận tận nơi"}
                    </option>
                  </select>
                </label>

                {pickupMethod === "WAREHOUSE" && (
                  <label className="field" style={{ marginBottom: "0.65rem" }}>
                    {isEn ? "Warehouse branch" : "Chọn chi nhánh kho"}
                    <select value={pickupLocation} onChange={(e) => setPickupLocation(e.target.value)}>
                      <option value="Kho trung tâm Hà Nội (12 Hàng Bông)">Kho Hà Nội (12 Hàng Bông)</option>
                      <option value="Kho Sa Pa (36 Cầu Mây)">Kho Sa Pa (36 Cầu Mây)</option>
                      <option value="Kho Đà Lạt (18 Phan Đình Phùng)">Kho Đà Lạt (18 Phan Đình Phùng)</option>
                    </select>
                  </label>
                )}

                {pickupMethod === "DELIVERY" && (
                  <>
                    <label className="field" style={{ marginBottom: "0.65rem" }}>
                      {isEn ? "Recipient phone *" : "Số điện thoại người nhận *"}
                      <input
                        required
                        maxLength={30}
                        placeholder="VD: 0912345678"
                        value={recipientPhone}
                        onChange={(e) => setRecipientPhone(e.target.value)}
                      />
                    </label>
                    <label className="field" style={{ marginBottom: "0.65rem" }}>
                      {isEn ? "Delivery address *" : "Địa chỉ giao & thu hồi đồ *"}
                      <input
                        required
                        maxLength={320}
                        placeholder={isEn ? "House number, street, ward, district..." : "Số nhà, đường, phường/xã, quận/huyện..."}
                        value={shippingAddress}
                        onChange={(e) => setShippingAddress(e.target.value)}
                      />
                    </label>
                  </>
                )}

                <p className="small muted" style={{ margin: "0 0 0.65rem", lineHeight: 1.45 }}>
                  {isEn
                    ? "Policy: Free 100% cancellation >= 48h before pickup; 50% rental fee + 100% deposit refund for 24-48h."
                    : "Chính sách: Hủy trước >= 48h hoàn 100%; hủy trong 24–48h hoàn 100% cọc + 50% tiền thuê."}
                </p>

                <label className="field" style={{ marginBottom: "0.75rem" }}>
                  {isEn ? "Pickup note (time, extra requests...)" : "Ghi chú nhận đồ (giờ nhận, yêu cầu thêm...)"}
                  <input
                    maxLength={400}
                    placeholder={isEn ? "E.g. Pickup at 6:00 AM at trailhead..." : "VD: Nhận đồ lúc 6h sáng tại điểm tập kết..."}
                    value={pickupNote}
                    onChange={(e) => setPickupNote(e.target.value)}
                  />
                </label>

                {submitError && (
                  <p className="small" role="alert" style={{ color: "#dc2626", marginBottom: "0.6rem" }}>
                    {submitError}
                  </p>
                )}

                <button
                  type="button"
                  className="btn"
                  style={{ width: "100%", justifyContent: "center" }}
                  disabled={submitting}
                  onClick={handleCreateOrder}
                >
                  {submitting
                    ? isEn ? "Reserving..." : "Đang giữ chỗ..."
                    : user
                    ? isEn ? "Reserve & Hold for 15 min" : "Đặt thuê & Giữ chỗ 15 phút"
                    : isEn ? "Sign in to rent gear" : "Đăng nhập để đặt thuê"}
                </button>
                <p className="small muted" style={{ marginTop: "0.6rem", display: "flex", gap: "0.3rem" }}>
                  <ShieldCheck size={14} style={{ flexShrink: 0, marginTop: 2 }} />
                  {isEn
                    ? "Your deposit will be refunded after the guide inspects and settles the returned gear."
                    : "Tiền cọc sẽ được hoàn trả sau khi HDV nghiệm thu đồ nguyên vẹn."}
                </p>
              </>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
