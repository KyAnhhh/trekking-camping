package com.trekkingcamping.backend.module.gear.service;

import com.trekkingcamping.backend.module.gear.dto.AvailabilityCheckRequest;
import com.trekkingcamping.backend.module.gear.dto.AvailabilityCheckResponse;
import com.trekkingcamping.backend.module.gear.dto.GearItemDto;
import com.trekkingcamping.backend.module.gear.dto.GearVariantDto;
import com.trekkingcamping.backend.module.gear.entity.GearItem;
import com.trekkingcamping.backend.module.gear.entity.GearVariant;
import com.trekkingcamping.backend.module.gear.repository.GearItemRepository;
import com.trekkingcamping.backend.module.gear.repository.GearRentalItemRepository;
import com.trekkingcamping.backend.module.gear.repository.GearVariantRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.*;

@Service
public class GearInventoryService {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    private final GearItemRepository gearItemRepository;
    private final GearVariantRepository gearVariantRepository;
    private final GearRentalItemRepository gearRentalItemRepository;

    public GearInventoryService(GearItemRepository gearItemRepository,
                                GearVariantRepository gearVariantRepository,
                                GearRentalItemRepository gearRentalItemRepository) {
        this.gearItemRepository = gearItemRepository;
        this.gearVariantRepository = gearVariantRepository;
        this.gearRentalItemRepository = gearRentalItemRepository;
    }

    @Transactional(readOnly = true)
    public List<GearItemDto> listGears(String category, String keyword, LocalDate startDate, LocalDate endDate) {
        LocalDate[] range = normalizeDateRange(startDate, endDate);
        LocalDateTime now = LocalDateTime.now();

        List<GearItem> allActive = gearItemRepository.findByIsActiveTrueOrderByIdAsc();
        Map<Long, Integer> variantReservedMap = fetchReservedByVariantBatch(range[0], range[1], now);

        String catFilter = category == null ? "" : category.trim().toUpperCase(Locale.ROOT);
        String kwFilter = keyword == null ? "" : keyword.trim().toLowerCase(Locale.ROOT);

        return allActive.stream()
                .filter(g -> catFilter.isEmpty() || "ALL".equals(catFilter) || catFilter.equalsIgnoreCase(g.getCategory()))
                .filter(g -> kwFilter.isEmpty()
                        || (g.getName() != null && g.getName().toLowerCase(Locale.ROOT).contains(kwFilter))
                        || (g.getDescription() != null && g.getDescription().toLowerCase(Locale.ROOT).contains(kwFilter))
                        || (g.getCode() != null && g.getCode().toLowerCase(Locale.ROOT).contains(kwFilter)))
                .map(g -> toDto(g, variantReservedMap))
                .toList();
    }

    @Transactional(readOnly = true)
    public GearItemDto getGearDetail(Long id, LocalDate startDate, LocalDate endDate) {
        LocalDate[] range = normalizeDateRange(startDate, endDate);
        GearItem item = gearItemRepository.findById(id)
                .filter(g -> Boolean.TRUE.equals(g.getIsActive()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy vật dụng dã ngoại."));
        Map<Long, Integer> variantReservedMap = fetchReservedByVariantBatch(range[0], range[1], LocalDateTime.now());
        return toDto(item, variantReservedMap);
    }

    @Transactional(readOnly = true)
    public AvailabilityCheckResponse checkAvailability(AvailabilityCheckRequest request) {
        if (request == null || request.items() == null || request.items().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Danh sách vật dụng kiểm tra không được trống.");
        }
        LocalDate[] range = validateExplicitDateRange(request.startDate(), request.endDate());
        LocalDateTime now = LocalDateTime.now();
        Map<Long, Integer> variantReservedMap = fetchReservedByVariantBatch(range[0], range[1], now);

        List<AvailabilityCheckResponse.ItemStatus> details = new ArrayList<>();
        boolean allAvailable = true;

        for (var reqItem : request.items()) {
            if (reqItem.quantity() == null || reqItem.quantity() <= 0) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Số lượng vật dụng không hợp lệ.");
            }
            GearVariant variant = resolveVariant(reqItem.gearVariantId(), reqItem.gearItemId());
            GearItem gear = variant.getGearItem();
            if (!Boolean.TRUE.equals(gear.getIsActive())) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Vật dụng '" + gear.getName() + "' hiện không khả dụng.");
            }

            int available = computeVariantAvailable(variant, variantReservedMap.getOrDefault(variant.getId(), 0));
            boolean sufficient = available >= reqItem.quantity();
            if (!sufficient) {
                allAvailable = false;
            }
            details.add(new AvailabilityCheckResponse.ItemStatus(
                    gear.getId(),
                    variant.getId(),
                    gear.getName(),
                    variant.getLabel(),
                    reqItem.quantity(),
                    available,
                    sufficient
            ));
        }

        return new AvailabilityCheckResponse(allAvailable, details);
    }

    public int getAvailableStockForVariant(GearVariant variant, LocalDate startDate, LocalDate endDate) {
        if (!Boolean.TRUE.equals(variant.getIsActive()) || "MAINTENANCE".equalsIgnoreCase(variant.getConditionStatus())) {
            return 0;
        }
        int bufferDays = variant.getGearItem() != null && variant.getGearItem().getTurnaroundDays() != null
                ? Math.max(0, variant.getGearItem().getTurnaroundDays()) : 1;
        LocalDate effectiveStart = startDate.minusDays(bufferDays);
        Long reserved = gearRentalItemRepository.sumReservedQuantityByVariant(
                variant.getId(), effectiveStart, endDate, LocalDateTime.now());
        int reservedInt = reserved == null ? 0 : reserved.intValue();
        return Math.max(0, variant.getTotalStock() - reservedInt);
    }

