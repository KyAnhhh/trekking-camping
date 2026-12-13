import { useCallback, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  Compass,
  MapPin,
  Search,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { guideWorkspaceService } from "../../api/guideWorkspaceService";
import useResource from "../../hooks/useResource";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import EmptyState from "../../components/common/EmptyState";
import AdminPager from "../../components/common/AdminPager";
import GuideTripReport from "../../components/tour/GuideTripReport";
import { dateLabel, errorMessage, todayInVietnam } from "../../utils/tour";
import "../../styles/workspace.css";

const RESPONSE_STATUS_META = {
  PENDING: { label: "Chờ bạn phản hồi", cls: "status-pending" },
  ACCEPTED: { label: "Đã nhận lịch", cls: "status-confirmed" },
  DECLINED: { label: "Đã từ chối", cls: "status-cancelled" },
  LEGACY: { label: "Chuyển tiếp hệ thống cũ", cls: "status-badge" },
};

const TRIP_STATUS_LABELS = {
  OPEN: "Đang mở",
  FULL: "Đã đủ chỗ",
  CLOSED: "Đã đóng",
  CANCELLED: "Đã hủy",
};

const FILTER_TABS = [
  { key: "ALL", label: "Tất cả" },
  { key: "PENDING", label: "Chờ phản hồi" },
  { key: "UPCOMING", label: "Đã nhận / Sắp đi" },
  { key: "COMPLETED", label: "Đã kết thúc" },
  { key: "DECLINED", label: "Đã từ chối" },
];

function AssignmentResponse({ trip, onSaved }) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const today = todayInVietnam();
  const canRespond =
    trip.responseStatus === "PENDING" &&
    trip.departureDate > today &&
    trip.status !== "CANCELLED";

  const reply = async (decision) => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await guideWorkspaceService.respond(trip.id, trip.assignmentId, decision, reason);
      onSaved();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  if (!canRespond && !trip.responseReason && !error) {
    return null;
  }

  return (
    <div
      className="form-stack"
      style={{
        padding: "0.85rem",
        borderRadius: "10px",
        background: canRespond ? "rgba(245, 158, 11, 0.06)" : "rgba(16, 185, 129, 0.04)",
        border: "1px solid var(--line, #e2e8f0)",
      }}
    >
      {trip.responseReason && (
        <p className="small" style={{ margin: 0 }}>
          <strong>Ghi chú phản hồi:</strong> {trip.responseReason}
        </p>
      )}

      {canRespond && (
        <>
          <label className="field" style={{ margin: 0 }}>
            Lý do (bắt buộc khi từ chối)
            <textarea
              rows={2}
              maxLength={1000}
              placeholder="Nhập lý do nếu bạn cần từ chối lịch này..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              disabled={busy}
            />
          </label>
          <div style={{ display: "flex", gap: "0.55rem", flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn btn-small"
              style={{ flex: 1, justifyContent: "center" }}
              disabled={busy}
              onClick={() => reply("ACCEPTED")}
            >
              <CheckCircle2 size={15} /> Nhận lịch
            </button>
            <button
              type="button"
              className="btn btn-outline btn-small"
              disabled={busy || !reason.trim()}
              onClick={() => reply("DECLINED")}
            >
              <XCircle size={15} /> Từ chối lịch
            </button>
          </div>
        </>
      )}

      {error && (
        <p role="alert" className="notice notice-error" style={{ margin: 0 }}>
          {error}
        </p>
      )}
    </div>
  );
}

export default function GuideWorkspace() {
  const [params, setParams] = useSearchParams();
  const page = Math.max(0, Number(params.get("page")) || 0);
  const [filter, setFilter] = useState("ALL");
  const [keyword, setKeyword] = useState("");

  const load = useCallback(
    async () => (await guideWorkspaceService.trips(page)).data.data,
    [page]
  );

  const { data, loading, error, reload } = useResource(load, {
    realtimeEvents: ["GUIDE_", "BOOKING_", "GEAR_RENTAL_", "TOUR_"],
  });

  const today = todayInVietnam();
  const items = useMemo(() => data?.items || [], [data]);

  const stats = useMemo(() => {
    const total = data?.totalElements ?? items.length;
    const pending = items.filter((t) => t.responseStatus === "PENDING").length;
    const upcoming = items.filter(
      (t) =>
        ["ACCEPTED", "LEGACY"].includes(t.responseStatus) &&
        t.returnDate >= today &&
        t.status !== "CANCELLED"
    ).length;
    const completed = items.filter(
      (t) =>
        ["ACCEPTED", "LEGACY"].includes(t.responseStatus) &&
        t.returnDate < today &&
        t.status !== "CANCELLED"
    ).length;
    return { total, pending, upcoming, completed };
  }, [data, items, today]);

  const filteredItems = useMemo(() => {
    const q = keyword.trim().toLocaleLowerCase("vi");
    return items.filter((trip) => {
      const isAccepted = ["ACCEPTED", "LEGACY"].includes(trip.responseStatus);
      if (filter === "PENDING" && trip.responseStatus !== "PENDING") return false;
      if (
        filter === "UPCOMING" &&
        !(isAccepted && trip.returnDate >= today && trip.status !== "CANCELLED")
      ) {
        return false;
      }
      if (
        filter === "COMPLETED" &&
        !(isAccepted && trip.returnDate < today && trip.status !== "CANCELLED")
      ) {
        return false;
      }
      if (filter === "DECLINED" && trip.responseStatus !== "DECLINED") return false;

      if (!q) return true;
      const haystack = `${trip.title || ""} ${trip.pickupPoint || ""}`.toLocaleLowerCase("vi");
      return haystack.includes(q);
    });
  }, [items, filter, keyword, today]);

  return (
    <div className="container workspace-page">
      <header className="admin-page-heading">
        <div>
          <p className="eyebrow">KHÔNG GIAN HƯỚNG DẪN VIÊN</p>
          <h1>Lịch dẫn đoàn của tôi</h1>
          <p className="muted">
            Quản lý lịch được phân công, xác nhận nhận đoàn, điểm danh khách, bàn giao trang bị và gửi báo cáo sau chuyến đi.
          </p>
        </div>
      </header>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(185px, 1fr))",
          gap: "0.85rem",
          marginBottom: "1.25rem",
        }}
      >
        <div className="panel" style={{ padding: "1rem 1.1rem" }}>
          <div className="small muted" style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
            <Compass size={15} /> Tổng lịch phân công
          </div>
          <strong style={{ fontSize: "1.55rem", display: "block", marginTop: "0.35rem" }}>
            {stats.total}
          </strong>
        </div>
        <div className="panel" style={{ padding: "1rem 1.1rem" }}>
          <div className="small muted" style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
            <Clock size={15} color="#b45309" /> Chờ phản hồi
          </div>
          <strong style={{ fontSize: "1.55rem", display: "block", marginTop: "0.35rem", color: "#b45309" }}>
            {stats.pending}
          </strong>
        </div>
        <div className="panel" style={{ padding: "1rem 1.1rem" }}>
          <div className="small muted" style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
            <CheckCircle2 size={15} color="#059669" /> Đã nhận / Sắp đi
          </div>
          <strong style={{ fontSize: "1.55rem", display: "block", marginTop: "0.35rem", color: "#059669" }}>
            {stats.upcoming}
          </strong>
        </div>
        <div className="panel" style={{ padding: "1rem 1.1rem" }}>
          <div className="small muted" style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
            <ShieldCheck size={15} color="#0369a1" /> Đã kết thúc
          </div>
          <strong style={{ fontSize: "1.55rem", display: "block", marginTop: "0.35rem", color: "#0369a1" }}>
            {stats.completed}
          </strong>
        </div>
      </div>

      <section className="panel" style={{ marginBottom: "1.25rem" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "0.75rem",
            flexWrap: "wrap",
          }}
        >
          <div className="admin-tab-group" role="tablist" aria-label="Lọc lịch dẫn đoàn">
            {FILTER_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                className={`admin-tab-btn ${filter === tab.key ? "is-active" : ""}`}
                onClick={() => setFilter(tab.key)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div style={{ position: "relative", minWidth: "220px", flex: "0 1 280px" }}>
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
              placeholder="Tìm tên chuyến đi, điểm đón..."
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              style={{ paddingLeft: "2.1rem", width: "100%" }}
            />
          </div>
        </div>
      </section>

      {loading ? (
        <LoadingSpinner label="Đang tải lịch dẫn đoàn..." />
      ) : error ? (
        <EmptyState error title="Chưa mở được lịch làm việc" description={error} onRetry={reload} />
      ) : !filteredItems.length ? (
        <EmptyState
          title="Chưa có lịch phân công phù hợp"
          description={
            keyword || filter !== "ALL"
              ? "Thử xóa từ khóa hoặc chuyển sang tab Tất cả."
              : "Liên hệ quản trị viên để được phân công vào lịch khởi hành."
          }
        />
      ) : (
        <>
          <div
            className="workspace-grid"
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(350px, 1fr))",
              gap: "1rem",
            }}
          >
            {filteredItems.map((trip) => {
              const respMeta = RESPONSE_STATUS_META[trip.responseStatus] || {
                label: trip.responseStatus,
                cls: "status-badge",
              };
              const isAccepted = ["ACCEPTED", "LEGACY"].includes(trip.responseStatus);
              const isCompleted = isAccepted && trip.returnDate < today && trip.status !== "CANCELLED";

              return (
                <article
                  className="panel guide-trip"
                  key={trip.id}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    gap: "0.85rem",
                  }}
                >
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.65rem" }}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: "0.5rem",
                        flexWrap: "wrap",
                      }}
                    >
                      <span className="status-badge">
                        {trip.role === "LEAD" ? "Trưởng đoàn" : "Hỗ trợ đoàn"}
                      </span>
                      <span className={`status-badge ${respMeta.cls}`}>{respMeta.label}</span>
                    </div>

                    <h2 style={{ margin: 0, fontSize: "1.12rem", lineHeight: 1.35 }}>{trip.title}</h2>

                    <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
                      <div className="small" style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                        <CalendarDays size={15} />
                        <span>
                          {dateLabel(trip.departureDate)} – {dateLabel(trip.returnDate)}
                        </span>
                      </div>
                      <div className="small" style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                        <MapPin size={15} />
                        <span>{trip.pickupPoint || "Điểm đón chưa cập nhật"}</span>
                      </div>
                      <div className="small muted">
                        {trip.pickupAt
                          ? `Đón khách: ${new Date(trip.pickupAt).toLocaleString("vi-VN")}`
                          : "Giờ đón chưa cập nhật"}{" "}
                        · {TRIP_STATUS_LABELS[trip.status] || trip.status}
                      </div>
                    </div>

                    <AssignmentResponse trip={trip} onSaved={reload} />

                    {isCompleted && <GuideTripReport scheduleId={trip.id} />}
                  </div>

                  {isAccepted && (
                    <div
                      style={{
                        paddingTop: "0.65rem",
                        borderTop: "1px solid var(--line, #e2e8f0)",
                      }}
                    >
                      <Link
                        className="btn btn-outline btn-small"
                        style={{ width: "100%", justifyContent: "center" }}
                        to={`/guide-workspace/${trip.id}`}
                      >
                        Danh sách khách & điểm danh <ArrowRight size={14} />
                      </Link>
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          <div style={{ marginTop: "1.25rem" }}>
            <AdminPager data={data} onPage={(p) => setParams({ page: String(p) })} />
          </div>
        </>
      )}
    </div>
  );
}
