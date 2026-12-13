import { useCallback, useEffect, useState } from "react";
import { Camera, X } from "lucide-react";
import api from "../../api/axiosClient";
import { reviewService } from "../../api/reviewService";
import useResource from "../../hooks/useResource";
import { errorMessage } from "../../utils/tour";
import LoadingSpinner from "../common/LoadingSpinner";
import EmptyState from "../common/EmptyState";
import ReviewPhotos from "./ReviewPhotos";

export default function BookingReview({ bookingId }) {
  const load = useCallback(
    async () => (await reviewService.eligibility(bookingId)).data.data,
    [bookingId],
  );
  const { data, loading, error, reload } = useResource(load);
  const [rating, setRating] = useState(5),
    [comment, setComment] = useState(""),
    [pendingFiles, setPendingFiles] = useState([]),
    [busy, setBusy] = useState(false),
    [failure, setFailure] = useState("");

  useEffect(() => {
    return () => {
      pendingFiles.forEach((item) => URL.revokeObjectURL(item.preview));
    };
  }, [pendingFiles]);

  const handleSelectPhotos = (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (!files.length) return;
    setFailure("");
    const next = [...pendingFiles];
    for (const file of files) {
      if (next.length >= 5) {
        setFailure("Tối đa 5 ảnh minh chứng cho mỗi đánh giá.");
        break;
      }
      if (file.size > 5 * 1024 * 1024 || !["image/jpeg", "image/png"].includes(file.type)) {
        setFailure("Chỉ chấp nhận ảnh JPEG/PNG dung lượng tối đa 5 MB/ảnh.");
        continue;
      }
      next.push({ file, preview: URL.createObjectURL(file) });
    }
    setPendingFiles(next);
  };

  const removePendingPhoto = (idx) => {
    setPendingFiles((prev) => {
      const target = prev[idx];
      if (target) URL.revokeObjectURL(target.preview);
      return prev.filter((_, i) => i !== idx);
    });
  };

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setFailure("");
    try {
      const res = await reviewService.create(bookingId, {
        rating: Number(rating),
        comment,
      });
      const createdId = res.data?.data?.id;
      if (createdId && pendingFiles.length > 0) {
        for (const item of pendingFiles) {
          const form = new FormData();
          form.append("file", item.file);
          await api.post(`/api/me/reviews/${createdId}/photos`, form, {
            headers: { "Content-Type": "multipart/form-data" },
          });
        }
        pendingFiles.forEach((item) => URL.revokeObjectURL(item.preview));
        setPendingFiles([]);
      }
      reload();
    } catch (err) {
      setFailure(errorMessage(err));
      reload();
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel review-section">
      <h2>Đánh giá chuyến đi</h2>
      {loading ? (
        <LoadingSpinner />
      ) : error ? (
        <EmptyState
          error
          title="Chưa tải được đánh giá"
          description={error}
          onRetry={reload}
        />
      ) : (
        <>
          {data?.review ? (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              <div role="status">
                <strong>Đã gửi · {data.review.rating}/5 sao</strong>
                <p style={{ whiteSpace: "pre-wrap", marginBottom: 0 }}>{data.review.comment}</p>
              </div>
              {data.review.id && <ReviewPhotos reviewId={data.review.id} mode="owner" />}
            </div>
          ) : (
            <p className="muted">{data?.message}</p>
          )}
          {data?.canReview && (
            <form className="form-stack" onSubmit={submit}>
              <fieldset disabled={busy} className="form-stack">
                <label className="field">
                  Mức độ hài lòng
                  <select
                    value={rating}
                    onChange={(e) => setRating(e.target.value)}
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>
                        {n} sao
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  Trải nghiệm của bạn
                  <textarea
                    required
                    maxLength={2000}
                    rows="4"
                    placeholder="Chia sẻ cảm nhận về cung đường, HDV, lều trại và đồ ăn..."
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                  />
                </label>
                <div className="field">
                  <span>Ảnh minh chứng chuyến đi (tùy chọn, tối đa 5 ảnh JPEG/PNG ≤ 5 MB)</span>
                  <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center", marginTop: "0.35rem" }}>
                    {pendingFiles.map((item, idx) => (
                      <div key={idx} style={{ position: "relative", display: "inline-flex" }}>
                        <img
                          src={item.preview}
                          alt={`Ảnh chuyến đi ${idx + 1}`}
                          style={{ width: "68px", height: "68px", objectFit: "cover", borderRadius: "8px", border: "1px solid var(--line)" }}
                        />
                        <button
                          type="button"
                          aria-label={`Xóa ảnh ${idx + 1}`}
                          onClick={() => removePendingPhoto(idx)}
                          style={{
                            position: "absolute",
                            top: "-6px",
                            right: "-6px",
                            width: "20px",
                            height: "20px",
                            borderRadius: "50%",
                            border: "none",
                            background: "var(--danger, #dc2626)",
                            color: "#fff",
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            padding: 0,
                          }}
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ))}
                    {pendingFiles.length < 5 && (
                      <label className="btn btn-outline btn-small" style={{ cursor: "pointer", margin: 0 }}>
                        <Camera size={15} /> Chọn ảnh thực tế ({pendingFiles.length}/5)
                        <input
                          type="file"
                          multiple
                          accept="image/jpeg,image/png"
                          onChange={handleSelectPhotos}
                          style={{ display: "none" }}
                        />
                      </label>
                    )}
                  </div>
                  <small className="muted">Ảnh thực tế giúp tăng độ tin cậy và chỉ hiển thị công khai sau khi admin duyệt.</small>
                </div>
                <p className="small muted">
                  Họ tên, nhận xét và ảnh đã duyệt sẽ hiển thị công khai trên trang tour. Mỗi đơn gửi một đánh giá.
                </p>
                {failure && (
                  <p className="notice notice-error" role="alert">
                    {failure}
                  </p>
                )}
                <button className="btn">
                  {busy ? "Đang gửi đánh giá & ảnh..." : "Gửi đánh giá"}
                </button>
              </fieldset>
            </form>
          )}
        </>
      )}
    </section>
  );
}
