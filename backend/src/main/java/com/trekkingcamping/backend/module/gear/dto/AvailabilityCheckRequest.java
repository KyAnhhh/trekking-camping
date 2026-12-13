package com.trekkingcamping.backend.module.gear.dto;

import java.time.LocalDate;
import java.util.List;

public record AvailabilityCheckRequest(
        LocalDate startDate,
        LocalDate endDate,
        List<CreateRentalOrderRequest.ItemRequest> items
) {}
