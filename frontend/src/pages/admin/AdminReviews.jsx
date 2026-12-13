import { useCallback, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Star } from "lucide-react";
import { operationsService } from "../../api/operationsService";
import useResource from "../../hooks/useResource";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import EmptyState from "../../components/common/EmptyState";
import AdminPager from "../../components/common/AdminPager";
import ReviewPhotos from "../../components/tour/ReviewPhotos";
import Modal from "../../components/common/Modal";
import { errorMessage } from "../../utils/tour";

const FILTERS = [
  { key: "ALL", label: "Tất cả" },
  { key: "VISIBLE", label: "Đang hiển thị" },
  { key: "HIDDEN", label: "Đã ẩn" },
];

export default function AdminReviews() {
  const [params, setParams] = useSearchParams();
  const visibility = params.get("visibility") || "ALL";
  const page = Math.max(0, Number(params.get("page")) || 0);

  const load = useCallback(async () => (await operationsService.reviews(visibility, page)).data.data, [visibility, page]);
  const { data, loading, error, reload } = useResource(load, {
    realtimeEvents: ["REVIEW_", "BOOKING_"],
  });

  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");

  async function moderate() {
    if (busy) return;
    setBusy(true);
    setFailure("");
    try {
      await operationsService.moderate(selected.id, selected.approved, !selected.approved);
      setSelected(null);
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
          <p className="eyebrow">PHẢN HỒI SAU CHUYẾN ĐI</p>
          <h1>Quản Lý Đánh Giá</h1>
          <p className="muted" style={{ margin: "0.25rem 0 0" }}>
            Ẩn hoặc khôi phục hiển thị đánh giá; giữ nguyên nội dung và số sao khách đã gửi.
          </p>
        </div>
        {Number.isFinite(data?.totalElements) && (
          <span className="count-pill">{data.totalElements} đánh giá</span>
        )}
      </header>

      <section className="panel">
        <div className="admin-tab-group" style={{ marginBottom: "1rem" }} role="tablist" aria-label="Lọc hiển thị đánh giá">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              disabled={busy}
              className={`admin-tab-btn ${visibility === f.key ? "is-active" : ""}`}
              onClick={() => setParams({ visibility: f.key, page: "0" })}
            >
              {f.label}
            </button>
          ))}
        </div>

        {loading ? (
          <LoadingSpinner label="Đang tải danh sách đánh giá..." />
        ) : error ? (
          <EmptyState error title="Chưa tải được đánh giá" description={error} onRetry={reload} />
        ) : !data?.items.length ? (
          <EmptyState title="Không có đánh giá trong bộ lọc này" />
        ) : (
          <>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
              {data.items.map((r) => (
                <article
                  key={r.id}
                  style={{
                    border: "1px solid var(--line)",
                    borderRadius: "12px",
                    padding: "1rem",
                    background: "var(--bg-card, #fff)",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.75rem", flexWrap: "wrap" }}>
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                        <strong>{r.author}</strong>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: "0.2rem", color: "#d97706", fontWeight: 700, fontSize: "0.85rem" }}>
                          <Star size={14} fill="#d97706" /> {r.rating}/5
                        </span>
                        <span className="small muted">
                          {r.createdAt ? new Date(r.createdAt).toLocaleString("vi-VN") : ""}
                        </span>
                      </div>
                      <h3 style={{ margin: "0.3rem 0 0.45rem", fontSize: "1rem" }}>{r.tour}</h3>
                    </div>
                    <span className={`status-badge ${r.approved ? "status-confirmed" : "status-cancelled"}`}>
                      {r.approved ? "Đang hiển thị" : "Đã ẩn"}
                    </span>
                  </div>

                  <p className="break-word" style={{ margin: "0 0 0.6rem" }}>
                    {r.comment}
                  </p>
                  <ReviewPhotos reviewId={r.id} mode="admin" />

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "0.75rem",
                      flexWrap: "wrap",
                      marginTop: "0.75rem",
                      paddingTop: "0.65rem",
                      borderTop: "1px dashed var(--line)",
                    }}
                  >
                    {r.bookingId ? (
                      <Link className="text-link" to={`/admin/bookings/${r.bookingId}`}>
                        Xem đơn liên quan →
                      </Link>
                    ) : (
                      <span />
                    )}
                    <button
                      type="button"
                      className="btn btn-outline btn-small"
                      disabled={busy}
                      onClick={() => {
                        setSelected(r);
                        setFailure("");
                      }}
                    >
                      {r.approved ? "Ẩn đánh giá" : "Hiển thị lại"}
                    </button>
                  </div>
                </article>
              ))}
            </div>
            <AdminPager data={data} busy={busy} onPage={(p) => setParams({ visibility, page: String(p) })} />
          </>
        )}
      </section>

      {selected && (
        <Modal
          title={selected.approved ? "Ẩn đánh giá?" : "Hiển thị lại đánh giá?"}
          onClose={() => {
            if (!busy) setSelected(null);
          }}
        >
          <p>Thao tác ảnh hưởng danh sách và điểm trung bình công khai của tour. Nội dung và số sao được giữ nguyên.</p>
          {failure && (
            <div className="notice notice-error" role="alert">
              {failure}{" "}
              <button
                type="button"
                className="text-btn"
                disabled={busy}
                onClick={() => {
                  setSelected(null);
                  reload();
                }}
              >
                Tải lại danh sách
              </button>
            </div>
          )}
          <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.6rem", marginTop: "0.75rem" }}>
            <button type="button" className="btn btn-outline" disabled={busy} onClick={() => setSelected(null)}>
              Hủy
            </button>
            <button type="button" className="btn" disabled={busy} onClick={moderate}>
              {busy ? "Đang lưu…" : "Xác nhận"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
