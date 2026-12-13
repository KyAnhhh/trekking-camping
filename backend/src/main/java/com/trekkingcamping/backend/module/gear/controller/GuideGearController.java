package com.trekkingcamping.backend.module.gear.controller;

import com.trekkingcamping.backend.common.dto.ApiResponse;
import com.trekkingcamping.backend.module.gear.dto.GearInspectionRequest;
import com.trekkingcamping.backend.module.gear.dto.GearRentalOrderDto;
import com.trekkingcamping.backend.module.gear.service.GearOperationsService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/guide")
public class GuideGearController {

    private final GearOperationsService operationsService;

    public GuideGearController(GearOperationsService operationsService) {
        this.operationsService = operationsService;
    }

    @GetMapping("/schedules/{scheduleId}/gears")
    public ApiResponse<List<Map<String, Object>>> listScheduleGears(
            @AuthenticationPrincipal String email,
            @PathVariable Long scheduleId) {
        return new ApiResponse<>(1000, "Thành công", operationsService.getScheduleGearOrders(email, scheduleId));
    }

    @PostMapping("/gear-rentals/{orderId}/deliver")
    public ApiResponse<GearRentalOrderDto> deliver(
            @AuthenticationPrincipal String email,
            @PathVariable Long orderId) {
        return new ApiResponse<>(1000, "Đã xác nhận bàn giao đồ", operationsService.markDelivered(email, orderId));
    }

    @PostMapping("/gear-rentals/{orderId}/inspect")
    public ApiResponse<GearRentalOrderDto> inspect(
            @AuthenticationPrincipal String email,
            @PathVariable Long orderId,
            @RequestBody(required = false) GearInspectionRequest request) {
        return new ApiResponse<>(1000, "Đã nghiệm thu hoàn trả & tính hoàn cọc", operationsService.inspectAndSettle(email, orderId, request));
    }
}
