import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Backpack, PackageCheck, Search, ShieldCheck, ShoppingBag, Sparkles, Tag, Truck } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import { matchesRealtimeEvent, subscribeRealtime } from "../../context/BookingSocketContext";
import { gearService } from "../../api/gearService";
import GearCard from "../../components/gear/GearCard";
import CardGridSkeleton from "../../components/common/CardGridSkeleton";
import EmptyState from "../../components/common/EmptyState";
import Modal from "../../components/common/Modal";
import { addGearToCart, getGearCartCount } from "../../utils/gearCart";
import { errorMessage, money } from "../../utils/tour";
import "./gear-rental.css";

const CATEGORIES = {
  vi: [
    { key: "ALL", label: "Tất cả" },
    { key: "FOOTWEAR", label: "Giày & Gậy" },
    { key: "CAMPING", label: "Lều & Túi ngủ" },
    { key: "BACKPACK", label: "Balo trợ lực" },
    { key: "SAFETY", label: "Đèn & Sinh tồn" },
    { key: "CLOTHING", label: "Trang phục" },
    { key: "NUTRITION", label: "Nước uống" },
  ],
  en: [
    { key: "ALL", label: "All" },
    { key: "FOOTWEAR", label: "Boots & Poles" },
    { key: "CAMPING", label: "Tents & Sleeping" },
    { key: "BACKPACK", label: "Backpacks" },
    { key: "SAFETY", label: "Lights & Safety" },
    { key: "CLOTHING", label: "Apparel" },
    { key: "NUTRITION", label: "Hydration" },
  ],
};

