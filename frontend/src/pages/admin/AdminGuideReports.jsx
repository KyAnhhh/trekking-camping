import { useCallback, useState } from "react";
import api from "../../api/axiosClient";
import useResource from "../../hooks/useResource";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import EmptyState from "../../components/common/EmptyState";
import AdminPager from "../../components/common/AdminPager";
import { errorMessage } from "../../utils/tour";
import "../../components/tour/trip-experience.css";

export default function AdminGuideReports() {
  const [page, setPage] = useState(0);
  const [notes, setNotes] = useState({});
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");

  const load = useCallback(async () => (await api.get("/api/admin/guide-reports", { params: { page } })).data.data, [page]);
  const { data, loading, error, reload } = useResource(load, {
    realtimeEvents: ["GUIDE_", "BOOKING_", "ADMIN_DATA_UPDATED"],
  });

  async function review(id) {
    if (busy) return;
    setBusy(true);
    setFailure("");
    try {
      await api.put(`/api/admin/guide-reports/${id}`, { note: notes[id] });
      reload();
    } catch (e) {
      setFailure(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="admin-page">
      <header className="admin-page-heading">
        <div>
          <p className="eyebrow">VẬN HÀNH CHUYẾN ĐI</p>
          <h1>Báo Cáo Sau Chuyến Đi</h1>
          <p className="muted" style={{ margin: "0.25rem 0 0" }}>
            Nội dung nội bộ từ hướng dẫn viên; không công khai cho khách hoặc đưa vào kho tri thức AI.
          </p>
        </div>
        {Number.isFinite(data?.totalElements) && (
          <span className="count-pill">{data.totalElements} báo cáo</span>
        )}
      </header>

      {failure && (
        <div className="notice notice-error" role="alert">
          {failure}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Đang tải báo cáo chuyến đi..." />
      ) : error ? (
        <EmptyState error title="Chưa tải được báo cáo" description={error} onRetry={reload} />
      ) : !data?.items.length ? (
        <EmptyState title="Chưa có báo cáo sau chuyến đi nào" />
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          {data.items.map((r) => (
            <article className="panel guide-report" key={r.id}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.75rem", flexWrap: "wrap", marginBottom: "0.6rem" }}>
                <div>
                  <h2 style={{ margin: 0 }}>{r.title} · Lịch #{r.schedule_id}</h2>
                  <p className="small muted" style={{ margin: "0.25rem 0 0" }}>
                    {r.guide_name} · {new Date(r.created_at).toLocaleString("vi-VN")}
                  </p>
                </div>
                <span className={`status-badge ${r.status === "REVIEWED" ? "status-confirmed" : "status-pending"}`}>
                  {r.status === "REVIEWED" ? "Đã xem xét" : "Chờ xử lý"}
                </span>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "0.85rem", margin: "0.75rem 0" }}>
                <div>
                  <h3 style={{ fontSize: "0.88rem", marginBottom: "0.25rem" }}>Tình hình đoàn</h3>
                  <p className="trip-note" style={{ margin: 0 }}>{r.summary}</p>
                </div>
                <div>
                  <h3 style={{ fontSize: "0.88rem", marginBottom: "0.25rem" }}>Sự cố</h3>
                  <p className="trip-note" style={{ margin: 0 }}>{r.incidents}</p>
                </div>
                <div>
                  <h3 style={{ fontSize: "0.88rem", marginBottom: "0.25rem" }}>Đề xuất</h3>
                  <p className="trip-note" style={{ margin: 0 }}>{r.suggestions}</p>
                </div>
              </div>

              {r.status === "SUBMITTED" ? (
                <div style={{ marginTop: "0.75rem", paddingTop: "0.75rem", borderTop: "1px dashed var(--line)" }}>
                  <label className="field">
                    Ghi chú xử lý
                    <textarea
                      rows={2}
                      maxLength={2000}
                      value={notes[r.id] || ""}
                      onChange={(e) => setNotes((old) => ({ ...old, [r.id]: e.target.value }))}
                      placeholder="Nhập phản hồi hoặc hướng xử lý nội bộ..."
                    />
                  </label>
                  <button
                    type="button"
                    className="btn btn-small"
                    style={{ marginTop: "0.5rem" }}
                    disabled={busy || !notes[r.id]?.trim()}
                    onClick={() => review(r.id)}
                  >
                    Ghi nhận đã xem xét
                  </button>
                </div>
              ) : (
                <p className="notice" style={{ margin: "0.6rem 0 0" }}>
                  <strong>Phản hồi quản trị:</strong> {r.admin_note}
                </p>
              )}
            </article>
          ))}
          <AdminPager data={data} busy={busy} onPage={setPage} />
        </div>
      )}
    </div>
  );
}
