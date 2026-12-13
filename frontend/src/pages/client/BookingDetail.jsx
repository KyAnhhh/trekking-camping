import { useCallback, useState, useEffect } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowUpRight,
  Award,
  Backpack,
  CalendarDays,
  CreditCard,
  RefreshCw,
  Ticket,
  Users,
} from "lucide-react";
import "./booking-detail.css";
import { bookingService } from "../../api/bookingService";
import { paymentService } from "../../api/paymentService";
import { participationService } from "../../api/participationService";
import useResource from "../../hooks/useResource";
import { useBookingSocket } from "../../hooks/useBookingSocket";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import EmptyState from "../../components/common/EmptyState";
import Modal from "../../components/common/Modal";
import BookingGuideTeam from "../../components/tour/BookingGuideTeam";
import BookingReview from "../../components/tour/BookingReview";
import ParticipationPanel from "../../components/tour/ParticipationPanel";
import PassengerPanel from "../../components/tour/PassengerPanel";
import BookingChanges from "../../components/tour/BookingChanges";
import TripPreparation from "../../components/tour/TripPreparation";
import ETicketModal from "../../components/tour/ETicketModal";
import CertificateModal from "../../components/tour/CertificateModal";
import {
  money,
  dateLabel,
  errorMessage,
  todayInVietnam,
} from "../../utils/tour";

const statuses = {
  COMPLETED: "Đã hoàn thành",
  PENDING: "Chờ xác nhận",
  CONFIRMED: "Đã xác nhận",
  CANCELLED: "Đã hủy",
};
export const paymentStatuses = {
  PENDING: "Chờ kết quả thanh toán",
  SUCCESS: "Đã thanh toán",
  FAILED: "Thanh toán không thành công",
  EXPIRED: "Phiên thanh toán đã hết hạn",
  REFUND_REQUIRED: "Cần xử lý hoàn tiền",
  REFUNDED: "Đã hoàn tiền",
};

