import { useState } from "react";
import { Link } from "react-router-dom";
import { Backpack, ShieldCheck } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import { mediaUrl, money } from "../../utils/tour";

const CATEGORY_LABELS = {
  vi: {
    FOOTWEAR: "Giày & Gậy leo núi",
    CAMPING: "Lều trại & Ngủ đêm",
    BACKPACK: "Balo trợ lực",
    SAFETY: "Đèn & Sinh tồn",
    CLOTHING: "Trang phục giữ nhiệt",
    NUTRITION: "Nước & Dinh dưỡng",
  },
  en: {
    FOOTWEAR: "Boots & Poles",
    CAMPING: "Tents & Sleeping",
    BACKPACK: "Trekking Packs",
    SAFETY: "Lights & Survival",
    CLOTHING: "Thermal Apparel",
    NUTRITION: "Hydration & Fuel",
  },
};

const CONDITION_LABELS = {
  vi: {
    NEW: "Mới 100%",
    GOOD: "Còn mới / Tốt",
    FAIR: "Đã qua sử dụng",
    MAINTENANCE: "Đang bảo dưỡng",
  },
  en: {
    NEW: "Brand New",
    GOOD: "Like New / Good",
    FAIR: "Pre-owned",
    MAINTENANCE: "Maintenance",
  },
};

export default function GearCard({ gear }) {
  const { language } = useLanguage();
  const isEn = language === "en";
  const [imgError, setImgError] = useState(false);
  const available = Number(gear.availableStock ?? gear.totalStock ?? 0);
  const outOfStock = available <= 0;
  const catMap = isEn ? CATEGORY_LABELS.en : CATEGORY_LABELS.vi;
  const condMap = isEn ? CONDITION_LABELS.en : CONDITION_LABELS.vi;
  const condLabel = condMap[gear.conditionStatus || "NEW"] || condMap.NEW;

  return (
    <article className={`gear-card ${outOfStock ? "is-out" : ""}`}>
      <Link to={`/gear-rental/${gear.id}`} className="gear-card-media" aria-label={gear.name}>
        {!imgError && gear.imageUrl ? (
          <img
            key={gear.imageUrl}
            src={mediaUrl(gear.imageUrl)}
            alt={gear.name}
            loading="lazy"
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="gear-card-fallback" aria-hidden="true">
            <Backpack size={36} strokeWidth={1.5} />
            <span>{gear.code}</span>
          </div>
        )}
        <span className="gear-cat-badge">
          {catMap[gear.category] || gear.category}
        </span>
      </Link>

      <div className="gear-card-body">
        <div className="gear-card-head">
          <h3>
            <Link to={`/gear-rental/${gear.id}`} style={{ color: "inherit", textDecoration: "none" }}>
              {gear.name}
            </Link>
          </h3>
          <span
            className={`gear-stock-pill ${
              outOfStock ? "stock-empty" : available <= 5 ? "stock-low" : "stock-ok"
            }`}
          >
            {outOfStock
              ? isEn ? "Out of stock" : "Hết hàng ngày này"
              : isEn ? `${available} left` : `Còn ${available} chiếc`}
          </span>
        </div>

        {gear.specifications && (
          <p className="gear-specs">{gear.specifications}</p>
        )}
        <p className="small muted" style={{ margin: 0 }}>
          {isEn ? "Condition:" : "Tình trạng:"} <strong>{condLabel}</strong>
          {gear.hasMultipleVariants && gear.variantLabels?.length > 1
            ? ` · ${gear.variantLabels.length} ${isEn ? "options" : "phân loại"}`
            : ""}
          {gear.expiryDate ? ` · ${isEn ? "Exp:" : "HSD:"} ${gear.expiryDate}` : ""}
        </p>
        {gear.description && (
          <p className="gear-desc">{gear.description}</p>
        )}

        <div className="gear-pricing-box">
          <div>
            <span className="gear-price-label">{isEn ? "Rental rate" : "Giá thuê"}</span>
            <strong className="gear-price-value">
              {gear.minPrice != null && gear.maxPrice != null && Number(gear.maxPrice) > Number(gear.minPrice)
                ? `${money(gear.minPrice)} - ${money(gear.maxPrice)}`
                : money(gear.rentalPricePerDay)}
              <small>{isEn ? " / day" : " / ngày"}</small>
            </strong>
          </div>
          <div className="gear-deposit-info">
            <ShieldCheck size={14} />
            <span>{isEn ? "Deposit:" : "Cọc:"} {money(gear.depositFee)}</span>
          </div>
        </div>

        <div className="gear-card-actions">
          <Link
            className="btn btn-small gear-add-btn"
            to={`/gear-rental/${gear.id}`}
          >
            {isEn ? "Details" : "Chi tiết"}
          </Link>
        </div>
      </div>
    </article>
  );
}
