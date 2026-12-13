import { useCallback, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Clock,
  History,
  Search,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react";
import api from "../../api/axiosClient";
import useResource from "../../hooks/useResource";
import GuideAssignment from "../../components/tour/GuideAssignment";
import AdminPager from "../../components/common/AdminPager";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import EmptyState from "../../components/common/EmptyState";
import Modal from "../../components/common/Modal";
import { dateLabel, errorMessage } from "../../utils/tour";

const FILTER_TABS = [
  { key: "ALL", label: "Tất cả" },
  { key: "NEEDS_LEAD", label: "Thiếu trưởng đoàn" },
  { key: "PENDING", label: "Chờ phản hồi" },
  { key: "READY", label: "Đã sẵn sàng" },
  { key: "DECLINED", label: "Có từ chối" },
];

const HISTORY_ACTION_LABELS = {
  ASSIGNED: "Phân công",
  UPDATED: "Cập nhật",
  REMOVED: "Gỡ phân công",
  ACCEPTED: "Đã nhận lịch",
  DECLINED: "Đã từ chối",
};

function getScheduleStatus(row) {
  const assigned = Number(row.assigned || 0);
  const confirmedLeads = Number(row.confirmed_leads || 0);
  const pending = Number(row.pending || 0);
  const declined = Number(row.declined || 0);

  if (assigned === 0) {
    return { label: "Chưa phân công", cls: "status-pending" };
  }
  if (confirmedLeads === 0 && pending > 0) {
    return { label: "Chờ trưởng đoàn nhận", cls: "status-pending" };
  }
  if (confirmedLeads === 0 && declined > 0) {
    return { label: "HDV đã từ chối", cls: "status-cancelled" };
  }
  if (confirmedLeads > 0 && pending === 0) {
    return { label: "Sẵn sàng khởi hành", cls: "status-confirmed" };
  }
  return { label: "Đang hoàn thiện đội ngũ", cls: "status-badge" };
}

export default function AdminGuideAssignments() {
  const [page, setPage] = useState(0);
  const [filter, setFilter] = useState("ALL");
  const [keyword, setKeyword] = useState("");
  const [selected, setSelected] = useState(null);
  const [history, setHistory] = useState(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");

  const loader = useCallback(
    async () => (await api.get("/api/admin/guide-assignments", { params: { page } })).data.data,
    [page]
  );

  const { data, loading, error, reload } = useResource(loader, {
    realtimeEvents: ["GUIDE_", "BOOKING_", "TOUR_", "ADMIN_DATA_UPDATED"],
  });

  const items = useMemo(() => data?.items || [], [data]);

  const stats = useMemo(() => {
    const total = data?.totalElements ?? items.length;
    const needsLead = items.filter((r) => Number(r.confirmed_leads || 0) === 0).length;
    const waitingReply = items.filter((r) => Number(r.pending || 0) > 0).length;
    const ready = items.filter(
      (r) => Number(r.confirmed_leads || 0) > 0 && Number(r.pending || 0) === 0
    ).length;
    return { total, needsLead, waitingReply, ready };
  }, [data, items]);

  const filteredItems = useMemo(() => {
    const q = keyword.trim().toLocaleLowerCase("vi");
    return items.filter((row) => {
      if (filter === "NEEDS_LEAD" && Number(row.confirmed_leads || 0) !== 0) return false;
      if (filter === "PENDING" && Number(row.pending || 0) <= 0) return false;
      if (
        filter === "READY" &&
        !(Number(row.confirmed_leads || 0) > 0 && Number(row.pending || 0) === 0)
      ) {
        return false;
      }
      if (filter === "DECLINED" && Number(row.declined || 0) <= 0) return false;

      if (!q) return true;
      const haystack = `${row.title || ""} #${row.id}`.toLocaleLowerCase("vi");
      return haystack.includes(q);
    });
  }, [items, filter, keyword]);

  const showHistory = async (row) => {
    setHistory({ id: row.id, title: row.title, rows: [] });
    setHistoryError("");
    setHistoryLoading(true);
    try {
      const rows = (await api.get(`/api/admin/guide-assignments/${row.id}/history`)).data.data || [];
      setHistory({ id: row.id, title: row.title, rows });
    } catch (e) {
      setHistoryError(errorMessage(e));
    } finally {
      setHistoryLoading(false);
    }
  };

  return (
    <section className="admin-assignments-page">
      <header className="admin-page-heading">
        <div>
          <p className="eyebrow">ĐIỀU PHỐI NHÂN SỰ THỰC ĐỊA</p>
          <h1>Phân công hướng dẫn viên</h1>
          <p className="muted">
            Theo dõi lịch sắp khởi hành, gán trưởng đoàn/trợ lý, kiểm tra phản hồi nhận lịch và lịch sử điều chỉnh.
          </p>
        </div>
      </header>

      <div
        className="kpi-grid"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
          gap: "0.85rem",
          marginBottom: "1.25rem",
        }}
      >
        <div className="panel" style={{ padding: "1rem 1.1rem" }}>
          <div className="small muted" style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
            <CalendarDays size={15} /> Lịch sắp khởi hành
          </div>
          <strong style={{ fontSize: "1.55rem", display: "block", marginTop: "0.35rem" }}>
            {stats.total}
          </strong>
        </div>
        <div className="panel" style={{ padding: "1rem 1.1rem" }}>
          <div className="small muted" style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
            <AlertTriangle size={15} color="#b45309" /> Thiếu trưởng đoàn
          </div>
          <strong style={{ fontSize: "1.55rem", display: "block", marginTop: "0.35rem", color: "#b45309" }}>
            {stats.needsLead}
          </strong>
        </div>
        <div className="panel" style={{ padding: "1rem 1.1rem" }}>
          <div className="small muted" style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
            <Clock size={15} color="#0369a1" /> Chờ HDV phản hồi
          </div>
          <strong style={{ fontSize: "1.55rem", display: "block", marginTop: "0.35rem", color: "#0369a1" }}>
            {stats.waitingReply}
          </strong>
        </div>
        <div className="panel" style={{ padding: "1rem 1.1rem" }}>
          <div className="small muted" style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
            <CheckCircle2 size={15} color="#059669" /> Sẵn sàng dẫn đoàn
          </div>
          <strong style={{ fontSize: "1.55rem", display: "block", marginTop: "0.35rem", color: "#059669" }}>
            {stats.ready}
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
          <div className="admin-tab-group" role="tablist" aria-label="Lọc trạng thái phân công">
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

          <div style={{ position: "relative", minWidth: "230px", flex: "0 1 280px" }}>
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
              placeholder="Tìm tên tour, mã lịch..."
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              style={{ paddingLeft: "2.1rem", width: "100%" }}
            />
          </div>
        </div>
      </section>

      {loading ? (
        <LoadingSpinner label="Đang tải danh sách lịch khởi hành..." />
      ) : error ? (
        <EmptyState error title="Chưa tải được lịch phân công" description={error} onRetry={reload} />
      ) : !filteredItems.length ? (
        <EmptyState
          title="Không có lịch khởi hành phù hợp"
          description={
            keyword || filter !== "ALL"
              ? "Thử xóa từ khóa hoặc chuyển sang bộ lọc Tất cả."
              : "Hiện chưa có lịch khởi hành sắp tới cần phân công."
          }
        />
      ) : (
        <>
          <div
            className="workspace-grid"
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))",
              gap: "1rem",
            }}
          >
            {filteredItems.map((row) => {
              const badge = getScheduleStatus(row);
              const assignedCount = Number(row.assigned || 0);
              const acceptedCount = Number(row.accepted || 0);
              const pendingCount = Number(row.pending || 0);
              const declinedCount = Number(row.declined || 0);
              const confirmedLeads = Number(row.confirmed_leads || 0);
              const unlinked = Number(row.unlinked || 0);

              return (
                <article
                  className="panel"
                  key={row.id}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    gap: "0.85rem",
                  }}
                >
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.65rem" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.6rem" }}>
                      <div>
                        <span className="small muted">Lịch #{row.id}</span>
                        <h2 style={{ margin: "0.15rem 0 0", fontSize: "1.08rem", lineHeight: 1.35 }}>
                          {row.title}
                        </h2>
                      </div>
                      <span className={`status-badge ${badge.cls}`} style={{ whiteSpace: "nowrap" }}>
                        {badge.label}
                      </span>
                    </div>

                    <div
                      className="small muted"
                      style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}
                    >
                      <CalendarDays size={14} />
                      <span>
                        {dateLabel(row.departure_date)} – {dateLabel(row.return_date)}
                      </span>
                    </div>

                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                        gap: "0.5rem",
                        padding: "0.6rem 0.75rem",
                        borderRadius: "10px",
                        background: "rgba(16, 185, 129, 0.05)",
                        border: "1px solid var(--line, #e2e8f0)",
                      }}
                    >
                      <div>
                        <div className="small muted">Đã nhận</div>
                        <strong style={{ color: "#059669" }}>{acceptedCount}</strong>
                      </div>
                      <div>
                        <div className="small muted">Chờ duyệt</div>
                        <strong style={{ color: "#0369a1" }}>{pendingCount}</strong>
                      </div>
                      <div>
                        <div className="small muted">Từ chối</div>
                        <strong style={{ color: declinedCount > 0 ? "#dc2626" : "inherit" }}>
                          {declinedCount}
                        </strong>
                      </div>
                    </div>

                    {assignedCount === 0 && (
                      <p className="small muted" style={{ margin: 0 }}>
                        Chưa gán hướng dẫn viên nào cho lịch khởi hành này.
                      </p>
                    )}

                    {confirmedLeads === 0 && (
                      <div
                        className="notice"
                        style={{
                          margin: 0,
                          padding: "0.55rem 0.75rem",
                          fontSize: "0.84rem",
                          background: "#fffbeb",
                          borderColor: "#fde68a",
                          color: "#92400e",
                        }}
                      >
                        Chưa có trưởng đoàn xác nhận nhận lịch.
                      </div>
                    )}

                    {unlinked > 0 && (
                      <div className="notice" style={{ margin: 0, padding: "0.55rem 0.75rem", fontSize: "0.84rem" }}>
                        {unlinked} hồ sơ chưa liên kết tài khoản đăng nhập.{" "}
                        <Link to="/admin/guides" style={{ fontWeight: 600 }}>
                          Liên kết tài khoản →
                        </Link>
                      </div>
                    )}
                  </div>

                  <div
                    style={{
                      display: "flex",
                      gap: "0.55rem",
                      paddingTop: "0.6rem",
                      borderTop: "1px solid var(--line, #e2e8f0)",
                    }}
                  >
                    <button
                      type="button"
                      className="btn btn-small"
                      style={{ flex: 1, justifyContent: "center" }}
                      onClick={() =>
                        setSelected({
                          id: row.id,
                          title: row.title,
                          departureDate: row.departure_date,
                          returnDate: row.return_date,
                        })
                      }
                    >
                      <UserPlus size={15} /> Phân công
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline btn-small"
                      onClick={() => showHistory(row)}
                    >
                      <History size={15} /> Lịch sử
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
          <div style={{ marginTop: "1.25rem" }}>
            <AdminPager data={data} busy={loading} onPage={setPage} />
          </div>
        </>
      )}

      {history && (
        <Modal
          title={`Lịch sử phân công — Lịch #${history.id}`}
          onClose={() => !historyLoading && setHistory(null)}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
            {history.title && (
              <p className="small muted" style={{ margin: 0 }}>
                Chuyến đi: <strong>{history.title}</strong>
              </p>
            )}
            {historyError && (
              <p role="alert" className="notice notice-error" style={{ margin: 0 }}>
                {historyError}
              </p>
            )}
            {historyLoading ? (
              <LoadingSpinner label="Đang tải lịch sử phân công..." />
            ) : !history.rows.length ? (
              <p className="small muted" style={{ margin: 0 }}>
                Chưa ghi nhận thay đổi phân công nào cho lịch khởi hành này.
              </p>
            ) : (
              <ul
                style={{
                  listStyle: "none",
                  margin: 0,
                  padding: 0,
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.65rem",
                  maxHeight: "360px",
                  overflowY: "auto",
                }}
              >
                {history.rows.map((row, idx) => (
                  <li
                    key={idx}
                    style={{
                      padding: "0.7rem 0.85rem",
                      borderRadius: "10px",
                      border: "1px solid var(--line, #e2e8f0)",
                      background: "rgba(16, 185, 129, 0.03)",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: "0.5rem",
                        flexWrap: "wrap",
                      }}
                    >
                      <span style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem", fontWeight: 600 }}>
                        <UserCheck size={14} />
                        {HISTORY_ACTION_LABELS[row.action] || row.action} · Guide #{row.guide_id}
                      </span>
                      <span className="small muted">
                        {new Date(row.created_at).toLocaleString("vi-VN")}
                      </span>
                    </div>
                    <div className="small muted" style={{ marginTop: "0.2rem" }}>
                      Người thực hiện: {row.actor}
                    </div>
                    {row.reason && (
                      <p style={{ margin: "0.35rem 0 0", fontSize: "0.88rem" }}>{row.reason}</p>
                    )}
                  </li>
                ))}
              </ul>
            )}
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button type="button" className="btn btn-outline btn-small" onClick={() => setHistory(null)}>
                Đóng lịch sử
              </button>
            </div>
          </div>
        </Modal>
      )}

      {selected && (
        <GuideAssignment
          schedule={selected}
          onClose={() => setSelected(null)}
          onSaved={() => {
            setSelected(null);
            setHistory(null);
            reload();
          }}
        />
      )}
    </section>
  );
}
