import { useCallback, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, Backpack, CheckCircle2, QrCode, Upload } from "lucide-react";
import { gearService } from "../../api/gearService";
import useResource from "../../hooks/useResource";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import EmptyState from "../../components/common/EmptyState";
import Modal from "../../components/common/Modal";
import { dateLabel, errorMessage, mediaUrl, money } from "../../utils/tour";

function todayVnIso() {
  return new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);
}

function daysBetween(startIso, endIso) {
  return Math.max(0, Math.round((new Date(endIso) - new Date(startIso)) / 86400000));
}

const STATUS_TABS = [
  { key: "ACTION_REQUIRED", label: "Cần xử lý" },
  { key: "ALL", label: "Tất cả" },
  { key: "PENDING_PAYMENT", label: "Chờ thanh toán" },
  { key: "CONFIRMED", label: "Đã xác nhận" },
  { key: "DELIVERED", label: "Đã bàn giao" },
  { key: "SETTLED", label: "Đã hoàn cọc" },
  { key: "NO_SHOW", label: "Không đến nhận" },
  { key: "CANCELLED", label: "Đã hủy" },
];

function needsAdminGearAction(o) {
  return (
    o.status === "CONFIRMED" ||
    o.status === "DELIVERED" ||
    (o.status === "SETTLED" && Number(o.finalRefundAmount || 0) > 0 && !o.depositRefunded)
  );
}

const STATUS_META = {
  PENDING_PAYMENT: { label: "Chờ thanh toán", cls: "badge-warn" },
  CONFIRMED: { label: "Đã xác nhận", cls: "badge-info" },
  DELIVERED: { label: "Đã bàn giao", cls: "badge-info" },
  RETURNED: { label: "Đã trả đồ", cls: "badge-info" },
  SETTLED: { label: "Đã hoàn cọc", cls: "badge-ok" },
  NO_SHOW: { label: "Không đến nhận", cls: "badge-danger" },
  CANCELLED: { label: "Đã hủy", cls: "badge-danger" },
};

