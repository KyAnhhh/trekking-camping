import { useCallback, useState } from "react";
import { Edit3, Plus, Tag } from "lucide-react";
import { promotionService } from "../../api/promotionService";
import useResource from "../../hooks/useResource";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import EmptyState from "../../components/common/EmptyState";
import { dateLabel, errorMessage, money } from "../../utils/tour";

const EMPTY_FORM = {
  code: "",
  title: "",
  description: "",
  discountType: "PERCENT",
  discountValue: 10,
  maxDiscountAmount: 200000,
  minOrderAmount: 0,
  scope: "ALL",
  usageLimit: 100,
  validFrom: "",
  validTo: "",
  isActive: true,
};

export default function AdminPromotions() {
  const load = useCallback(async () => (await promotionService.adminGetVouchers()).data.data, []);
  const { data, loading, error, reload } = useResource(load);

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormOpen(true);
    setNotice("");
    setActionError("");
  };

  const openEdit = (v) => {
    setEditingId(v.id);
    setForm({
      code: v.code || "",
      title: v.title || "",
      description: v.description || "",
      discountType: v.discountType || "PERCENT",
      discountValue: v.discountValue ?? 0,
      maxDiscountAmount: v.maxDiscountAmount ?? "",
      minOrderAmount: v.minOrderAmount ?? 0,
      scope: v.scope || "ALL",
      usageLimit: v.usageLimit ?? "",
      validFrom: v.validFrom || "",
      validTo: v.validTo || "",
      isActive: v.isActive !== false,
    });
    setFormOpen(true);
    setNotice("");
    setActionError("");
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setActionError("");
    setNotice("");
    try {
      const payload = {
        ...form,
        discountValue: Number(form.discountValue || 0),
        maxDiscountAmount: form.maxDiscountAmount === "" ? null : Number(form.maxDiscountAmount),
        minOrderAmount: Number(form.minOrderAmount || 0),
        usageLimit: form.usageLimit === "" ? null : Number(form.usageLimit),
        validFrom: form.validFrom || null,
        validTo: form.validTo || null,
      };
      if (editingId) {
        await promotionService.adminUpdateVoucher(editingId, payload);
        setNotice("Đã cập nhật mã giảm giá.");
      } else {
        await promotionService.adminCreateVoucher(payload);
        setNotice("Đã tạo mã giảm giá mới.");
      }
      setFormOpen(false);
      reload();
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleToggle = async (id) => {
    if (busy) return;
    setBusy(true);
    setActionError("");
    try {
      await promotionService.adminToggleVoucher(id);
      reload();
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="admin-page">
      <header className="admin-page-heading">
        <div>
          <p className="eyebrow">CHƯƠNG TRÌNH KHUYẾN MÃI</p>
          <h1>Mã Giảm Giá &amp; Ưu Đãi</h1>
        </div>
        <button type="button" className="btn btn-small" onClick={openCreate}>
          <Plus size={15} /> Tạo mã giảm giá
        </button>
      </header>

      {notice && <div className="notice">{notice}</div>}
      {actionError && <div className="notice notice-error" role="alert">{actionError}</div>}

      {formOpen && (
        <form onSubmit={handleSave} className="panel" style={{ marginBottom: "1.25rem" }}>
          <h2 style={{ marginTop: 0 }}>{editingId ? "Cập nhật mã giảm giá" : "Tạo mã giảm giá mới"}</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "0.75rem" }}>
            <label className="field">
              Mã Voucher *
              <input
                required
                disabled={Boolean(editingId)}
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                placeholder="VD: TREKHE20"
              />
            </label>
            <label className="field">
              Tiêu đề chương trình *
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="VD: Giảm 20% mùa leo núi"
              />
            </label>
            <label className="field">
              Phạm vi áp dụng
              <select value={form.scope} onChange={(e) => setForm({ ...form, scope: e.target.value })}>
                <option value="ALL">Tất cả (Tour &amp; Thuê đồ)</option>
                <option value="TOUR">Chỉ Đặt Tour</option>
                <option value="GEAR">Chỉ Thuê đồ</option>
              </select>
            </label>
            <label className="field">
              Loại giảm giá
              <select value={form.discountType} onChange={(e) => setForm({ ...form, discountType: e.target.value })}>
                <option value="PERCENT">Theo phần trăm (%)</option>
                <option value="FIXED">Số tiền cố định (VNĐ)</option>
              </select>
            </label>
            <label className="field">
              Giá trị giảm *
              <input
                type="number"
                min="0"
                required
                value={form.discountValue}
                onChange={(e) => setForm({ ...form, discountValue: e.target.value })}
              />
            </label>
            <label className="field">
              Giảm tối đa (VNĐ, bỏ trống nếu không giới hạn)
              <input
                type="number"
                min="0"
                value={form.maxDiscountAmount}
                onChange={(e) => setForm({ ...form, maxDiscountAmount: e.target.value })}
              />
            </label>
            <label className="field">
              Đơn tối thiểu (VNĐ)
              <input
                type="number"
                min="0"
                value={form.minOrderAmount}
                onChange={(e) => setForm({ ...form, minOrderAmount: e.target.value })}
              />
            </label>
            <label className="field">
              Giới hạn lượt dùng
              <input
                type="number"
                min="1"
                value={form.usageLimit}
                onChange={(e) => setForm({ ...form, usageLimit: e.target.value })}
              />
            </label>
            <label className="field">
              Từ ngày
              <input type="date" value={form.validFrom} onChange={(e) => setForm({ ...form, validFrom: e.target.value })} />
            </label>
            <label className="field">
              Đến ngày
              <input type="date" value={form.validTo} onChange={(e) => setForm({ ...form, validTo: e.target.value })} />
            </label>
          </div>
          <label className="field" style={{ marginTop: "0.75rem" }}>
            Mô tả ngắn
            <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </label>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.6rem", marginTop: "0.85rem" }}>
            <button type="button" className="btn btn-outline" onClick={() => setFormOpen(false)}>
              Hủy
            </button>
            <button type="submit" className="btn" disabled={busy}>
              {busy ? "Đang lưu..." : editingId ? "Lưu thay đổi" : "Tạo mã"}
            </button>
          </div>
        </form>
      )}

      <section className="panel">
        <h2 style={{ marginTop: 0 }}>Danh sách mã giảm giá ({data?.length || 0})</h2>
        {loading ? (
          <LoadingSpinner />
        ) : error ? (
          <EmptyState error description={error} onRetry={reload} />
        ) : !data?.length ? (
          <EmptyState title="Chưa có mã giảm giá nào" />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Mã &amp; Chương trình</th>
                  <th>Phạm vi</th>
                  <th>Mức giảm</th>
                  <th>Lượt dùng</th>
                  <th>Hiệu lực</th>
                  <th>Trạng thái</th>
                  <th style={{ textAlign: "right" }}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {data.map((v) => (
                  <tr key={v.id}>
                    <td>
                      <strong style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem" }}>
                        <Tag size={14} /> {v.code}
                      </strong>
                      <div className="small muted">{v.title}</div>
                    </td>
                    <td>{v.scope === "ALL" ? "Tour & Thuê đồ" : v.scope === "TOUR" ? "Chỉ Tour" : "Chỉ Thuê đồ"}</td>
                    <td style={{ whiteSpace: "nowrap" }}>
                      <strong>
                        {v.discountType === "PERCENT" ? `${Number(v.discountValue)}%` : money(v.discountValue)}
                      </strong>
                      {v.maxDiscountAmount != null && v.discountType === "PERCENT" && (
                        <div className="small muted">Tối đa {money(v.maxDiscountAmount)}</div>
                      )}
                      {Number(v.minOrderAmount || 0) > 0 && (
                        <div className="small muted">Đơn từ {money(v.minOrderAmount)}</div>
                      )}
                    </td>
                    <td>{v.usedCount || 0} / {v.usageLimit || "∞"}</td>
                    <td style={{ whiteSpace: "nowrap" }}>
                      {v.validFrom || v.validTo
                        ? `${v.validFrom ? dateLabel(v.validFrom) : "..."} – ${v.validTo ? dateLabel(v.validTo) : "..."}`
                        : "Không giới hạn"}
                    </td>
                    <td>
                      <span className={`badge ${v.isActive ? "badge-ok" : "badge-danger"}`}>
                        {v.isActive ? "Đang mở" : "Đang khóa"}
                      </span>
                    </td>
                    <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                      <div style={{ display: "inline-flex", gap: "0.4rem" }}>
                        <button type="button" className="btn btn-outline btn-small" onClick={() => openEdit(v)}>
                          <Edit3 size={14} /> Sửa
                        </button>
                        <button type="button" className="btn btn-outline btn-small" disabled={busy} onClick={() => handleToggle(v.id)}>
                          {v.isActive ? "Khóa" : "Mở"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
