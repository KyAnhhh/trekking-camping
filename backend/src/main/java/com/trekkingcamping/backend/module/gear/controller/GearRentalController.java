package com.trekkingcamping.backend.module.gear.controller;

import com.trekkingcamping.backend.common.dto.ApiResponse;
import com.trekkingcamping.backend.module.gear.dto.AvailabilityCheckRequest;
import com.trekkingcamping.backend.module.gear.dto.AvailabilityCheckResponse;
import com.trekkingcamping.backend.module.gear.dto.CreateRentalOrderRequest;
import com.trekkingcamping.backend.module.gear.dto.GearRentalOrderDto;
import com.trekkingcamping.backend.module.gear.service.GearInventoryService;
import com.trekkingcamping.backend.module.gear.service.GearRentalService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/gear-rentals")
public class GearRentalController {

    private final GearInventoryService inventoryService;
    private final GearRentalService rentalService;

    public GearRentalController(GearInventoryService inventoryService,
                                GearRentalService rentalService) {
        this.inventoryService = inventoryService;
        this.rentalService = rentalService;
    }

    @PostMapping("/check-availability")
    public ApiResponse<AvailabilityCheckResponse> checkAvailability(@RequestBody AvailabilityCheckRequest request) {
        return new ApiResponse<>(1000, "Thành công", inventoryService.checkAvailability(request));
    }

    @PostMapping
    public ApiResponse<GearRentalOrderDto> createOrder(
            @AuthenticationPrincipal String email,
            @RequestBody CreateRentalOrderRequest request) {
        return new ApiResponse<>(1000, "Tạo đơn thuê đồ thành công", rentalService.createRentalOrder(email, request));
    }

    @GetMapping("/my-orders")
    public ApiResponse<List<GearRentalOrderDto>> myOrders(@AuthenticationPrincipal String email) {
        return new ApiResponse<>(1000, "Thành công", rentalService.getMyOrders(email));
    }

    @GetMapping("/{id}")
    public ApiResponse<GearRentalOrderDto> orderDetail(
            @AuthenticationPrincipal String email,
            @PathVariable Long id) {
        return new ApiResponse<>(1000, "Thành công", rentalService.getOrderDetail(email, id));
    }

    public record CancelRentalRequest(String refundBankName, String refundAccountNumber, String refundAccountName) {}

    @PostMapping("/{id}/cancel")
    public ApiResponse<GearRentalOrderDto> cancelOrder(
            @AuthenticationPrincipal String email,
            @PathVariable Long id,
            @RequestBody(required = false) CancelRentalRequest request) {
        return new ApiResponse<>(1000, "Đã hủy đơn thuê đồ", rentalService.cancelRentalOrder(
                email,
                id,
                request != null ? request.refundBankName() : null,
                request != null ? request.refundAccountNumber() : null,
                request != null ? request.refundAccountName() : null
        ));
    }

    public record ExtendRequest(java.time.LocalDate newEndDate) {}

    @PostMapping("/{id}/extend")
    public ApiResponse<GearRentalOrderDto> extendOrder(
            @AuthenticationPrincipal String email,
            @PathVariable Long id,
            @RequestBody ExtendRequest request) {
        return new ApiResponse<>(1000, "Đã gia hạn đơn thuê đồ",
                rentalService.extendRentalOrder(email, id, request != null ? request.newEndDate() : null));
    }
}
