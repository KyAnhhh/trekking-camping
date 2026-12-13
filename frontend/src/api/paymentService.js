import axiosClient from "./axiosClient";

export const paymentService = {
  start: (bookingId) => {
    try { localStorage.setItem("trekcamp_last_payment_type", "TOUR"); } catch {}
    return axiosClient.post("/api/payments/vnpay/start", { bookingId });
  },
  startGearRental: (rentalOrderId) => {
    try { localStorage.setItem("trekcamp_last_payment_type", "GEAR"); } catch {}
    return axiosClient.post("/api/payments/vnpay/start", { rentalOrderId });
  },
  refresh: (orderId) => {
    const provider = orderId?.startsWith?.("MM") ? "momo" : "vnpay";
    return axiosClient.post(
      `/api/payments/${provider}/${encodeURIComponent(orderId)}/refresh`,
    );
  },
};

