package com.trekkingcamping.backend.module.gear.dto;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

public record GearReviewDto(
        Long gearItemId,
        Double avgRating,
        Integer totalReviews,
        Map<String, Integer> fitCounts,
        List<ReviewRow> reviews
) {
    public record ReviewRow(
            Long id,
            String authorName,
            Integer rating,
            String fitFeedback,
            String comment,
            LocalDateTime createdAt
    ) {}

    public record CreateReviewRequest(
            Long rentalOrderId,
            Integer rating,
            String fitFeedback,
            String comment
    ) {}
}
