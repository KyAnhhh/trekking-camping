package com.trekkingcamping.backend.module.gear.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record GearItemDto(
        Long id,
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
        Integer availableStock,
        Boolean isActive,
        String conditionStatus,
        LocalDate expiryDate,
        Integer turnaroundDays,
        BigDecimal minPrice,
        BigDecimal maxPrice,
        Boolean hasMultipleVariants,
        List<String> variantLabels,
        List<GearVariantDto> variants
) {}
