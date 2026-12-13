package com.trekkingcamping.backend.module.gear.dto;

import java.util.List;

public record AvailabilityCheckResponse(
        boolean available,
        List<ItemStatus> details
) {
    public record ItemStatus(
            Long gearItemId,
            Long gearVariantId,
            String gearName,
            String variantLabel,
            Integer requestedQuantity,
            Integer availableStock,
            boolean sufficient
    ) {}
}
