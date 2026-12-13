package com.trekkingcamping.backend.module.admin.controller;

import com.trekkingcamping.backend.common.dto.ApiResponse;
import com.trekkingcamping.backend.module.admin.service.AdminOperationsService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/payments")
public class AdminPaymentController {

    private final AdminOperationsService service;

    public AdminPaymentController(AdminOperationsService service) {
        this.service = service;
    }

    @PostMapping("/{transactionId}/confirm-refund")
    public ApiResponse<AdminOperationsService.PaymentRow> confirmRefund(
            @AuthenticationPrincipal String email,
            @PathVariable Long transactionId,
            @RequestBody(required = false) AdminOperationsService.ConfirmRefundInput input) {
        return new ApiResponse<>(1000, "Đã xác nhận hoàn tiền", service.confirmRefund(email, transactionId, input));
    }
}