export default function AdminGearRentals() {
  const [statusFilter, setStatusFilter] = useState("ACTION_REQUIRED");
  const [qrInput, setQrInput] = useState("");
  const loadOrders = useCallback(async () => {
    const serverStatus =
      statusFilter === "ALL" || statusFilter === "ACTION_REQUIRED" ? undefined : statusFilter;
    const rows = (await gearService.adminGetOrders(serverStatus)).data.data || [];
    return statusFilter === "ACTION_REQUIRED" ? rows.filter(needsAdminGearAction) : rows;
  }, [statusFilter]);
  const loadStats = useCallback(async () => (await gearService.adminGetOrderStats()).data.data, []);

  const ordersRes = useResource(loadOrders, { realtimeEvents: ["GEAR_RENTAL_", "PAYMENT_"] });
  const statsRes = useResource(loadStats, { realtimeEvents: ["GEAR_RENTAL_", "PAYMENT_"] });

  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");
  const [deliverTarget, setDeliverTarget] = useState(null);
  const [deliveryPhotos, setDeliveryPhotos] = useState([]);
  const [uploadingDeliveryPhoto, setUploadingDeliveryPhoto] = useState(false);
  const [inspectTarget, setInspectTarget] = useState(null);
  const [inspectItems, setInspectItems] = useState({});
  const [inspectPhotos, setInspectPhotos] = useState([]);
  const [lateFeeInput, setLateFeeInput] = useState("0");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const today = todayVnIso();

  const handleLookupQr = async (e) => {
    e.preventDefault();
    const code = qrInput.trim();
    if (!code) return;
    setBusy(true);
    setActionError("");
    setNotice("");
    try {
      const res = await gearService.adminGetOrderByCode(code);
      const order = res.data?.data;
      if (order) {
        if (["CONFIRMED", "DELIVERED", "RETURNED"].includes(order.status)) {
          openInspectModal(order);
        } else {
          setNotice(`Tìm thấy đơn ${order.orderCode} (Trạng thái: ${order.status}).`);
        }
      }
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const openDeliverModal = (order) => {
    setDeliveryPhotos(order.deliveryPhotos || []);
    setDeliverTarget(order);
    setActionError("");
  };

  const handleUploadDeliveryPhoto = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingDeliveryPhoto(true);
    try {
      const res = await gearService.adminUploadGearImage(file);
      const url = res.data?.data?.imageUrl;
      if (url) setDeliveryPhotos((prev) => [...prev, url]);
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setUploadingDeliveryPhoto(false);
      e.target.value = "";
    }
  };

  const submitDeliver = async (e) => {
    e.preventDefault();
    if (busy || !deliverTarget) return;
    setBusy(true);
    setActionError("");
    try {
      await gearService.adminDeliverOrder(deliverTarget.id, deliveryPhotos);
      setNotice(`Đã xác nhận bàn giao đơn ${deliverTarget.orderCode} cho khách.`);
      setDeliverTarget(null);
      ordersRes.reload();
      statsRes.reload();
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleMarkNoShow = async (order) => {
    if (busy) return;
    if (!window.confirm(`Xác nhận khách không đến nhận đơn ${order.orderCode} và giải phóng tồn kho?`)) return;
    setBusy(true);
    setActionError("");
    try {
      await gearService.adminMarkNoShow(order.id);
      setNotice(`Đã đánh dấu NO_SHOW cho đơn ${order.orderCode} và giải phóng tồn kho.`);
      ordersRes.reload();
      statsRes.reload();
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const openInspectModal = (order) => {
    const map = {};
    for (const i of order.items || []) {
      map[i.id] = {
        rentalItemId: i.id,
        returnCondition: "INTACT",
        deductionAmount: 0,
        inspectionNote: "",
      };
    }
    const overdueDays = order.status === "DELIVERED" && today > order.rentalEndDate ? daysBetween(order.rentalEndDate, today) : 0;
    const dailyRate = order.rentalDays > 0 ? Number(order.totalRentalFee || 0) / order.rentalDays : 0;
    const estLateFee = overdueDays > 0 ? Math.round(dailyRate * overdueDays * 0.2) : 0;

    setInspectItems(map);
    setInspectPhotos(order.inspectionPhotos || []);
    setLateFeeInput(String(estLateFee));
    setInspectTarget(order);
    setActionError("");
  };

  const handleUploadInspectPhoto = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const res = await gearService.adminUploadGearImage(file);
      const url = res.data?.data?.imageUrl;
      if (url) setInspectPhotos((prev) => [...prev, url]);
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setUploadingPhoto(false);
      e.target.value = "";
    }
  };

  const submitInspection = async (e) => {
    e.preventDefault();
    if (busy || !inspectTarget) return;
    setBusy(true);
    setActionError("");
    try {
      await gearService.adminInspectOrder(inspectTarget.id, {
        items: (inspectTarget.items || []).map((i) => ({
          rentalItemId: i.id,
          returnCondition: inspectItems[i.id]?.returnCondition || "INTACT",
          deductionAmount: Number(inspectItems[i.id]?.deductionAmount || 0),
          inspectionNote: inspectItems[i.id]?.inspectionNote || "",
        })),
        inspectionPhotos: inspectPhotos,
        lateFeeAmount: Number(lateFeeInput || 0),
      });
      setNotice(`Đã nghiệm thu hoàn trả & chốt tiền hoàn cọc đơn ${inspectTarget.orderCode}.`);
      setInspectTarget(null);
      ordersRes.reload();
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDepositRefund = async (order) => {
    if (busy) return;
    setBusy(true);
    setActionError("");
    try {
      await gearService.adminConfirmDepositRefund(order.id, {
        refundAmount: order.finalRefundAmount,
        refundReferenceCode: `DEP-${order.orderCode}`,
        refundNote: "Đã chuyển trả tiền cọc cho khách.",
      });
      setNotice(`Đã xác nhận chi trả hoàn cọc ${money(order.finalRefundAmount)} cho đơn ${order.orderCode}.`);
      ordersRes.reload();
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="admin-page">
      <header className="admin-page-heading">
        <div>
          <p className="eyebrow">QUẢN TRỊ THUÊ ĐỒ</p>
          <h1>Đơn Thuê Trang Bị</h1>
        </div>
        <Link className="btn btn-outline btn-small" to="/admin/gears">
          <Backpack size={15} /> Quản lý kho trang bị
        </Link>
      </header>

      {notice && <div className="notice">{notice}</div>}
      {actionError && <div className="notice notice-error" role="alert">{actionError}</div>}

      {statsRes.data && (
        <div className="stats-grid" style={{ marginBottom: "1.25rem" }}>
          <div className="stat-card">
            <strong>{money(statsRes.data.totalRentalRevenue || 0)}</strong>
            <span>Doanh thu thuê đồ ({statsRes.data.totalOrders || 0} đơn)</span>
          </div>
          <div className="stat-card">
            <strong>{money(statsRes.data.heldDepositAmount || 0)}</strong>
            <span>Tiền cọc đang giữ ({(statsRes.data.confirmedOrders || 0) + (statsRes.data.deliveredOrders || 0)} đơn)</span>
          </div>
          <div className="stat-card">
            <strong>{money(statsRes.data.pendingDepositRefundAmount || 0)}</strong>
            <span>Cọc chờ hoàn trả ({statsRes.data.pendingDepositRefundOrders || 0} đơn)</span>
          </div>
          <div className="stat-card">
            <strong style={statsRes.data.overdueOrders > 0 ? { color: "var(--danger)" } : undefined}>
              {statsRes.data.overdueOrders || 0} đơn
            </strong>
            <span>Đơn đang quá hạn trả</span>
          </div>
        </div>
      )}

      <section className="panel">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "0.75rem",
            flexWrap: "wrap",
            marginBottom: "0.9rem",
          }}
        >
          <h2 style={{ margin: 0 }}>Danh sách đơn thuê đồ ({ordersRes.data?.length || 0})</h2>
          <form
            onSubmit={handleLookupQr}
            style={{ display: "flex", gap: "0.45rem", alignItems: "center", flex: "0 1 340px", minWidth: "240px" }}
          >
            <input
              type="search"
              value={qrInput}
              onChange={(e) => setQrInput(e.target.value)}
              placeholder="Quét / nhập mã QR đơn..."
              style={{ flex: 1, minWidth: 0, height: "38px" }}
            />
            <button
              type="submit"
              className="btn btn-outline btn-small"
              disabled={busy}
              style={{ whiteSpace: "nowrap", height: "38px", flexShrink: 0 }}
            >
              <QrCode size={14} /> Tra cứu
            </button>
          </form>
        </div>

        <div className="admin-tab-group" role="tablist" aria-label="Lọc trạng thái đơn thuê đồ" style={{ marginBottom: "1rem" }}>
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              className={`admin-tab-btn ${statusFilter === tab.key ? "is-active" : ""}`}
              onClick={() => setStatusFilter(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {ordersRes.loading ? (
          <LoadingSpinner />
        ) : ordersRes.error ? (
          <EmptyState error description={ordersRes.error} onRetry={ordersRes.reload} />
        ) : !ordersRes.data?.length ? (
          <EmptyState title="Chưa có đơn thuê đồ nào" />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Mã đơn & Nhận đồ</th>
                  <th>Khoảng ngày</th>
                  <th>Vật dụng & Biến thể</th>
                  <th>Thuê / Cọc</th>
                  <th>Trạng thái</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {ordersRes.data.map((o) => {
                  const overdueDays =
                    o.status === "DELIVERED" && today > o.rentalEndDate ? daysBetween(o.rentalEndDate, today) : 0;
                  return (
                    <tr key={o.id}>
                      <td>
                        <strong>{o.orderCode}</strong>
                        {o.bookingCode && <div className="small muted">Tour: {o.bookingCode}</div>}
                        {o.pickupMethod && (
                          <div className="small muted">
                            {o.pickupMethod}
                            {o.pickupLocation ? ` · ${o.pickupLocation}` : ""}
                          </div>
                        )}
                        {o.shippingAddress && (
                          <div className="small muted">
                            Giao tới: {o.shippingAddress} {o.recipientPhone ? `(${o.recipientPhone})` : ""}
                          </div>
                        )}
                      </td>
                      <td>
                        {dateLabel(o.rentalStartDate)} – {dateLabel(o.rentalEndDate)}
                        {overdueDays > 0 && (
                          <div className="small" style={{ color: "var(--danger)", fontWeight: 700, display: "flex", alignItems: "center", gap: "0.25rem", marginTop: "0.2rem" }}>
                            <AlertTriangle size={13} /> Quá hạn {overdueDays} ngày
                          </div>
                        )}
                      </td>
                      <td>
                        {o.items?.map((i) => (
                          <div key={i.id} className="small" style={{ marginBottom: "0.2rem" }}>
                            <strong>{i.gearName}</strong>
                            {i.variantLabel ? ` — ${i.variantLabel}` : ""}
                            {i.variantSku ? <code style={{ marginLeft: "0.3rem" }}>{i.variantSku}</code> : null}
                            {" "}× {i.quantity}
                          </div>
                        ))}
                      </td>
                      <td>
                        <div>Thuê: {money(o.totalRentalFee)}</div>
                        <div className="small muted">Cọc: {money(o.totalDepositFee)}</div>
                        {Number(o.shippingFee || 0) > 0 && (
                          <div className="small muted">Ship 2 chiều: {money(o.shippingFee)}</div>
                        )}
                        {Number(o.lateFeeAmount || 0) > 0 && (
                          <div className="small" style={{ color: "var(--danger)" }}>Phạt trễ: {money(o.lateFeeAmount)}</div>
                        )}
                        {Number(o.extraPayableAmount || 0) > 0 && (
                          <div className="small" style={{ color: "var(--danger)", fontWeight: 700 }}>
                            Thu bù: {money(o.extraPayableAmount)}
                          </div>
                        )}
                      </td>
                      <td>
                        <span className={`badge ${STATUS_META[o.status]?.cls || ""}`}>
                          {STATUS_META[o.status]?.label || o.status}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                          {o.status === "CONFIRMED" && (
                            <>
                              <button type="button" className="btn btn-small" disabled={busy} onClick={() => openDeliverModal(o)}>
                                Bàn giao
                              </button>
                              <button type="button" className="btn btn-outline btn-small" disabled={busy} onClick={() => handleMarkNoShow(o)}>
                                Không đến nhận
                              </button>
                            </>
                          )}
                          {o.status === "DELIVERED" && (
                            <button type="button" className="btn btn-outline btn-small" disabled={busy} onClick={() => openInspectModal(o)}>
                              <CheckCircle2 size={14} /> Nghiệm thu & Hoàn cọc
                            </button>
                          )}
                          {o.status === "SETTLED" && Number(o.finalRefundAmount || 0) > 0 && !o.depositRefunded && (
                            <button type="button" className="btn btn-lime btn-small" disabled={busy} onClick={() => handleConfirmDepositRefund(o)}>
                              ✓ Xác nhận đã hoàn cọc ({money(o.finalRefundAmount)})
                            </button>
                          )}
                          {o.depositRefunded && (
                            <span className="small" style={{ color: "#059669", fontWeight: 700 }}>
                              Đã hoàn cọc ✓
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {deliverTarget && (
        <Modal
          title={`Bàn giao xuất kho đơn ${deliverTarget.orderCode}`}
          onClose={() => !busy && setDeliverTarget(null)}
        >
          <form onSubmit={submitDeliver} style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
            <p className="small muted" style={{ margin: 0 }}>
              Chụp ảnh hiện trạng đồ lúc bàn giao cho khách (khuyến nghị) để đối chiếu khi hoàn trả, tránh tranh chấp cọc.
            </p>
            <div>
              <span className="small muted" style={{ display: "block", marginBottom: "0.35rem" }}>
                Ảnh hiện trạng lúc xuất kho (tùy chọn)
              </span>
              <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap" }}>
                {deliveryPhotos.map((url, idx) => (
                  <div key={idx} style={{ position: "relative", display: "inline-flex" }}>
                    <img
                      src={mediaUrl(url)}
                      alt={`Xuất kho ${idx + 1}`}
                      style={{ width: "56px", height: "56px", objectFit: "cover", borderRadius: "8px", border: "1px solid var(--line)" }}
                    />
                    <button
                      type="button"
                      aria-label={`Xóa ảnh ${idx + 1}`}
                      onClick={() => setDeliveryPhotos((prev) => prev.filter((_, i) => i !== idx))}
                      style={{
                        position: "absolute",
                        top: "-6px",
                        right: "-6px",
                        width: "18px",
                        height: "18px",
                        borderRadius: "50%",
                        border: "none",
                        background: "var(--danger, #dc2626)",
                        color: "#fff",
                        fontSize: "12px",
                        lineHeight: 1,
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        padding: 0,
                      }}
                    >
                      ×
                    </button>
                  </div>
                ))}
                <label className="btn btn-outline btn-small" style={{ cursor: "pointer", margin: 0 }}>
                  <Upload size={14} /> {uploadingDeliveryPhoto ? "Đang tải..." : "Tải ảnh xuất kho"}
                  <input type="file" accept="image/*" style={{ display: "none" }} onChange={handleUploadDeliveryPhoto} />
                </label>
              </div>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.6rem" }}>
              <button type="button" className="btn btn-outline" onClick={() => setDeliverTarget(null)}>
                Hủy
              </button>
              <button type="submit" className="btn" disabled={busy}>
                {busy ? "Đang xử lý..." : "Xác nhận bàn giao"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {inspectTarget && (
        <Modal
          className="modal-wide"
          title={`Nghiệm thu đơn ${inspectTarget.orderCode}`}
          onClose={() => !busy && setInspectTarget(null)}
        >
          <form onSubmit={submitInspection} style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
            {inspectTarget.deliveryPhotos?.length > 0 && (
              <div style={{ padding: "0.6rem 0.75rem", borderRadius: "10px", background: "rgba(16, 185, 129, 0.06)", border: "1px solid var(--line)" }}>
                <span className="small muted" style={{ display: "block", marginBottom: "0.35rem" }}>
                  Ảnh đối chiếu lúc xuất kho:
                </span>
                <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                  {inspectTarget.deliveryPhotos.map((url, idx) => (
                    <a key={idx} href={mediaUrl(url)} target="_blank" rel="noreferrer">
                      <img
                        src={mediaUrl(url)}
                        alt={`Xuất kho ${idx + 1}`}
                        style={{ width: "48px", height: "48px", objectFit: "cover", borderRadius: "6px", border: "1px solid var(--line)" }}
                      />
                    </a>
                  ))}
                </div>
              </div>
            )}
            {(inspectTarget.items || []).map((i) => {
              const st = inspectItems[i.id] || {};
              return (
                <div key={i.id} style={{ padding: "0.75rem", border: "1px solid var(--line)", borderRadius: "10px" }}>
                  <strong>
                    {i.gearName} {i.variantLabel ? `(${i.variantLabel})` : ""} × {i.quantity}
                  </strong>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.6rem", marginTop: "0.5rem" }}>
                    <label className="field">
                      Tình trạng trả
                      <select
                        value={st.returnCondition || "INTACT"}
                        onChange={(e) =>
                          setInspectItems((prev) => ({
                            ...prev,
                            [i.id]: { ...prev[i.id], returnCondition: e.target.value },
                          }))
                        }
                      >
                        <option value="INTACT">Nguyên vẹn (INTACT)</option>
                        <option value="DAMAGED">Hư hỏng → Bảo dưỡng (DAMAGED)</option>
                        <option value="LOST">Mất đồ (LOST)</option>
                      </select>
                    </label>
                    <label className="field">
                      Khấu trừ hư hỏng (VNĐ)
                      <input
                        type="number"
                        min="0"
                        value={st.deductionAmount ?? 0}
                        onChange={(e) =>
                          setInspectItems((prev) => ({
                            ...prev,
                            [i.id]: { ...prev[i.id], deductionAmount: e.target.value },
                          }))
                        }
                      />
                    </label>
                  </div>
                </div>
              );
            })}

            <label className="field">
              Phí trả trễ hạn (VNĐ)
              <input
                type="number"
                min="0"
                value={lateFeeInput}
                onChange={(e) => setLateFeeInput(e.target.value)}
              />
            </label>

            <div>
              <span className="small muted" style={{ display: "block", marginBottom: "0.35rem" }}>
                Ảnh nghiệm thu thực địa (tùy chọn)
              </span>
              <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap" }}>
                {inspectPhotos.map((url, idx) => (
                  <div key={idx} style={{ position: "relative", display: "inline-flex" }}>
                    <img
                      src={mediaUrl(url)}
                      alt={`Ảnh ${idx + 1}`}
                      style={{ width: "56px", height: "56px", objectFit: "cover", borderRadius: "8px", border: "1px solid var(--line)" }}
                    />
                    <button
                      type="button"
                      aria-label={`Xóa ảnh ${idx + 1}`}
                      onClick={() => setInspectPhotos((prev) => prev.filter((_, i) => i !== idx))}
                      style={{
                        position: "absolute",
                        top: "-6px",
                        right: "-6px",
                        width: "18px",
                        height: "18px",
                        borderRadius: "50%",
                        border: "none",
                        background: "var(--danger, #dc2626)",
                        color: "#fff",
                        fontSize: "12px",
                        lineHeight: 1,
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        padding: 0,
                      }}
                    >
                      ×
                    </button>
                  </div>
                ))}
                <label className="btn btn-outline btn-small" style={{ cursor: "pointer", margin: 0 }}>
                  <Upload size={14} /> {uploadingPhoto ? "Đang tải..." : "Tải ảnh nghiệm thu"}
                  <input type="file" accept="image/*" style={{ display: "none" }} onChange={handleUploadInspectPhoto} />
                </label>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.6rem" }}>
              <button type="button" className="btn btn-outline" onClick={() => setInspectTarget(null)}>
                Hủy
              </button>
              <button type="submit" className="btn" disabled={busy}>
                {busy ? "Đang xử lý..." : "Chốt nghiệm thu & Hoàn cọc"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
