import axiosClient from "./axiosClient";

export const promotionService = {
  getPublicVouchers: (scope) =>
    axiosClient.get("/api/promotions", { params: scope ? { scope } : {} }),
  validateVoucher: (code, scope, orderAmount) =>
    axiosClient.post("/api/promotions/validate", { code, scope, orderAmount }),

  adminGetVouchers: () => axiosClient.get("/api/admin/promotions"),
  adminCreateVoucher: (data) => axiosClient.post("/api/admin/promotions", data),
  adminUpdateVoucher: (id, data) => axiosClient.put(`/api/admin/promotions/${id}`, data),
  adminToggleVoucher: (id) => axiosClient.post(`/api/admin/promotions/${id}/toggle`),
};

export default promotionService;
