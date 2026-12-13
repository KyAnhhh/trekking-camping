package com.trekkingcamping.backend.module.gear.dto;

import java.util.List;

public record SaveGearBundleRequest(
        String code,
        String name,
        String description,
        Integer discountPercent,
        Boolean isActive,
        List<ItemRequest> items
) {
    public record ItemRequest(
            Long gearItemId,
            Integer quantity
    ) {}
}
