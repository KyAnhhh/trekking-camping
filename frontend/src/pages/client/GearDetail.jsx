import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowUpRight,
  Backpack,
  CheckCircle2,
  Clock,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Star,
} from "lucide-react";
import { gearService } from "../../api/gearService";
import { useLanguage } from "../../context/LanguageContext";
import { addGearToCart } from "../../utils/gearCart";
import GearCard from "../../components/gear/GearCard";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import EmptyState from "../../components/common/EmptyState";
import { mediaUrl } from "../../utils/tour";
import { dateLabel, errorMessage, money } from "../../utils/tour";
import "./gear-rental.css";

const CATEGORY_LABELS = {
  vi: {
    FOOTWEAR: "Giày & Gậy leo núi",
    CAMPING: "Lều trại & Ngủ đêm",
    BACKPACK: "Balo trợ lực",
    SAFETY: "Đèn & Sinh tồn",
    CLOTHING: "Trang phục giữ nhiệt",
    NUTRITION: "Nước & Dinh dưỡng",
  },
  en: {
    FOOTWEAR: "Boots & Poles",
    CAMPING: "Tents & Sleeping",
    BACKPACK: "Trekking Packs",
    SAFETY: "Lights & Survival",
    CLOTHING: "Thermal Apparel",
    NUTRITION: "Hydration & Fuel",
  },
};

const CONDITION_LABELS = {
  vi: {
    NEW: "Mới 100%",
    GOOD: "Còn mới / Tốt",
    FAIR: "Đã qua sử dụng",
    MAINTENANCE: "Đang bảo dưỡng",
  },
  en: {
    NEW: "Brand New",
    GOOD: "Like New / Good",
    FAIR: "Pre-owned",
    MAINTENANCE: "Maintenance",
  },
};

