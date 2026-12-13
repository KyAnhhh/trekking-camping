package com.trekkingcamping.backend.module.gear.service;

import com.trekkingcamping.backend.module.gear.dto.AiGearSuggestionDto;
import com.trekkingcamping.backend.module.gear.dto.AiGearSuggestionRequest;
import com.trekkingcamping.backend.module.gear.dto.GearItemDto;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
public class GearAiSuggestionService {

    private static final Map<String, List<String>> TAG_KEYWORDS = new LinkedHashMap<>();

    static {
        TAG_KEYWORDS.put("giay-leo-nui", List.of("giày", "boot", "shoe", "footwear"));
        TAG_KEYWORDS.put("gay-trekking", List.of("gậy", "pole", "stick"));
        TAG_KEYWORDS.put("leu-trai", List.of("lều", "tent", "shelter"));
        TAG_KEYWORDS.put("tui-ngu", List.of("túi ngủ", "sleeping bag"));
        TAG_KEYWORDS.put("tas-gunung", List.of("balo", "ba lô", "backpack"));
        TAG_KEYWORDS.put("alat-penerangan", List.of("đèn", "headlamp", "flashlight"));
        TAG_KEYWORDS.put("jaket", List.of("áo khoác", "áo gió", "áo ấm", "jacket", "shell"));
        TAG_KEYWORDS.put("air-mineral", List.of("bình nước", "túi nước", "nước uống", "hydration", "water bottle"));
        TAG_KEYWORDS.put("hop-y-te", List.of("y tế", "sơ cứu", "first-aid", "first aid", "chống vắt"));
        TAG_KEYWORDS.put("tham-cach-nhiet", List.of("thảm", "lót lều", "sleeping pad"));
    }

    private final GearInventoryService inventoryService;

    public GearAiSuggestionService(GearInventoryService inventoryService) {
        this.inventoryService = inventoryService;
    }

    @Transactional(readOnly = true)
    public List<AiGearSuggestionDto> suggestForMissingItems(AiGearSuggestionRequest request) {
        if (request == null || request.missingItems() == null || request.missingItems().isEmpty()) {
            return List.of();
        }

        List<GearItemDto> catalog = inventoryService.listGears(
                null, null, request.startDate(), request.endDate());

        Map<String, GearItemDto> byAiTag = new HashMap<>();
        for (GearItemDto item : catalog) {
            if (item.aiTag() != null && !item.aiTag().isBlank()
                    && (item.availableStock() == null || item.availableStock() > 0)) {
                byAiTag.putIfAbsent(item.aiTag().toLowerCase(Locale.ROOT), item);
            }
        }

        List<AiGearSuggestionDto> suggestions = new ArrayList<>();
        Set<Long> addedIds = new HashSet<>();

        for (String missingText : request.missingItems()) {
            if (missingText == null || missingText.isBlank()) continue;
            String lower = missingText.toLowerCase(Locale.ROOT);

            for (var entry : TAG_KEYWORDS.entrySet()) {
                String tag = entry.getKey();
                boolean matched = entry.getValue().stream().anyMatch(lower::contains);
                if (matched && byAiTag.containsKey(tag)) {
                    GearItemDto gear = byAiTag.get(tag);
                    if (addedIds.add(gear.id())) {
                        suggestions.add(new AiGearSuggestionDto(missingText, gear));
                    }
                }
            }
        }

        return suggestions;
    }
}
