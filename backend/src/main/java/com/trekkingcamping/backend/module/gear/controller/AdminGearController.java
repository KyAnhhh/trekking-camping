package com.trekkingcamping.backend.module.gear.controller;

import com.trekkingcamping.backend.common.dto.ApiResponse;
import com.trekkingcamping.backend.module.gear.dto.GearBundleDto;
import com.trekkingcamping.backend.module.gear.dto.GearInspectionRequest;
import com.trekkingcamping.backend.module.gear.dto.GearItemDto;
import com.trekkingcamping.backend.module.gear.dto.GearRentalOrderDto;
import com.trekkingcamping.backend.module.gear.dto.SaveGearBundleRequest;
import com.trekkingcamping.backend.module.gear.dto.SaveGearItemRequest;
import com.trekkingcamping.backend.module.gear.service.GearBundleService;
import com.trekkingcamping.backend.module.gear.service.GearImageStorage;
import com.trekkingcamping.backend.module.gear.service.GearOperationsService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
public class AdminGearController {

    private final GearOperationsService operationsService;
    private final GearImageStorage imageStorage;
    private final GearBundleService bundleService;

    public AdminGearController(
            GearOperationsService operationsService,
            GearImageStorage imageStorage,
            GearBundleService bundleService) {
        this.operationsService = operationsService;
        this.imageStorage = imageStorage;
        this.bundleService = bundleService;
    }

    @GetMapping("/gears")
    public ApiResponse<List<GearItemDto>> listAllGears() {
        return new ApiResponse<>(1000, "Thành công", operationsService.listAllGearsForAdmin());
    }

    @PostMapping("/gears")
    public ApiResponse<GearItemDto> createGear(@RequestBody SaveGearItemRequest request) {
        return new ApiResponse<>(1000, "Thêm vật dụng thành công", operationsService.createGear(request));
    }

    @PutMapping("/gears/{id}")
    public ApiResponse<GearItemDto> updateGear(@PathVariable Long id, @RequestBody SaveGearItemRequest request) {
        return new ApiResponse<>(1000, "Cập nhật vật dụng thành công", operationsService.updateGear(id, request));
    }

    @GetMapping("/gear-bundles")
    public ApiResponse<List<GearBundleDto>> listAllBundles() {
        return new ApiResponse<>(1000, "Thành công", bundleService.listAllBundlesForAdmin());
    }

    @PostMapping("/gear-bundles")
    public ApiResponse<GearBundleDto> createBundle(@RequestBody SaveGearBundleRequest request) {
        return new ApiResponse<>(1000, "Tạo combo thành công", bundleService.createBundle(request));
    }

    @PutMapping("/gear-bundles/{id}")
    public ApiResponse<GearBundleDto> updateBundle(@PathVariable Long id, @RequestBody SaveGearBundleRequest request) {
        return new ApiResponse<>(1000, "Cập nhật combo thành công", bundleService.updateBundle(id, request));
    }

    @DeleteMapping("/gear-bundles/{id}")
    public ApiResponse<Void> deleteBundle(@PathVariable Long id) {
        bundleService.deleteBundle(id);
        return new ApiResponse<>(1000, "Đã xóa combo", null);
    }

    @PostMapping("/gears/upload-image")
    public ApiResponse<Map<String, String>> uploadImage(@RequestParam("file") MultipartFile file) throws IOException {
        String imageUrl = imageStorage.save(file);
        return new ApiResponse<>(1000, "Tải ảnh thành công", Map.of("imageUrl", imageUrl));
    }

    @PostMapping("/gears/import")
    public ApiResponse<Map<String, Object>> importGears(@RequestBody List<SaveGearItemRequest> items) {
        return new ApiResponse<>(1000, "Import kho đồ thành công", operationsService.importGears(items));
    }

    @GetMapping("/gear-rentals")
    public ApiResponse<List<GearRentalOrderDto>> listAllOrders(@RequestParam(required = false) String status) {
        return new ApiResponse<>(1000, "Thành công", operationsService.listAllOrdersForAdmin(status));
    }

    @GetMapping("/gear-rentals/stats")
    public ApiResponse<Map<String, Object>> getStats() {
        return new ApiResponse<>(1000, "Thành công", operationsService.getGearRentalStats());
    }

    @GetMapping("/gear-rentals/by-code/{orderCode}")
    public ApiResponse<GearRentalOrderDto> getOrderByCode(@PathVariable String orderCode) {
        return new ApiResponse<>(1000, "Thành công", operationsService.findOrderByCodeForAdmin(orderCode));
    }

