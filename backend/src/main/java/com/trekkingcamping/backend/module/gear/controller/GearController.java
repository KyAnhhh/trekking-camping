package com.trekkingcamping.backend.module.gear.controller;

import com.trekkingcamping.backend.common.dto.ApiResponse;
import com.trekkingcamping.backend.module.gear.dto.AiGearSuggestionDto;
import com.trekkingcamping.backend.module.gear.dto.AiGearSuggestionRequest;
import com.trekkingcamping.backend.module.gear.dto.GearBundleDto;
import com.trekkingcamping.backend.module.gear.dto.GearItemDto;
import com.trekkingcamping.backend.module.gear.dto.GearReviewDto;
import com.trekkingcamping.backend.module.gear.service.GearAiSuggestionService;
import com.trekkingcamping.backend.module.gear.service.GearBundleService;
import com.trekkingcamping.backend.module.gear.service.GearInventoryService;
import com.trekkingcamping.backend.module.gear.service.GearReviewService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/gears")
public class GearController {

    private final GearInventoryService inventoryService;
    private final GearAiSuggestionService aiSuggestionService;
    private final GearBundleService bundleService;
    private final GearReviewService reviewService;

    public GearController(GearInventoryService inventoryService,
                          GearAiSuggestionService aiSuggestionService,
                          GearBundleService bundleService,
                          GearReviewService reviewService) {
        this.inventoryService = inventoryService;
        this.aiSuggestionService = aiSuggestionService;
        this.bundleService = bundleService;
        this.reviewService = reviewService;
    }

    @GetMapping("/bundles")
    public ApiResponse<List<GearBundleDto>> listBundles(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        return new ApiResponse<>(1000, "Thành công", bundleService.listActiveBundles(startDate, endDate));
    }

    @GetMapping("/{id}/reviews")
    public ApiResponse<GearReviewDto> getReviews(@PathVariable Long id) {
        return new ApiResponse<>(1000, "Thành công", reviewService.getReviewsForGear(id));
    }

    @PostMapping("/{id}/reviews")
    public ApiResponse<GearReviewDto.ReviewRow> createReview(
            @AuthenticationPrincipal String email,
            @PathVariable Long id,
            @RequestBody GearReviewDto.CreateReviewRequest request) {
        return new ApiResponse<>(1000, "Gửi đánh giá trang bị thành công", reviewService.createReview(email, id, request));
    }

    @GetMapping
    public ApiResponse<List<GearItemDto>> listGears(
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        return new ApiResponse<>(1000, "Thành công",
                inventoryService.listGears(category, keyword, startDate, endDate));
    }

    @GetMapping("/{id}")
    public ApiResponse<GearItemDto> getGearDetail(
            @PathVariable Long id,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        return new ApiResponse<>(1000, "Thành công",
                inventoryService.getGearDetail(id, startDate, endDate));
    }

    @PostMapping("/ai-suggestions")
    public ApiResponse<List<AiGearSuggestionDto>> aiSuggestions(@RequestBody AiGearSuggestionRequest request) {
        return new ApiResponse<>(1000, "Thành công", aiSuggestionService.suggestForMissingItems(request));
    }
}