export default function BookingDetail({ admin = false }) {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const loader = useCallback(
    async () => (await bookingService.getDetail(id, admin)).data.data,
    [id, admin],
  );
  const { data, loading, error, reload } = useResource(loader);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");
  const [cancelOpen, setCancelOpen] = useState(false);
  const [ticketOpen, setTicketOpen] = useState(searchParams.get("ticket") === "open");
  const [certOpen, setCertOpen] = useState(searchParams.get("certificate") === "open");
  const { subscribe } = useBookingSocket();

  useEffect(() => {
    const unsubscribe = subscribe((event) => {
      if (!event || !event.payload) return;
      const targetId = Number(event.payload.bookingId);
      if (targetId && targetId === Number(id)) {
        if (event.type === "BOOKING_APPROVED") {
          setNotice("⚡ Đơn vừa được duyệt điều kiện tham gia! Cổng thanh toán VNPAY đã sẵn sàng.");
          reload();
        } else if (event.type === "PAYMENT_SUCCESS") {
          setNotice("🎉 Thanh toán thành công! Vé điện tử E-Ticket đã được phát hành.");
          reload();
        } else if (event.type === "PAYMENT_FAILED") {
          setActionError(event.payload?.message || "Giao dịch thanh toán chưa thành công. Bạn có thể bấm thanh toán lại.");
          reload();
        } else if (event.type === "PAYMENT_REFUND_REQUIRED") {
          setActionError("Giao dịch cần xử lý hoàn tiền. Vui lòng liên hệ ban quản trị để được hỗ trợ.");
          reload();
        } else if (event.type === "BOOKING_CANCELLED" || event.type === "BOOKING_CONFIRMED") {
          reload();
        }
      }
    });
    return unsubscribe;
  }, [id, reload, subscribe]);

  const action = async (operation) => {
    if (busy) return;
    setBusy(true);
    setActionError("");
    setNotice("");
    try {
      await operation();
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusy(false);
      setCancelOpen(false);
      reload();
    }
  };
  const pay = () =>
    action(async () => {
      const { data: result } = (await paymentService.start(Number(id))).data;
      if (result.paymentUrl) {
        const url = new URL(result.paymentUrl);
        if (
          url.origin !== "https://sandbox.vnpayment.vn" ||
          url.pathname !== "/paymentv2/vpcpay.html" ||
          url.username ||
          url.password
        ) {
          throw new Error("Invalid payment URL");
        }
        window.location.href = url.href;
      } else {
        setNotice(paymentStatuses[result.status] || "Đã kiểm tra giao dịch.");
      }
    });
  return (
    <div className={admin ? "booking-detail-page" : "container page-space booking-detail-page"}>
      <Link
        className="back-link"
        to={admin ? "/admin/bookings" : "/my-bookings"}
      >
        <ArrowLeft size={16} /> Danh sách đặt tour
      </Link>
      {actionError && (
        <div className="notice notice-error" role="alert" style={{ marginTop: "12px" }}>
          {actionError}
        </div>
      )}
      {notice && (
        <div className="notice notice-success" role="status" style={{ marginTop: "12px" }}>
          {notice}
        </div>
      )}
      {loading ? (
        <LoadingSpinner />
      ) : error || !data ? (
        <EmptyState
          error
          title="Chưa tải được đơn"
          description={error}
          onRetry={reload}
        />
      ) : (
        <>
          <header className="bd-hero-card">
            <div className="bd-hero-top">
              <span className="bd-code-pill">Mã đơn · {data.booking.bookingCode}</span>
              <span className={"status-badge status-" + data.booking.status.toLowerCase()}>
                {statuses[data.booking.status] || data.booking.status}
              </span>
            </div>

            <div className="bd-hero-title-row">
              <h1>{data.booking.tourTitle}</h1>
              <Link className="btn btn-outline btn-small" to={"/tours/" + data.booking.tourSlug}>
                Xem lịch trình tour <ArrowUpRight size={15} />
              </Link>
            </div>

            <div className="bd-hero-meta">
              <div className="bd-meta-item">
                <span className="bd-meta-icon"><CalendarDays size={18} /></span>
                <div>
                  <span>Lịch trình khởi hành</span>
                  <strong>
                    {dateLabel(data.booking.departureDate)} – {dateLabel(data.booking.returnDate)}
                  </strong>
                </div>
              </div>
              <div className="bd-meta-item">
                <span className="bd-meta-icon"><Users size={18} /></span>
                <div>
                  <span>Số lượng thành viên</span>
                  <strong>{data.booking.numberOfPax} người</strong>
                </div>
              </div>
              <div className="bd-meta-item">
                <span className="bd-meta-icon"><CreditCard size={18} /></span>
                <div>
                  <span>Tổng giá trị đơn</span>
                  <strong>{money(data.booking.totalAmount)}</strong>
                </div>
              </div>
            </div>
          </header>

          <div className="bd-layout">
            <div className="bd-main-col">
              <section className="panel">
                <h2 style={{ marginTop: 0 }}>Thông tin chuyến đi & Người liên hệ</h2>
                <div className="bd-info-split">
                  <div className="bd-contact-box">
                    <h3>Người đại diện đặt chỗ</h3>
                    <p><strong>{data.contactName}</strong></p>
                    <p className="muted">{data.contactEmail}</p>
                    <p>{data.contactPhone}</p>
                  </div>
                  <div className="bd-contact-box">
                    <BookingGuideTeam bookingId={id} admin={admin} />
                  </div>
                </div>
              </section>

              <ParticipationPanel
                bookingId={id}
                admin={admin}
                bookingStatus={data.booking.status}
                onSaved={reload}
              />

              <PassengerPanel bookingId={id} admin={admin} />

              <BookingChanges booking={data.booking} admin={admin} onSaved={reload} />

              {!admin && <TripPreparation bookingId={id} />}

              <section className="panel">
                <h2 style={{ marginTop: 0 }}>Lịch sử thanh toán</h2>
                {!data.payments.length && (
                  <p className="muted">Chưa có giao dịch thanh toán.</p>
                )}
                {data.payments.map((payment) => (
                  <article className="payment-row" key={payment.id}>
                    <div>
                      <strong>
                        {paymentStatuses[payment.status] || payment.status}
                      </strong>
                      <p className="small muted payment-reference">
                        {payment.transactionCode}
                      </p>
                      <span>
                        {money(payment.amount)} ·{" "}
                        {payment.paymentMethod?.includes("VNPAY")
                          ? "Cổng thanh toán VNPAY"
                          : payment.paymentMethod}
                      </span>
                      {payment.status === "REFUND_REQUIRED" && (
                        <div className="notice" style={{ marginTop: "8px" }}>
                          <strong>⏳ Chờ Admin hoàn tiền {payment.refundAmount != null ? money(payment.refundAmount) : ""}</strong>
                          {payment.refundAccountNumber && (
                            <div className="small" style={{ marginTop: "4px" }}>
                              TK nhận: <strong>{payment.refundBankName}</strong> · <code>{payment.refundAccountNumber}</code> ({payment.refundAccountName})
                            </div>
                          )}
                          {payment.refundNote && <div className="small muted">{payment.refundNote}</div>}
                        </div>
                      )}
                      {payment.status === "REFUNDED" && (
                        <div className="notice" style={{ marginTop: "8px", background: "#f0fdf4", borderColor: "#86efac", color: "#166534" }}>
                          <strong>✓ Đã hoàn tiền {money(payment.refundAmount ?? payment.amount)}</strong>
                          {payment.refundAccountNumber && (
                            <div className="small" style={{ marginTop: "4px" }}>
                              Về TK: <strong>{payment.refundBankName}</strong> · <code>{payment.refundAccountNumber}</code> ({payment.refundAccountName})
                            </div>
                          )}
                          {payment.refundReferenceCode && (
                            <div className="small">Mã giao dịch hoàn tiền: <strong>{payment.refundReferenceCode}</strong></div>
                          )}
                        </div>
                      )}
                    </div>
                    {payment.status === "PENDING" && (
                      <button
                        className="btn btn-outline btn-small"
                        disabled={busy}
                        onClick={() =>
                          action(async () => {
                            const result = (
                              await paymentService.refresh(
                                payment.transactionCode,
                              )
                            ).data.data;
                            setNotice(
                              (result.status === "PENDING" &&
                              payment.paymentMethod === "VNPAY_SANDBOX"
                                ? "VNPAY chưa có kết quả cuối cùng. Vui lòng kiểm tra lại sau; hệ thống chưa tạo thêm thanh toán."
                                : paymentStatuses[result.status]) ||
                                "Đã kiểm tra giao dịch.",
                            );
                          })
                        }
                      >
                        <RefreshCw size={16} /> Kiểm tra với cổng thanh toán
                      </button>
                    )}
                  </article>
                ))}
              </section>

              {!admin && <BookingReview bookingId={id} />}
            </div>

            <aside className="bd-sidebar">
              <div className="bd-summary-card">
                <div className="bd-summary-price">
                  <span>Tổng thanh toán</span>
                  <h2>{money(data.booking.totalAmount)}</h2>
                </div>
              {/* Status Banner for Client */}
              {!admin && data.booking.status === "PENDING" && (
                <div style={{ margin: "10px 0" }}>
                  {data.participationStatus === "READY" ? (
                    <div className="notice notice-success">
                      <strong>✓ Đơn đã được duyệt điều kiện tham gia!</strong>
                      <p style={{ margin: "4px 0", fontSize: "0.85rem" }}>
                        Đơn của bạn đã sẵn sàng thanh toán. Hãy bấm nút <strong>Thanh toán VNPAY Sandbox</strong> bên dưới để hoàn tất giữ chỗ.
                      </p>
                    </div>
                  ) : data.participationStatus === "REVIEW_REQUIRED" ? (
                    <div className="notice" style={{ background: "#fef3c7", borderColor: "#fde68a", color: "#92400e" }}>
                      <strong>⏳ Đang chờ người phụ trách xem xét</strong>
                      <p style={{ margin: "4px 0", fontSize: "0.85rem" }}>
                        Bạn đã gửi khai báo người tham gia. Người phụ trách sẽ duyệt thông tin trước khi mở cổng thanh toán.
                      </p>
                    </div>
                  ) : (
                    <div className="notice" style={{ background: "#eff6ff", borderColor: "#bfdbfe", color: "#1e40af" }}>
                      <strong>📝 Khai báo người tham gia</strong>
                      <p style={{ margin: "4px 0", fontSize: "0.85rem" }}>
                        Vui lòng hoàn tất biểu mẫu <strong>Khai báo người tham gia</strong> bên dưới để Admin duyệt và mở cổng thanh toán cho bạn nhé.
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Status & Quick Action for Admin */}
              {admin && data.booking.status === "PENDING" && (
                <div style={{ margin: "10px 0" }}>
                  {data.participationStatus === "READY" ? (
                    <div className="notice notice-success">
                      <strong>✓ Đã duyệt điều kiện tham gia</strong>
                      <p style={{ margin: "4px 0", fontSize: "0.85rem" }}>
                        Cổng thanh toán VNPAY đã sẵn sàng cho khách. Khi khách thanh toán thành công, đơn sẽ tự động chuyển sang CONFIRMED.
                      </p>
                    </div>
                  ) : data.participationStatus === "UNSUPPORTED" ? (
                    <div className="notice notice-error">
                      <strong>✗ Đã từ chối / Chưa đáp ứng điều kiện</strong>
                      <p style={{ margin: "4px 0", fontSize: "0.85rem" }}>
                        Đơn đã được đánh dấu chưa thể đáp ứng nhu cầu hỗ trợ.
                      </p>
                    </div>
                  ) : (
                    <div className="notice" style={{ background: "#f0fdf4", borderColor: "#86efac", color: "#166534" }}>
                      <strong>Duyệt điều kiện tham gia</strong>
                      <p style={{ margin: "6px 0", fontSize: "0.85rem" }}>
                        {data.participationStatus === "REVIEW_REQUIRED"
                          ? "Khách đã gửi khai báo. Bấm nút dưới để duyệt và mở cổng thanh toán VNPAY cho khách."
                          : "Khách chưa gửi khai báo. Admin có thể duyệt nhanh ngay nếu đã xác nhận điều kiện qua điện thoại/liên hệ."}
                      </p>
                      <button
                        type="button"
                        className="btn btn-full btn-lime"
                        style={{ marginTop: "6px" }}
                        disabled={busy}
                        onClick={() =>
                          action(async () => {
                            await participationService.quickApprove(id);
                            setNotice("Đã duyệt điều kiện tham gia thành công! Cổng thanh toán VNPAY đã mở cho khách.");
                          })
                        }
                      >
                        ✓ Duyệt tham gia (Mở cổng thanh toán)
                      </button>
                    </div>
                  )}
                </div>
              )}

              {!admin &&
                data.booking.status === "PENDING" &&
                data.booking.departureDate > todayInVietnam() &&
                !data.payments.some((p) =>
                  ["SUCCESS", "REFUND_REQUIRED"].includes(p.status),
                ) && (
                  <>
                    <p className="muted">
                      Thanh toán trên môi trường thử nghiệm VNPAY. Đơn được xác
                      nhận khi backend nhận kết quả hợp lệ.
                    </p>
                    <button
                      className="btn btn-full"
                      disabled={
                        busy ||
                        (!!data.participationStatus &&
                          data.participationStatus !== "READY")
                      }
                      onClick={pay}
                    >
                      <CreditCard size={18} />{" "}
                      {busy ? "Đang xử lý..." : "Thanh toán VNPAY Sandbox"}
                    </button>
                    {data.participationStatus &&
                      data.participationStatus !== "READY" && (
                        <p className="notice">
                          Hoàn tất khai báo và chờ người phụ trách xem xét trước
                          khi thanh toán.
                        </p>
                      )}
                  </>
                )}
              {data.booking.status === "CONFIRMED" && (
                <p className="notice notice-success">
                  Chuyến đi đã được xác nhận. Hãy chuẩn bị cho ngày lên đường!
                </p>
              )}
              {(data.booking.status === "CONFIRMED" ||
                data.booking.status === "COMPLETED" ||
                data.payments?.some((p) => p.status === "SUCCESS")) && (
                <button
                  type="button"
                  className="btn btn-full"
                  style={{
                    backgroundColor: "#059669",
                    borderColor: "#059669",
                    color: "#ffffff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "0.5rem",
                    margin: "10px 0",
                    fontWeight: 600,
                  }}
                  onClick={() => setTicketOpen(true)}
                >
                  <Ticket size={18} /> Xem & In vé điện tử (PDF QR)
                </button>
              )}
              {data.booking.status === "COMPLETED" && (
                <button
                  type="button"
                  className="btn btn-full"
                  style={{
                    background:
                      "linear-gradient(135deg, #0d9488 0%, #047857 100%)",
                    borderColor: "#0f766e",
                    color: "#ffffff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "0.5rem",
                    margin: "10px 0",
                    fontWeight: 700,
                    boxShadow: "0 2px 8px rgba(13, 148, 136, 0.35)",
                  }}
                  onClick={() => setCertOpen(true)}
                >
                  <Award size={18} /> Giấy Chứng Nhận Chinh Phục Tour
                </button>
              )}
              {admin && data.canConfirm && (
                <button
                  className="btn btn-full"
                  disabled={busy}
                  onClick={() => action(() => bookingService.confirm(id))}
                >
                  Xác nhận đơn
                </button>
              )}
              {admin &&
                data.booking.status === "CONFIRMED" &&
                data.booking.returnDate < todayInVietnam() && (
                  <button
                    className="btn btn-full"
                    disabled={busy}
                    onClick={() => action(() => bookingService.complete(id))}
                  >
                    Xác nhận đã hoàn thành chuyến đi
                  </button>
                )}
              {data.canCancel && (
                <button
                  className="btn btn-outline btn-full"
                  disabled={busy}
                  onClick={() => setCancelOpen(true)}
                >
                  Hủy đơn đặt tour
                </button>
              )}
              {!admin && data.booking.status === "CONFIRMED" && (
                <Link
                  className="btn btn-outline btn-full"
                  style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem" }}
                  to={`/gear-rental?bookingId=${data.booking.id}`}
                >
                  <Backpack size={17} /> Thuê thêm đồ cho chuyến này
                </Link>
              )}
              {!data.canCancel && data.booking.status !== "CANCELLED" && (
                <p className="small muted">
                  Đơn đã thanh toán, đang chờ đối soát hoặc đã đến ngày khởi
                  hành cần được hỗ trợ trước khi hủy.
                </p>
              )}
              </div>
            </aside>
          </div>
        </>
      )}
      {cancelOpen && (
        <Modal
          title="Hủy đơn đặt tour?"
          onClose={() => {
            if (!busy) setCancelOpen(false);
          }}
        >
          <p>
            Số chỗ đã giữ sẽ được trả lại cho lịch khởi hành. Nếu muốn đi lại,
            bạn cần tạo đơn mới.
          </p>
          <div className="payment-actions">
            <button
              className="btn btn-outline"
              disabled={busy}
              onClick={() => setCancelOpen(false)}
            >
              Giữ lại đơn
            </button>
            <button
              className="btn"
              disabled={busy}
              onClick={() => action(() => bookingService.cancel(id, admin))}
            >
              {busy ? "Đang hủy..." : "Xác nhận hủy"}
            </button>
          </div>
        </Modal>
      )}
      {ticketOpen && data && (
        <ETicketModal
          booking={data.booking}
          contactName={data.contactName}
          contactPhone={data.contactPhone}
          contactEmail={data.contactEmail}
          payments={data.payments}
          leadGuide={data.leadGuide}
          onClose={() => setTicketOpen(false)}
        />
      )}
      {certOpen && (
        <CertificateModal
          bookingId={id}
          admin={admin}
          onClose={() => setCertOpen(false)}
        />
      )}
    </div>
  );
}