    public record DeliverOrderRequest(List<String> deliveryPhotos) {}

    @PostMapping("/gear-rentals/{orderId}/deliver")
    public ApiResponse<GearRentalOrderDto> deliver(
            @AuthenticationPrincipal String email,
            @PathVariable Long orderId,
            @RequestBody(required = false) DeliverOrderRequest request) {
        return new ApiResponse<>(1000, "Đã xác nhận bàn giao đồ",
                operationsService.markDelivered(email, orderId, request != null ? request.deliveryPhotos() : null));
    }

    @PostMapping("/gear-rentals/{orderId}/no-show")
    public ApiResponse<GearRentalOrderDto> markNoShow(
            @AuthenticationPrincipal String email,
            @PathVariable Long orderId) {
        return new ApiResponse<>(1000, "Đã đánh dấu khách không đến nhận đồ", operationsService.markNoShow(email, orderId));
    }

    @GetMapping("/gears/{id}/logs")
    public ApiResponse<List<Map<String, Object>>> getInventoryLogs(@PathVariable Long id) {
        return new ApiResponse<>(1000, "Thành công", operationsService.getGearInventoryLogs(id));
    }

    public record AdjustStockRequest(Long variantId, Integer delta, String changeType, String reason, Long supplierId, java.math.BigDecimal unitCost) {}

    @PostMapping("/gears/{id}/adjust-stock")
    public ApiResponse<GearItemDto> adjustStock(
            @AuthenticationPrincipal String email,
            @PathVariable Long id,
            @RequestBody AdjustStockRequest request) {
        int delta = request != null && request.delta() != null ? request.delta() : 0;
        return new ApiResponse<>(1000, "Đã cập nhật tồn kho",
                operationsService.adjustGearStock(
                        email,
                        id,
                        request != null ? request.variantId() : null,
                        delta,
                        request != null ? request.changeType() : "ADJUSTMENT",
                        request != null ? request.reason() : null,
                        request != null ? request.supplierId() : null,
                        request != null ? request.unitCost() : null));
    }

    @GetMapping("/gear-suppliers")
    public ApiResponse<List<com.trekkingcamping.backend.module.gear.entity.GearSupplier>> listSuppliers() {
        return new ApiResponse<>(1000, "Thành công", operationsService.listSuppliers());
    }

    @PostMapping("/gear-suppliers")
    public ApiResponse<com.trekkingcamping.backend.module.gear.entity.GearSupplier> createSupplier(
            @RequestBody com.trekkingcamping.backend.module.gear.entity.GearSupplier req) {
        return new ApiResponse<>(1000, "Đã thêm nhà cung cấp", operationsService.createSupplier(req));
    }

    @PutMapping("/gear-suppliers/{id}")
    public ApiResponse<com.trekkingcamping.backend.module.gear.entity.GearSupplier> updateSupplier(
            @PathVariable Long id,
            @RequestBody com.trekkingcamping.backend.module.gear.entity.GearSupplier req) {
        return new ApiResponse<>(1000, "Đã cập nhật nhà cung cấp", operationsService.updateSupplier(id, req));
    }

    @PostMapping("/gear-rentals/{orderId}/inspect")
    public ApiResponse<GearRentalOrderDto> inspect(
            @AuthenticationPrincipal String email,
            @PathVariable Long orderId,
            @RequestBody(required = false) GearInspectionRequest request) {
        return new ApiResponse<>(1000, "Đã nghiệm thu hoàn trả & tính hoàn cọc", operationsService.inspectAndSettle(email, orderId, request));
    }

    public record DepositRefundRequest(java.math.BigDecimal refundAmount, String refundReferenceCode, String refundNote) {}

    @PostMapping("/gear-rentals/{orderId}/confirm-deposit-refund")
    public ApiResponse<GearRentalOrderDto> confirmDepositRefund(
            @AuthenticationPrincipal String email,
            @PathVariable Long orderId,
            @RequestBody(required = false) DepositRefundRequest request) {
        return new ApiResponse<>(1000, "Đã xác nhận hoàn cọc cho khách",
                operationsService.confirmDepositRefund(
                        email,
                        orderId,
                        request != null ? request.refundAmount() : null,
                        request != null ? request.refundReferenceCode() : null,
                        request != null ? request.refundNote() : null));
    }
}
