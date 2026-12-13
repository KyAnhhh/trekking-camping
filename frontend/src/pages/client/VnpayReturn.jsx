import { useCallback } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { paymentService } from "../../api/paymentService";
import { useLanguage } from "../../context/LanguageContext";
import useResource from "../../hooks/useResource";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import EmptyState from "../../components/common/EmptyState";
import { paymentStatuses } from "./BookingDetail";

export default function VnpayReturn() {
  const { language } = useLanguage();
  const isEn = language === "en";
  const [params] = useSearchParams();
  const orderId = params.get("orderId");
  const validReference = /^VN\d{14}[a-f0-9]{32}$/.test(orderId || "");
  const loader = useCallback(async () => {
    if (!validReference) throw new Error("Invalid transaction reference");
    // Backend already verified the signed Return before redirecting here.
    // Read status from DB as the authenticated owner; never trust URL status/amount.
    return (await paymentService.refresh(orderId)).data.data;
  }, [orderId, validReference]);
  const { data, loading, error, reload } = useResource(loader);
  const storedPaymentType = (() => {
    try { return localStorage.getItem("trekcamp_last_payment_type") || ""; } catch { return ""; }
  })();
  const isGearRental = Boolean(
    params.get("type") === "gear" ||
    storedPaymentType === "GEAR" ||
    (data &&
      (data.gearRentalOrderId ||
        data.gearOrderCode ||
        (!data.bookingId &&
          (data.orderInfo?.toLowerCase().includes("thue") ||
            data.orderInfo?.toLowerCase().includes("gear")))))
  );
  return (
    <div className="container page-space">
      <header className="page-heading">
        <p className="eyebrow">
          {isGearRental
            ? isEn ? "VNPAY SANDBOX · GEAR RENTAL" : "VNPAY SANDBOX · THUÊ TRANG BỊ"
            : isEn ? "VNPAY SANDBOX · TOUR BOOKING" : "VNPAY SANDBOX · ĐẶT TOUR"}
        </p>
        <h1>
          {isGearRental
            ? isEn ? "Gear Rental Payment Result." : "Kết quả thanh toán thuê đồ."
            : isEn ? "Tour Payment Result." : "Kết quả thanh toán đặt tour."}
        </h1>
      </header>
      {loading ? (
        <LoadingSpinner label={isEn ? "Verifying payment status..." : "Đang tải kết quả đã xác minh..."} />
      ) : error || !data ? (
        <EmptyState
          error
          title={isEn ? "Unable to verify payment" : "Chưa xác minh được thanh toán"}
          description={
            validReference
              ? error
              : isEn
                ? "Missing or invalid transaction reference. Open your bookings to check."
                : "Thiếu hoặc sai mã giao dịch. Hãy mở đơn đặt tour để kiểm tra."
          }
          onRetry={validReference ? reload : undefined}
        />
      ) : (
        <section className="panel payment-summary">
          <h2>{paymentStatuses[data.status] || (isEn ? "Checking..." : "Đang kiểm tra")}</h2>
          {data.status === "SUCCESS" && (
            <p>
              {isGearRental
                ? isEn
                  ? "VNPAY payment recorded and your gear rental order is confirmed. You can view your handover QR code in My Gear Rentals."
                  : "Đã ghi nhận thanh toán VNPAY và xác nhận đơn thuê trang bị. Bạn có thể mở mã QR bàn giao trong mục Đơn thuê đồ."
                : isEn
                  ? "VNPAY payment recorded and your tour booking is confirmed."
                  : "Đã ghi nhận thanh toán VNPAY và xác nhận đơn đặt tour."}
            </p>
          )}
          {["FAILED", "EXPIRED"].includes(data.status) && (
            <p>
              {isEn
                ? "Payment was not completed or cancelled at VNPAY. You can open your order to retry."
                : "Thanh toán chưa thành công hoặc đã bị hủy tại VNPAY. Bạn có thể mở đơn để thử lại."}
            </p>
          )}
          {data.status === "PENDING" && (
            <>
              <p>
                {isEn
                  ? "Final payment status has not been confirmed yet. Please contact an administrator if you already paid."
                  : "Chưa có kết quả thanh toán cuối cùng được xác minh. Vui lòng liên hệ quản trị viên nếu bạn đã thanh toán."}
              </p>
              <button className="btn btn-outline" onClick={reload}>
                {isEn ? "Refresh status" : "Tải lại trạng thái"}
              </button>
            </>
          )}
          {data.status === "REFUND_REQUIRED" && (
            <p>
              {isEn
                ? "Payment was received but the order is no longer eligible. Please contact support for a refund."
                : "Đã ghi nhận tiền nhưng đơn không còn đủ điều kiện xác nhận. Vui lòng liên hệ quản trị viên để xử lý hoàn tiền."}
            </p>
          )}
          {data.status === "SUCCESS" ? (
            isGearRental ? (
              <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", marginTop: "1rem" }}>
                <Link className="btn" to="/my-bookings?tab=rentals" style={{ backgroundColor: "#059669", borderColor: "#059669" }}>
                  {isEn ? "View confirmed gear rental & QR" : "Xem đơn thuê đồ & Mã QR bàn giao"}
                </Link>
                <Link className="btn btn-outline" to="/gear-rental">
                  {isEn ? "Rent more gear" : "Thuê thêm trang bị"}
                </Link>
              </div>
            ) : (
              <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", marginTop: "1rem" }}>
                <Link
                  className="btn"
                  to={"/my-bookings/" + data.bookingId + "?ticket=open"}
                  style={{ backgroundColor: "#059669", borderColor: "#059669" }}
                >
                  {isEn ? "View & Print E-Ticket (QR)" : "Xem & In vé điện tử (PDF QR)"}
                </Link>
                <Link className="btn btn-outline" to={"/my-bookings/" + data.bookingId}>
                  {isEn ? "View booking details" : "Xem chi tiết đơn"}
                </Link>
              </div>
            )
          ) : (
            <Link className="btn" to={isGearRental ? "/my-bookings?tab=rentals" : "/my-bookings/" + data.bookingId}>
              {isGearRental
                ? (isEn ? "View gear rental" : "Xem đơn thuê đồ")
                : (isEn ? "View booking" : "Xem đơn đặt tour")}
            </Link>
          )}
        </section>
      )}
      <Link className="back-link" to={isGearRental ? "/my-bookings?tab=rentals" : "/my-bookings"}>
        {isGearRental
          ? isEn ? "All my gear rentals" : "Tất cả đơn thuê đồ của tôi"
          : isEn ? "All my trips" : "Tất cả chuyến đi của tôi"}
      </Link>
    </div>
  );
}
