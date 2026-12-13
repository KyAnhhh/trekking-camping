import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import QRCode from "qrcode";
import { Backpack, CalendarPlus, CreditCard, QrCode, ShieldCheck, Star, XCircle } from "lucide-react";
import { gearService } from "../../api/gearService";
import useResource from "../../hooks/useResource";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import EmptyState from "../../components/common/EmptyState";
import Modal from "../../components/common/Modal";
import { dateLabel, errorMessage, mediaUrl, money } from "../../utils/tour";
import "./gear-rental.css";

const STATUS_LABELS = {
  PENDING_PAYMENT: "Chờ thanh toán (giữ chỗ 15p)",
  CONFIRMED: "Đã xác nhận",
  DELIVERED: "Đã bàn giao đồ",
  RETURNED: "Đã trả đồ",
  SETTLED: "Đã nghiệm thu",
  NO_SHOW: "Không đến nhận",
  CANCELLED: "Đã hủy",
};

const PICKUP_METHOD_LABELS = {
  BASECAMP: "Nhận tại điểm tập kết",
  WAREHOUSE: "Nhận tại kho Trek & Camp",
  DELIVERY: "Giao nhận tận nơi",
};

function todayVnIso() {
  return new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);
}

function addDaysIso(isoDate, days) {
  const d = new Date(isoDate);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export default function MyGearRentals() {
  const load = useCallback(async () => (await gearService.getMyOrders()).data.data, []);
  const { data, loading, error, reload } = useResource(load, {
    realtimeEvents: ["GEAR_RENTAL_", "PAYMENT_"],
  });
  const [busyId, setBusyId] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [refundBank, setRefundBank] = useState({
    refundBankName: "",
    refundAccountNumber: "",
    refundAccountName: "",
  });
  const [qrTarget, setQrTarget] = useState(null);
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [extendTarget, setExtendTarget] = useState(null);
  const [extendDate, setExtendDate] = useState("");
  const [reviewTarget, setReviewTarget] = useState(null);
  const [reviewForm, setReviewForm] = useState({ gearItemId: "", rating: 5, fitFeedback: "TRUE_TO_SIZE", comment: "" });
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    if (!qrTarget) {
      setQrDataUrl("");
      return;
    }
    QRCode.toDataURL(qrTarget.orderCode, { width: 220, margin: 2 })
      .then((url) => setQrDataUrl(url))
      .catch(() => setQrDataUrl(""));
  }, [qrTarget]);

  const payOrder = async (orderId) => {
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

  const confirmCancelOrder = async (e) => {
    e?.preventDefault?.();
    if (!cancelTarget) return;
    if (
      cancelTarget.status === "CONFIRMED" &&
      (!refundBank.refundBankName.trim() ||
        !refundBank.refundAccountNumber.trim() ||
        !refundBank.refundAccountName.trim())
    ) {
      setActionError("Vui lòng nhập đầy đủ Tên ngân hàng, Số tài khoản và Tên chủ tài khoản để nhận hoàn tiền.");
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
          ? `Đã hủy đơn ${res.orderCode}. Yêu cầu hoàn ${money(res.finalRefundAmount || res.totalPayable)} về ${res.refundBankName || ""} (${res.refundAccountNumber || ""}) đã được gửi tới quản trị viên.`
          : `Đã hủy đơn thuê ${res.orderCode} và giải phóng tồn kho.`
      );
      setCancelTarget(null);
      setRefundBank({ refundBankName: "", refundAccountNumber: "", refundAccountName: "" });
      reload();
    } catch (e) {
      setActionError(errorMessage(e));
    } finally {
      setBusyId(null);
    }
  };

  const submitExtend = async (e) => {
    e.preventDefault();
    if (!extendTarget || !extendDate) return;
    setBusyId(extendTarget.id);
    setActionError("");
    setNotice("");
    try {
      const res = (await gearService.extendOrder(extendTarget.id, extendDate)).data.data;
      setNotice(`Đã gia hạn đơn ${res.orderCode} đến ngày ${dateLabel(res.rentalEndDate)}.`);
      setExtendTarget(null);
      reload();
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const openReviewModal = (order) => {
    const firstItem = order.items?.[0];
    setReviewTarget(order);
    setReviewForm({
      gearItemId: firstItem ? String(firstItem.gearItemId) : "",
      rating: 5,
      fitFeedback: "TRUE_TO_SIZE",
      comment: "",
    });
    setActionError("");
  };

  const submitReview = async (e) => {
    e.preventDefault();
    if (!reviewTarget || !reviewForm.gearItemId) return;
    setBusyId(reviewTarget.id);
    setActionError("");
    setNotice("");
    try {
      await gearService.createGearReview(reviewForm.gearItemId, {
        rentalOrderId: reviewTarget.id,
        rating: Number(reviewForm.rating),
        fitFeedback: reviewForm.fitFeedback,
        comment: reviewForm.comment.trim(),
      });
      setNotice("Cảm ơn bạn đã gửi đánh giá trang bị!");
      setReviewTarget(null);
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const today = todayVnIso();

  return (
    <div className="container page-space">
      <header className="page-heading" style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "1rem", alignItems: "flex-end" }}>
        <div>
          <p className="eyebrow">TRANG BỊ DÃ NGOẠI</p>
          <h1>Đơn Thuê Đồ Của Tôi</h1>
        </div>
        <div style={{ display: "flex", gap: "0.6rem" }}>
          <Link className="btn" to="/gear-rental">
            <Backpack size={15} /> Thuê thêm đồ
          </Link>
        </div>
      </header>

      {notice && <div className="notice">{notice}</div>}
      {actionError && (
        <div className="notice notice-error" role="alert">
          {actionError}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Đang tải danh sách đơn thuê đồ..." />
      ) : error ? (
        <EmptyState error title="Không tải được đơn thuê đồ" description={error} onRetry={reload} />
      ) : !data?.length ? (
        <EmptyState
          title="Bạn chưa có đơn thuê đồ nào"
          description="Khám phá kho lều trại, gậy trekking, giày leo núi và đèn pin chuyên dụng."
        />
      ) : (
        <div>
          {data.map((order) => {
            const canCancel =
              order.status === "PENDING_PAYMENT" ||
              (order.status === "CONFIRMED" && order.rentalStartDate > today);
            const canShowQr = order.status === "CONFIRMED" || order.status === "DELIVERED";
            const canExtend = order.status === "DELIVERED";
            const canReview = order.status === "RETURNED" || order.status === "SETTLED";

            return (
              <article key={order.id} className="panel rental-order-card">
                <div className="rental-order-head">
                  <div>
                    <span className="small muted">{order.orderCode}</span>
                    <h2 style={{ margin: "0.2rem 0" }}>
                      {dateLabel(order.rentalStartDate)} – {dateLabel(order.rentalEndDate)} ({order.rentalDays} ngày)
                    </h2>
                    <p className="small muted" style={{ margin: "0.15rem 0" }}>
                      {PICKUP_METHOD_LABELS[order.pickupMethod] || "Nhận tại điểm tập kết"}
                      {order.pickupLocation ? `: ${order.pickupLocation}` : ""}
                    </p>
                    {order.shippingAddress && (
                      <p className="small muted" style={{ margin: "0.15rem 0" }}>
                        Giao tới: {order.shippingAddress} {order.recipientPhone ? `(${order.recipientPhone})` : ""}
                      </p>
                    )}
                    {order.bookingCode && (
                      <p className="small" style={{ margin: "0.15rem 0" }}>
                        Gắn kèm tour: <Link to={`/my-bookings/${order.bookingId}`}>{order.bookingCode}</Link>
                      </p>
                    )}
                  </div>
                  <span className={`rental-status-badge rental-status-${order.status}`}>
                    {STATUS_LABELS[order.status] || order.status}
                  </span>
                </div>

                <ul style={{ margin: "0.5rem 0 0.85rem", paddingLeft: "1.2rem" }}>
                  {order.items?.map((item) => (
                    <li key={item.id} style={{ marginBottom: "0.25rem" }}>
                      <strong>{item.gearName}</strong>
                      {item.variantLabel ? ` (${item.variantLabel})` : ""} × {item.quantity} ({money(item.unitPricePerDay)}/ngày · Cọc {money(item.unitDepositFee)}/món)
                    </li>
                  ))}
                </ul>

                {(order.refundStatus === "REFUND_REQUIRED" || order.refundStatus === "REFUNDED") && (
                  <div
                    className="notice"
                    style={{
                      marginBottom: "0.75rem",
                      background: order.refundStatus === "REFUNDED" ? "#f0fdf4" : "#fffbeb",
                      borderColor: order.refundStatus === "REFUNDED" ? "#86efac" : "#fde68a",
                      color: order.refundStatus === "REFUNDED" ? "#166534" : "#92400e",
                    }}
                  >
                    <strong>
                      {order.refundStatus === "REFUNDED"
                        ? `✓ Đã hoàn tiền ${money(order.finalRefundAmount || order.totalPayable)}`
                        : `⏳ Đang chờ Admin hoàn tiền ${money(order.finalRefundAmount || order.totalPayable)}`}
                    </strong>
                    {order.refundAccountNumber && (
                      <div className="small" style={{ marginTop: "0.2rem" }}>
                        TK nhận: <strong>{order.refundBankName}</strong> · <code>{order.refundAccountNumber}</code> ({order.refundAccountName})
                      </div>
                    )}
                    {order.refundReferenceCode && (
                      <div className="small" style={{ marginTop: "0.15rem" }}>
                        Mã tham chiếu GD hoàn tiền: <strong>{order.refundReferenceCode}</strong>
                      </div>
                    )}
                  </div>
                )}

                {order.deliveryPhotos?.length > 0 && (
                  <div style={{ marginBottom: "0.75rem" }}>
                    <div className="small muted" style={{ marginBottom: "0.35rem" }}>Ảnh bàn giao lúc nhận đồ:</div>
                    <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                      {order.deliveryPhotos.map((url, idx) => (
                        <a key={idx} href={mediaUrl(url)} target="_blank" rel="noreferrer">
                          <img
                            src={mediaUrl(url)}
                            alt={`Bàn giao ${idx + 1}`}
                            style={{ width: "64px", height: "64px", objectFit: "cover", borderRadius: "8px", border: "1px solid var(--line)" }}
                          />
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {order.inspectionPhotos?.length > 0 && (
                  <div style={{ marginBottom: "0.75rem" }}>
                    <div className="small muted" style={{ marginBottom: "0.35rem" }}>Ảnh nghiệm thu khi trả đồ:</div>
                    <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                      {order.inspectionPhotos.map((url, idx) => (
                        <a key={idx} href={mediaUrl(url)} target="_blank" rel="noreferrer">
                          <img
                            src={mediaUrl(url)}
                            alt={`Nghiệm thu ${idx + 1}`}
                            style={{ width: "64px", height: "64px", objectFit: "cover", borderRadius: "8px", border: "1px solid var(--line)" }}
                          />
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                <div style={{ display: "flex", flexWrap: "wrap", gap: "1.25rem", alignItems: "center", justifyContent: "space-between", paddingTop: "0.75rem", borderTop: "1px solid var(--border, #e2e8f0)" }}>
                  <div style={{ display: "flex", gap: "1.1rem", flexWrap: "wrap", fontSize: "0.9rem" }}>
                    <span>Tiền thuê: <strong>{money(order.totalRentalFee)}</strong></span>
                    {Number(order.discountAmount || 0) > 0 && (
                      <span style={{ color: "#059669" }}>Giảm dài ngày: <strong>-{money(order.discountAmount)}</strong></span>
                    )}
                    <span>Tiền cọc: <strong>{money(order.totalDepositFee)}</strong></span>
                    {Number(order.shippingFee || 0) > 0 && (
                      <span>Phí ship 2 chiều: <strong>{money(order.shippingFee)}</strong></span>
                    )}
                    {Number(order.lateFeeAmount || 0) > 0 && (
                      <span style={{ color: "var(--danger)" }}>Phí trễ hạn: <strong>-{money(order.lateFeeAmount)}</strong></span>
                    )}
                    {Number(order.extraPayableAmount || 0) > 0 && (
                      <span style={{ color: "var(--danger)", fontWeight: 700 }}>
                        Cần đóng bù vượt cọc: {money(order.extraPayableAmount)}
                      </span>
                    )}
                    <span>Tổng cộng: <strong style={{ color: "#059669" }}>{money(order.totalPayable)}</strong></span>
                    {order.finalRefundAmount != null && (
                      <span style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem", color: order.depositRefunded ? "#047857" : "#1d4ed8" }}>
                        <ShieldCheck size={15} />
                        {order.refundStatus === "REFUNDED" || order.depositRefunded
                          ? `Đã hoàn tiền/cọc: ${money(order.finalRefundAmount)}`
                          : order.refundStatus === "REFUND_REQUIRED"
                          ? `Chờ hoàn tiền/cọc: ${money(order.finalRefundAmount)}`
                          : `Hoàn cọc dự kiến: ${money(order.finalRefundAmount)}`}
                      </span>
                    )}
                  </div>

                  <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                    {order.status === "PENDING_PAYMENT" && (
                      <button
                        type="button"
                        className="btn"
                        disabled={busyId === order.id}
                        onClick={() => payOrder(order.id)}
                      >
                        <CreditCard size={15} />
                        {busyId === order.id ? "Đang chuyển VNPAY..." : "Thanh toán VNPAY"}
                      </button>
                    )}
                    {canShowQr && (
                      <button
                        type="button"
                        className="btn btn-outline btn-small"
                        onClick={() => setQrTarget(order)}
                      >
                        <QrCode size={15} /> Mã QR nhận đồ
                      </button>
                    )}
                    {canExtend && (
                      <button
                        type="button"
                        className="btn btn-outline btn-small"
                        disabled={busyId === order.id}
                        onClick={() => {
                          setExtendTarget(order);
                          setExtendDate(addDaysIso(order.rentalEndDate, 1));
                          setActionError("");
                        }}
                      >
                        <CalendarPlus size={15} /> Gia hạn thuê
                      </button>
                    )}
                    {canReview && order.items?.length > 0 && (
                      <button
                        type="button"
                        className="btn btn-outline btn-small"
                        onClick={() => openReviewModal(order)}
                      >
                        <Star size={15} /> Đánh giá đồ
                      </button>
                    )}
                    {canCancel && (
                      <button
                        type="button"
                        className="btn btn-outline btn-small"
                        disabled={busyId === order.id}
                        onClick={() => setCancelTarget(order)}
                      >
                        <XCircle size={15} /> Hủy đơn thuê
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {qrTarget && (
        <Modal title={`Mã QR nhận/trả đồ — ${qrTarget.orderCode}`} onClose={() => setQrTarget(null)}>
          <div style={{ textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: "0.75rem" }}>
            {qrDataUrl ? (
              <img src={qrDataUrl} alt={qrTarget.orderCode} style={{ width: "210px", height: "210px", borderRadius: "12px", border: "1px solid var(--line)" }} />
            ) : (
              <LoadingSpinner label="Đang tạo mã QR..." />
            )}
            <p className="small muted" style={{ margin: 0 }}>
              Đưa mã QR này cho HDV hoặc nhân viên kho khi nhận và hoàn trả trang bị.
            </p>
            <strong>{qrTarget.orderCode}</strong>
          </div>
        </Modal>
      )}

      {extendTarget && (
        <Modal title={`Gia hạn đơn ${extendTarget.orderCode}`} onClose={() => busyId == null && setExtendTarget(null)}>
          <form onSubmit={submitExtend} style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
            <p className="small muted" style={{ margin: 0 }}>
              Ngày trả hiện tại: <strong>{dateLabel(extendTarget.rentalEndDate)}</strong>. Hệ thống sẽ kiểm tra tồn kho các ngày nối tiếp cho các biến thể bạn đang giữ.
            </p>
            <label className="field">
              Ngày trả mới
              <input
                type="date"
                required
                min={addDaysIso(extendTarget.rentalEndDate, 1)}
                value={extendDate}
                onChange={(e) => setExtendDate(e.target.value)}
              />
            </label>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.6rem" }}>
              <button type="button" className="btn btn-outline" onClick={() => setExtendTarget(null)}>
                Hủy
              </button>
              <button type="submit" className="btn" disabled={busyId != null}>
                {busyId != null ? "Đang kiểm tra..." : "Xác nhận gia hạn"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {reviewTarget && (
        <Modal title={`Đánh giá trang bị (${reviewTarget.orderCode})`} onClose={() => busyId == null && setReviewTarget(null)}>
          <form onSubmit={submitReview} style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
            <label className="field">
              Chọn sản phẩm muốn đánh giá
              <select
                value={reviewForm.gearItemId}
                onChange={(e) => setReviewForm((p) => ({ ...p, gearItemId: e.target.value }))}
              >
                {(reviewTarget.items || []).map((i) => (
                  <option key={i.id} value={i.gearItemId}>
                    {i.gearName} {i.variantLabel ? `(${i.variantLabel})` : ""}
                  </option>
                ))}
              </select>
            </label>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
              <label className="field">
                Chấm điểm (1–5 sao)
                <select
                  value={reviewForm.rating}
                  onChange={(e) => setReviewForm((p) => ({ ...p, rating: Number(e.target.value) }))}
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>{n} sao</option>
                  ))}
                </select>
              </label>
              <label className="field">
                Độ vừa / Form đồ
                <select
                  value={reviewForm.fitFeedback}
                  onChange={(e) => setReviewForm((p) => ({ ...p, fitFeedback: e.target.value }))}
                >
                  <option value="TRUE_TO_SIZE">Vừa chuẩn</option>
                  <option value="SMALL">Hơi chật (nên tăng 1 size)</option>
                  <option value="LARGE">Hơi rộng</option>
                </select>
              </label>
            </div>
            <label className="field">
              Nhận xét thực tế
              <textarea
                rows={3}
                maxLength={800}
                placeholder="Chia sẻ độ bền, chống nước hoặc gợi ý chọn size..."
                value={reviewForm.comment}
                onChange={(e) => setReviewForm((p) => ({ ...p, comment: e.target.value }))}
              />
            </label>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.6rem" }}>
              <button type="button" className="btn btn-outline" onClick={() => setReviewTarget(null)}>
                Hủy
              </button>
              <button type="submit" className="btn" disabled={busyId != null}>
                {busyId != null ? "Đang gửi..." : "Gửi đánh giá"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {cancelTarget && (
        <Modal
          title={`Hủy đơn thuê ${cancelTarget.orderCode}?`}
          onClose={() => busyId == null && setCancelTarget(null)}
        >
          <form onSubmit={confirmCancelOrder} style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
            <p style={{ margin: 0 }}>
              {cancelTarget.status === "CONFIRMED"
                ? `Đơn thuê đã thanh toán ${money(cancelTarget.totalPayable)}. Vì bạn hủy trước ngày nhận đồ (${dateLabel(cancelTarget.rentalStartDate)}), hệ thống sẽ giải phóng tồn kho và chuyển giao dịch sang trạng thái Chờ hoàn tiền.`
                : "Đơn đang giữ chỗ chưa thanh toán sẽ được hủy ngay và giải phóng số lượng đồ về kho."}
            </p>
            {cancelTarget.status === "CONFIRMED" && (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem", padding: "0.75rem", borderRadius: "10px", background: "rgba(16, 185, 129, 0.06)", border: "1px solid var(--line)" }}>
                <strong style={{ fontSize: "0.9rem" }}>Thông tin tài khoản ngân hàng nhận hoàn tiền</strong>
                <label className="field">
                  Tên ngân hàng *
                  <input
                    required
                    maxLength={120}
                    placeholder="VD: Vietcombank, MB Bank, Techcombank..."
                    value={refundBank.refundBankName}
                    onChange={(e) => setRefundBank((prev) => ({ ...prev, refundBankName: e.target.value }))}
                  />
                </label>
                <label className="field">
                  Số tài khoản *
                  <input
                    required
                    maxLength={60}
                    placeholder="VD: 0123456789"
                    value={refundBank.refundAccountNumber}
                    onChange={(e) => setRefundBank((prev) => ({ ...prev, refundAccountNumber: e.target.value }))}
                  />
                </label>
                <label className="field">
                  Tên chủ tài khoản (không dấu) *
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
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.6rem" }}>
              <button
                type="button"
                className="btn btn-outline"
                disabled={busyId != null}
                onClick={() => setCancelTarget(null)}
              >
                Giữ lại đơn
              </button>
              <button
                type="submit"
                className="btn"
                disabled={busyId != null}
              >
                {busyId != null ? "Đang hủy..." : "Xác nhận hủy đơn"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
