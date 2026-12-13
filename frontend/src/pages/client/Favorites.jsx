import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Heart } from "lucide-react";
import { useFavorites } from "../../context/FavoritesContext";
import { useLanguage } from "../../context/LanguageContext";
import { favoriteService } from "../../api/favoriteService";
import TourCard from "../../components/tour/TourCard";
import CardGridSkeleton from "../../components/common/CardGridSkeleton";
import EmptyState from "../../components/common/EmptyState";
import { errorMessage } from "../../utils/tour";

export default function Favorites() {
  const { revision } = useFavorites();
  const { language } = useLanguage();
  const isEn = language === "en";

  const [page, setPage] = useState(0);
  const [retry, setRetry] = useState(0);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    setResult(null);
    setError("");
    favoriteService
      .list(page, controller.signal)
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        if (!data.data.items.length && page > 0) setPage(page - 1);
        else setResult(data.data);
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(errorMessage(e));
      });
    return () => controller.abort();
  }, [page, revision, retry]);

  return (
    <div className="container page-space favorites-page">
      <header className="page-heading" style={{ maxWidth: "none" }}>
        <p className="eyebrow">{isEn ? "FOR YOUR NEXT EXPEDITION" : "DÀNH CHO CHUYẾN ĐI TIẾP THEO"}</p>
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
          <h1 style={{ margin: 0 }}>{isEn ? "Saved Expeditions" : "Tour yêu thích"}</h1>
          {result && Number.isFinite(result.totalElements) && (
            <span className="count-pill">
              {result.totalElements} {isEn ? "saved" : "tour đã lưu"}
            </span>
          )}
        </div>
      </header>

      {error ? (
        <EmptyState
          error
          title={isEn ? "Unable to load saved expeditions" : "Chưa tải được danh sách tour yêu thích"}
          description={error}
          onRetry={() => setRetry((n) => n + 1)}
        />
      ) : !result ? (
        <CardGridSkeleton count={6} className="favorites-grid" />
      ) : !result.items.length ? (
        <EmptyState
          title={isEn ? "No saved expeditions yet" : "Bạn chưa lưu tour nào"}
          description={
            isEn
              ? "Tap the heart icon on any trail you want to revisit later."
              : "Nhấn biểu tượng trái tim trên các tour bạn quan tâm để lưu lại cho chuyến đi sắp tới."
          }
        >
          <Link className="btn" to="/tours">
            <Heart size={16} /> {isEn ? "Explore expeditions" : "Khám phá tour ngay"}
          </Link>
        </EmptyState>
      ) : (
        <>
          <div className="favorites-grid">
            {result.items.map((tour) => (
              <TourCard key={tour.id} tour={tour} />
            ))}
          </div>
          <nav className="favorites-pagination" aria-label={isEn ? "Favorites pagination" : "Phân trang yêu thích"} style={{ marginTop: "1.5rem" }}>
            <button
              type="button"
              className="btn btn-outline btn-small"
              disabled={page === 0}
              onClick={() => setPage(page - 1)}
            >
              {isEn ? "← Previous" : "← Trước"}
            </button>
            <span className="small muted">{isEn ? `Page ${page + 1}` : `Trang ${page + 1}`}</span>
            <button
              type="button"
              className="btn btn-outline btn-small"
              disabled={(page + 1) * 12 >= result.totalElements}
              onClick={() => setPage(page + 1)}
            >
              {isEn ? "Next →" : "Sau →"}
            </button>
          </nav>
        </>
      )}
    </div>
  );
}
