import { useEffect, useMemo, useState } from "react";
import { Backpack, ChevronDown, ChevronUp, Minus, Plus, ShieldCheck } from "lucide-react";
import { gearService } from "../../api/gearService";
import { mediaUrl, money } from "../../utils/tour";

export default function BookingGearSelector({
  startDate,
  endDate,
  compact = false,
  disabled = false,
  onChange,
}) {
  const [gears, setGears] = useState([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(!compact);
  const [qtyMap, setQtyMap] = useState({}); // { [variantId]: number }
  const [selectedVariantByGear, setSelectedVariantByGear] = useState({}); // { [gearId]: variantId }

  const rentalDays = useMemo(() => {
    if (!startDate || !endDate) return 1;
    const s = new Date(startDate);
    const e = new Date(endDate);
    const diff = Math.round((e - s) / 86400000) + 1;
    return diff > 0 ? diff : 1;
  }, [startDate, endDate]);

  useEffect(() => {
    if (!startDate || !endDate) {
      setGears([]);
      return;
    }
    let active = true;
    setLoading(true);
    gearService
      .getGears({ startDate, endDate })
      .then((res) => {
        if (!active) return;
        const list = res.data?.data || [];
        setGears(list);
        // Clamp existing selections to updated date-range stock
        setQtyMap((prev) => {
          const next = {};
          for (const g of list) {
            for (const v of g.variants || []) {
              const cur = prev[v.id] || 0;
              const max = Number(v.availableStock ?? 0);
              if (cur > 0 && max > 0 && v.conditionStatus !== "MAINTENANCE") {
                next[v.id] = Math.min(cur, max);
              }
            }
          }
          return next;
        });
        setSelectedVariantByGear((prev) => {
          const next = { ...prev };
          for (const g of list) {
            const vList = g.variants || [];
            if (!vList.length) continue;
            if (!next[g.id] || !vList.some((v) => v.id === next[g.id])) {
              const firstAvail = vList.find((v) => (v.availableStock ?? 0) > 0 && v.conditionStatus !== "MAINTENANCE");
              next[g.id] = (firstAvail || vList[0]).id;
            }
          }
          return next;
        });
      })
      .catch(() => {
        if (active) setGears([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [startDate, endDate]);

  const summary = useMemo(() => {
    const items = [];
    let rentalFee = 0;
    let depositFee = 0;
    for (const g of gears) {
      for (const v of g.variants || []) {
        const qty = qtyMap[v.id] || 0;
        if (qty > 0) {
          items.push({
            gearItemId: g.id,
            gearVariantId: v.id,
            quantity: qty,
            name: g.variants.length > 1 ? `${g.name} (${v.label})` : g.name,
          });
          rentalFee += Number(v.rentalPricePerDay || 0) * qty * rentalDays;
          depositFee += Number(v.depositFee || 0) * qty;
        }
      }
    }
    return {
      items,
      rentalDays,
      rentalFee,
      depositFee,
      totalGearPayable: rentalFee + depositFee,
    };
  }, [gears, qtyMap, rentalDays]);

  useEffect(() => {
    onChange?.(summary);
  }, [summary, onChange]);

  const setVariantQty = (variant, nextQty) => {
    if (!variant) return;
    const max = Number(variant.availableStock ?? 0);
    setQtyMap((prev) => {
      const next = { ...prev };
      if (nextQty <= 0) {
        delete next[variant.id];
      } else {
        next[variant.id] = Math.min(nextQty, max);
      }
      return next;
    });
  };

  if (!startDate || !endDate) {
    return (
      <p className="small muted">
        Vui lòng chọn ngày khởi hành để xem tồn kho đồ dã ngoại cho thuê.
      </p>
    );
  }

  return (
    <div
      style={{
        border: "1px solid var(--border, #e2e8f0)",
        borderRadius: "12px",
        padding: compact ? "0.75rem" : "1rem",
        background: "rgba(16, 185, 129, 0.04)",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "0.5rem",
          cursor: compact ? "pointer" : "default",
        }}
        onClick={() => compact && setOpen((v) => !v)}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
          <Backpack size={16} color="#059669" />
          <strong style={{ fontSize: compact ? "0.86rem" : "0.95rem" }}>
            Thuê thêm đồ dã ngoại ({rentalDays} ngày)
          </strong>
          {summary.items.length > 0 && (
            <span
              style={{
                padding: "1px 8px",
                borderRadius: "999px",
                background: "#059669",
                color: "#fff",
                fontSize: "0.74rem",
                fontWeight: 700,
              }}
            >
              {summary.items.reduce((s, i) => s + i.quantity, 0)} món · {money(summary.rentalFee)}
            </span>
          )}
        </div>
        {compact && (
          <button
            type="button"
            className="text-btn"
            aria-expanded={open}
            onClick={(e) => {
              e.stopPropagation();
              setOpen((v) => !v);
            }}
          >
            {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
        )}
      </div>

      {open && (
        <div style={{ marginTop: "0.75rem" }}>
          {loading ? (
            <p className="small muted">Đang kiểm tra kho đồ theo lịch trình...</p>
          ) : !gears.length ? (
            <p className="small muted">Hiện chưa có vật dụng khả dụng trong khoảng ngày này.</p>
          ) : (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "0.5rem",
                maxHeight: compact ? "220px" : "300px",
                overflowY: "auto",
                paddingRight: "2px",
              }}
            >
              {gears.map((g) => {
                const vList = g.variants || [];
                const activeVariant =
                  vList.find((v) => v.id === selectedVariantByGear[g.id]) || vList[0] || null;
                const available = activeVariant
                  ? Number(activeVariant.availableStock ?? 0)
                  : Number(g.availableStock ?? g.totalStock ?? 0);
                const qty = activeVariant ? (qtyMap[activeVariant.id] || 0) : 0;
                const price = activeVariant ? activeVariant.rentalPricePerDay : g.rentalPricePerDay;
                const deposit = activeVariant ? activeVariant.depositFee : g.depositFee;
                return (
                  <div
                    key={g.id}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "0.6rem",
                      padding: "0.5rem 0.65rem",
                      borderRadius: "8px",
                      background: "var(--surface, #fff)",
                      border: "1px solid var(--border, #e2e8f0)",
                      opacity: available <= 0 ? 0.6 : 1,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", minWidth: 0 }}>
                      {g.imageUrl ? (
                        <img
                          src={mediaUrl(g.imageUrl)}
                          alt={g.name}
                          style={{
                            width: "44px",
                            height: "44px",
                            borderRadius: "8px",
                            objectFit: "cover",
                            flexShrink: 0,
                            border: "1px solid var(--border, #e2e8f0)",
                          }}
                        />
                      ) : (
                        <div
                          style={{
                            width: "44px",
                            height: "44px",
                            borderRadius: "8px",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            background: "rgba(16, 185, 129, 0.12)",
                            color: "#059669",
                            flexShrink: 0,
                          }}
                        >
                          <Backpack size={18} />
                        </div>
                      )}
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 600, fontSize: "0.85rem", lineHeight: 1.3 }}>
                          {g.name}
                        </div>
                        {vList.length > 1 && (
                          <select
                            value={activeVariant?.id || ""}
                            disabled={disabled}
                            onChange={(e) =>
                              setSelectedVariantByGear((prev) => ({
                                ...prev,
                                [g.id]: Number(e.target.value),
                              }))
                            }
                            style={{ marginTop: "0.25rem", fontSize: "0.75rem", padding: "2px 6px", height: "26px" }}
                          >
                            {vList.map((v) => (
                              <option key={v.id} value={v.id} disabled={(v.availableStock ?? 0) <= 0}>
                                {v.label} ({v.availableStock > 0 ? `Còn ${v.availableStock}` : "Hết"})
                              </option>
                            ))}
                          </select>
                        )}
                        <div className="small muted" style={{ fontSize: "0.75rem", marginTop: "0.15rem" }}>
                          {money(price)}/ngày · Cọc {money(deposit)} ·{" "}
                          {available > 0 ? `Còn ${available}` : "Hết hàng"}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: "0.35rem", flexShrink: 0 }}>
                      <button
                        type="button"
                        className="btn btn-outline btn-small"
                        disabled={disabled || !activeVariant || qty <= 0}
                        onClick={() => setVariantQty(activeVariant, qty - 1)}
                        aria-label={`Giảm ${g.name}`}
                      >
                        <Minus size={13} />
                      </button>
                      <span style={{ minWidth: "20px", textAlign: "center", fontWeight: 700, fontSize: "0.86rem" }}>
                        {qty}
                      </span>
                      <button
                        type="button"
                        className="btn btn-outline btn-small"
                        disabled={disabled || !activeVariant || available <= 0 || qty >= available}
                        onClick={() => setVariantQty(activeVariant, qty + 1)}
                        aria-label={`Tăng ${g.name}`}
                      >
                        <Plus size={13} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {summary.items.length > 0 && (
            <p className="small muted" style={{ marginTop: "0.55rem", marginBottom: 0, display: "flex", alignItems: "center", gap: "0.3rem" }}>
              <ShieldCheck size={14} color="#059669" />
              Tiền thuê: <strong>{money(summary.rentalFee)}</strong> + Cọc hoàn lại:{" "}
              <strong>{money(summary.depositFee)}</strong> (Tạo đơn thuê giữ chỗ tự động sau khi xác nhận tour)
            </p>
          )}
        </div>
      )}
    </div>
  );
}
