package com.trekkingcamping.backend.module.gear.dto;

import java.math.BigDecimal;
import java.util.List;

public record GearInspectionRequest(
        List<ItemInspection> items,
        List<String> inspectionPhotos,
        BigDecimal lateFeeAmount
) {
    public record ItemInspection(
            Long rentalItemId,
            String returnCondition, // INTACT, DAMAGED, LOST
            BigDecimal deductionAmount,
            String inspectionNote
    ) {}
}
