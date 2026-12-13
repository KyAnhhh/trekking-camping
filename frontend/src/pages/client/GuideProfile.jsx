import { useCallback } from "react";
import { Link, useParams } from "react-router-dom";
import { Users } from "lucide-react";
import { guideService } from "../../api/guideService";
import { useLanguage } from "../../context/LanguageContext";
import useResource from "../../hooks/useResource";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import EmptyState from "../../components/common/EmptyState";
import { mediaUrl } from "../../utils/tour";
export default function GuideProfile() {
  const { id } = useParams();
  const { language } = useLanguage();
  const isEn = language === "en";
  const loader = useCallback(
    async () => (await guideService.profile(id)).data.data,
    [id],
  );
  const { data, loading, error, reload } = useResource(loader);
  return (
    <div className="container page-space">
      <Link className="back-link" to="/tours">
        {isEn ? "← Explore expeditions" : "← Khám phá các chuyến đi"}
      </Link>
      {loading ? (
        <LoadingSpinner />
      ) : error || !data ? (
        <EmptyState
          error
          title={isEn ? "Unable to load profile" : "Chưa tải được hồ sơ"}
          description={error}
          onRetry={reload}
        />
      ) : (
        <article className="guide-profile panel">
          <div className="guide-portrait">
            {data.avatarUrl ? (
              <img src={mediaUrl(data.avatarUrl)} alt={data.fullName} />
            ) : (
              <Users size={72} />
            )}
          </div>
          <div>
            <p className="eyebrow">{isEn ? "TRAIL COMPANION" : "NGƯỜI ĐỒNG HÀNH TRÊN CUNG ĐƯỜNG"}</p>
            <h1>{data.fullName}</h1>
            {data.experienceSince && (
              <p className="status-badge">
                {isEn ? `Guiding since ${data.experienceSince}` : `Đồng hành từ ${data.experienceSince}`}
              </p>
            )}
            <h2>{isEn ? "Introduction" : "Giới thiệu"}</h2>
            <p className="preserve-lines">
              {data.bio || (isEn ? "Biography is being updated." : "Thông tin giới thiệu đang được cập nhật.")}
            </p>
            <h2>{isEn ? "Specialties" : "Chuyên môn"}</h2>
            <p>{data.specialties || (isEn ? "Updating" : "Đang cập nhật")}</p>
            <h2>{isEn ? "Languages" : "Ngôn ngữ"}</h2>
            <p>{data.languages || (isEn ? "Updating" : "Đang cập nhật")}</p>
            <p className="small muted">
              {isEn
                ? "Guides are assigned per departure schedule. Check tour schedules to see the assigned team."
                : "Người dẫn đoàn được phân công riêng cho từng ngày khởi hành. Xem lịch của tour để biết đội ngũ đồng hành."}
            </p>
          </div>
        </article>
      )}
    </div>
  );
}
