package com.trekkingcamping.backend.module.gear.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record SaveGearItemRequest(
        String code,
        String name,
        String category,
        String aiTag,
        String description,
        String specifications,
        String imageUrl,
        BigDecimal rentalPricePerDay,
        BigDecimal depositFee,
        Integer totalStock,
        Boolean isActive,
        String conditionStatus,
        LocalDate expiryDate,
        Integer turnaroundDays,
        List<SaveGearVariantRequest> variants
) {
    public record SaveGearVariantRequest(
            Long id,
            String sku,
            String label,
            BigDecimal rentalPricePerDay,
            BigDecimal depositFee,
            Integer totalStock,
            String conditionStatus,
            Boolean isActive,
            Integer sortOrder
    ) {}
}
