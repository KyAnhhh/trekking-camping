import { useCallback, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Award,
  Banknote,
  CheckCircle2,
  ExternalLink,
  KeyRound,
  Languages,
  Pencil,
  Plus,
  Search,
  Upload,
  UserCheck,
  UserX,
  Users,
} from "lucide-react";
import { guideService } from "../../api/guideService";
import useResource from "../../hooks/useResource";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import EmptyState from "../../components/common/EmptyState";
import Modal from "../../components/common/Modal";
import GuideImportPanel from "../../components/tour/GuideImportPanel";
import GuideAccountLink from "../../components/tour/GuideAccountLink";
import { errorMessage, mediaUrl, money } from "../../utils/tour";

const EMPTY_FORM = {
  code: "",
  fullName: "",
  bio: "",
  experienceSince: "",
  specialties: "",
  languages: "",
  phone: "",
  email: "",
  dailyRate: "",
  active: true,
};

const FILTER_TABS = [
  { key: "ALL", label: "Tất cả" },
  { key: "ACTIVE", label: "Đang nhận chuyến" },
  { key: "INACTIVE", label: "Ngừng hoạt động" },
  { key: "UNLINKED", label: "Chưa liên kết tài khoản" },
];

export default function AdminGuides() {
  const [accountGuide, setAccountGuide] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editing, setEditing] = useState(null);
  const [filter, setFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [failedAvatars, setFailedAvatars] = useState({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");

  const loader = useCallback(async () => (await guideService.list()).data.data, []);
  const { data, loading, error, reload } = useResource(loader, {
    realtimeEvents: ["GUIDE_", "USER_", "ADMIN_DATA_UPDATED"],
  });

  const guides = useMemo(() => data || [], [data]);

  const stats = useMemo(() => {
    const total = guides.length;
    const active = guides.filter((g) => g.active).length;
    const linked = guides.filter((g) => g.accountLinked).length;
    const unlinked = total - linked;
    return { total, active, linked, unlinked };
  }, [guides]);

  const filteredGuides = useMemo(() => {
    const q = search.trim().toLocaleLowerCase("vi");
    return guides.filter((g) => {
      if (filter === "ACTIVE" && !g.active) return false;
      if (filter === "INACTIVE" && g.active) return false;
      if (filter === "UNLINKED" && g.accountLinked) return false;
      if (!q) return true;
      const hay = `${g.profile.fullName || ""} ${g.profile.code || ""} ${g.profile.specialties || ""}`.toLocaleLowerCase("vi");
      return hay.includes(q);
    });
  }, [guides, filter, search]);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setActionError("");
    setNotice("");
    setModalOpen(true);
  }

  function openEdit(row) {
    setEditing(row.profile.id);
    setActionError("");
    setNotice("");
    setForm({
      ...EMPTY_FORM,
      ...Object.fromEntries(
        Object.keys(EMPTY_FORM).map((k) => [k, row[k] ?? row.profile[k] ?? EMPTY_FORM[k]])
      ),
    });
    setModalOpen(true);
  }

  async function save(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setActionError("");
    setNotice("");
    const payload = {
      ...form,
      experienceSince: form.experienceSince === "" ? null : Number(form.experienceSince),
      dailyRate: form.dailyRate === "" ? null : Number(form.dailyRate),
    };
    try {
      await (editing ? guideService.update(editing, payload) : guideService.create(payload));
      setForm(EMPTY_FORM);
      setEditing(null);
      setModalOpen(false);
      setNotice("Đã lưu hồ sơ hướng dẫn viên.");
      reload();
    } catch (e) {
      setActionError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function uploadAvatar(id, event) {
    const input = event.target;
    const file = input.files?.[0];
    if (!file || busy) return;
    if (file.size > 5 * 1024 * 1024) {
      setActionError("Ảnh đại diện tối đa 5 MB.");
      input.value = "";
      return;
    }
    setBusy(true);
    setActionError("");
    setNotice("");
    try {
      await guideService.upload(id, file);
      setNotice("Đã cập nhật ảnh đại diện.");
      reload();
    } catch (e) {
      setActionError(errorMessage(e));
    } finally {
      setBusy(false);
      input.value = "";
    }
  }

  return (
    <section className="admin-guides-page">
      <header className="admin-page-heading">
        <div>
          <p className="eyebrow">ĐỘI NGŨ ĐỒNG HÀNH</p>
          <h1>Hướng dẫn viên</h1>
          <p className="muted">
            Quản lý hồ sơ năng lực, chuyên môn, ảnh đại diện và liên kết tài khoản đăng nhập cho đội ngũ HDV.
          </p>
        </div>
        <button type="button" className="btn btn-small" disabled={busy} onClick={openCreate}>
          <Plus size={16} /> Thêm hướng dẫn viên
        </button>
      </header>

      {notice && (
        <p className="notice notice-success" role="status">
          {notice}
        </p>
      )}
      {actionError && (
        <p className="notice notice-error" role="alert">
          {actionError}
        </p>
      )}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(185px, 1fr))",
          gap: "0.85rem",
          marginBottom: "1.1rem",
        }}
      >
        <div className="panel" style={{ padding: "1rem 1.1rem" }}>
          <div className="small muted" style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
            <Users size={15} /> Tổng hồ sơ HDV
          </div>
          <strong style={{ fontSize: "1.55rem", display: "block", marginTop: "0.35rem" }}>
            {stats.total}
          </strong>
        </div>
        <div className="panel" style={{ padding: "1rem 1.1rem" }}>
          <div className="small muted" style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
            <CheckCircle2 size={15} color="#059669" /> Đang nhận chuyến
          </div>
          <strong style={{ fontSize: "1.55rem", display: "block", marginTop: "0.35rem", color: "#059669" }}>
            {stats.active}
          </strong>
        </div>
        <div className="panel" style={{ padding: "1rem 1.1rem" }}>
          <div className="small muted" style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
            <UserCheck size={15} color="#0369a1" /> Đã liên kết tài khoản
          </div>
          <strong style={{ fontSize: "1.55rem", display: "block", marginTop: "0.35rem", color: "#0369a1" }}>
            {stats.linked}
          </strong>
        </div>
        <div className="panel" style={{ padding: "1rem 1.1rem" }}>
          <div className="small muted" style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
            <UserX size={15} color="#b45309" /> Chưa có tài khoản
          </div>
          <strong style={{ fontSize: "1.55rem", display: "block", marginTop: "0.35rem", color: "#b45309" }}>
            {stats.unlinked}
          </strong>
        </div>
      </div>

      <GuideImportPanel onImported={reload} disabled={busy} onBusyChange={setBusy} />

      <section className="panel" style={{ marginTop: "1.1rem", marginBottom: "1.1rem" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "0.75rem",
            flexWrap: "wrap",
          }}
        >
          <div className="admin-tab-group" role="tablist" aria-label="Lọc danh sách hướng dẫn viên">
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

          <div style={{ position: "relative", minWidth: "230px", flex: "0 1 290px" }}>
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
              placeholder="Tìm tên, mã HDV, chuyên môn..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: "2.1rem", width: "100%" }}
            />
          </div>
        </div>
      </section>

      {loading ? (
        <LoadingSpinner label="Đang tải danh sách hướng dẫn viên..." />
      ) : error ? (
        <EmptyState
          error
          title="Chưa tải được hướng dẫn viên"
          description={error}
          onRetry={reload}
        />
      ) : !filteredGuides.length ? (
        <EmptyState
          title="Chưa có hướng dẫn viên phù hợp"
          description={
            search || filter !== "ALL"
              ? "Thử xóa từ khóa hoặc chuyển sang tab Tất cả."
              : "Bấm Thêm hướng dẫn viên để tạo hồ sơ đầu tiên."
          }
        />
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))",
            gap: "1rem",
          }}
        >
          {filteredGuides.map((row) => {
            const p = row.profile;
            const initials = (p.fullName || "HDV")
              .split(" ")
              .slice(-2)
              .map((w) => w[0])
              .join("")
              .toUpperCase();

            return (
              <article
                className="panel"
                key={p.id}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  gap: "0.85rem",
                }}
              >
                <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                  <div style={{ display: "flex", gap: "0.85rem", alignItems: "center" }}>
                    {p.avatarUrl && !failedAvatars[p.id] ? (
                      <img
                        src={mediaUrl(p.avatarUrl)}
                        alt={p.fullName}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedAvatars((prev) => ({ ...prev, [p.id]: true }))
                        }
                        style={{
                          width: "64px",
                          height: "64px",
                          borderRadius: "14px",
                          objectFit: "cover",
                          border: "1px solid var(--line, #e2e8f0)",
                          flexShrink: 0,
                        }}
                      />
                    ) : (
                      <div
                        style={{
                          width: "64px",
                          height: "64px",
                          borderRadius: "14px",
                          background: "rgba(16, 185, 129, 0.12)",
                          color: "#1b382b",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontWeight: 700,
                          fontSize: "1.1rem",
                          flexShrink: 0,
                        }}
                      >
                        {initials}
                      </div>
                    )}

                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.4rem" }}>
                        <strong style={{ fontSize: "1.05rem", lineHeight: 1.3 }}>{p.fullName}</strong>
                      </div>
                      <div className="small muted" style={{ marginTop: "0.15rem" }}>
                        <code>{p.code}</code>
                        {p.experienceSince ? ` · Từ năm ${p.experienceSince}` : ""}
                      </div>
                      <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap", marginTop: "0.4rem" }}>
                        <span className={`status-badge ${row.active ? "status-confirmed" : "status-cancelled"}`}>
                          {row.active ? "Đang nhận chuyến" : "Ngừng hoạt động"}
                        </span>
                        <span className={`status-badge ${row.accountLinked ? "status-badge" : "status-pending"}`}>
                          {row.accountLinked ? "Đã có tài khoản" : "Chưa liên kết TK"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {p.specialties && (
                    <div className="small" style={{ display: "flex", gap: "0.4rem", alignItems: "flex-start" }}>
                      <Award size={14} style={{ flexShrink: 0, marginTop: "2px", color: "#059669" }} />
                      <span>{p.specialties}</span>
                    </div>
                  )}

                  {p.languages && (
                    <div className="small muted" style={{ display: "flex", gap: "0.4rem", alignItems: "center" }}>
                      <Languages size={14} style={{ flexShrink: 0 }} />
                      <span>{p.languages}</span>
                    </div>
                  )}

                  <div className="small" style={{ display: "flex", gap: "0.4rem", alignItems: "center", fontWeight: 600, color: "#047857" }}>
                    <Banknote size={14} style={{ flexShrink: 0 }} />
                    <span>
                      Thù lao:{" "}
                      {row.dailyRate != null && Number(row.dailyRate) > 0
                        ? `${money(row.dailyRate)}/ngày`
                        : "Chưa cấu hình"}
                    </span>
                  </div>
                </div>

                <div
                  style={{
                    display: "flex",
                    gap: "0.45rem",
                    flexWrap: "wrap",
                    alignItems: "center",
                    paddingTop: "0.65rem",
                    borderTop: "1px solid var(--line, #e2e8f0)",
                  }}
                >
                  <button
                    type="button"
                    className="btn btn-small btn-outline"
                    disabled={busy}
                    onClick={() => openEdit(row)}
                  >
                    <Pencil size={13} /> Sửa hồ sơ
                  </button>
                  <button
                    type="button"
                    className="btn btn-small btn-outline"
                    disabled={busy}
                    onClick={() => setAccountGuide(p)}
                  >
                    <KeyRound size={13} /> Tài khoản đăng nhập
                  </button>
                  <label
                    className="btn btn-small btn-outline"
                    style={{ cursor: busy ? "not-allowed" : "pointer", margin: 0 }}
                    title="Tải ảnh đại diện (JPEG/PNG, tối đa 5 MB)"
                  >
                    <Upload size={13} /> Đổi ảnh
                    <input
                      aria-label={`Ảnh đại diện ${p.fullName}`}
                      disabled={busy}
                      type="file"
                      accept="image/jpeg,image/png"
                      style={{ display: "none" }}
                      onChange={(e) => uploadAvatar(p.id, e)}
                    />
                  </label>
                  <Link
                    className="btn btn-small btn-outline"
                    to={`/guides/${p.id}`}
                    style={{ marginLeft: "auto" }}
                  >
                    Xem hồ sơ <ExternalLink size={13} />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {accountGuide && (
        <GuideAccountLink guide={accountGuide} onClose={() => setAccountGuide(null)} />
      )}

      {modalOpen && (
        <Modal
          title={editing ? "Cập nhật hồ sơ hướng dẫn viên" : "Thêm hướng dẫn viên mới"}
          onClose={() => !busy && setModalOpen(false)}
        >
          <form className="form-stack" onSubmit={save}>
            <fieldset className="form-stack" disabled={busy}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "0.75rem" }}>
                <label className="field">
                  Mã hướng dẫn viên *
                  <input
                    required
                    disabled={!!editing}
                    pattern="[A-Z0-9_-]{2,40}"
                    maxLength={40}
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                    placeholder="HDV_001"
                  />
                </label>
                <label className="field">
                  Họ tên *
                  <input
                    type="text"
                    required
                    maxLength={150}
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    placeholder="Nguyễn Văn An"
                  />
                </label>
                <label className="field">
                  Điện thoại liên hệ (nội bộ)
                  <input
                    type="tel"
                    maxLength={30}
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  />
                </label>
                <label className="field">
                  Email (nội bộ)
                  <input
                    type="email"
                    maxLength={254}
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                  />
                </label>
                <label className="field">
                  Ngôn ngữ
                  <input
                    type="text"
                    maxLength={200}
                    value={form.languages}
                    onChange={(e) => setForm({ ...form, languages: e.target.value })}
                    placeholder="Tiếng Việt, Tiếng Anh"
                  />
                </label>
                <label className="field">
                  Năm bắt đầu dẫn tour
                  <input
                    type="number"
                    min="1960"
                    max={new Date().getFullYear()}
                    value={form.experienceSince}
                    onChange={(e) => setForm({ ...form, experienceSince: e.target.value })}
                  />
                </label>
                <label className="field">
                  Thù lao dẫn đoàn (VNĐ/ngày)
                  <input
                    type="number"
                    min="0"
                    step="50000"
                    max="100000000"
                    value={form.dailyRate}
                    onChange={(e) => setForm({ ...form, dailyRate: e.target.value })}
                    placeholder="850000"
                  />
                </label>
              </div>

              <label className="field">
                Chuyên môn
                <input
                  type="text"
                  maxLength={500}
                  value={form.specialties}
                  onChange={(e) => setForm({ ...form, specialties: e.target.value })}
                  placeholder="Leo núi độ cao lớn, Sơ cứu thực địa, Định vị GPS..."
                />
              </label>

              <label className="field">
                Giới thiệu
                <textarea
                  rows={4}
                  maxLength={4000}
                  value={form.bio}
                  onChange={(e) => setForm({ ...form, bio: e.target.value })}
                />
              </label>

              <label className="checkbox-field">
                <input
                  type="checkbox"
                  checked={form.active}
                  onChange={(e) => setForm({ ...form, active: e.target.checked })}
                />
                Đang nhận phân công dẫn đoàn
              </label>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.6rem" }}>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => {
                    setModalOpen(false);
                    setEditing(null);
                    setForm(EMPTY_FORM);
                  }}
                >
                  Hủy
                </button>
                <button type="submit" className="btn">
                  {busy ? "Đang lưu..." : "Lưu hồ sơ"}
                </button>
              </div>
            </fieldset>
          </form>
        </Modal>
      )}
    </section>
  );
}
