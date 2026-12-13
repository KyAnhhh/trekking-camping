package com.trekkingcamping.backend.module.gear.dto;

import java.time.LocalDate;
import java.util.List;

public record AiGearSuggestionRequest(
        List<String> missingItems,
        LocalDate startDate,
        LocalDate endDate
) {}
