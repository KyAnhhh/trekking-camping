package com.trekkingcamping.backend.module.gear.dto;

import java.math.BigDecimal;
import java.util.List;

public record GearBundleDto(
        Long id,
        String code,
        String name,
        String description,
        Integer discountPercent,
        Boolean isActive,
        List<BundleItemDto> items
) {
    public record BundleItemDto(
            Long gearItemId,
            String gearCode,
            String gearName,
            String imageUrl,
            BigDecimal rentalPricePerDay,
            Integer quantity,
            List<GearVariantDto> variants
    ) {}
}