function toIsoDate(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

export default function GearDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { language } = useLanguage();
  const isEn = language === "en";
  const catMap = isEn ? CATEGORY_LABELS.en : CATEGORY_LABELS.vi;
  const condMap = isEn ? CONDITION_LABELS.en : CONDITION_LABELS.vi;

  const [startDate, setStartDate] = useState(() => toIsoDate(1));
  const [endDate, setEndDate] = useState(() => toIsoDate(2));
  const [gear, setGear] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [imgError, setImgError] = useState(false);
  const [selectedQty, setSelectedQty] = useState(1);
  const [selectedVariantId, setSelectedVariantId] = useState(null);
  const [addedNotice, setAddedNotice] = useState(false);
  const [reviewData, setReviewData] = useState(null);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [res, revRes] = await Promise.all([
        gearService.getGearDetail(id, { startDate, endDate }),
        gearService.getGearReviews(id).catch(() => ({ data: { data: null } })),
      ]);
      const item = res.data?.data;
      setGear(item);
      setReviewData(revRes.data?.data || null);
      const vList = item?.variants || [];
      if (vList.length) {
        setSelectedVariantId((prev) => {
          const stillExists = vList.find((v) => v.id === prev);
          if (stillExists) return stillExists.id;
          const firstAvail = vList.find((v) => (v.availableStock ?? 0) > 0 && v.conditionStatus !== "MAINTENANCE");
          return (firstAvail || vList[0]).id;
        });
      } else {
        setSelectedVariantId(null);
      }
      if (item?.category) {
        const relRes = await gearService.getGears({
          category: item.category,
          startDate,
          endDate,
        });
        setRelated((relRes.data?.data || []).filter((g) => String(g.id) !== String(id)).slice(0, 3));
      }
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [id, startDate, endDate]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const rentalDays = useMemo(() => {
    if (!startDate || !endDate) return 1;
    const diff = Math.round((new Date(endDate) - new Date(startDate)) / 86400000) + 1;
    return diff > 0 ? diff : 1;
  }, [startDate, endDate]);

  if (loading) {
    return (
      <div className="container page-space">
        <LoadingSpinner label={isEn ? "Loading gear details..." : "Đang tải chi tiết trang bị..."} />
      </div>
    );
  }

  if (error || !gear) {
    return (
      <div className="container page-space">
        <EmptyState
          error
          title={isEn ? "Gear item not found" : "Không tìm thấy vật dụng"}
          description={error}
          onRetry={loadDetail}
        >
          <Link className="btn btn-outline" to="/gear-rental">
            {isEn ? "Back to gear catalog" : "Quay lại kho thuê đồ"}
          </Link>
        </EmptyState>
      </div>
    );
  }

  const variants = gear.variants || [];
  const selectedVariant = variants.find((v) => v.id === selectedVariantId) || variants[0] || null;
  const activePrice = selectedVariant ? selectedVariant.rentalPricePerDay : gear.rentalPricePerDay;
  const activeDeposit = selectedVariant ? selectedVariant.depositFee : gear.depositFee;
  const activeCondition = selectedVariant?.conditionStatus || gear.conditionStatus || "NEW";
  const available = selectedVariant
    ? Number(selectedVariant.availableStock ?? 0)
    : Number(gear.availableStock ?? gear.totalStock ?? 0);
  const outOfStock = available <= 0 || activeCondition === "MAINTENANCE";
  const safeQty = outOfStock ? 1 : Math.min(selectedQty, available);
  const grossRental = Number(activePrice || 0) * rentalDays * safeQty;
  const discountRate = rentalDays >= 5 ? 0.25 : rentalDays >= 3 ? 0.15 : 0;
  const estDiscount = Math.round(grossRental * discountRate);
  const estRental = Math.max(0, grossRental - estDiscount);
  const estDeposit = Number(activeDeposit || 0) * safeQty;
  const estTotal = estRental + estDeposit;

  const handleAddToCart = () => {
    if (outOfStock || !selectedVariant) return;
    addGearToCart(gear.id, selectedVariant.id, safeQty, available);
    setAddedNotice(true);
    setTimeout(() => setAddedNotice(false), 2600);
  };

  const handleRentNow = () => {
    if (outOfStock || !selectedVariant) return;
    addGearToCart(gear.id, selectedVariant.id, safeQty, available);
    navigate(`/gear-rental/order?startDate=${startDate}&endDate=${endDate}`);
  };

  return (
    <div className="container page-space gear-detail-page">
      <Link className="back-link" to="/gear-rental">
        <ArrowLeft size={16} /> {isEn ? "Back to Gear Rental" : "Kho thuê đồ dã ngoại"}
      </Link>

      <div className="gd-layout">
        <div className="gd-media-card">
          {!imgError && gear.imageUrl ? (
            <img
              src={mediaUrl(gear.imageUrl)}
              alt={gear.name}
              onError={() => setImgError(true)}
            />
          ) : (
            <div className="gear-card-fallback" aria-hidden="true">
              <Backpack size={52} strokeWidth={1.4} />
              <span>{gear.code}</span>
            </div>
          )}
          <span className="gear-cat-badge">{catMap[gear.category] || gear.category}</span>
        </div>

        <section className="gd-info-card">
          <div className="gd-code-row">
            <span className="gd-code-pill">{selectedVariant?.sku || gear.code}</span>
            <span
              className={`gear-stock-pill ${
                outOfStock ? "stock-empty" : available <= 5 ? "stock-low" : "stock-ok"
              }`}
            >
              {activeCondition === "MAINTENANCE"
                ? isEn ? "Under maintenance" : "Đang bảo dưỡng"
                : outOfStock
                ? isEn ? "Out of stock" : "Hết hàng ngày này"
                : isEn ? `${available} available` : `Còn ${available} chiếc khả dụng`}
            </span>
          </div>

          <h1>{gear.name}</h1>

          {gear.specifications && <p className="gear-specs">{gear.specifications}</p>}
          {gear.description && <p className="gear-desc" style={{ flex: "none" }}>{gear.description}</p>}

          {variants.length > 1 && (
            <div style={{ margin: "0.75rem 0 0.25rem" }}>
              <span className="small muted" style={{ display: "block", marginBottom: "0.45rem" }}>
                {isEn ? "Select option:" : "Chọn phân loại:"}{" "}
                <strong style={{ color: "var(--ink)" }}>{selectedVariant?.label}</strong>
              </span>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem" }}>
                {variants.map((v) => {
                  const vOut = (v.availableStock ?? 0) <= 0 || v.conditionStatus === "MAINTENANCE";
                  const isSel = v.id === selectedVariant?.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      disabled={vOut}
                      onClick={() => {
                        setSelectedVariantId(v.id);
                        setSelectedQty(1);
                      }}
                      className={`gear-cat-pill ${isSel ? "is-active" : ""}`}
                      style={vOut ? { opacity: 0.45, cursor: "not-allowed", textDecoration: "line-through" } : undefined}
                      title={vOut ? (isEn ? "Out of stock" : "Hết hàng") : `${v.label} (${v.availableStock})`}
                    >
                      {v.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="gd-price-panel">
            <div>
              <span>{isEn ? "Rental rate" : "Giá thuê mỗi ngày"}</span>
              <strong>
                {money(activePrice)}
                <small style={{ fontWeight: 500, fontSize: "0.82rem", color: "var(--muted)" }}>
                  {isEn ? " / day" : " / ngày"}
                </small>
              </strong>
            </div>
            <div>
              <span>{isEn ? "Refundable deposit" : "Tiền cọc (hoàn 100%)"}</span>
              <strong>{money(activeDeposit)}</strong>
            </div>
          </div>

          <div className="gd-meta-list">
            <div className="gd-meta-box">
              <span>{isEn ? "Condition" : "Tình trạng"}</span>
              <strong>{condMap[activeCondition] || condMap.NEW}</strong>
            </div>
            <div className="gd-meta-box">
              <span>{isEn ? "Inspection / Expiry" : "Hạn sử dụng / Kiểm định"}</span>
              <strong>{gear.expiryDate ? dateLabel(gear.expiryDate) : isEn ? "No limit" : "Không giới hạn"}</strong>
            </div>
          </div>

          <div className="gd-date-grid">
            <label className="field">
              {isEn ? "Pickup date" : "Ngày nhận đồ"}
              <input
                type="date"
                min={toIsoDate(0)}
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  if (e.target.value > endDate) setEndDate(e.target.value);
                }}
              />
            </label>
            <label className="field">
              {isEn ? `Return date (${rentalDays}d)` : `Ngày trả đồ (${rentalDays} ngày)`}
              <input
                type="date"
                min={startDate}
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </label>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}>
            <div className="gear-qty-stepper" style={{ minWidth: "128px" }}>
              <button
                type="button"
                className="btn btn-outline btn-small"
                disabled={outOfStock || safeQty <= 1}
                onClick={() => setSelectedQty((q) => Math.max(1, q - 1))}
                aria-label={isEn ? "Decrease quantity" : "Giảm số lượng"}
              >
                <Minus size={14} />
              </button>
              <span className="gear-qty-val">{safeQty}</span>
              <button
                type="button"
                className="btn btn-outline btn-small"
                disabled={outOfStock || safeQty >= available}
                onClick={() => setSelectedQty((q) => Math.min(available, q + 1))}
                aria-label={isEn ? "Increase quantity" : "Tăng số lượng"}
              >
                <Plus size={14} />
              </button>
            </div>
            <div className="small muted">
              {isEn
                ? `Estimated (${safeQty} item${safeQty > 1 ? "s" : ""}, ${rentalDays}d):`
                : `Ước tính (${safeQty} món, ${rentalDays} ngày):`}{" "}
              <strong style={{ color: "var(--ink)" }}>{money(estTotal)}</strong>{" "}
              ({isEn ? "rental" : "thuê"} {money(estRental)} + {isEn ? "deposit" : "cọc"} {money(estDeposit)})
              {estDiscount > 0 && (
                <span style={{ display: "block", color: "#059669", fontWeight: 600, marginTop: "2px" }}>
                  {isEn
                    ? `Multi-day discount (${Math.round(discountRate * 100)}% off): -${money(estDiscount)}`
                    : `Ưu đãi thuê dài ngày (-${Math.round(discountRate * 100)}%): giảm ${money(estDiscount)}`}
                </span>
              )}
            </div>
          </div>

          {addedNotice && (
            <div className="notice" style={{ padding: "0.6rem 0.9rem", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.75rem", flexWrap: "wrap" }}>
              <span className="small" style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", fontWeight: 600 }}>
                <CheckCircle2 size={16} color="#059669" />
                {isEn ? "Added to your rental order!" : "Đã thêm vào đơn thuê đồ!"}
              </span>
              <Link className="text-link small" to={`/gear-rental/order?startDate=${startDate}&endDate=${endDate}`}>
                {isEn ? "View rental order →" : "Xem đơn thuê →"}
              </Link>
            </div>
          )}

          <div className="gd-actions">
            <button
              type="button"
              className="btn btn-outline"
              disabled={outOfStock}
              onClick={handleAddToCart}
            >
              <ShoppingBag size={16} />{" "}
              {isEn ? "Add to rental order" : "Thêm vào đơn thuê"}
            </button>
            <button
              type="button"
              className="btn"
              disabled={outOfStock}
              onClick={handleRentNow}
            >
              <Backpack size={16} />{" "}
              {outOfStock
                ? isEn ? "Out of stock for selected dates" : "Hết hàng trong ngày đã chọn"
                : isEn ? "Rent now" : "Thuê ngay"}
            </button>
            <Link className="btn btn-outline" to="/gear-rental">
              {isEn ? "Browse all gear" : "Xem toàn bộ kho đồ"} <ArrowUpRight size={16} />
            </Link>
          </div>
        </section>
      </div>

      <section className="gd-policy-grid" aria-label={isEn ? "Rental policies" : "Quy định thuê đồ"}>
        <article className="gd-policy-card">
          <h3><Clock size={18} color="var(--forest)" /> {isEn ? "15-Minute Stock Hold" : "Giữ chỗ tồn kho 15 phút"}</h3>
          <p>
            {isEn
              ? "Stock is reserved exclusively for you for 15 minutes while completing sandbox payment."
              : "Ngay khi tạo đơn, số lượng đồ được giữ riêng cho bạn trong 15 phút để hoàn tất thanh toán."}
          </p>
        </article>
        <article className="gd-policy-card">
          <h3><CheckCircle2 size={18} color="var(--forest)" /> {isEn ? "100% Cancel Before Pickup" : "Hủy hoàn 100% trước ngày nhận"}</h3>
          <p>
            {isEn
              ? "Cancel any confirmed order before the pickup date to unlock a 100% refund of rental and deposit fees."
              : "Đơn đã xác nhận được hủy hoàn 100% tiền thuê + tiền cọc trước ngày nhận đồ."}
          </p>
        </article>
        <article className="gd-policy-card">
          <h3><ShieldCheck size={18} color="var(--forest)" /> {isEn ? "Trailhead Pickup & Deposit Return" : "Nhận đồ & Hoàn cọc minh bạch"}</h3>
          <p>
            {isEn
              ? "Guides hand over equipment at the basecamp and settle your deposit immediately upon intact return."
              : "HDV bàn giao tại điểm tập kết và nghiệm thu hoàn cọc ngay khi kết thúc hành trình."}
          </p>
        </article>
      </section>

      <section className="panel" style={{ marginTop: "1.5rem", padding: "1.25rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.75rem", flexWrap: "wrap", marginBottom: "0.75rem" }}>
          <h2 style={{ margin: 0, fontSize: "1.15rem", display: "flex", alignItems: "center", gap: "0.45rem" }}>
            <Star size={18} color="#d97706" fill="#d97706" />
            {isEn ? "Equipment Reviews & Fit Advisor" : "Đánh Giá Trang Bị & Tư Vấn Chọn Size"}
          </h2>
          {reviewData?.totalReviews > 0 && (
            <span className="count-pill">
              {reviewData.avgRating}/5 ★ ({reviewData.totalReviews} {isEn ? "reviews" : "đánh giá"})
            </span>
          )}
        </div>

        {!reviewData?.totalReviews ? (
          <p className="small muted" style={{ margin: 0 }}>
            {isEn
              ? "No equipment reviews yet. Rent and complete an order to share feedback on durability and sizing."
              : "Chưa có đánh giá nào cho trang bị này. Khách hoàn tất đơn thuê có thể gửi nhận xét về chất lượng và độ vừa."}
          </p>
        ) : (
          <>
            <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", marginBottom: "1rem" }}>
              {[
                { key: "SMALL", label: isEn ? "Runs small (size up)" : "Hơi chật (nên tăng 1 size)" },
                { key: "TRUE_TO_SIZE", label: isEn ? "True to size" : "Vừa chuẩn" },
                { key: "LARGE", label: isEn ? "Runs large" : "Hơi rộng" },
              ].map((f) => {
                const count = reviewData.fitCounts?.[f.key] || 0;
                const pct = Math.round((count / reviewData.totalReviews) * 100);
                return (
                  <div
                    key={f.key}
                    style={{
                      flex: "1 1 160px",
                      padding: "0.65rem 0.85rem",
                      borderRadius: "10px",
                      border: "1px solid var(--line)",
                    }}
                  >
                    <div className="small muted">{f.label}</div>
                    <strong>{pct}%</strong> <span className="small muted">({count})</span>
                  </div>
                );
              })}
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              {(reviewData.reviews || []).map((rev) => (
                <article
                  key={rev.id}
                  style={{ paddingTop: "0.65rem", borderTop: "1px dashed var(--line)" }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem", flexWrap: "wrap" }}>
                    <strong>{rev.authorName}</strong>
                    <span className="small" style={{ color: "#d97706", fontWeight: 700 }}>
                      {"★".repeat(rev.rating)} ({rev.rating}/5)
                    </span>
                  </div>
                  {rev.comment && (
                    <p className="small" style={{ margin: "0.3rem 0 0" }}>
                      {rev.comment}
                    </p>
                  )}
                </article>
              ))}
            </div>
          </>
        )}
      </section>

      {related.length > 0 && (
        <section className="gd-related">
          <div className="section-heading">
            <h2>{isEn ? "Similar Equipment" : "Trang bị cùng danh mục"}</h2>
            <Link className="text-link" to="/gear-rental">
              {isEn ? "View all" : "Xem tất cả"} <ArrowUpRight size={16} />
            </Link>
          </div>
          <div className="gear-catalog-grid">
            {related.map((item) => (
              <GearCard key={item.id} gear={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