function toIsoDate(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

export default function GearRental() {
  const { language } = useLanguage();
  const isEn = language === "en";
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [startDate, setStartDate] = useState(() => toIsoDate(1));
  const [endDate, setEndDate] = useState(() => toIsoDate(2));
  const [category, setCategory] = useState("ALL");
  const [keyword, setKeyword] = useState("");
  const [sortBy, setSortBy] = useState("default");
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  const [gears, setGears] = useState([]);
  const [bundles, setBundles] = useState([]);
  const [activeBundle, setActiveBundle] = useState(null);
  const [bundleVariants, setBundleVariants] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const draftCount = useMemo(() => getGearCartCount(), []);

  useEffect(() => {
    if (searchParams.get("preselect") || searchParams.get("bookingId")) {
      navigate(`/gear-rental/order?${searchParams.toString()}`, { replace: true });
    }
  }, [searchParams, navigate]);

  useEffect(() => {
    document.title = isEn
      ? "Trekking & Camping Gear Rental | Trek & Camp"
      : "Thuê Đồ Dã Ngoại & Trang Bị Trekking | Trek & Camp";
  }, [isEn]);

  const loadGears = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [gearRes, bundleRes] = await Promise.all([
        gearService.getGears({
          category: category === "ALL" ? undefined : category,
          keyword: keyword.trim() || undefined,
          startDate,
          endDate,
        }),
        gearService.getBundles({ startDate, endDate }).catch(() => ({ data: { data: [] } })),
      ]);
      setGears(gearRes.data?.data || []);
      setBundles(bundleRes.data?.data || []);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [category, keyword, startDate, endDate]);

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
    const openBundleModal = (bundle) => {
    const initial = {};
    for (const bi of bundle.items || []) {
      const vList = bi.variants || [];
      const firstAvail =
        vList.find((v) => (v.availableStock ?? 0) >= bi.quantity && v.conditionStatus !== "MAINTENANCE") ||
        vList[0];
      if (firstAvail) initial[bi.gearItemId] = firstAvail.id;
    }
    setBundleVariants(initial);
    setActiveBundle(bundle);
  };

  const confirmAddBundle = () => {
    if (!activeBundle) return;
    for (const bi of activeBundle.items || []) {
      const vId = bundleVariants[bi.gearItemId];
      const chosen = (bi.variants || []).find((v) => v.id === vId);
      const avail = Number(chosen?.availableStock ?? 0);
      if (chosen && avail > 0) {
        addGearToCart(bi.gearItemId, chosen.id, bi.quantity || 1, avail);
      }
    }
    setActiveBundle(null);
    navigate(`/gear-rental/order?startDate=${startDate}&endDate=${endDate}`);
  };

  return () => {
      if (timer) clearTimeout(timer);
      unsub();
    };
  }, [loadGears]);

  const rentalDays = useMemo(() => {
    if (!startDate || !endDate) return 1;
    const diff = Math.round((new Date(endDate) - new Date(startDate)) / 86400000) + 1;
    return diff > 0 ? diff : 1;
  }, [startDate, endDate]);

  const categories = isEn ? CATEGORIES.en : CATEGORIES.vi;

  const displayedGears = useMemo(() => {
    let list = onlyAvailable
      ? gears.filter((g) => Number(g.availableStock ?? g.totalStock ?? 0) > 0)
      : [...gears];
    if (sortBy === "price_asc") {
      list.sort((a, b) => Number(a.minPrice ?? a.rentalPricePerDay ?? 0) - Number(b.minPrice ?? b.rentalPricePerDay ?? 0));
    } else if (sortBy === "price_desc") {
      list.sort((a, b) => Number(b.minPrice ?? b.rentalPricePerDay ?? 0) - Number(a.minPrice ?? a.rentalPricePerDay ?? 0));
    } else if (sortBy === "stock_desc") {
      list.sort((a, b) => Number(b.availableStock ?? b.totalStock ?? 0) - Number(a.availableStock ?? a.totalStock ?? 0));
    }
    return list;
  }, [gears, onlyAvailable, sortBy]);

  const openBundleModal = (bundle) => {
    const initial = {};
    for (const bi of bundle.items || []) {
      const vList = bi.variants || [];
      const firstAvail =
        vList.find((v) => (v.availableStock ?? 0) >= bi.quantity && v.conditionStatus !== "MAINTENANCE") ||
        vList[0];
      if (firstAvail) initial[bi.gearItemId] = firstAvail.id;
    }
    setBundleVariants(initial);
    setActiveBundle(bundle);
  };

  const confirmAddBundle = () => {
    if (!activeBundle) return;
    for (const bi of activeBundle.items || []) {
      const vId = bundleVariants[bi.gearItemId];
      const chosen = (bi.variants || []).find((v) => v.id === vId);
      const avail = Number(chosen?.availableStock ?? 0);
      if (chosen && avail > 0) {
        addGearToCart(bi.gearItemId, chosen.id, bi.quantity || 1, avail);
      }
    }
    setActiveBundle(null);
    navigate(`/gear-rental/order?startDate=${startDate}&endDate=${endDate}`);
  };

  return (
    <div className="gear-rental-page">
      <section className="gear-rental-hero">
        <div className="container">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: "1rem", flexWrap: "wrap" }}>
            <div>
              <p className="eyebrow">
                <Backpack size={15} />{" "}
                {isEn ? "TREKKING & CAMPING GEAR RENTAL" : "DỊCH VỤ CHO THUÊ TRANG BỊ TREKKING"}
              </p>
              <h1>{isEn ? "Specialized Outdoor Gear Rental" : "Thuê Đồ Dã Ngoại Chuyên Dụng"}</h1>
              <p className="lead">
                {isEn
                  ? "Browse equipment, inspect specifications and real-time availability by date, then select what you need on the detail page."
                  : "Xem danh sách trang bị, kiểm tra thông số và tồn kho theo ngày đi, sau đó chọn thuê tại trang chi tiết sản phẩm."}
              </p>
            </div>
            {draftCount > 0 && (
              <Link className="btn" to="/gear-rental/order">
                <ShoppingBag size={16} />{" "}
                {isEn ? `Continue rental order (${draftCount})` : `Tiếp tục đơn thuê (${draftCount})`}
              </Link>
            )}
          </div>
        </div>
      </section>

      <div className="container">
        <section className="panel gear-mode-bar">
          <label className="field">
            {isEn ? "Check stock from date" : "Kiểm tra tồn kho từ ngày"}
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
            {isEn ? `To date (${rentalDays} ${rentalDays === 1 ? "day" : "days"})` : `Đến ngày (${rentalDays} ngày)`}
            <input
              type="date"
              min={startDate}
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </label>
        </section>

        <div
          className="panel"
          style={{
            marginBottom: "1.25rem",
            padding: "0.85rem 1.1rem",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.75rem",
          }}
        >
          <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem", fontSize: "0.86rem" }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
              <Truck size={15} color="#059669" />
              {isEn ? "Free 2-way shipping >= 500k" : "Miễn phí ship 2 chiều đơn từ 500k"}
            </span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
              <ShieldCheck size={15} color="#059669" />
              {isEn ? "24h cleaning buffer & checkout photos" : "Vệ sinh khử khuẩn 24h & ảnh đối chiếu xuất kho"}
            </span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
              <Sparkles size={15} color="#059669" />
              {isEn ? "3+ days -15% · 5+ days -25%" : "Thuê 3+ ngày -15% · 5+ ngày -25%"}
            </span>
          </div>
          <Link className="btn btn-outline btn-small" to="/promotions" style={{ whiteSpace: "nowrap" }}>
            <Tag size={14} /> {isEn ? "Get GEAR20 promo →" : "Lấy mã giảm giá GEAR20 →"}
          </Link>
        </div>

        {bundles.length > 0 && (
          <section style={{ marginBottom: "1.75rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.75rem" }}>
              <Sparkles size={18} color="#059669" />
              <h2 style={{ margin: 0, fontSize: "1.15rem" }}>
                {isEn ? "Curated Trekking Gear Bundles" : "Combo Trang Bị Tiết Kiệm"}
              </h2>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "1rem" }}>
              {bundles.map((b) => (
                <article
                  key={b.id}
                  className="panel"
                  style={{ padding: "1rem", display: "flex", flexDirection: "column", gap: "0.55rem" }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem" }}>
                    <strong style={{ fontSize: "1rem" }}>{b.name}</strong>
                    <span className="gear-stock-pill stock-ok">
                      -{b.discountPercent}%
                    </span>
                  </div>
                  <p className="small muted" style={{ margin: 0, flex: 1 }}>
                    {b.description}
                  </p>
                  <div className="small" style={{ color: "var(--ink)" }}>
                    {b.items?.map((i) => i.gearName).join(" · ")}
                  </div>
                  <button
                    type="button"
                    className="btn btn-outline btn-small"
                    style={{ marginTop: "0.35rem", justifyContent: "center" }}
                    onClick={() => openBundleModal(b)}
                  >
                    <PackageCheck size={15} /> {isEn ? "Select bundle & sizes" : "Chọn Combo & Size"}
                  </button>
                </article>
              ))}
            </div>
          </section>
        )}

        <div className="gear-filter-bar">
          <div className="gear-cat-pills" role="tablist" aria-label={isEn ? "Gear categories" : "Danh mục trang bị"}>
            {categories.map((c) => (
              <button
                key={c.key}
                type="button"
                className={`gear-cat-pill ${category === c.key ? "is-active" : ""}`}
                onClick={() => setCategory(c.key)}
              >
                {c.label}
              </button>
            ))}
          </div>

          <div className="gear-controls-row">
            <div className="gear-search-box">
              <Search size={16} className="gear-search-icon" />
              <input
                type="search"
                placeholder={isEn ? "Search tents, poles, headlamps..." : "Tìm lều, gậy, đèn pin..."}
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                style={{ height: "40px" }}
              />
            </div>

            <div className="gear-controls-right">
              <label className="gear-stock-toggle">
                <input
                  type="checkbox"
                  checked={onlyAvailable}
                  onChange={(e) => setOnlyAvailable(e.target.checked)}
                />
                {isEn ? "In stock only" : "Chỉ hiện đồ còn hàng"}
              </label>

              <select
                className="gear-sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label={isEn ? "Sort gear" : "Sắp xếp"}
              >
                <option value="default">{isEn ? "Sort: Default" : "Sắp xếp: Mặc định"}</option>
                <option value="price_asc">{isEn ? "Price: Low to High" : "Giá thuê: Thấp → Cao"}</option>
                <option value="price_desc">{isEn ? "Price: High to Low" : "Giá thuê: Cao → Thấp"}</option>
                <option value="stock_desc">{isEn ? "Availability: High to Low" : "Tồn kho: Nhiều → Ít"}</option>
              </select>
            </div>
          </div>
        </div>

        {loading ? (
          <CardGridSkeleton count={6} className="gear-catalog-grid" />
        ) : error ? (
          <EmptyState
            error
            title={isEn ? "Unable to load gear catalog" : "Không tải được kho đồ"}
            description={error}
            onRetry={loadGears}
          />
        ) : !displayedGears.length ? (
          <EmptyState
            title={isEn ? "No matching gear found" : "Không có vật dụng phù hợp"}
            description={isEn ? "Try choosing another category, filter, or keyword." : "Hãy thử chọn danh mục, bộ lọc hoặc từ khóa khác."}
          />
        ) : (
          <div className="gear-catalog-grid">
            {displayedGears.map((gear) => (
              <GearCard key={gear.id} gear={gear} />
            ))}
          </div>
        )}
      </div>

      {activeBundle && (
        <Modal
          title={`${activeBundle.name} (-${activeBundle.discountPercent}%)`}
          onClose={() => setActiveBundle(null)}
        >
          <p className="small muted" style={{ marginTop: 0 }}>
            {isEn
              ? "Pick sizes/options for each item in this bundle before adding to your rental order:"
              : "Chọn phân loại/size cho từng món trong combo trước khi thêm vào đơn thuê:"}
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", margin: "0.75rem 0 1rem" }}>
            {(activeBundle.items || []).map((bi) => {
              const vList = bi.variants || [];
              return (
                <div
                  key={bi.gearItemId}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "0.75rem",
                    flexWrap: "wrap",
                    paddingBottom: "0.6rem",
                    borderBottom: "1px dashed var(--line)",
                  }}
                >
                  <div>
                    <strong>{bi.gearName}</strong>
                    <div className="small muted">
                      {money(bi.rentalPricePerDay)}/{isEn ? "day" : "ngày"} × {bi.quantity}
                    </div>
                  </div>
                  {vList.length > 1 ? (
                    <select
                      value={bundleVariants[bi.gearItemId] || ""}
                      onChange={(e) =>
                        setBundleVariants((prev) => ({ ...prev, [bi.gearItemId]: Number(e.target.value) }))
                      }
                      style={{ minWidth: "150px" }}
                    >
                      {vList.map((v) => (
                        <option key={v.id} value={v.id} disabled={(v.availableStock ?? 0) <= 0}>
                          {v.label} ({v.availableStock > 0 ? `${isEn ? "Left" : "Còn"} ${v.availableStock}` : isEn ? "Out" : "Hết"})
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span className="small muted">{vList[0]?.label || "Tiêu chuẩn"}</span>
                  )}
                </div>
              );
            })}
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.6rem" }}>
            <button type="button" className="btn btn-outline" onClick={() => setActiveBundle(null)}>
              {isEn ? "Cancel" : "Hủy"}
            </button>
            <button type="button" className="btn" onClick={confirmAddBundle}>
              <ShoppingBag size={16} /> {isEn ? "Rent this bundle" : "Thuê Combo này"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
