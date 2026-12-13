import { useCallback, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Building2, Edit3, Eye, EyeOff, History, PackageCheck, Plus, ShieldCheck, Trash2, Upload, Download } from "lucide-react";
import { gearService } from "../../api/gearService";
import useResource from "../../hooks/useResource";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import EmptyState from "../../components/common/EmptyState";
import Modal from "../../components/common/Modal";
import { dateLabel, errorMessage, mediaUrl, money } from "../../utils/tour";

const CONDITION_LABELS = {
  NEW: "Mới 100%",
  GOOD: "Tốt / Còn mới",
  FAIR: "Đã qua sử dụng",
  MAINTENANCE: "Cần bảo dưỡng",
};

const createEmptyVariant = (codePrefix = "", index = 0) => ({
  id: null,
  label: index === 0 ? "Tiêu chuẩn" : "",
  sku: codePrefix ? `${codePrefix.toUpperCase()}-${index === 0 ? "STD" : index + 1}` : "",
  rentalPricePerDay: 50000,
  depositFee: 200000,
  totalStock: 20,
  conditionStatus: "NEW",
  isActive: true,
  sortOrder: index,
});

const EMPTY_FORM = {
  code: "",
  name: "",
  category: "CAMPING",
  aiTag: "",
  imageUrl: "",
  specifications: "",
  description: "",
  rentalPricePerDay: 50000,
  depositFee: 200000,
  totalStock: 20,
  conditionStatus: "NEW",
  expiryDate: "",
  turnaroundDays: 1,
  isActive: true,
  variants: [createEmptyVariant("", 0)],
};

function parseCsvLine(line) {
  const result = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      result.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  result.push(cur.trim());
  return result;
}

function parseGearImportText(text, filename) {
  const trimmed = text.trim();
  if (!trimmed) throw new Error("Tệp rỗng.");
  if (filename.toLowerCase().endsWith(".json") || trimmed.startsWith("[")) {
    const parsed = JSON.parse(trimmed);
    if (!Array.isArray(parsed)) throw new Error("JSON phải là một mảng các vật dụng.");
    return parsed;
  }
  const lines = trimmed.split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) throw new Error("File CSV cần có dòng tiêu đề và ít nhất 1 dòng dữ liệu.");
  const headers = parseCsvLine(lines[0]).map((h) => h.trim());
  return lines.slice(1).map((line) => {
    const cols = parseCsvLine(line);
    const row = {};
    headers.forEach((h, idx) => {
      row[h] = cols[idx] ?? "";
    });
    return {
      code: row.code || "",
      name: row.name || "",
      category: row.category || "CAMPING",
      aiTag: row.aiTag || null,
      rentalPricePerDay: row.rentalPricePerDay ? Number(row.rentalPricePerDay) : 0,
      depositFee: row.depositFee ? Number(row.depositFee) : 0,
      totalStock: row.totalStock ? Number(row.totalStock) : 0,
      conditionStatus: row.conditionStatus || "NEW",
      expiryDate: row.expiryDate || null,
      specifications: row.specifications || "",
      description: row.description || "",
      imageUrl: row.imageUrl || "",
      isActive: row.isActive === "" ? true : row.isActive !== "false",
    };
  });
}

