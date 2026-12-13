import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Backpack, Sparkles, ArrowRight } from "lucide-react";
import { gearService } from "../../api/gearService";
import { mediaUrl, money } from "../../utils/tour";

export default function AiGearUpsellBar({ missingItems = [], bookingId = null, isEn = false }) {
  const navigate = useNavigate();
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!missingItems || missingItems.length === 0) {
      setSuggestions([]);
      return;
    }
    let active = true;
    setLoading(true);
    gearService
      .getAiSuggestions({ missingItems })
      .then((res) => {
        if (active) setSuggestions(res.data?.data || []);
      })
      .catch(() => {
        if (active) setSuggestions([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [missingItems]);

  if (loading || !suggestions.length) return null;

  const idsParam = suggestions.map((s) => s.gearItem.id).join(",");
  const targetUrl = `/gear-rental?preselect=${idsParam}${bookingId ? `&bookingId=${bookingId}` : ""}`;

  return (
    <div
      style={{
        marginTop: "0.9rem",
        padding: "0.9rem 1rem",
        borderRadius: "12px",
        border: "1px solid rgba(5, 150, 105, 0.35)",
        background: "rgba(16, 185, 129, 0.08)",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "0.5rem",
          flexWrap: "wrap",
          marginBottom: "0.6rem",
        }}
      >
        <strong style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", color: "#047857", fontSize: "0.92rem" }}>
          <Sparkles size={15} />
          {isEn
            ? `Rent ${suggestions.length} missing item(s) directly from our gear warehouse`
            : `Gợi ý thuê nhanh ${suggestions.length} trang bị còn thiếu`}
        </strong>
        <button
          type="button"
          className="btn btn-small"
          style={{ background: "#059669", borderColor: "#059669" }}
          onClick={() => navigate(targetUrl)}
        >
          <Backpack size={14} />
          {isEn ? "Rent all missing" : `Thuê ngay ${suggestions.length} món`}
          <ArrowRight size={14} />
        </button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))", gap: "0.5rem" }}>
        {suggestions.map(({ gearItem }) => (
          <div
            key={gearItem.id}
            style={{
              padding: "0.55rem 0.7rem",
              borderRadius: "8px",
              background: "var(--surface, #fff)",
              border: "1px solid var(--border, #e2e8f0)",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              gap: "0.25rem",
              fontSize: "0.82rem",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "0.55rem" }}>
              {gearItem.imageUrl && (
                <img
                  src={mediaUrl(gearItem.imageUrl)}
                  alt={gearItem.name}
                  style={{
                    width: "40px",
                    height: "40px",
                    borderRadius: "7px",
                    objectFit: "cover",
                    flexShrink: 0,
                    border: "1px solid var(--border, #e2e8f0)",
                  }}
                />
              )}
              <strong style={{ lineHeight: 1.3 }}>{gearItem.name}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", color: "#059669" }}>
              <span>{money(gearItem.rentalPricePerDay)}/ngày</span>
              <span className="small muted">Còn {gearItem.availableStock}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
