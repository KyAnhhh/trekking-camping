import { useCallback, useState } from "react";
import { Backpack, CheckCircle2, RefreshCw, ShieldCheck } from "lucide-react";
import { gearService } from "../../api/gearService";
import useResource from "../../hooks/useResource";
import LoadingSpinner from "../common/LoadingSpinner";
import EmptyState from "../common/EmptyState";
import { errorMessage, money } from "../../utils/tour";

export default function GuideGearPanel({ scheduleId }) {
  const load = useCallback(
    async () => (await gearService.guideGetScheduleGears(scheduleId)).data.data,
    [scheduleId]
  );
  const { data, loading, error, reload } = useResource(load, {
    realtimeEvents: ["GEAR_RENTAL_", "GEAR_"],
  });
  const [inspectingId, setInspectingId] = useState(null);
  const [itemStates, setItemStates] = useState({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");

  const handleDeliver = async (orderId) => {
    if (busy) return;
    setBusy(true);
    setActionError("");
    setNotice("");
    try {
      await gearService.guideDeliverOrder(orderId);
      setNotice("Đã xác nhận bàn giao trang bị cho khách.");
      reload();
    } catch (e) {
      setActionError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const openInspection = (order) => {
    const initial = {};
    for (const item of order.items || []) {
      initial[item.id] = {
        rentalItemId: item.id,
        returnCondition: "INTACT",
        deductionAmount: 0,
        inspectionNote: "",
      };
    }
    setItemStates(initial);
    setInspectingId(order.id);
    setNotice("");
    setActionError("");
  };

  const submitInspection = async (order) => {
    if (busy) return;
    setBusy(true);
    setActionError("");
    setNotice("");
    try {
      const payload = {
        items: (order.items || []).map((i) => ({
          rentalItemId: i.id,
          returnCondition: itemStates[i.id]?.returnCondition || "INTACT",
          deductionAmount: Number(itemStates[i.id]?.deductionAmount || 0),
          inspectionNote: itemStates[i.id]?.inspectionNote || "",
        })),
      };
      await gearService.guideInspectOrder(order.id, payload);
      setInspectingId(null);
      setNotice(`Đã nghiệm thu hoàn trả đơn ${order.orderCode} và chốt tiền hoàn cọc.`);
      reload();
    } catch (e) {
      setActionError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
        <p className="small muted" style={{ margin: 0 }}>
          Kiểm tra bàn giao đồ lúc tập kết và nghiệm thu hoàn trả sau khi kết thúc chuyến đi.
        </p>
      </div>

      {notice && <div className="notice">{notice}</div>}
      {actionError && <div className="notice notice-error" role="alert">{actionError}</div>}

      {loading ? (
        <LoadingSpinner label="Đang tải danh sách đồ thuê của đoàn..." />
      ) : error ? (
        <EmptyState error title="Không tải được danh sách đồ thuê" description={error} onRetry={reload} />
      ) : !data?.length ? (
        <EmptyState title="Đoàn này chưa có đơn thuê đồ nào đã xác nhận" />
      ) : (
        <div className="workspace-list">
          {data.map(({ order, customerName, customerPhone }) => {
            const totalDeduction = (order.items || []).reduce(
              (s, i) => s + Number(itemStates[i.id]?.deductionAmount || 0),
              0
            );
            const previewRefund = Math.max(0, Number(order.totalDepositFee || 0) - totalDeduction);

            return (
              <article key={order.id} className="panel">
                <div className="attendance-row">
                  <div>
                    <span className="small muted">
                      {order.orderCode} · {order.bookingCode}
                    </span>
                    <h2>{customerName}</h2>
                    {customerPhone && (
                      <a className="text-link" href={`tel:${customerPhone}`}>
                        {customerPhone}
                      </a>
                    )}
                    <ul style={{ margin: "0.5rem 0", paddingLeft: "1.1rem" }}>
                      {order.items?.map((i) => (
                        <li key={i.id}>
                          <strong>{i.gearName}</strong>
                          {i.variantLabel ? ` — ${i.variantLabel}` : ""}
                          {i.variantSku ? <code style={{ marginLeft: "0.3rem" }}>{i.variantSku}</code> : null}
                          {" "}× {i.quantity}{" "}
                          <span className="small muted">(Cọc {money(i.unitDepositFee)}/món)</span>
                          {i.returnCondition !== "PENDING" && (
                            <span className="small" style={{ marginLeft: "0.4rem", color: "#059669" }}>
                              [{i.returnCondition}]
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                    <p className="small">
                      Trạng thái: <strong>{order.status}</strong> · Tổng cọc:{" "}
                      <strong>{money(order.totalDepositFee)}</strong>
                      {order.finalRefundAmount != null && (
                        <> · Hoàn cọc: <strong style={{ color: "#059669" }}>{money(order.finalRefundAmount)}</strong></>
                      )}
                    </p>
                  </div>

                  <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                    {order.status === "CONFIRMED" && (
                      <button
                        type="button"
                        className="btn btn-small"
                        disabled={busy}
                        onClick={() => handleDeliver(order.id)}
                      >
                        <Backpack size={14} /> Xác nhận đã bàn giao
                      </button>
                    )}
                    {order.status === "DELIVERED" && (
                      <button
                        type="button"
                        className="btn btn-outline btn-small"
                        disabled={busy}
                        onClick={() =>
                          inspectingId === order.id ? setInspectingId(null) : openInspection(order)
                        }
                      >
                        <ShieldCheck size={14} />{" "}
                        {inspectingId === order.id ? "Đóng form" : "Nghiệm thu hoàn trả"}
                      </button>
                    )}
                  </div>
                </div>

                {inspectingId === order.id && (
                  <div
                    style={{
                      marginTop: "0.85rem",
                      paddingTop: "0.85rem",
                      borderTop: "1px dashed var(--border, #cbd5e1)",
                    }}
                  >
                    <h3 style={{ marginTop: 0, fontSize: "0.95rem" }}>Biên bản nghiệm thu hoàn trả</h3>
                    {(order.items || []).map((i) => (
                      <div
                        key={i.id}
                        style={{
                          display: "grid",
                          gridTemplateColumns: "minmax(180px, 1.5fr) 150px 140px 1.5fr",
                          gap: "0.6rem",
                          alignItems: "center",
                          marginBottom: "0.55rem",
                        }}
                      >
                        <span className="small">
                          <strong>{i.gearName}</strong> × {i.quantity}
                        </span>
                        <select
                          value={itemStates[i.id]?.returnCondition || "INTACT"}
                          onChange={(e) =>
                            setItemStates((prev) => ({
                              ...prev,
                              [i.id]: { ...prev[i.id], returnCondition: e.target.value },
                            }))
                          }
                        >
                          <option value="INTACT">Nguyên vẹn</option>
                          <option value="DAMAGED">Hư hỏng</option>
                          <option value="LOST">Thất lạc</option>
                        </select>
                        <input
                          type="number"
                          min="0"
                          placeholder="Khấu trừ (đ)"
                          value={itemStates[i.id]?.deductionAmount ?? 0}
                          onChange={(e) =>
                            setItemStates((prev) => ({
                              ...prev,
                              [i.id]: { ...prev[i.id], deductionAmount: e.target.value },
                            }))
                          }
                        />
                        <input
                          placeholder="Ghi chú tình trạng..."
                          value={itemStates[i.id]?.inspectionNote || ""}
                          onChange={(e) =>
                            setItemStates((prev) => ({
                              ...prev,
                              [i.id]: { ...prev[i.id], inspectionNote: e.target.value },
                            }))
                          }
                        />
                      </div>
                    ))}
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "0.75rem", flexWrap: "wrap", gap: "0.75rem" }}>
                      <strong>
                        Tiền hoàn cọc dự kiến: <span style={{ color: "#059669" }}>{money(previewRefund)}</span>
                      </strong>
                      <button
                        type="button"
                        className="btn btn-small"
                        disabled={busy}
                        onClick={() => submitInspection(order)}
                      >
                        <CheckCircle2 size={14} /> {busy ? "Đang lưu..." : "Xác nhận hoàn tất & Hoàn cọc"}
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
