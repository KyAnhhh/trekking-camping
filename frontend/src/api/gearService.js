import axiosClient from "./axiosClient";

export const gearService = {
  getGears: (params = {}, signal) =>
    axiosClient.get("/api/gears", {
      params,
      ...(signal ? { signal } : {}),
    }),

  getGearDetail: (id, params = {}) =>
    axiosClient.get(`/api/gears/${id}`, { params }),

  getBundles: (params = {}) =>
    axiosClient.get("/api/gears/bundles", { params }),

  getGearReviews: (id) =>
    axiosClient.get(`/api/gears/${id}/reviews`),

  createGearReview: (id, payload) =>
    axiosClient.post(`/api/gears/${id}/reviews`, payload),

  checkAvailability: (payload) =>
    axiosClient.post("/api/gear-rentals/check-availability", payload),

  createOrder: (payload) =>
    axiosClient.post("/api/gear-rentals", payload),

  extendOrder: (id, newEndDate) =>
    axiosClient.post(`/api/gear-rentals/${id}/extend`, { newEndDate }),

  getMyOrders: () =>
    axiosClient.get("/api/gear-rentals/my-orders"),

  getOrderDetail: (id) =>
    axiosClient.get(`/api/gear-rentals/${id}`),

  cancelOrder: (id, bankInfo = null) =>
    axiosClient.post(`/api/gear-rentals/${id}/cancel`, bankInfo || {}),

  startVnpayPayment: (rentalOrderId) => {
    try { localStorage.setItem("trekcamp_last_payment_type", "GEAR"); } catch {}
    return axiosClient.post("/api/payments/vnpay/start", { rentalOrderId });
  },

  getAiSuggestions: (payload) =>
    axiosClient.post("/api/gears/ai-suggestions", payload),

  adminGetGears: () => axiosClient.get("/api/admin/gears"),
  adminCreateGear: (data) => axiosClient.post("/api/admin/gears", data),
  adminUpdateGear: (id, data) => axiosClient.put(`/api/admin/gears/${id}`, data),
  adminGetBundles: () => axiosClient.get("/api/admin/gear-bundles"),
  adminCreateBundle: (data) => axiosClient.post("/api/admin/gear-bundles", data),
  adminUpdateBundle: (id, data) => axiosClient.put(`/api/admin/gear-bundles/${id}`, data),
  adminDeleteBundle: (id) => axiosClient.delete(`/api/admin/gear-bundles/${id}`),
  adminUploadGearImage: (file) => {
    const formData = new FormData();
    formData.append("file", file);
    return axiosClient.post("/api/admin/gears/upload-image", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
  adminImportGears: (items) => axiosClient.post("/api/admin/gears/import", items),
  adminGetOrders: (status) =>
    axiosClient.get("/api/admin/gear-rentals", { params: status ? { status } : {} }),
  adminGetOrderStats: () =>
    axiosClient.get("/api/admin/gear-rentals/stats"),
  adminGetOrderByCode: (orderCode) =>
    axiosClient.get(`/api/admin/gear-rentals/by-code/${encodeURIComponent(orderCode)}`),
  adminDeliverOrder: (orderId, deliveryPhotos = []) =>
    axiosClient.post(`/api/admin/gear-rentals/${orderId}/deliver`, { deliveryPhotos }),
  adminMarkNoShow: (orderId) =>
    axiosClient.post(`/api/admin/gear-rentals/${orderId}/no-show`),
  adminInspectOrder: (orderId, data) =>
    axiosClient.post(`/api/admin/gear-rentals/${orderId}/inspect`, data),
  adminConfirmDepositRefund: (orderId, data) =>
    axiosClient.post(`/api/admin/gear-rentals/${orderId}/confirm-deposit-refund`, data),
  adminGetGearLogs: (gearId) =>
    axiosClient.get(`/api/admin/gears/${gearId}/logs`),
  adminAdjustGearStock: (gearId, data) =>
    axiosClient.post(`/api/admin/gears/${gearId}/adjust-stock`, data),
  adminGetSuppliers: () =>
    axiosClient.get("/api/admin/gear-suppliers"),
  adminCreateSupplier: (data) =>
    axiosClient.post("/api/admin/gear-suppliers", data),
  adminUpdateSupplier: (id, data) =>
    axiosClient.put(`/api/admin/gear-suppliers/${id}`, data),

  guideGetScheduleGears: (scheduleId) =>
    axiosClient.get(`/api/guide/schedules/${scheduleId}/gears`),
  guideDeliverOrder: (orderId) =>
    axiosClient.post(`/api/guide/gear-rentals/${orderId}/deliver`),
  guideInspectOrder: (orderId, data) =>
    axiosClient.post(`/api/guide/gear-rentals/${orderId}/inspect`, data),
};

export default gearService;
