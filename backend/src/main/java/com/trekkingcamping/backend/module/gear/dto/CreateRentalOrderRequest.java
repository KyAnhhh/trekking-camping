package com.trekkingcamping.backend.module.gear.dto;

import java.time.LocalDate;
import java.util.List;

public record CreateRentalOrderRequest(
        Long bookingId,
        LocalDate startDate,
        LocalDate endDate,
        String pickupMethod,
        String pickupLocation,
        String pickupNote,
        String shippingAddress,
        String recipientPhone,
        String voucherCode,
        List<ItemRequest> items
) {
    public record ItemRequest(Long gearItemId, Long gearVariantId, Integer quantity) {}
}
