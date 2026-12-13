import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";
import { operationsService } from "../../api/operationsService";
import useResource from "../../hooks/useResource";
import { useBookingSocket } from "../../hooks/useBookingSocket";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import EmptyState from "../../components/common/EmptyState";
import AdminPager from "../../components/common/AdminPager";
import Modal from "../../components/common/Modal";
import { money, errorMessage } from "../../utils/tour";

const FILTERS = [
  { key: "ACTION_REQUIRED", label: "Cần xử lý" },
  { key: "ALL", label: "Tất cả" },
  { key: "PENDING", label: "Chờ kết quả cuối" },
  { key: "REFUND_REQUIRED", label: "Cần hoàn tiền" },
  { key: "SUCCESS", label: "Thành công" },
  { key: "REFUNDED", label: "Đã hoàn tiền" },
  { key: "FAILED", label: "Thất bại" },
  { key: "EXPIRED", label: "Hết hạn" },
];

const labels = Object.fromEntries(FILTERS.map((f) => [f.key, f.label]));

export default function AdminPayments() {
  const [params, setParams] = useSearchParams();
  const status = params.get("status") || "ACTION_REQUIRED";
  const page = Math.max(0, Number(params.get("page")) || 0);
  const [keyword, setKeyword] = useState("");

  const load = useCallback(async () => (await operationsService.payments(status, page)).data.data, [status, page]);
  const { data, loading, error, reload } = useResource(load, {
    realtimeEvents: ["PAYMENT_", "BOOKING_", "GEAR_RENTAL_", "ADMIN_DATA_UPDATED"],
  });
  const { subscribe } = useBookingSocket();

  useEffect(() => {
    const unsubscribe = subscribe((event) => {
      if (
        event?.type === "PAYMENT_SUCCESS" ||
        event?.type === "PAYMENT_FAILED" ||
        event?.type === "PAYMENT_REFUND_REQUIRED" ||
        event?.type === "PAYMENT_REFUNDED"
      ) {
        reload();
      }
    });
    return unsubscribe;
  }, [reload, subscribe]);

  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  const [notice, setNotice] = useState("");
  const [refundTarget, setRefundTarget] = useState(null);
  const [refundForm, setRefundForm] = useState({ refundAmount: "", refundReferenceCode: "", refundNote: "" });

  const openRefundModal = (p) => {
    setRefundTarget(p);
    setRefundForm({
      refundAmount: String(p.refundAmount != null ? p.refundAmount : p.amount || 0),
      refundReferenceCode: "",
      refundNote: p.refundNote || "",
    });
    setFailure("");
  };

  async function submitRefund(e) {
    e.preventDefault();
    if (busy || !refundTarget) return;
    setBusy(true);
    setFailure("");
    setNotice("");
    try {
      const res = (
        await operationsService.confirmRefund(refundTarget.id, {
          refundAmount: Number(refundForm.refundAmount),
          refundReferenceCode: refundForm.refundReferenceCode.trim(),
          refundNote: refundForm.refundNote.trim(),
        })
      ).data.data;
      setNotice(`Đã xác nhận hoàn ${money(res.refundAmount)} cho giao dịch ${res.orderId}.`);
      setRefundTarget(null);
      reload();
    } catch (err) {
      setFailure(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function reconcile() {
    if (busy) return;
    setBusy(true);
    setFailure("");
    setNotice("");
    try {
      const result = (await operationsService.reconcile(selected.id)).data.data;
      setNotice(
        result.status === "PENDING"
          ? "Cổng thanh toán chưa trả kết quả cuối. Giao dịch vẫn chờ xác minh; chưa ghi nhận thanh toán thành công."
          : "Kết quả đối soát: " + (labels[result.status] || result.status)
      );
      setSelected(null);
      reload();
    } catch (e) {
      setFailure(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function handleManualResolve(targetStatus) {
    if (busy) return;
    setBusy(true);
    setFailure("");
    setNotice("");
    try {
      const result = (await operationsService.resolve(selected.id, targetStatus)).data.data;
      setNotice("Đã cập nhật trạng thái giao dịch: " + (labels[result.status] || result.status));
      setSelected(null);
      reload();
    } catch (e) {
      setFailure(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const filteredItems = useMemo(() => {
    const items = data?.items || [];
    const kw = keyword.trim().toLowerCase();
    if (!kw) return items;
    return items.filter(
      (p) =>
        p.orderId?.toLowerCase().includes(kw) ||
        p.bookingCode?.toLowerCase().includes(kw) ||
        p.gearOrderCode?.toLowerCase().includes(kw) ||
        p.method?.toLowerCase().includes(kw)
    );
  }, [data, keyword]);

  return (
    <div className="admin-page">
      <header className="admin-page-heading">
        <div>
          <p className="eyebrow">KIỂM SOÁT THANH TOÁN</p>
          <h1>Giao Dịch & Đối Soát</h1>
          <p className="muted" style={{ margin: "0.25rem 0 0" }}>
            Đối soát với cổng thanh toán, xử lý hoàn tiền và xác minh kết quả giao dịch.
          </p>
        </div>
        {Number.isFinite(data?.totalElements) && (
          <span className="count-pill">{data.totalElements} giao dịch</span>
        )}
      </header>

      {notice && (
        <p className="notice" role="status">
          {notice}
        </p>
      )}

      <section className="panel">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "0.75rem",
            flexWrap: "wrap",
            marginBottom: "1rem",
          }}
        >
          <div className="admin-tab-group" role="tablist" aria-label="Lọc trạng thái giao dịch">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                disabled={busy}
                className={`admin-tab-btn ${status === f.key ? "is-active" : ""}`}
                onClick={() => setParams({ status: f.key, page: "0" })}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div style={{ position: "relative", minWidth: "230px", flex: "0 1 270px" }}>
            <Search
              size={15}
              style={{
                position: "absolute",
                left: "0.7rem",
                top: "50%",
                transform: "translateY(-50%)",
                color: "var(--muted)",
                pointerEvents: "none",
              }}
            />
            <input
              type="search"
              placeholder="Tìm mã GD, mã đơn, cổng TT..."
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              style={{ paddingLeft: "2.1rem", width: "100%" }}
            />
          </div>
        </div>

        {loading ? (
          <LoadingSpinner label="Đang tải danh sách giao dịch..." />
        ) : error ? (
          <EmptyState error title="Chưa tải được giao dịch" description={error} onRetry={reload} />
        ) : !filteredItems.length ? (
          <EmptyState title="Không có giao dịch trong bộ lọc này" />
        ) : (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Đơn liên quan</th>
                    <th>Mã giao dịch</th>
                    <th>Phương thức & Số tiền</th>
                    <th>Trạng thái & Ghi chú</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredItems.map((p) => (
                    <tr key={p.id}>
                      <td>
                        {p.bookingId ? (
                          <Link className="text-link" to={`/admin/bookings/${p.bookingId}`}>
                            Tour: {p.bookingCode}
                          </Link>
                        ) : (
                          <Link className="text-link" to="/admin/gear-rentals">
                            Thuê đồ: {p.gearOrderCode || "#" + p.gearRentalOrderId}
                          </Link>
                        )}
                      </td>
                      <td>
                        <code className="break-word">{p.orderId}</code>
                      </td>
                      <td>
                        <div>{p.method}</div>
                        <strong>{money(p.amount)}</strong>
                      </td>
                      <td>
                        <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem", alignItems: "flex-start" }}>
                          <span className={`status-badge status-${String(p.status || "").toLowerCase()}`}>
                            {labels[p.status] || p.status}
                          </span>
                          {p.checkoutExpired === true && (
                            <span className="small" style={{ color: "#b45309" }}>
                              Phiên hết hạn chưa có kết quả cuối — cần đối soát.
                            </span>
                          )}
                          {p.status === "REFUND_REQUIRED" && (
                            <>
                              <span className="small" style={{ color: "var(--danger)" }}>
                                Đề xuất hoàn: <strong>{money(p.refundAmount)}</strong>
                                {p.refundNote ? ` · ${p.refundNote}` : ""}
                              </span>
                              {p.refundAccountNumber && (
                                <span className="small" style={{ color: "#1e3a2f" }}>
                                  TK khách: <strong>{p.refundBankName}</strong> · <code>{p.refundAccountNumber}</code> ({p.refundAccountName})
                                </span>
                              )}
                            </>
                          )}
                          {p.status === "REFUNDED" && (
                            <>
                              <span className="small" style={{ color: "#059669" }}>
                                Đã hoàn: <strong>{money(p.refundAmount)}</strong>
                                {p.refundReferenceCode ? ` · Mã GD: ${p.refundReferenceCode}` : ""}
                              </span>
                              {p.refundAccountNumber && (
                                <span className="small muted">
                                  TK nhận: {p.refundBankName} · {p.refundAccountNumber} ({p.refundAccountName})
                                </span>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                      <td>
                        <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap" }}>
                          {p.canReconcile && (
                            <button
                              type="button"
                              className="btn btn-outline btn-small"
                              disabled={busy}
                              onClick={() => {
                                setSelected(p);
                                setFailure("");
                              }}
                            >
                              Đối soát
                            </button>
                          )}
                          {p.status === "REFUND_REQUIRED" && (
                            <button
                              type="button"
                              className="btn btn-lime btn-small"
                              disabled={busy}
                              onClick={() => openRefundModal(p)}
                            >
                              ✓ Xác nhận hoàn tiền
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <AdminPager data={data} busy={busy} onPage={(p) => setParams({ status, page: String(p) })} />
          </>
        )}
      </section>

      {selected && (
        <Modal
          title="Đối soát giao dịch"
          onClose={() => {
            if (!busy) setSelected(null);
          }}
        >
          <p className="break-word">
            <strong>Mã giao dịch:</strong> {selected.orderId}
          </p>
          <p>
            Kiểm tra kết quả tại cổng cho đơn <strong>{selected.bookingCode || selected.gearOrderCode}</strong> (
            {money(selected.amount)}). Thao tác không tạo thanh toán mới.
          </p>
          {failure && (
            <div style={{ margin: "12px 0" }}>
              <p role="alert" className="notice notice-error">
                {failure}
              </p>
              <p style={{ fontSize: "0.85rem", color: "var(--muted, #666)", marginTop: "6px" }}>
                Nếu cổng thanh toán không phản hồi hoặc đây là giao dịch kiểm thử/chuyển khoản trực tiếp, bạn có thể chọn xác nhận trạng thái trực tiếp bên dưới:
              </p>
            </div>
          )}
          <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginTop: "16px" }}>
            <button className="btn" disabled={busy} onClick={reconcile}>
              {busy ? "Đang kiểm tra cổng thanh toán…" : "Kiểm tra tự động với cổng thanh toán"}
            </button>
            <div style={{ borderTop: "1px solid var(--line, #e2e8f0)", paddingTop: "12px", marginTop: "6px" }}>
              <p style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--forest, #1d4034)", marginBottom: "8px" }}>
                Đối soát thủ công / Xác nhận trực tiếp (Admin):
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                <button
                  type="button"
                  className="btn btn-lime btn-small"
                  disabled={busy}
                  onClick={() => handleManualResolve("SUCCESS")}
                >
                  ✓ Xác nhận thành công (SUCCESS)
                </button>
                <button
                  type="button"
                  className="btn btn-danger btn-small"
                  disabled={busy}
                  onClick={() => handleManualResolve("FAILED")}
                >
                  ✕ Đánh dấu thất bại (FAILED)
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-small"
                  disabled={busy}
                  onClick={() => handleManualResolve("EXPIRED")}
                >
                  ⏰ Đánh dấu hết hạn (EXPIRED)
                </button>
              </div>
            </div>
          </div>
        </Modal>
      )}

      {refundTarget && (
        <Modal
          title="Xác nhận đã hoàn tiền"
          onClose={() => {
            if (!busy) setRefundTarget(null);
          }}
        >
          <form onSubmit={submitRefund} style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
            <p style={{ margin: 0 }}>
              Giao dịch <strong>{refundTarget.orderId}</strong> ({refundTarget.bookingCode || refundTarget.gearOrderCode}) · Số tiền đã thu:{" "}
              <strong>{money(refundTarget.amount)}</strong>
            </p>
            <div
              style={{
                padding: "0.75rem",
                borderRadius: "10px",
                background: refundTarget.refundAccountNumber ? "rgba(16, 185, 129, 0.08)" : "rgba(245, 158, 11, 0.08)",
                border: "1px solid var(--line)",
              }}
            >
              <strong style={{ display: "block", fontSize: "0.86rem", marginBottom: "0.25rem" }}>
                Tài khoản ngân hàng nhận hoàn tiền của khách
              </strong>
              {refundTarget.refundAccountNumber ? (
                <div className="small" style={{ lineHeight: 1.5 }}>
                  <div>Ngân hàng: <strong>{refundTarget.refundBankName}</strong></div>
                  <div>Số tài khoản: <code>{refundTarget.refundAccountNumber}</code></div>
                  <div>Chủ tài khoản: <strong>{refundTarget.refundAccountName}</strong></div>
                </div>
              ) : (
                <div className="small muted">
                  Khách hàng chưa cung cấp STK trên hệ thống — vui lòng đối chiếu thông tin liên hệ trước khi chuyển khoản.
                </div>
              )}
            </div>
            {failure && (
              <p role="alert" className="notice notice-error" style={{ margin: 0 }}>
                {failure}
              </p>
            )}
            <label className="field" style={{ margin: 0 }}>
              Số tiền hoàn thực tế (VNĐ)
              <input
                required
                type="number"
                min="0"
                max={refundTarget.amount}
                disabled={busy}
                value={refundForm.refundAmount}
                onChange={(e) => setRefundForm({ ...refundForm, refundAmount: e.target.value })}
              />
            </label>
            <label className="field" style={{ margin: 0 }}>
              Mã tham chiếu giao dịch hoàn tiền (VNPay/MoMo/Ngân hàng)
              <input
                required
                maxLength={120}
                disabled={busy}
                placeholder="VD: RF-20261129-001 hoặc số UNC"
                value={refundForm.refundReferenceCode}
                onChange={(e) => setRefundForm({ ...refundForm, refundReferenceCode: e.target.value })}
              />
            </label>
            <label className="field" style={{ margin: 0 }}>
              Ghi chú đối soát
              <textarea
                rows={2}
                maxLength={450}
                disabled={busy}
                value={refundForm.refundNote}
                onChange={(e) => setRefundForm({ ...refundForm, refundNote: e.target.value })}
              />
            </label>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.6rem", marginTop: "0.25rem" }}>
              <button type="button" className="btn btn-outline" disabled={busy} onClick={() => setRefundTarget(null)}>
                Hủy
              </button>
              <button type="submit" className="btn btn-lime" disabled={busy}>
                {busy ? "Đang lưu..." : "✓ Xác nhận đã hoàn tiền"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