    public LocalDate[] normalizeDateRange(LocalDate startDate, LocalDate endDate) {
        LocalDate today = LocalDate.now(VN_ZONE);
        LocalDate start = startDate != null ? startDate : today;
        LocalDate end = endDate != null ? endDate : start;
        if (end.isBefore(start)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ngày trả đồ không được trước ngày nhận đồ.");
        }
        return new LocalDate[]{start, end};
    }

    public LocalDate[] validateExplicitDateRange(LocalDate startDate, LocalDate endDate) {
        if (startDate == null || endDate == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Vui lòng chọn đầy đủ ngày nhận và ngày trả đồ.");
        }
        LocalDate today = LocalDate.now(VN_ZONE);
        if (startDate.isBefore(today)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ngày nhận đồ không được nằm trong quá khứ.");
        }
        if (endDate.isBefore(startDate)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ngày trả đồ không được trước ngày nhận đồ.");
        }
        return new LocalDate[]{startDate, endDate};
    }

    private GearVariant resolveVariant(Long gearVariantId, Long gearItemId) {
        if (gearVariantId != null) {
            return gearVariantRepository.findById(gearVariantId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                            "Không tìm thấy biến thể ID " + gearVariantId));
        }
        if (gearItemId == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Thiếu mã biến thể vật dụng.");
        }
        List<GearVariant> variants = gearVariantRepository.findByGearItemIdOrderBySortOrderAscIdAsc(gearItemId).stream()
                .filter(v -> Boolean.TRUE.equals(v.getIsActive()))
                .toList();
        if (variants.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Vật dụng ID " + gearItemId + " chưa có biến thể khả dụng.");
        }
        return variants.get(0);
    }

    public Map<Long, Integer> fetchReservedByVariantBatch(LocalDate startDate, LocalDate endDate, LocalDateTime now) {
        Map<Long, Integer> reservedMap = new HashMap<>();
        LocalDate effectiveStart = startDate.minusDays(1);
        List<Object[]> rows = gearRentalItemRepository.sumReservedQuantitiesByVariantBatch(effectiveStart, endDate, now);
        for (Object[] row : rows) {
            Long id = ((Number) row[0]).longValue();
            int qty = ((Number) row[1]).intValue();
            reservedMap.put(id, qty);
        }
        return reservedMap;
    }

    private int computeVariantAvailable(GearVariant v, int reserved) {
        if (!Boolean.TRUE.equals(v.getIsActive()) || "MAINTENANCE".equalsIgnoreCase(v.getConditionStatus())) {
            return 0;
        }
        return Math.max(0, (v.getTotalStock() != null ? v.getTotalStock() : 0) - reserved);
    }

    public GearItemDto toDto(GearItem g, Map<Long, Integer> variantReservedMap) {
        List<GearVariant> activeVariants = g.getVariants() == null ? List.of() : g.getVariants().stream()
                .filter(v -> Boolean.TRUE.equals(v.getIsActive()))
                .toList();

        List<GearVariantDto> variantDtos = activeVariants.stream()
                .map(v -> new GearVariantDto(
                        v.getId(),
                        v.getSku(),
                        v.getLabel(),
                        v.getRentalPricePerDay(),
                        v.getDepositFee(),
                        v.getTotalStock(),
                        computeVariantAvailable(v, variantReservedMap.getOrDefault(v.getId(), 0)),
                        v.getConditionStatus() != null ? v.getConditionStatus() : "NEW",
                        v.getIsActive(),
                        v.getSortOrder()
                ))
                .toList();

        int totalStock = variantDtos.stream().mapToInt(v -> v.totalStock() != null ? v.totalStock() : 0).sum();
        int availableStock = variantDtos.stream().mapToInt(v -> v.availableStock() != null ? v.availableStock() : 0).sum();

        BigDecimal minPrice = variantDtos.stream()
                .map(GearVariantDto::rentalPricePerDay)
                .filter(Objects::nonNull)
                .min(BigDecimal::compareTo)
                .orElse(g.getMinRentalPricePerDay() != null ? g.getMinRentalPricePerDay() : g.getRentalPricePerDay());

        BigDecimal maxPrice = variantDtos.stream()
                .map(GearVariantDto::rentalPricePerDay)
                .filter(Objects::nonNull)
                .max(BigDecimal::compareTo)
                .orElse(g.getMaxRentalPricePerDay() != null ? g.getMaxRentalPricePerDay() : minPrice);

        BigDecimal minDeposit = variantDtos.stream()
                .map(GearVariantDto::depositFee)
                .filter(Objects::nonNull)
                .min(BigDecimal::compareTo)
                .orElse(g.getDepositFee());

        List<String> variantLabels = variantDtos.stream().map(GearVariantDto::label).toList();
        boolean hasMultiple = variantDtos.size() > 1;

        return new GearItemDto(
                g.getId(),
                g.getCode(),
                g.getName(),
                g.getCategory(),
                g.getAiTag(),
                g.getDescription(),
                g.getSpecifications(),
                g.getImageUrl(),
                minPrice,
                minDeposit,
                totalStock > 0 || !variantDtos.isEmpty() ? totalStock : g.getTotalStock(),
                availableStock,
                g.getIsActive(),
                g.getConditionStatus() != null ? g.getConditionStatus() : "NEW",
                g.getExpiryDate(),
                g.getTurnaroundDays() != null ? g.getTurnaroundDays() : 1,
                minPrice,
                maxPrice,
                hasMultiple,
                variantLabels,
                variantDtos
        );
    }
}
