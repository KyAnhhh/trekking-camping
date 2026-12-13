package com.trekkingcamping.backend.module.gear.dto;

import java.math.BigDecimal;

public record GearVariantDto(
        Long id,
        String sku,
        String label,
        BigDecimal rentalPricePerDay,
        BigDecimal depositFee,
        Integer totalStock,
        Integer availableStock,
        String conditionStatus,
        Boolean isActive,
        Integer sortOrder
) {}