export default function AdminGears() {
  const loadGears = useCallback(async () => (await gearService.adminGetGears()).data.data, []);
  const gearsRes = useResource(loadGears, { realtimeEvents: ["GEAR_"] });
  const loadBundles = useCallback(async () => (await gearService.adminGetBundles()).data.data, []);
  const bundlesRes = useResource(loadBundles, { realtimeEvents: ["GEAR_"] });

  const [activeTab, setActiveTab] = useState("gears");
  const [bundleFormOpen, setBundleFormOpen] = useState(false);
  const [editingBundleId, setEditingBundleId] = useState(null);
  const [bundleForm, setBundleForm] = useState({
    code: "",
    name: "",
    description: "",
    discountPercent: 10,
    isActive: true,
    items: [{ gearItemId: "", quantity: 1 }],
  });

  const [editingId, setEditingId] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [importing, setImporting] = useState(false);
  const importInputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");
  const [logTarget, setLogTarget] = useState(null);
  const [logs, setLogs] = useState([]);
  const [logsLoading, setLogsLoading] = useState(false);
  const [adjustForm, setAdjustForm] = useState({ variantId: "", delta: 1, changeType: "RESTOCK", reason: "", supplierId: "", unitCost: "" });
  const [suppliersOpen, setSuppliersOpen] = useState(false);
  const [suppliers, setSuppliers] = useState([]);
  const [supplierForm, setSupplierForm] = useState({ name: "", phone: "", email: "", address: "", warrantyPolicy: "" });

  const loadSuppliers = useCallback(async () => {
    try {
      const res = await gearService.adminGetSuppliers();
      setSuppliers(res.data?.data || []);
    } catch {
      setSuppliers([]);
    }
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, variants: [createEmptyVariant("", 0)] });
    setFormOpen(true);
    setNotice("");
    setActionError("");
  };

  const openEdit = (g) => {
    setEditingId(g.id);
    const existingVariants = (g.variants || []).map((v, idx) => ({
      id: v.id || null,
      label: v.label || "",
      sku: v.sku || "",
      rentalPricePerDay: v.rentalPricePerDay ?? 0,
      depositFee: v.depositFee ?? 0,
      totalStock: v.totalStock ?? 0,
      conditionStatus: v.conditionStatus || "NEW",
      isActive: v.isActive !== false,
      sortOrder: v.sortOrder ?? idx,
    }));
    setForm({
      code: g.code || "",
      name: g.name || "",
      category: g.category || "CAMPING",
      aiTag: g.aiTag || "",
      imageUrl: g.imageUrl || "",
      specifications: g.specifications || "",
      description: g.description || "",
      rentalPricePerDay: g.rentalPricePerDay ?? 0,
      depositFee: g.depositFee ?? 0,
      totalStock: g.totalStock ?? 0,
      conditionStatus: g.conditionStatus || "NEW",
      expiryDate: g.expiryDate || "",
      turnaroundDays: g.turnaroundDays ?? 1,
      isActive: g.isActive !== false,
      variants: existingVariants.length ? existingVariants : [createEmptyVariant(g.code || "", 0)],
    });
    setFormOpen(true);
    setNotice("");
    setActionError("");
  };

  const updateVariantField = (idx, field, value) => {
    setForm((prev) => ({
      ...prev,
      variants: prev.variants.map((v, i) => (i === idx ? { ...v, [field]: value } : v)),
    }));
  };

  const addVariantRow = () => {
    setForm((prev) => ({
      ...prev,
      variants: [
        ...prev.variants,
        createEmptyVariant(prev.code || "GEAR", prev.variants.length),
      ],
    }));
  };

  const removeVariantRow = (idx) => {
    setForm((prev) => {
      if (prev.variants.length <= 1) return prev;
      return {
        ...prev,
        variants: prev.variants.filter((_, i) => i !== idx),
      };
    });
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    setActionError("");
    try {
      const res = await gearService.adminUploadGearImage(file);
      const imageUrl = res.data?.data?.imageUrl;
      if (imageUrl) {
        setForm((prev) => ({ ...prev, imageUrl }));
      }
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setUploadingImage(false);
      e.target.value = "";
    }
  };

  const handleDownloadSampleCsv = () => {
    const sample = [
      "code,name,category,aiTag,rentalPricePerDay,depositFee,totalStock,conditionStatus,expiryDate,specifications,description,isActive",
      'GEAR-SAMPLE-01,"Đèn pin đội đầu Petzl 350lm",SAFETY,den-pin,35000,150000,15,NEW,2028-12-31,"350 lumen · Chống nước IPX4","Đèn pin siêu sáng chuyên trek đêm.",true',
      'GEAR-SAMPLE-02,"Lương khô & Gel năng lượng",NUTRITION,nuoc-uong,25000,0,40,NEW,2027-06-30,"Hộp 200g · Vị yến mạch","Bổ sung năng lượng nhanh khi leo dốc.",true',
    ].join("\n");
    const blob = new Blob(["\uFEFF" + sample], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "gear-import-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    setActionError("");
    setNotice("");
    try {
      const text = await file.text();
      const items = parseGearImportText(text, file.name);
      const res = await gearService.adminImportGears(items);
      const result = res.data?.data || {};
      const errCount = result.errors?.length || 0;
      setNotice(
        `Đã import ${result.imported ?? items.length} vật dụng (Tạo mới: ${result.created ?? 0}, Cập nhật: ${result.updated ?? 0}${
          errCount ? `, Lỗi: ${errCount}` : ""
        }).`
      );
      if (errCount) {
        setActionError(result.errors.join(" | "));
      }
      gearsRes.reload();
    } catch (err) {
      setActionError(err?.response ? errorMessage(err) : err.message || "Không thể đọc file import.");
    } finally {
      setImporting(false);
      e.target.value = "";
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setActionError("");
    setNotice("");
    try {
      const normalizedVariants = (form.variants || []).map((v, idx) => ({
        id: v.id || null,
        label: v.label?.trim() || "",
        sku: (v.sku?.trim() || `${form.code.trim()}-${idx + 1}`).toUpperCase(),
        rentalPricePerDay: Number(v.rentalPricePerDay || 0),
        depositFee: Number(v.depositFee || 0),
        totalStock: Number(v.totalStock || 0),
        conditionStatus: v.conditionStatus || "NEW",
        isActive: v.isActive !== false,
        sortOrder: idx,
      }));
      const payload = {
        ...form,
        rentalPricePerDay: Number(form.rentalPricePerDay),
        depositFee: Number(form.depositFee),
        totalStock: Number(form.totalStock),
        turnaroundDays: Number(form.turnaroundDays ?? 1),
        expiryDate: form.expiryDate || null,
        variants: normalizedVariants,
      };
      if (editingId) {
        await gearService.adminUpdateGear(editingId, payload);
        setNotice("Đã cập nhật vật dụng thành công.");
      } else {
        await gearService.adminCreateGear(payload);
        setNotice("Đã thêm vật dụng mới vào kho.");
      }
      setFormOpen(false);
      gearsRes.reload();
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
          <p className="eyebrow">QUẢN TRỊ KHO TRANG BỊ</p>
          <h1>Kho Trang Bị Dã Ngoại</h1>
        </div>
        <Link className="btn btn-outline btn-small" to="/admin/gear-rentals">
          <ShieldCheck size={16} /> Xem đơn thuê đồ
        </Link>
      </header>

      {notice && <div className="notice">{notice}</div>}
      {actionError && <div className="notice notice-error" role="alert">{actionError}</div>}

      <div className="admin-action-group" style={{ marginBottom: "1rem" }}>
        <button
          type="button"
          className={`btn btn-small ${activeTab === "gears" ? "" : "btn-outline"}`}
          onClick={() => setActiveTab("gears")}
        >
          Kho vật dụng ({gearsRes.data?.length || 0})
        </button>
        <button
          type="button"
          className={`btn btn-small ${activeTab === "bundles" ? "" : "btn-outline"}`}
          onClick={() => setActiveTab("bundles")}
        >
          <PackageCheck size={14} /> Combo tiết kiệm ({bundlesRes.data?.length || 0})
        </button>
      </div>

      {activeTab === "gears" && (
      <section className="panel">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem", gap: "0.75rem", flexWrap: "wrap" }}>
            <h2 style={{ margin: 0 }}>Danh sách vật dụng trong kho ({gearsRes.data?.length || 0})</h2>
            <div className="admin-action-group">
              <input
                ref={importInputRef}
                type="file"
                accept=".csv,.json"
                style={{ display: "none" }}
                onChange={handleImportFile}
              />
              <button type="button" className="btn btn-outline btn-small" onClick={handleDownloadSampleCsv}>
                <Download size={14} /> File mẫu CSV
              </button>
              <button
                type="button"
                className="btn btn-outline btn-small"
                disabled={importing}
                onClick={() => importInputRef.current?.click()}
              >
                <Upload size={14} /> {importing ? "Đang import..." : "Import CSV / JSON"}
              </button>
              <button type="button" className="btn btn-outline btn-small" onClick={() => { loadSuppliers(); setSuppliersOpen(true); }}>
                <Building2 size={14} /> Nhà cung cấp
              </button>
              <button type="button" className="btn btn-small" onClick={openCreate}>
                <Plus size={14} /> Thêm vật dụng
              </button>
            </div>
          </div>

          {formOpen && (
            <form onSubmit={handleSave} className="panel" style={{ marginBottom: "1.25rem", background: "rgba(16, 185, 129, 0.04)" }}>
              <h3 style={{ marginTop: 0 }}>{editingId ? "Chỉnh sửa vật dụng" : "Thêm vật dụng mới"}</h3>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "0.75rem" }}>
                <label className="field">
                  Mã vật dụng
                  <input required disabled={Boolean(editingId)} value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="VD: GEAR-TENT-02" />
                </label>
                <label className="field">
                  Tên vật dụng
                  <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </label>
                <label className="field">
                  Danh mục
                  <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                    <option value="FOOTWEAR">FOOTWEAR</option>
                    <option value="CAMPING">CAMPING</option>
                    <option value="BACKPACK">BACKPACK</option>
                    <option value="SAFETY">SAFETY</option>
                    <option value="CLOTHING">CLOTHING</option>
                    <option value="NUTRITION">NUTRITION</option>
                  </select>
                </label>
                <label className="field">
                  AI Tag (YOLO26)
                  <input value={form.aiTag} onChange={(e) => setForm({ ...form, aiTag: e.target.value })} placeholder="VD: leu-trai, gay-trekking..." />
                </label>
                <label className="field">
                  Giá thuê/ngày (VNĐ)
                  <input type="number" min="0" required value={form.rentalPricePerDay} onChange={(e) => setForm({ ...form, rentalPricePerDay: e.target.value })} />
                </label>
                <label className="field">
                  Tiền cọc (VNĐ)
                  <input type="number" min="0" required value={form.depositFee} onChange={(e) => setForm({ ...form, depositFee: e.target.value })} />
                </label>
                <label className="field">
                  Tổng tồn kho
                  <input type="number" min="0" required value={form.totalStock} onChange={(e) => setForm({ ...form, totalStock: e.target.value })} />
                </label>
                <label className="field">
                  Tình trạng đồ
                  <select value={form.conditionStatus} onChange={(e) => setForm({ ...form, conditionStatus: e.target.value })}>
                    <option value="NEW">Mới 100%</option>
                    <option value="GOOD">Tốt / Còn mới</option>
                    <option value="FAIR">Đã qua sử dụng</option>
                    <option value="MAINTENANCE">Cần bảo dưỡng</option>
                  </select>
                </label>
                <label className="field">
                  Hạn sử dụng / Kiểm định
                  <input type="date" value={form.expiryDate} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} />
                </label>
                <label className="field">
                  Ngày đệm vệ sinh (Turnaround)
                  <input type="number" min="0" max="7" value={form.turnaroundDays ?? 1} onChange={(e) => setForm({ ...form, turnaroundDays: e.target.value })} />
                </label>
                <label className="field">
                  Trạng thái
                  <select value={String(form.isActive)} onChange={(e) => setForm({ ...form, isActive: e.target.value === "true" })}>
                    <option value="true">Đang cho thuê</option>
                    <option value="false">Ngừng cho thuê</option>
                  </select>
                </label>
              </div>
              <div className="field" style={{ marginTop: "0.75rem" }}>
                <span>Ảnh minh họa vật dụng</span>
                <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap", marginTop: "0.35rem" }}>
                  {form.imageUrl && (
                    <img
                      src={mediaUrl(form.imageUrl)}
                      alt="Xem trước"
                      style={{ width: "64px", height: "64px", borderRadius: "10px", objectFit: "cover", border: "1px solid var(--line)" }}
                    />
                  )}
                  <label className="btn btn-outline btn-small" style={{ cursor: "pointer", margin: 0 }}>
                    <Upload size={14} /> {uploadingImage ? "Đang tải ảnh..." : form.imageUrl ? "Đổi ảnh khác" : "Chọn ảnh từ máy"}
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploadingImage}
                      onChange={handleImageUpload}
                      style={{ display: "none" }}
                    />
                  </label>
                  {form.imageUrl && (
                    <button
                      type="button"
                      className="text-btn"
                      onClick={() => setForm((prev) => ({ ...prev, imageUrl: "" }))}
                    >
                      Xóa ảnh
                    </button>
                  )}
                </div>
              </div>
              <label className="field" style={{ marginTop: "0.75rem" }}>
                Thông số kỹ thuật
                <input value={form.specifications} onChange={(e) => setForm({ ...form, specifications: e.target.value })} />
              </label>
              <label className="field" style={{ marginTop: "0.75rem" }}>
                Mô tả
                <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </label>

              <div style={{ marginTop: "1rem", paddingTop: "0.85rem", borderTop: "1px dashed var(--line)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", marginBottom: "0.75rem", flexWrap: "wrap" }}>
                  <strong style={{ fontSize: "0.95rem" }}>Biến thể sản phẩm (Size / Phân loại)</strong>
                  <button type="button" className="btn btn-outline btn-small" onClick={addVariantRow}>
                    <Plus size={14} /> Thêm biến thể
                  </button>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                  {(form.variants || []).map((v, idx) => (
                    <div
                      key={v.id || `new-${idx}`}
                      style={{
                        border: "1px solid var(--line)",
                        borderRadius: "12px",
                        padding: "0.85rem",
                        background: "var(--bg-card, #fff)",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.6rem" }}>
                        <span className="small muted" style={{ fontWeight: 700 }}>
                          Biến thể #{idx + 1}
                        </span>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.85rem" }}>
                          <label style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", fontSize: "0.84rem", cursor: "pointer" }}>
                            <input
                              type="checkbox"
                              checked={v.isActive !== false}
                              onChange={(e) => updateVariantField(idx, "isActive", e.target.checked)}
                            />
                            Mở thuê
                          </label>
                          <button
                            type="button"
                            className="text-btn"
                            disabled={(form.variants || []).length <= 1}
                            onClick={() => removeVariantRow(idx)}
                            title="Xóa biến thể"
                            style={{ display: "inline-flex", alignItems: "center", gap: "0.25rem", color: "var(--danger)" }}
                          >
                            <Trash2 size={15} /> Xóa
                          </button>
                        </div>
                      </div>

                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: "0.65rem" }}>
                        <label className="field">
                          Tên biến thể *
                          <input
                            required
                            value={v.label}
                            onChange={(e) => updateVariantField(idx, "label", e.target.value)}
                            placeholder="VD: Size 41 / Tiêu chuẩn"
                          />
                        </label>
                        <label className="field">
                          SKU *
                          <input
                            required
                            value={v.sku}
                            onChange={(e) => updateVariantField(idx, "sku", e.target.value)}
                            placeholder="VD: GEAR-BOOTS-01-41"
                          />
                        </label>
                        <label className="field">
                          Giá thuê/ngày (VNĐ)
                          <input
                            type="number"
                            min="0"
                            required
                            value={v.rentalPricePerDay}
                            onChange={(e) => updateVariantField(idx, "rentalPricePerDay", e.target.value)}
                          />
                        </label>
                        <label className="field">
                          Tiền cọc (VNĐ)
                          <input
                            type="number"
                            min="0"
                            required
                            value={v.depositFee}
                            onChange={(e) => updateVariantField(idx, "depositFee", e.target.value)}
                          />
                        </label>
                        <label className="field">
                          Tồn kho
                          <input
                            type="number"
                            min="0"
                            required
                            value={v.totalStock}
                            onChange={(e) => updateVariantField(idx, "totalStock", e.target.value)}
                          />
                        </label>
                        <label className="field">
                          Tình trạng
                          <select
                            value={v.conditionStatus || "NEW"}
                            onChange={(e) => updateVariantField(idx, "conditionStatus", e.target.value)}
                            style={{ minWidth: "150px", width: "100%" }}
                          >
                            <option value="NEW">Mới 100%</option>
                            <option value="GOOD">Tốt / Còn mới</option>
                            <option value="FAIR">Đã qua sử dụng</option>
                            <option value="MAINTENANCE">Cần bảo dưỡng</option>
                          </select>
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ display: "flex", gap: "0.5rem", marginTop: "0.9rem" }}>
                <button type="submit" className="btn" disabled={busy}>{busy ? "Đang lưu..." : "Lưu vật dụng"}</button>
                <button type="button" className="btn btn-outline" onClick={() => setFormOpen(false)}>Hủy</button>
              </div>
            </form>
          )}

          {gearsRes.loading ? <LoadingSpinner /> : gearsRes.error ? <EmptyState error description={gearsRes.error} onRetry={gearsRes.reload} /> : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Trang bị</th>
                    <th>Tình trạng &amp; HSD</th>
                    <th>Giá thuê / Cọc</th>
                    <th>Kho</th>
                    <th style={{ textAlign: "right" }}>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {gearsRes.data?.map((g) => {
                    const isExpired = g.expiryDate && new Date(g.expiryDate) < new Date(new Date().toDateString());
                    return (
                    <tr key={g.id}>
                      <td>
                        <div style={{ display: "flex", alignItems: "flex-start", gap: "0.65rem" }}>
                          {g.imageUrl && (
                            <img
                              src={mediaUrl(g.imageUrl)}
                              alt={g.name}
                              style={{ width: "42px", height: "42px", borderRadius: "8px", objectFit: "cover", flexShrink: 0, border: "1px solid var(--line)" }}
                            />
                          )}
                          <div style={{ minWidth: 0 }}>
                            <strong>{g.name}</strong>
                            <div className="small muted" style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap", alignItems: "center", marginTop: "0.15rem" }}>
                              <code>{g.code}</code>
                              <span>· {g.category}</span>
                              {g.aiTag && <span>· AI: <code>{g.aiTag}</code></span>}
                            </div>
                            {g.variants?.length > 1 && (
                              <div className="small muted" style={{ marginTop: "0.15rem" }}>
                                {g.variants.filter((v) => v.isActive !== false).length} biến thể (
                                {g.variants.filter((v) => v.isActive !== false).map((v) => v.label).slice(0, 3).join(", ")}
                                {g.variants.filter((v) => v.isActive !== false).length > 3 ? "..." : ""})
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td style={{ whiteSpace: "nowrap" }}>
                        <span className="status-badge">
                          {CONDITION_LABELS[g.conditionStatus] || g.conditionStatus || "Mới 100%"}
                        </span>
                        <div className="small muted" style={{ marginTop: "0.25rem" }}>
                          {g.expiryDate ? (
                            <span style={isExpired ? { color: "var(--danger)", fontWeight: 600 } : undefined}>
                              HSD: {dateLabel(g.expiryDate)}{isExpired ? " (Hết hạn)" : ""}
                            </span>
                          ) : "HSD: Không giới hạn"}
                        </div>
                      </td>
                      <td style={{ whiteSpace: "nowrap" }}>
                        <div><strong>{money(g.rentalPricePerDay)}</strong>/ngày</div>
                        <div className="small muted">Cọc: {money(g.depositFee)}</div>
                      </td>
                      <td style={{ whiteSpace: "nowrap" }}>
                        <div><strong>{g.totalStock}</strong> chiếc</div>
                        <div className="small muted">{g.isActive ? "Đang mở" : "Tạm ẩn"}</div>
                      </td>
                      <td style={{ textAlign: "right" }}>
                        <div style={{ display: "inline-flex", gap: "0.4rem", flexWrap: "nowrap", justifyContent: "flex-end" }}>
                          <button type="button" className="btn btn-outline btn-small" style={{ whiteSpace: "nowrap" }} onClick={() => openEdit(g)}>
                            <Edit3 size={14} /> Sửa
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline btn-small"
                            style={{ whiteSpace: "nowrap" }}
                            onClick={async () => {
                              setLogTarget(g);
                              setAdjustForm({
                                variantId: g.variants?.[0]?.id ? String(g.variants[0].id) : "",
                                delta: 1,
                                changeType: "RESTOCK",
                                reason: "",
                                supplierId: "",
                                unitCost: "",
                              });
                              loadSuppliers();
                              setLogsLoading(true);
                              try {
                                const res = await gearService.adminGetGearLogs(g.id);
                                setLogs(res.data?.data || []);
                              } catch {
                                setLogs([]);
                              } finally {
                                setLogsLoading(false);
                              }
                            }}
                          >
                            <History size={14} /> Nhật ký
                          </button>
                        </div>
                      </td>
                    </tr>
                  );})}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {activeTab === "bundles" && (
        <section className="panel">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem", gap: "0.75rem", flexWrap: "wrap" }}>
            <h2 style={{ margin: 0 }}>Quản lý Combo Trang Bị ({bundlesRes.data?.length || 0})</h2>
            <button
              type="button"
              className="btn btn-small"
              onClick={() => {
                const firstGearId = gearsRes.data?.[0]?.id ? String(gearsRes.data[0].id) : "";
                setEditingBundleId(null);
                setBundleForm({
                  code: "",
                  name: "",
                  description: "",
                  discountPercent: 10,
                  isActive: true,
                  items: [{ gearItemId: firstGearId, quantity: 1 }],
                });
                setBundleFormOpen(true);
                setActionError("");
                setNotice("");
              }}
            >
              <Plus size={14} /> Tạo Combo
            </button>
          </div>

          {bundleFormOpen && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (busy) return;
                setBusy(true);
                setActionError("");
                setNotice("");
                try {
                  const payload = {
                    code: bundleForm.code.trim(),
                    name: bundleForm.name.trim(),
                    description: bundleForm.description.trim(),
                    discountPercent: Number(bundleForm.discountPercent || 0),
                    isActive: Boolean(bundleForm.isActive),
                    items: (bundleForm.items || [])
                      .filter((it) => it.gearItemId)
                      .map((it) => ({
                        gearItemId: Number(it.gearItemId),
                        quantity: Math.max(1, Number(it.quantity || 1)),
                      })),
                  };
                  if (editingBundleId) {
                    await gearService.adminUpdateBundle(editingBundleId, payload);
                    setNotice("Đã cập nhật combo trang bị.");
                  } else {
                    await gearService.adminCreateBundle(payload);
                    setNotice("Đã tạo combo trang bị mới.");
                  }
                  setBundleFormOpen(false);
                  setEditingBundleId(null);
                  bundlesRes.reload();
                } catch (err) {
                  setActionError(errorMessage(err));
                } finally {
                  setBusy(false);
                }
              }}
              className="panel"
              style={{ marginBottom: "1.25rem", background: "rgba(16, 185, 129, 0.04)" }}
            >
              <h3 style={{ marginTop: 0 }}>{editingBundleId ? "Chỉnh sửa Combo" : "Tạo Combo mới"}</h3>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "0.75rem" }}>
                <label className="field">
                  Mã Combo
                  <input
                    required
                    disabled={Boolean(editingBundleId)}
                    value={bundleForm.code}
                    onChange={(e) => setBundleForm({ ...bundleForm, code: e.target.value })}
                    placeholder="VD: BUNDLE-CAMP-01"
                  />
                </label>
                <label className="field">
                  Tên Combo
                  <input
                    required
                    value={bundleForm.name}
                    onChange={(e) => setBundleForm({ ...bundleForm, name: e.target.value })}
                    placeholder="VD: Combo Săn Mây 2N1Đ"
                  />
                </label>
                <label className="field">
                  Giảm giá (%)
                  <input
                    type="number"
                    min="0"
                    max="90"
                    required
                    value={bundleForm.discountPercent}
                    onChange={(e) => setBundleForm({ ...bundleForm, discountPercent: e.target.value })}
                  />
                </label>
                <label className="field" style={{ justifyContent: "center" }}>
                  Trạng thái hiển thị
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "0.45rem", marginTop: "0.35rem" }}>
                    <input
                      type="checkbox"
                      checked={Boolean(bundleForm.isActive)}
                      onChange={(e) => setBundleForm({ ...bundleForm, isActive: e.target.checked })}
                    />
                    Hiển thị bên Client
                  </span>
                </label>
              </div>

              <label className="field" style={{ marginTop: "0.75rem" }}>
                Mô tả Combo
                <textarea
                  rows={2}
                  value={bundleForm.description}
                  onChange={(e) => setBundleForm({ ...bundleForm, description: e.target.value })}
                  placeholder="Mô tả ngắn gọn lợi ích và gợi ý cung đường..."
                />
              </label>

              <div style={{ marginTop: "0.85rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
                  <strong>Vật dụng trong Combo</strong>
                  <button
                    type="button"
                    className="btn btn-outline btn-small"
                    onClick={() => {
                      const firstGearId = gearsRes.data?.[0]?.id ? String(gearsRes.data[0].id) : "";
                      setBundleForm((prev) => ({
                        ...prev,
                        items: [...(prev.items || []), { gearItemId: firstGearId, quantity: 1 }],
                      }));
                    }}
                  >
                    <Plus size={14} /> Thêm vật dụng
                  </button>
                </div>

                <div style={{ display: "grid", gap: "0.5rem" }}>
                  {(bundleForm.items || []).map((row, idx) => (
                    <div key={idx} style={{ display: "grid", gridTemplateColumns: "1fr 110px auto", gap: "0.5rem", alignItems: "center" }}>
                      <select
                        required
                        value={row.gearItemId}
                        onChange={(e) =>
                          setBundleForm((prev) => ({
                            ...prev,
                            items: prev.items.map((item, i) => (i === idx ? { ...item, gearItemId: e.target.value } : item)),
                          }))
                        }
                      >
                        <option value="">-- Chọn vật dụng --</option>
                        {(gearsRes.data || []).map((g) => (
                          <option key={g.id} value={g.id}>
                            [{g.code}] {g.name} ({money(g.minPrice ?? g.rentalPricePerDay)}/ngày)
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min="1"
                        required
                        value={row.quantity}
                        onChange={(e) =>
                          setBundleForm((prev) => ({
                            ...prev,
                            items: prev.items.map((item, i) => (i === idx ? { ...item, quantity: e.target.value } : item)),
                          }))
                        }
                        aria-label="Số lượng"
                      />
                      <button
                        type="button"
                        className="btn btn-outline btn-small"
                        disabled={(bundleForm.items || []).length <= 1}
                        onClick={() =>
                          setBundleForm((prev) => ({
                            ...prev,
                            items: prev.items.filter((_, i) => i !== idx),
                          }))
                        }
                        title="Xóa dòng"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="admin-action-group" style={{ marginTop: "1rem" }}>
                <button type="submit" className="btn btn-small" disabled={busy}>
                  {busy ? "Đang lưu..." : editingBundleId ? "Lưu thay đổi" : "Tạo Combo"}
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-small"
                  disabled={busy}
                  onClick={() => {
                    setBundleFormOpen(false);
                    setEditingBundleId(null);
                  }}
                >
                  Hủy
                </button>
              </div>
            </form>
          )}

          {bundlesRes.loading ? (
            <LoadingSpinner label="Đang tải danh sách combo..." />
          ) : bundlesRes.error ? (
            <EmptyState error title="Không tải được danh sách combo" onRetry={bundlesRes.reload} />
          ) : !bundlesRes.data?.length ? (
            <EmptyState title="Chưa có combo nào" description="Bấm 'Tạo Combo' để tạo gói thuê đồ tiết kiệm." />
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Mã / Tên Combo</th>
                    <th>Vật dụng thành phần</th>
                    <th>Giảm giá</th>
                    <th>Trạng thái</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {bundlesRes.data.map((b) => (
                    <tr key={b.id}>
                      <td>
                        <strong>{b.name}</strong>
                        <div className="small muted">{b.code}</div>
                        {b.description && <div className="small muted">{b.description}</div>}
                      </td>
                      <td>
                        <div className="small" style={{ display: "grid", gap: "0.2rem" }}>
                          {(b.items || []).map((it) => (
                            <span key={it.gearItemId}>
                              • {it.gearName} × {it.quantity}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td>
                        <span className="badge badge-ok">-{b.discountPercent}%</span>
                      </td>
                      <td>
                        <span className={`badge ${b.isActive ? "badge-ok" : "badge-warn"}`}>
                          {b.isActive ? "Đang hiển thị" : "Đang ẩn"}
                        </span>
                      </td>
                      <td>
                        <div className="admin-action-group">
                          <button
                            type="button"
                            className="btn btn-outline btn-small"
                            onClick={() => {
                              setEditingBundleId(b.id);
                              setBundleForm({
                                code: b.code || "",
                                name: b.name || "",
                                description: b.description || "",
                                discountPercent: b.discountPercent ?? 10,
                                isActive: Boolean(b.isActive),
                                items: (b.items || []).length
                                  ? b.items.map((it) => ({
                                      gearItemId: String(it.gearItemId),
                                      quantity: it.quantity || 1,
                                    }))
                                  : [{ gearItemId: "", quantity: 1 }],
                              });
                              setBundleFormOpen(true);
                              setActionError("");
                              setNotice("");
                            }}
                          >
                            <Edit3 size={14} /> Sửa
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline btn-small"
                            disabled={busy}
                            onClick={async () => {
                              if (busy) return;
                              setBusy(true);
                              setActionError("");
                              setNotice("");
                              try {
                                await gearService.adminUpdateBundle(b.id, {
                                  code: b.code,
                                  name: b.name,
                                  description: b.description || "",
                                  discountPercent: b.discountPercent ?? 10,
                                  isActive: !b.isActive,
                                  items: (b.items || []).map((it) => ({
                                    gearItemId: it.gearItemId,
                                    quantity: it.quantity || 1,
                                  })),
                                });
                                setNotice(!b.isActive ? `Đã bật hiển thị combo ${b.name}.` : `Đã ẩn combo ${b.name}.`);
                                bundlesRes.reload();
                              } catch (err) {
                                setActionError(errorMessage(err));
                              } finally {
                                setBusy(false);
                              }
                            }}
                          >
                            {b.isActive ? <EyeOff size={14} /> : <Eye size={14} />} {b.isActive ? "Ẩn" : "Hiện"}
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline btn-small"
                            disabled={busy}
                            onClick={async () => {
                              if (busy) return;
                              if (!window.confirm(`Xác nhận xóa combo "${b.name}"?`)) return;
                              setBusy(true);
                              setActionError("");
                              setNotice("");
                              try {
                                await gearService.adminDeleteBundle(b.id);
                                setNotice(`Đã xóa combo ${b.name}.`);
                                bundlesRes.reload();
                              } catch (err) {
                                setActionError(errorMessage(err));
                              } finally {
                                setBusy(false);
                              }
                            }}
                          >
                            <Trash2 size={14} /> Xóa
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
      )}

      {logTarget && (
        <Modal title={`Nhật ký & Điều chỉnh kho: ${logTarget.name}`} onClose={() => !busy && setLogTarget(null)}>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (busy) return;
              setBusy(true);
              setActionError("");
              try {
                await gearService.adminAdjustGearStock(logTarget.id, {
                  variantId: adjustForm.variantId ? Number(adjustForm.variantId) : null,
                  delta: Number(adjustForm.delta || 0),
                  changeType: adjustForm.changeType,
                  reason: adjustForm.reason,
                  supplierId: adjustForm.supplierId ? Number(adjustForm.supplierId) : null,
                  unitCost: adjustForm.unitCost ? Number(adjustForm.unitCost) : null,
                });
                const res = await gearService.adminGetGearLogs(logTarget.id);
                setLogs(res.data?.data || []);
                setAdjustForm((p) => ({ ...p, reason: "", unitCost: "" }));
                gearsRes.reload();
              } catch (err) {
                setActionError(errorMessage(err));
              } finally {
                setBusy(false);
              }
            }}
            style={{ display: "flex", flexDirection: "column", gap: "0.75rem", marginBottom: "1rem" }}
          >
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: "0.55rem" }}>
              <label className="field">
                Biến thể
                <select
                  value={adjustForm.variantId}
                  onChange={(e) => setAdjustForm((p) => ({ ...p, variantId: e.target.value }))}
                >
                  {(logTarget.variants || []).map((v) => (
                    <option key={v.id} value={v.id}>{v.label} (Tồn: {v.totalStock})</option>
                  ))}
                </select>
              </label>
              <label className="field">
                Loại biến động
                <select
                  value={adjustForm.changeType}
                  onChange={(e) => setAdjustForm((p) => ({ ...p, changeType: e.target.value }))}
                >
                  <option value="RESTOCK">Nhập thêm kho (+)</option>
                  <option value="MAINTENANCE_OUT">Bảo dưỡng xong (+)</option>
                  <option value="ADJUSTMENT">Kiểm kê (+/-)</option>
                </select>
              </label>
              <label className="field">
                Số lượng (+/-)
                <input
                  type="number"
                  required
                  value={adjustForm.delta}
                  onChange={(e) => setAdjustForm((p) => ({ ...p, delta: e.target.value }))}
                />
              </label>
              {adjustForm.changeType === "RESTOCK" && (
                <>
                  <label className="field">
                    Nhà cung cấp
                    <select
                      value={adjustForm.supplierId}
                      onChange={(e) => setAdjustForm((p) => ({ ...p, supplierId: e.target.value }))}
                    >
                      <option value="">-- Chọn NCC (tùy chọn) --</option>
                      {suppliers.map((s) => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                      ))}
                    </select>
                  </label>
                  <label className="field">
                    Giá vốn/chiếc (VNĐ)
                    <input
                      type="number"
                      min="0"
                      placeholder="VD: 850000"
                      value={adjustForm.unitCost}
                      onChange={(e) => setAdjustForm((p) => ({ ...p, unitCost: e.target.value }))}
                    />
                  </label>
                </>
              )}
            </div>
            <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
              <input
                type="text"
                placeholder="Lý do điều chỉnh (VD: Nhập lô mới, sửa xong quai balo...)"
                value={adjustForm.reason}
                onChange={(e) => setAdjustForm((p) => ({ ...p, reason: e.target.value }))}
                style={{ flex: 1 }}
              />
              <button type="submit" className="btn btn-small" disabled={busy}>
                {busy ? "Đang lưu..." : "Cập nhật kho"}
              </button>
            </div>
          </form>

          {logsLoading ? (
            <LoadingSpinner label="Đang tải lịch sử kho..." />
          ) : logs.length === 0 ? (
            <p className="small muted">Chưa có biến động kho nào được ghi nhận.</p>
          ) : (
            <div style={{ maxHeight: "260px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "0.5rem" }}>
              {logs.map((l) => (
                <div key={l.id} style={{ padding: "0.6rem 0.75rem", borderRadius: "10px", border: "1px solid var(--line)", fontSize: "0.84rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem" }}>
                    <strong>{l.variantLabel} · {l.changeType}</strong>
                    <span style={{ fontWeight: 700, color: l.quantityDelta >= 0 ? "#059669" : "var(--danger)" }}>
                      {l.quantityDelta >= 0 ? `+${l.quantityDelta}` : l.quantityDelta} ({l.previousStock} → {l.newStock})
                    </span>
                  </div>
                  {l.reason && <div className="muted">{l.reason}</div>}
                  {(l.supplierName || l.unitCost) && (
                    <div className="small muted">
                      {l.supplierName ? `NCC: ${l.supplierName}` : ""}
                      {l.supplierName && l.unitCost ? " · " : ""}
                      {l.unitCost ? `Giá vốn: ${money(l.unitCost)}/chiếc` : ""}
                    </div>
                  )}
                  <div className="small muted">{l.actorEmail || "Hệ thống"}</div>
                </div>
              ))}
            </div>
          )}
        </Modal>
      )}

      {suppliersOpen && (
        <Modal title="Quản lý Nhà cung cấp trang bị" onClose={() => !busy && setSuppliersOpen(false)}>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (busy || !supplierForm.name.trim()) return;
              setBusy(true);
              try {
                await gearService.adminCreateSupplier(supplierForm);
                setSupplierForm({ name: "", phone: "", email: "", address: "", warrantyPolicy: "" });
                await loadSuppliers();
              } catch (err) {
                setActionError(errorMessage(err));
              } finally {
                setBusy(false);
              }
            }}
            style={{ display: "flex", flexDirection: "column", gap: "0.65rem", marginBottom: "1rem" }}
          >
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: "0.55rem" }}>
              <label className="field">
                Tên nhà cung cấp *
                <input required placeholder="VD: Naturehike VN" value={supplierForm.name} onChange={(e) => setSupplierForm((p) => ({ ...p, name: e.target.value }))} />
              </label>
              <label className="field">
                Số điện thoại
                <input placeholder="09xx..." value={supplierForm.phone} onChange={(e) => setSupplierForm((p) => ({ ...p, phone: e.target.value }))} />
              </label>
              <label className="field">
                Email
                <input type="email" placeholder="ncc@domain.com" value={supplierForm.email} onChange={(e) => setSupplierForm((p) => ({ ...p, email: e.target.value }))} />
              </label>
              <label className="field">
                Chính sách bảo hành
                <input placeholder="VD: Đổi khung lều 12 tháng" value={supplierForm.warrantyPolicy} onChange={(e) => setSupplierForm((p) => ({ ...p, warrantyPolicy: e.target.value }))} />
              </label>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button type="submit" className="btn btn-small" disabled={busy}>
                <Plus size={14} /> Thêm nhà cung cấp
              </button>
            </div>
          </form>

          {suppliers.length === 0 ? (
            <p className="small muted">Chưa có nhà cung cấp nào. Hãy thêm ở form phía trên.</p>
          ) : (
            <div style={{ maxHeight: "240px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "0.5rem" }}>
              {suppliers.map((s) => (
                <div key={s.id} style={{ padding: "0.6rem 0.75rem", borderRadius: "10px", border: "1px solid var(--line)", fontSize: "0.86rem" }}>
                  <strong>{s.name}</strong>
                  <div className="small muted">
                    {[s.phone, s.email, s.address].filter(Boolean).join(" · ") || "Chưa cập nhật liên hệ"}
                  </div>
                  {s.warrantyPolicy && <div className="small muted">Bảo hành: {s.warrantyPolicy}</div>}
                </div>
              ))}
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
