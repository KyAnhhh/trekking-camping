import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AlertTriangle, CalendarDays, Search, Users } from "lucide-react";
import { operationsService } from "../../api/operationsService";
import useResource from "../../hooks/useResource";
import { useBookingSocket } from "../../hooks/useBookingSocket";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import EmptyState from "../../components/common/EmptyState";
import AdminPager from "../../components/common/AdminPager";
import BookingChangeQueue from "../../components/tour/BookingChangeQueue";
import { money, dateLabel } from "../../utils/tour";

const FILTERS = [
  { key: "ALL", label: "Tất cả" },
  { key: "REVIEW_REQUIRED", label: "Chờ duyệt tham gia" },
  { key: "PENDING", label: "Chờ xác nhận" },
  { key: "CONFIRMED", label: "Đã xác nhận" },
  { key: "COMPLETED", label: "Hoàn thành" },
  { key: "CANCELLED", label: "Đã hủy" },
];

const STATUS_LABELS = Object.fromEntries(FILTERS.map((f) => [f.key, f.label]));

export default function AdminBookings() {
  const [params, setParams] = useSearchParams();
  const queue = params.get("queue") || "ALL";
  const page = Math.max(0, Number(params.get("page")) || 0);
  const [keyword, setKeyword] = useState("");

  const load = useCallback(async () => (await operationsService.bookings(queue, page)).data.data, [queue, page]);
  const { data, loading, error, reload } = useResource(load, {
    realtimeEvents: ["BOOKING_", "PAYMENT_", "GEAR_RENTAL_", "ADMIN_DATA_UPDATED"],
  });
  const { subscribe } = useBookingSocket();

  useEffect(() => {
    const unsubscribe = subscribe((event) => {
      if (
        event?.type === "NEW_BOOKING" ||
        event?.type === "BOOKING_APPROVED" ||
        event?.type === "PAYMENT_SUCCESS" ||
        event?.type === "BOOKING_CANCELLED" ||
        event?.type === "BOOKING_CONFIRMED"
      ) {
        reload();
      }
    });
    return unsubscribe;
  }, [reload, subscribe]);

  const filteredItems = useMemo(() => {
    const items = data?.items || [];
    const kw = keyword.trim().toLowerCase();
    if (!kw) return items;
    return items.filter(
      (b) =>
        b.code?.toLowerCase().includes(kw) ||
        b.contactName?.toLowerCase().includes(kw) ||
        b.tour?.toLowerCase().includes(kw)
    );
  }, [data, keyword]);

  return (
    <div className="admin-page">
      <header className="admin-page-heading">
        <div>
          <p className="eyebrow">QUẢN LÝ CHUYẾN ĐI</p>
          <h1>Đơn Đặt Tour</h1>
          <p className="muted" style={{ margin: "0.25rem 0 0" }}>
            Duyệt điều kiện tham gia, theo dõi thanh toán và xử lý yêu cầu đổi lịch hoặc hủy đơn.
          </p>
        </div>
        {Number.isFinite(data?.totalElements) && (
          <span className="count-pill">{data.totalElements} đơn</span>
        )}
      </header>

      <section className="panel" style={{ marginBottom: "1.25rem" }}>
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
          <div className="admin-tab-group" role="tablist" aria-label="Bộ lọc trạng thái đơn">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                className={`admin-tab-btn ${queue === f.key ? "is-active" : ""}`}
                onClick={() => setParams({ queue: f.key, page: "0" })}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div style={{ position: "relative", minWidth: "240px", flex: "0 1 280px" }}>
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
              placeholder="Tìm mã đơn, tên khách, tên tour..."
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              style={{ paddingLeft: "2.1rem", width: "100%" }}
            />
          </div>
        </div>

        {loading ? (
          <LoadingSpinner label="Đang tải danh sách đơn đặt tour..." />
        ) : error ? (
          <EmptyState error title="Chưa tải được đơn" description={error} onRetry={reload} />
        ) : !filteredItems.length ? (
          <EmptyState
            title="Không có đơn trong bộ lọc này"
            description={keyword ? "Thử xóa từ khóa tìm kiếm hoặc chọn bộ lọc khác." : undefined}
          />
        ) : (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Mã đơn & Khách hàng</th>
                    <th>Tour & Lịch khởi hành</th>
                    <th>Tổng tiền</th>
                    <th>Trạng thái</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredItems.map((b) => (
                    <tr key={b.id}>
                      <td>
                        <strong>{b.code}</strong>
                        <div className="small muted">{b.contactName}</div>
                      </td>
                      <td>
                        <strong>{b.tour}</strong>
                        <div
                          className="small muted"
                          style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginTop: "0.2rem", flexWrap: "wrap" }}
                        >
                          <span style={{ display: "inline-flex", alignItems: "center", gap: "0.25rem" }}>
                            <CalendarDays size={13} /> {dateLabel(b.departureDate)}
                          </span>
                          <span style={{ display: "inline-flex", alignItems: "center", gap: "0.25rem" }}>
                            <Users size={13} /> {b.people} người
                          </span>
                        </div>
                      </td>
                      <td>
                        <strong>{money(b.amount)}</strong>
                      </td>
                      <td>
                        <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem", alignItems: "flex-start" }}>
                          <span className={`status-badge status-${String(b.status || "").toLowerCase()}`}>
                            {STATUS_LABELS[b.status] || b.status}
                          </span>
                          {b.participationStatus === "REVIEW_REQUIRED" && (
                            <span
                              className="small"
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "0.25rem",
                                color: "#b45309",
                                fontWeight: 600,
                              }}
                            >
                              <AlertTriangle size={13} />
                              Cần duyệt tham gia
                              {b.deadline ? ` · Hạn ${new Date(b.deadline).toLocaleString("vi-VN")}` : ""}
                            </span>
                          )}
                        </div>
                      </td>
                      <td>
                        <Link className="btn btn-outline btn-small" to={`/admin/bookings/${b.id}`}>
                          Xem & xử lý →
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <AdminPager data={data} onPage={(p) => setParams({ queue, page: String(p) })} />
          </>
        )}
      </section>

      <BookingChangeQueue />
    </div>
  );
}
