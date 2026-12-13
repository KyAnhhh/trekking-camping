package com.trekkingcamping.backend.module.gear.service;

import com.trekkingcamping.backend.module.gear.dto.GearBundleDto;
import com.trekkingcamping.backend.module.gear.dto.GearItemDto;
import com.trekkingcamping.backend.module.gear.dto.SaveGearBundleRequest;
import com.trekkingcamping.backend.module.gear.entity.GearBundle;
import com.trekkingcamping.backend.module.gear.entity.GearBundleItem;
import com.trekkingcamping.backend.module.gear.entity.GearItem;
import com.trekkingcamping.backend.module.gear.repository.GearBundleRepository;
import com.trekkingcamping.backend.module.gear.repository.GearItemRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class GearBundleService {

    private final GearBundleRepository bundleRepository;
    private final GearItemRepository gearItemRepository;
    private final GearInventoryService inventoryService;

    public GearBundleService(
            GearBundleRepository bundleRepository,
            GearItemRepository gearItemRepository,
            GearInventoryService inventoryService) {
        this.bundleRepository = bundleRepository;
        this.gearItemRepository = gearItemRepository;
        this.inventoryService = inventoryService;
    }

    @Transactional(readOnly = true)
    public List<GearBundleDto> listActiveBundles(LocalDate startDate, LocalDate endDate) {
        LocalDate[] range = inventoryService.normalizeDateRange(startDate, endDate);
        Map<Long, Integer> reservedMap = inventoryService.fetchReservedByVariantBatch(range[0], range[1], LocalDateTime.now());
        List<GearBundle> bundles = bundleRepository.findByIsActiveTrueOrderByIdAsc();

        return bundles.stream()
                .map(b -> toDto(b, reservedMap, true))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<GearBundleDto> listAllBundlesForAdmin() {
        LocalDate[] range = inventoryService.normalizeDateRange(null, null);
        Map<Long, Integer> reservedMap = inventoryService.fetchReservedByVariantBatch(range[0], range[1], LocalDateTime.now());
        return bundleRepository.findAllByOrderByIdAsc().stream()
                .map(b -> toDto(b, reservedMap, false))
                .toList();
    }

    @Transactional
    public GearBundleDto createBundle(SaveGearBundleRequest request) {
        if (request == null || isBlank(request.code()) || isBlank(request.name())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Mã và tên combo không được trống.");
        }
        String normalizedCode = request.code().trim().toUpperCase();
        if (bundleRepository.findByCode(normalizedCode).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Mã combo đã tồn tại.");
        }
        GearBundle bundle = GearBundle.builder()
                .code(normalizedCode)
                .build();
        applyFields(bundle, request);
        GearBundle saved = bundleRepository.save(bundle);
        return toAdminDto(saved);
    }

    @Transactional
    public GearBundleDto updateBundle(Long id, SaveGearBundleRequest request) {
        GearBundle bundle = bundleRepository.findWithItemsById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy combo."));
        if (request == null || isBlank(request.name())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Tên combo không được trống.");
        }
        applyFields(bundle, request);
        GearBundle saved = bundleRepository.save(bundle);
        return toAdminDto(saved);
    }

    @Transactional
    public void deleteBundle(Long id) {
        if (!bundleRepository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy combo.");
        }
        bundleRepository.deleteById(id);
    }

    private void applyFields(GearBundle bundle, SaveGearBundleRequest request) {
        int discount = request.discountPercent() != null ? request.discountPercent() : 10;
        if (discount < 0 || discount > 90) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Phần trăm giảm giá phải từ 0 đến 90%.");
        }
        if (request.items() == null || request.items().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Combo phải có ít nhất 1 vật dụng.");
        }

        Map<Long, Integer> mergedItems = new LinkedHashMap<>();
        for (SaveGearBundleRequest.ItemRequest itemReq : request.items()) {
            if (itemReq == null || itemReq.gearItemId() == null) {
                continue;
            }
            int qty = itemReq.quantity() != null ? itemReq.quantity() : 1;
            if (qty < 1) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Số lượng mỗi vật dụng trong combo phải >= 1.");
            }
            mergedItems.merge(itemReq.gearItemId(), qty, Integer::sum);
        }
        if (mergedItems.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Combo phải có ít nhất 1 vật dụng hợp lệ.");
        }

        bundle.setName(request.name().trim());
        bundle.setDescription(request.description() != null ? request.description().trim() : null);
        bundle.setDiscountPercent(discount);
        bundle.setIsActive(request.isActive() != null ? request.isActive() : Boolean.TRUE);

        bundle.getItems().clear();
        for (Map.Entry<Long, Integer> entry : mergedItems.entrySet()) {
            GearItem gearItem = gearItemRepository.findById(entry.getKey())
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.BAD_REQUEST, "Không tìm thấy vật dụng ID " + entry.getKey()));
            bundle.getItems().add(GearBundleItem.builder()
                    .bundle(bundle)
                    .gearItem(gearItem)
                    .quantity(entry.getValue())
                    .build());
        }
    }

    private GearBundleDto toAdminDto(GearBundle bundle) {
        LocalDate[] range = inventoryService.normalizeDateRange(null, null);
        Map<Long, Integer> reservedMap = inventoryService.fetchReservedByVariantBatch(range[0], range[1], LocalDateTime.now());
        return toDto(bundle, reservedMap, false);
    }

    private GearBundleDto toDto(GearBundle bundle, Map<Long, Integer> reservedMap, boolean activeItemsOnly) {
        return new GearBundleDto(
                bundle.getId(),
                bundle.getCode(),
                bundle.getName(),
                bundle.getDescription(),
                bundle.getDiscountPercent(),
                bundle.getIsActive(),
                bundle.getItems().stream()
                        .filter(bi -> bi.getGearItem() != null
                                && (!activeItemsOnly || Boolean.TRUE.equals(bi.getGearItem().getIsActive())))
                        .map(bi -> toBundleItemDto(bi, reservedMap))
                        .toList()
        );
    }

    private GearBundleDto.BundleItemDto toBundleItemDto(GearBundleItem bi, Map<Long, Integer> reservedMap) {
        GearItemDto itemDto = inventoryService.toDto(bi.getGearItem(), reservedMap);
        return new GearBundleDto.BundleItemDto(
                itemDto.id(),
                itemDto.code(),
                itemDto.name(),
                itemDto.imageUrl(),
                itemDto.minPrice() != null ? itemDto.minPrice() : itemDto.rentalPricePerDay(),
                bi.getQuantity(),
                itemDto.variants()
        );
    }

    private static boolean isBlank(String value) {
        return value == null || value.trim().isEmpty();
    }
}
