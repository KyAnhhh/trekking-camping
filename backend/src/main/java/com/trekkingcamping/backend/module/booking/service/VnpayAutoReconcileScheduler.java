package com.trekkingcamping.backend.module.booking.service;

import com.trekkingcamping.backend.module.booking.entity.PaymentTransaction;
import com.trekkingcamping.backend.module.booking.repository.PaymentTransactionRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.math.RoundingMode;
import java.util.List;

/**
 * Periodically reconciles expired PENDING VNPay Sandbox transactions using querydr
 * so payments are confirmed/expired automatically even if the user closed their browser.
 */
@Component
public class VnpayAutoReconcileScheduler {

    private static final Logger log = LoggerFactory.getLogger(VnpayAutoReconcileScheduler.class);

    private final PaymentTransactionRepository paymentRepository;
    private final VnpayGateway gateway;
    private final VnpayPaymentService vnpayPaymentService;

    public VnpayAutoReconcileScheduler(
            PaymentTransactionRepository paymentRepository,
            VnpayGateway gateway,
            VnpayPaymentService vnpayPaymentService) {
        this.paymentRepository = paymentRepository;
        this.gateway = gateway;
        this.vnpayPaymentService = vnpayPaymentService;
    }

    @Scheduled(fixedDelay = 120_000, initialDelay = 60_000)
    public void reconcileExpiredPendingPayments() {
        List<PaymentTransaction> pending = paymentRepository.findByStatus("PENDING");
        if (pending.isEmpty()) return;

        for (PaymentTransaction tx : pending) {
            if (!"VNPAY_SANDBOX".equals(tx.getPaymentMethod()) || tx.getTransactionCode() == null) {
                continue;
            }
            try {
                if (!gateway.expired(tx.getTransactionCode())) {
                    continue;
                }
                Long targetId = tx.getBooking() != null
                        ? tx.getBooking().getId()
                        : (tx.getGearRentalOrder() != null ? tx.getGearRentalOrder().getId() : null);
                long amount = tx.getAmount() != null
                        ? tx.getAmount().setScale(0, RoundingMode.HALF_UP).longValueExact()
                        : 0L;
                String info = tx.getBooking() != null
                        ? "Thanh toan don " + tx.getBooking().getBookingCode()
                        : (tx.getGearRentalOrder() != null ? "Thue do " + tx.getGearRentalOrder().getOrderCode() : "Thanh toan VNPAY");
                var attempt = new MomoPaymentStore.Attempt(targetId, tx.getTransactionCode(), amount, info, tx.getStatus());
                var result = vnpayPaymentService.reconcilePendingSystem(attempt);
                log.info("Auto-reconciled VNPay tx {} -> {}", tx.getTransactionCode(), result.status());
            } catch (Exception ex) {
                log.debug("Skipped auto-reconcile for VNPay tx {}: {}", tx.getTransactionCode(), ex.getMessage());
            }
        }
    }
}
