package com.trekkingcamping.backend.module.gear.dto;

public record AiGearSuggestionDto(
        String matchedMissingText,
        GearItemDto gearItem
) {}
