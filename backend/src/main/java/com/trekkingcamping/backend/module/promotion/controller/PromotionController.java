package com.trekkingcamping.backend.module.promotion.controller;

import com.trekkingcamping.backend.common.dto.ApiResponse;
import com.trekkingcamping.backend.module.promotion.entity.PromotionVoucher;
import com.trekkingcamping.backend.module.promotion.service.PromotionService;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;

@RestController
public class PromotionController {

    private final PromotionService promotionService;

    public PromotionController(PromotionService promotionService) {
        this.promotionService = promotionService;
    }

    public record ValidateRequest(String code, String scope, BigDecimal orderAmount) {}

    @GetMapping("/api/promotions")
    public ApiResponse<List<PromotionVoucher>> listPublic(@RequestParam(required = false) String scope) {
        return new ApiResponse<>(1000, "Thành công", promotionService.listPublicVouchers(scope));
    }

    @PostMapping("/api/promotions/validate")
    public ApiResponse<PromotionService.ValidateVoucherResult> validate(@RequestBody ValidateRequest req) {
        return new ApiResponse<>(1000, "Mã giảm giá hợp lệ",
                promotionService.validateVoucher(
                        req != null ? req.code() : null,
                        req != null ? req.scope() : "ALL",
                        req != null ? req.orderAmount() : BigDecimal.ZERO));
    }

    @GetMapping("/api/admin/promotions")
    public ApiResponse<List<PromotionVoucher>> listAdmin() {
        return new ApiResponse<>(1000, "Thành công", promotionService.listAllForAdmin());
    }

    @PostMapping("/api/admin/promotions")
    public ApiResponse<PromotionVoucher> create(@RequestBody PromotionService.SaveVoucherRequest req) {
        return new ApiResponse<>(1000, "Tạo mã giảm giá thành công", promotionService.createVoucher(req));
    }

    @PutMapping("/api/admin/promotions/{id}")
    public ApiResponse<PromotionVoucher> update(@PathVariable Long id, @RequestBody PromotionService.SaveVoucherRequest req) {
        return new ApiResponse<>(1000, "Cập nhật mã giảm giá thành công", promotionService.updateVoucher(id, req));
    }

    @PostMapping("/api/admin/promotions/{id}/toggle")
    public ApiResponse<PromotionVoucher> toggle(@PathVariable Long id) {
        return new ApiResponse<>(1000, "Đã đổi trạng thái mã giảm giá", promotionService.toggleActive(id));
    }
}
