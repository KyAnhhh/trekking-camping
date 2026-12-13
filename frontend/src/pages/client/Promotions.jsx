import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Backpack,
  CalendarClock,
  Check,
  Copy,
  PackageCheck,
  ShieldCheck,
  Sparkles,
  Tag,
  Truck,
} from "lucide-react";
import { promotionService } from "../../api/promotionService";
import { gearService } from "../../api/gearService";
import { useLanguage } from "../../context/LanguageContext";
import useResource from "../../hooks/useResource";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import EmptyState from "../../components/common/EmptyState";
import { dateLabel, money } from "../../utils/tour";

const SCOPE_LABELS = {
  vi: { ALL: "Tour & Thuê đồ", TOUR: "Chỉ Đặt Tour", GEAR: "Chỉ Thuê đồ" },
  en: { ALL: "Tours & Gear", TOUR: "Tours Only", GEAR: "Gear Rental Only" },
};

export default function Promotions() {
  const { language } = useLanguage();
  const isEn = language === "en";
  const [scope, setScope] = useState("ALL");
  const [copiedCode, setCopiedCode] = useState("");
  const [bundles, setBundles] = useState([]);

  useEffect(() => {
    document.title = isEn ? "Promotions & Vouchers | Trek & Camp" : "Ưu Đãi & Mã Giảm Giá | Trek & Camp";
  }, [isEn]);

  useEffect(() => {
    gearService
      .getBundles()
      .then((res) => setBundles(res.data?.data || []))
      .catch(() => setBundles([]));
  }, []);

  const load = useCallback(
    async () => (await promotionService.getPublicVouchers(scope === "ALL" ? undefined : scope)).data.data,
    [scope]
  );
  const { data, loading, error, reload } = useResource(load);

  const handleCopy = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(""), 1800);
    } catch {
      setCopiedCode(code);
    }
  };

  const scopeMap = isEn ? SCOPE_LABELS.en : SCOPE_LABELS.vi;

  return (
    <div className="container page-space">
      <header
        className="panel"
        style={{
          marginBottom: "1.5rem",
          padding: "1.75rem",
          background: "linear-gradient(135deg, rgba(16, 185, 129, 0.12), rgba(15, 29, 22, 0.04))",
          border: "1px solid var(--line)",
        }}
      >
        <p className="eyebrow" style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
          <Sparkles size={14} /> {isEn ? "PROMOTIONS & EXPEDITION PERKS" : "ƯU ĐÃI & ĐẶC QUYỀN MÙA LEO NÚI"}
        </p>
        <h1 style={{ marginBottom: "0.5rem" }}>
          {isEn ? "Grab Active Trekking & Gear Deals" : "Săn Mã Giảm Giá Tour & Thuê Trang Bị"}
        </h1>
        <p className="muted" style={{ margin: "0 0 1.25rem", maxWidth: "680px" }}>
          {isEn
            ? "Stack seasonal vouchers with multi-day rental discounts, free 2-way gear shipping, and flexible cancellation policies."
            : "Kết hợp mã giảm giá theo mùa cùng ưu đãi thuê dài ngày, miễn phí ship 2 chiều và chính sách hủy đơn linh hoạt."}
        </p>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "0.75rem" }}>
          <div className="panel" style={{ padding: "0.85rem 1rem", display: "flex", gap: "0.65rem", alignItems: "center" }}>
            <CalendarClock size={20} color="#059669" style={{ flexShrink: 0 }} />
            <div>
              <strong style={{ fontSize: "0.92rem", display: "block" }}>
                {isEn ? "Multi-day up to -25%" : "Thuê dài ngày giảm tới 25%"}
              </strong>
              <span className="small muted">{isEn ? "3+ days -15% · 5+ days -25%" : "Từ 3 ngày -15% · Từ 5 ngày -25%"}</span>
            </div>
          </div>
          <div className="panel" style={{ padding: "0.85rem 1rem", display: "flex", gap: "0.65rem", alignItems: "center" }}>
            <Truck size={20} color="#059669" style={{ flexShrink: 0 }} />
            <div>
              <strong style={{ fontSize: "0.92rem", display: "block" }}>
                {isEn ? "Free 2-way shipping" : "Miễn phí ship 2 chiều"}
              </strong>
              <span className="small muted">{isEn ? "For gear rentals from 500k" : "Cho đơn thuê trang bị từ 500.000 đ"}</span>
            </div>
          </div>
          <div className="panel" style={{ padding: "0.85rem 1rem", display: "flex", gap: "0.65rem", alignItems: "center" }}>
            <ShieldCheck size={20} color="#059669" style={{ flexShrink: 0 }} />
            <div>
              <strong style={{ fontSize: "0.92rem", display: "block" }}>
                {isEn ? "Flexible 48h refund" : "Hủy trước 48h hoàn 100%"}
              </strong>
              <span className="small muted">{isEn ? "Sanitized with 24h buffer" : "Đồ vệ sinh khử khuẩn 24h giữa lượt"}</span>
            </div>
          </div>
        </div>
      </header>

      <div className="admin-tab-group" role="tablist" style={{ marginBottom: "1.25rem" }}>
        {[
          { key: "ALL", label: isEn ? "All deals" : "Tất cả ưu đãi" },
          { key: "TOUR", label: isEn ? "Tour bookings" : "Đặt Tour" },
          { key: "GEAR", label: isEn ? "Gear rental" : "Thuê trang bị" },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            className={`admin-tab-btn ${scope === tab.key ? "is-active" : ""}`}
            onClick={() => setScope(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : error ? (
        <EmptyState error description={error} onRetry={reload} />
      ) : !data?.length ? (
        <EmptyState
          title={isEn ? "No active vouchers right now" : "Hiện chưa có mã giảm giá nào đang mở"}
          description={isEn ? "Check back soon for seasonal trekking offers." : "Hãy quay lại sau để săn ưu đãi theo mùa leo núi nhé."}
        />
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
            gap: "1rem",
            marginBottom: "2.25rem",
          }}
        >
          {data.map((v) => {
            const isPercent = v.discountType === "PERCENT";
            const headline = isPercent ? `-${Number(v.discountValue || 0)}%` : `-${money(v.discountValue)}`;
            const remaining = v.usageLimit != null ? Math.max(0, v.usageLimit - (v.usedCount || 0)) : null;

            return (
              <article
                key={v.id}
                className="panel"
                style={{
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  gap: "0.85rem",
                  border: "1px dashed var(--accent, #22c55e)",
                }}
              >
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", marginBottom: "0.5rem" }}>
                    <span className="badge badge-info">{scopeMap[v.scope] || v.scope}</span>
                    <strong style={{ fontSize: "1.2rem", color: "#059669" }}>{headline}</strong>
                  </div>
                  <h2 style={{ fontSize: "1.05rem", margin: "0 0 0.35rem" }}>{v.title}</h2>
                  {v.description && (
                    <p className="small muted" style={{ margin: "0 0 0.6rem", lineHeight: 1.5 }}>
                      {v.description}
                    </p>
                  )}
                  <div className="small muted" style={{ display: "flex", flexDirection: "column", gap: "0.2rem" }}>
                    {Number(v.minOrderAmount || 0) > 0 && (
                      <span>• {isEn ? "Min order:" : "Đơn tối thiểu:"} {money(v.minOrderAmount)}</span>
                    )}
                    {isPercent && Number(v.maxDiscountAmount || 0) > 0 && (
                      <span>• {isEn ? "Max discount:" : "Giảm tối đa:"} {money(v.maxDiscountAmount)}</span>
                    )}
                    {v.validTo && (
                      <span>• {isEn ? "Valid until:" : "HSD:"} {dateLabel(v.validTo)}</span>
                    )}
                    {remaining != null && (
                      <span>• {isEn ? "Remaining:" : "Còn lại:"} {remaining} {isEn ? "uses" : "lượt"}</span>
                    )}
                  </div>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", paddingTop: "0.65rem", borderTop: "1px solid var(--line)" }}>
                  <code
                    style={{
                      flex: 1,
                      padding: "0.45rem 0.7rem",
                      borderRadius: "8px",
                      fontWeight: 700,
                      letterSpacing: "0.05em",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.35rem",
                    }}
                  >
                    <Tag size={14} /> {v.code}
                  </code>
                  <button
                    type="button"
                    className="btn btn-small"
                    onClick={() => handleCopy(v.code)}
                    style={{ whiteSpace: "nowrap" }}
                  >
                    {copiedCode === v.code ? <><Check size={14} /> {isEn ? "Copied" : "Đã chép"}</> : <><Copy size={14} /> {isEn ? "Copy" : "Sao chép"}</>}
                  </button>
                </div>

                <div style={{ display: "flex", gap: "0.75rem" }}>
                  {v.scope !== "GEAR" && (
                    <Link className="text-link small" to="/tours">
                      {isEn ? "Browse Tours →" : "Chọn Tour →"}
                    </Link>
                  )}
                  {v.scope !== "TOUR" && (
                    <Link className="text-link small" to="/gear-rental/order">
                      {isEn ? "Rent Gear →" : "Thuê đồ ngay →"}
                    </Link>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {bundles.length > 0 && (
        <section style={{ marginBottom: "2.25rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.75rem", flexWrap: "wrap", marginBottom: "0.85rem" }}>
            <div>
              <p className="eyebrow" style={{ marginBottom: "0.2rem" }}>
                <Backpack size={14} /> {isEn ? "CURATED GEAR BUNDLES" : "COMBO TRANG BỊ TIẾT KIỆM"}
              </p>
              <h2 style={{ margin: 0 }}>{isEn ? "Save More with Ready-to-Trek Combos" : "Thuê Trọn Bộ — Rẻ Hơn Tới 20%"}</h2>
            </div>
            <Link className="btn btn-outline btn-small" to="/gear-rental">
              {isEn ? "Choose bundle & sizes" : "Chọn combo & size"} <ArrowRight size={14} />
            </Link>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "1rem" }}>
            {bundles.map((b) => (
              <article key={b.id} className="panel" style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <strong>{b.name}</strong>
                  <span className="badge badge-ok">-{b.discountPercent}%</span>
                </div>
                <p className="small muted" style={{ margin: 0, flex: 1 }}>{b.description}</p>
                <div className="small" style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
                  <PackageCheck size={14} color="#059669" />
                  <span>{b.items?.map((i) => i.gearName).join(" · ")}</span>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      <section className="panel" style={{ padding: "1.35rem" }}>
        <h2 style={{ marginTop: 0, fontSize: "1.1rem" }}>
          {isEn ? "How to Apply a Promo Code in 3 Steps" : "Hướng dẫn áp dụng mã giảm giá nhanh"}
        </h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "1rem" }}>
          <div>
            <strong>1. {isEn ? "Copy Voucher" : "Sao chép mã ưu đãi"}</strong>
            <p className="small muted" style={{ margin: "0.25rem 0 0" }}>
              {isEn ? "Pick a matching code for Tour or Gear Rental above." : "Chọn mã phù hợp phạm vi (Đặt Tour hoặc Thuê đồ) và bấm Sao chép."}
            </p>
          </div>
          <div>
            <strong>2. {isEn ? "Paste at Checkout" : "Dán tại bước Đặt đơn"}</strong>
            <p className="small muted" style={{ margin: "0.25rem 0 0" }}>
              {isEn ? "Enter the code in the Promo Code box on Booking or Gear Checkout." : "Dán mã vào ô Nhập mã giảm giá và bấm Áp dụng để hệ thống trừ tiền ngay."}
            </p>
          </div>
          <div>
            <strong>3. {isEn ? "Stack & Pay" : "Cộng dồn ưu đãi & Thanh toán"}</strong>
            <p className="small muted" style={{ margin: "0.25rem 0 0" }}>
              {isEn ? "Vouchers stack with multi-day rental discounts automatically." : "Mã thuê đồ tự động cộng dồn cùng giảm giá thuê dài ngày và miễn phí ship >= 500k."}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
