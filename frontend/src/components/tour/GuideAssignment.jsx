import { useEffect, useMemo, useState } from "react";
import { CalendarDays, ShieldCheck, Users } from "lucide-react";
import { guideService } from "../../api/guideService";
import Modal from "../common/Modal";
import LoadingSpinner from "../common/LoadingSpinner";
import { dateLabel, errorMessage } from "../../utils/tour";

export default function GuideAssignment({ schedule, onClose, onSaved }) {
  const [reason, setReason] = useState("");
  const [rows, setRows] = useState([]);
  const [lead, setLead] = useState("");
  const [helpers, setHelpers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [legacy, setLegacy] = useState(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoaded(false);
    setError("");
    Promise.all([guideService.list(), guideService.team(schedule.id)])
      .then(([list, team]) => {
        if (cancelled) return;
        setRows(list.data.data || []);
        const members = team.data.data?.guides || [];
        setLead(members.find((m) => m.role === "LEAD")?.guide.code || "");
        setHelpers(members.filter((m) => m.role === "ASSISTANT").map((m) => m.guide.code));
        setLegacy(team.data.data?.legacyGuideName || null);
        setLoaded(true);
      })
      .catch((e) => {
        if (!cancelled) setError(errorMessage(e));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [schedule.id, retry]);

  const activeGuides = useMemo(() => rows.filter((g) => g.active), [rows]);
  const availableHelpers = useMemo(
    () => activeGuides.filter((g) => g.profile.code !== lead),
    [activeGuides, lead]
  );

  async function save(event) {
    event.preventDefault();
    if (busy || !loaded) return;
    setBusy(true);
    setError("");
    try {
      const payload = lead
        ? [
            { guideCode: lead, role: "LEAD" },
            ...helpers
              .filter((code) => code !== lead)
              .map((guideCode) => ({ guideCode, role: "ASSISTANT" })),
          ]
        : [];
      await guideService.assign(schedule.id, payload, reason);
      onSaved();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      title="Phân công hướng dẫn viên"
      onClose={() => {
        if (!busy) onClose();
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
        <div
          style={{
            padding: "0.65rem 0.85rem",
            borderRadius: "10px",
            background: "rgba(16, 185, 129, 0.06)",
            border: "1px solid var(--line, #e2e8f0)",
          }}
        >
          {schedule.title && <strong style={{ display: "block", marginBottom: "0.2rem" }}>{schedule.title}</strong>}
          <span className="small muted" style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
            <CalendarDays size={14} />
            {dateLabel(schedule.departureDate)} — {dateLabel(schedule.returnDate)}
          </span>
        </div>

        {error && (
          <p role="alert" className="notice notice-error" style={{ margin: 0 }}>
            {error}
          </p>
        )}

        {loading ? (
          <LoadingSpinner label="Đang tải danh sách hướng dẫn viên..." />
        ) : !loaded ? (
          <div>
            <button type="button" className="btn" onClick={() => setRetry((n) => n + 1)}>
              Thử lại
            </button>
          </div>
        ) : (
          <form className="form-stack" onSubmit={save}>
            {legacy && (
              <p className="notice" style={{ margin: 0 }}>
                Thông tin cũ: {legacy}. Lưu phân công sẽ thay thế thông tin nhập tay bằng hồ sơ đã chọn.
              </p>
            )}

            <fieldset className="form-stack" disabled={busy}>
              <label className="field">
                Lý do phân công/thay đổi *
                <textarea
                  required
                  rows={2}
                  maxLength={900}
                  placeholder="VD: Phân công trưởng đoàn dẫn cung Tà Năng cuối tuần..."
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
              </label>

              <p className="notice" style={{ margin: 0, fontSize: "0.84rem" }}>
                Phân công mới cần hướng dẫn viên xác nhận nhận lịch trước khi xem danh sách khách. Hồ sơ chưa liên kết tài khoản cần liên kết trong Quản lý hướng dẫn viên.
              </p>

              <label className="field">
                Trưởng đoàn (Lead Guide)
                <select
                  value={lead}
                  onChange={(e) => {
                    const nextLead = e.target.value;
                    setLead(nextLead);
                    setHelpers((current) => current.filter((code) => code !== nextLead));
                  }}
                >
                  <option value="">Chưa phân công / gỡ phân công</option>
                  {activeGuides.map((g) => (
                    <option key={g.profile.id} value={g.profile.code}>
                      {g.profile.fullName} · {g.profile.code}
                      {!g.accountLinked ? " · Chưa có tài khoản hoạt động" : ""}
                    </option>
                  ))}
                </select>
              </label>

              <p className="small muted" style={{ margin: 0, display: "flex", alignItems: "center", gap: "0.35rem" }}>
                <ShieldCheck size={14} />
                Hệ thống tự kiểm tra trùng lịch khi lưu.
              </p>

              {lead && availableHelpers.length > 0 && (
                <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem" }}>
                  <strong style={{ fontSize: "0.9rem", display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
                    <Users size={15} /> Người hỗ trợ (Assistant)
                  </strong>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                      gap: "0.4rem",
                      maxHeight: "160px",
                      overflowY: "auto",
                      padding: "0.5rem",
                      borderRadius: "8px",
                      border: "1px solid var(--line, #e2e8f0)",
                    }}
                  >
                    {availableHelpers.map((g) => (
                      <label className="checkbox-field" key={g.profile.id} style={{ margin: 0 }}>
                        <input
                          type="checkbox"
                          checked={helpers.includes(g.profile.code)}
                          onChange={(e) =>
                            setHelpers((current) =>
                              e.target.checked
                                ? [...current, g.profile.code]
                                : current.filter((code) => code !== g.profile.code)
                            )
                          }
                        />
                        <span>{g.profile.fullName}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.6rem", marginTop: "0.35rem" }}>
                <button type="button" className="btn btn-outline" onClick={onClose}>
                  Hủy
                </button>
                <button type="submit" className="btn">
                  {busy ? "Đang lưu..." : "Lưu phân công"}
                </button>
              </div>
            </fieldset>
          </form>
        )}
      </div>
    </Modal>
  );
}
