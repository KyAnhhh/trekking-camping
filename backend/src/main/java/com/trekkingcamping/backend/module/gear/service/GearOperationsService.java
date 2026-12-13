package com.trekkingcamping.backend.module.gear.service;

import com.trekkingcamping.backend.module.booking.websocket.BookingWebSocketHandler;
import com.trekkingcamping.backend.module.gear.dto.GearInspectionRequest;
import com.trekkingcamping.backend.module.gear.dto.GearItemDto;
import com.trekkingcamping.backend.module.gear.dto.GearRentalOrderDto;
import com.trekkingcamping.backend.module.gear.dto.GearVariantDto;
import com.trekkingcamping.backend.module.gear.dto.SaveGearItemRequest;
import com.trekkingcamping.backend.module.gear.entity.GearInventoryLog;
import com.trekkingcamping.backend.module.gear.entity.GearItem;
import com.trekkingcamping.backend.module.gear.entity.GearRentalItem;
import com.trekkingcamping.backend.module.gear.entity.GearRentalOrder;
import com.trekkingcamping.backend.module.gear.entity.GearSupplier;
import com.trekkingcamping.backend.module.gear.entity.GearVariant;
import com.trekkingcamping.backend.module.gear.repository.GearInventoryLogRepository;
import com.trekkingcamping.backend.module.gear.repository.GearItemRepository;
import com.trekkingcamping.backend.module.gear.repository.GearSupplierRepository;
import com.trekkingcamping.backend.module.gear.repository.GearRentalItemRepository;
import com.trekkingcamping.backend.module.gear.repository.GearRentalOrderRepository;
import com.trekkingcamping.backend.module.gear.repository.GearVariantRepository;
import com.trekkingcamping.backend.module.guide.repository.GuideRepository;
import com.trekkingcamping.backend.module.guide.repository.ScheduleGuideRepository;
import com.trekkingcamping.backend.module.user.entity.User;
import com.trekkingcamping.backend.module.user.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;

@Service
public class GearOperationsService {

    private final GearItemRepository gearItemRepository;
    private final GearVariantRepository gearVariantRepository;
    private final GearRentalItemRepository gearRentalItemRepository;
    private final GearRentalOrderRepository rentalOrderRepository;
    private final GearInventoryLogRepository inventoryLogRepository;
    private final GearRentalService rentalService;
    private final UserRepository userRepository;
    private final GuideRepository guideRepository;
    private final ScheduleGuideRepository assignmentRepository;
    private final BookingWebSocketHandler webSocketHandler;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private GearSupplierRepository supplierRepository;

    public GearOperationsService(GearItemRepository gearItemRepository,
                                 GearVariantRepository gearVariantRepository,
                                 GearRentalItemRepository gearRentalItemRepository,
                                 GearRentalOrderRepository rentalOrderRepository,
                                 GearInventoryLogRepository inventoryLogRepository,
                                 GearRentalService rentalService,
                                 UserRepository userRepository,
                                 GuideRepository guideRepository,
                                 ScheduleGuideRepository assignmentRepository,
                                 BookingWebSocketHandler webSocketHandler) {
        this.gearItemRepository = gearItemRepository;
        this.gearVariantRepository = gearVariantRepository;
        this.gearRentalItemRepository = gearRentalItemRepository;
        this.rentalOrderRepository = rentalOrderRepository;
        this.inventoryLogRepository = inventoryLogRepository;
        this.rentalService = rentalService;
        this.userRepository = userRepository;
        this.guideRepository = guideRepository;
        this.assignmentRepository = assignmentRepository;
        this.webSocketHandler = webSocketHandler;
    }

    @Transactional(readOnly = true)
    public List<GearItemDto> listAllGearsForAdmin() {
        return gearItemRepository.findAll().stream()
                .sorted(Comparator.comparing(GearItem::getId))
                .map(this::toAdminDto)
                .toList();
    }

    @Transactional
    public GearItemDto createGear(SaveGearItemRequest req) {
        if (req == null || req.code() == null || req.code().isBlank() || req.name() == null || req.name().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Mã và tên vật dụng không được trống.");
        }
        if (gearItemRepository.findByCode(req.code().trim()).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Mã vật dụng đã tồn tại.");
        }
        LocalDateTime now = LocalDateTime.now();
        GearItem item = GearItem.builder()
                .code(req.code().trim().toUpperCase(Locale.ROOT))
                .name(req.name().trim())
                .category(req.category() != null ? req.category().trim().toUpperCase(Locale.ROOT) : "CAMPING")
                .aiTag(req.aiTag() != null && !req.aiTag().isBlank() ? req.aiTag().trim() : null)
                .description(req.description())
                .specifications(req.specifications())
                .imageUrl(req.imageUrl())
                .rentalPricePerDay(req.rentalPricePerDay() != null ? req.rentalPricePerDay() : BigDecimal.ZERO)
                .depositFee(req.depositFee() != null ? req.depositFee() : BigDecimal.ZERO)
                .totalStock(req.totalStock() != null ? Math.max(0, req.totalStock()) : 0)
                .conditionStatus(normalizeCondition(req.conditionStatus()))
                .expiryDate(req.expiryDate())
                .turnaroundDays(req.turnaroundDays() != null ? Math.max(0, req.turnaroundDays()) : 1)
                .isActive(req.isActive() == null || req.isActive())
                .createdAt(now)
                .updatedAt(now)
                .build();
        GearItem saved = gearItemRepository.save(item);
        applyVariantsOnCreateOrUpdate(saved, req, now);
        saved = gearItemRepository.save(saved);
        broadcastGearCatalog(saved.getId(), "CREATED");
        return toAdminDto(saved);
    }

    @Transactional
    public GearItemDto updateGear(Long id, SaveGearItemRequest req) {
        GearItem item = gearItemRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy vật dụng."));
        LocalDateTime now = LocalDateTime.now();
        if (req.name() != null && !req.name().isBlank()) item.setName(req.name().trim());
        if (req.category() != null && !req.category().isBlank()) item.setCategory(req.category().trim().toUpperCase(Locale.ROOT));
        if (req.aiTag() != null) item.setAiTag(req.aiTag().isBlank() ? null : req.aiTag().trim());
        if (req.description() != null) item.setDescription(req.description());
        if (req.specifications() != null) item.setSpecifications(req.specifications());
        if (req.imageUrl() != null) item.setImageUrl(req.imageUrl());
        if (req.rentalPricePerDay() != null) item.setRentalPricePerDay(req.rentalPricePerDay());
        if (req.depositFee() != null) item.setDepositFee(req.depositFee());
        if (req.totalStock() != null) item.setTotalStock(Math.max(0, req.totalStock()));
        if (req.conditionStatus() != null && !req.conditionStatus().isBlank()) {
            item.setConditionStatus(normalizeCondition(req.conditionStatus()));
        }
        item.setExpiryDate(req.expiryDate());
        if (req.turnaroundDays() != null) item.setTurnaroundDays(Math.max(0, req.turnaroundDays()));
        if (req.isActive() != null) item.setIsActive(req.isActive());
        item.setUpdatedAt(now);

        applyVariantsOnCreateOrUpdate(item, req, now);
        GearItem saved = gearItemRepository.save(item);
        broadcastGearCatalog(saved.getId(), "UPDATED");
        return toAdminDto(saved);
    }

    @Transactional(readOnly = true)
    public List<GearRentalOrderDto> listAllOrdersForAdmin(String status) {
        String filter = status == null ? "" : status.trim().toUpperCase(Locale.ROOT);
        return rentalOrderRepository.findAllByOrderByCreatedAtDesc().stream()
                .filter(o -> filter.isEmpty() || "ALL".equals(filter) || filter.equalsIgnoreCase(o.getStatus()))
                .map(rentalService::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getScheduleGearOrders(String actorEmail, Long scheduleId) {
        authorizeGuideOrAdmin(actorEmail, scheduleId);
        List<GearRentalOrder> orders = rentalOrderRepository.findByScheduleIdForGuide(scheduleId);
        return orders.stream().map(o -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("order", rentalService.toDto(o));
            row.put("customerName", o.getUser().getFullName());
            row.put("customerPhone", o.getUser().getPhone());
            return row;
        }).toList();
    }

    @Transactional
    public GearRentalOrderDto markDelivered(String actorEmail, Long orderId) {
        return markDelivered(actorEmail, orderId, null);
    }

    @Transactional
    public GearRentalOrderDto markDelivered(String actorEmail, Long orderId, List<String> deliveryPhotos) {
        GearRentalOrder order = rentalOrderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy đơn thuê đồ."));
        authorizeOrderActor(actorEmail, order);
        if (!"CONFIRMED".equals(order.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Chỉ có thể bàn giao đơn ở trạng thái CONFIRMED.");
        }
        LocalDateTime now = LocalDateTime.now();
        if (deliveryPhotos != null && !deliveryPhotos.isEmpty()) {
            String joined = deliveryPhotos.stream()
                    .filter(Objects::nonNull)
                    .map(String::trim)
                    .filter(s -> !s.isBlank())
                    .collect(java.util.stream.Collectors.joining("\n"));
            order.setDeliveryPhotosJson(joined.isBlank() ? null : joined);
        }
        order.setStatus("DELIVERED");
        order.setDeliveredAt(now);
        order.setUpdatedAt(now);
        GearRentalOrder saved = rentalOrderRepository.save(order);
        broadcastStatusChange(saved);
        return rentalService.toDto(saved);
    }

    @Transactional
    public GearRentalOrderDto markNoShow(String adminEmail, Long orderId) {
        User admin = userRepository.findByEmail(adminEmail)
                .filter(u -> Boolean.TRUE.equals(u.getIsActive()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
        if (admin.getRole() == null || !"ROLE_ADMIN".equals(admin.getRole().getName())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Chỉ quản trị viên mới được đánh dấu NO_SHOW.");
        }
        GearRentalOrder order = rentalOrderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy đơn thuê đồ."));
        if (!"CONFIRMED".equals(order.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Chỉ có thể đánh dấu khách không đến nhận cho đơn CONFIRMED.");
        }
        order.setStatus("NO_SHOW");
        order.setUpdatedAt(LocalDateTime.now());
        GearRentalOrder saved = rentalOrderRepository.save(order);
        broadcastStatusChange(saved);
        return rentalService.toDto(saved);
    }

    @Transactional
    public GearRentalOrderDto inspectAndSettle(String actorEmail, Long orderId, GearInspectionRequest req) {
        GearRentalOrder order = rentalOrderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy đơn thuê đồ."));
        authorizeOrderActor(actorEmail, order);
        if (!Set.of("CONFIRMED", "DELIVERED", "RETURNED").contains(order.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Đơn thuê đồ chưa đủ điều kiện nghiệm thu hoàn trả.");
        }

        Map<Long, GearInspectionRequest.ItemInspection> inspMap = new HashMap<>();
        if (req != null && req.items() != null) {
            for (var i : req.items()) {
                if (i.rentalItemId() != null) inspMap.put(i.rentalItemId(), i);
            }
        }

        BigDecimal totalDeduction = BigDecimal.ZERO;
        for (GearRentalItem item : order.getItems()) {
            var insp = inspMap.get(item.getId());
            if (insp != null) {
                String cond = insp.returnCondition() != null ? insp.returnCondition().trim().toUpperCase(Locale.ROOT) : "INTACT";
                if (!Set.of("INTACT", "DAMAGED", "LOST").contains(cond)) cond = "INTACT";
                BigDecimal deduction = insp.deductionAmount() != null ? insp.deductionAmount().max(BigDecimal.ZERO) : BigDecimal.ZERO;
                item.setReturnCondition(cond);
                item.setDeductionAmount(deduction);
                item.setInspectionNote(insp.inspectionNote());
                totalDeduction = totalDeduction.add(deduction);

                if (("DAMAGED".equals(cond) || "LOST".equals(cond)) && item.getGearVariant() != null) {
                    GearVariant variant = item.getGearVariant();
                    int qty = item.getQuantity() != null ? item.getQuantity() : 1;
                    int prevStock = variant.getTotalStock() != null ? variant.getTotalStock() : 0;
                    int newStock = Math.max(0, prevStock - qty);
                    variant.setTotalStock(newStock);
                    if ("DAMAGED".equals(cond)) {
                        int prevMaint = variant.getMaintenanceStock() != null ? variant.getMaintenanceStock() : 0;
                        variant.setMaintenanceStock(prevMaint + qty);
                        if (newStock == 0) {
                            variant.setConditionStatus("MAINTENANCE");
                        }
                    }
                    variant.setUpdatedAt(LocalDateTime.now());
                    gearVariantRepository.save(variant);

                    GearItem parent = variant.getGearItem();
                    int sumStock = parent.getVariants().stream()
                            .filter(v -> Boolean.TRUE.equals(v.getIsActive()))
                            .mapToInt(v -> Objects.equals(v.getId(), variant.getId()) ? newStock : (v.getTotalStock() != null ? v.getTotalStock() : 0))
                            .sum();
                    parent.setTotalStock(sumStock);
                    parent.setUpdatedAt(LocalDateTime.now());
                    gearItemRepository.save(parent);

                    inventoryLogRepository.save(GearInventoryLog.builder()
                            .gearItem(parent)
                            .gearVariant(variant)
                            .changeType(cond)
                            .quantityDelta(-Math.min(prevStock, qty))
                            .previousStock(prevStock)
                            .newStock(newStock)
                            .reason("Nghiệm thu đơn " + order.getOrderCode() + ": " + ("DAMAGED".equals(cond) ? "Hư hỏng chuyển bảo dưỡng" : "Mất đồ"))
                            .orderCode(order.getOrderCode())
                            .actorEmail(actorEmail)
                            .createdAt(LocalDateTime.now())
                            .build());
                }
            } else {
                item.setReturnCondition("INTACT");
                item.setDeductionAmount(BigDecimal.ZERO);
            }
        }

        java.time.LocalDate todayVn = java.time.LocalDate.now(java.time.ZoneId.of("Asia/Ho_Chi_Minh"));
        BigDecimal lateFee = BigDecimal.ZERO;
        if (req != null && req.lateFeeAmount() != null) {
            lateFee = req.lateFeeAmount().max(BigDecimal.ZERO);
        } else if (todayVn.isAfter(order.getRentalEndDate())) {
            long lateDays = java.time.temporal.ChronoUnit.DAYS.between(order.getRentalEndDate(), todayVn);
            BigDecimal dailyRate = order.getRentalDays() != null && order.getRentalDays() > 0
                    ? order.getTotalRentalFee().divide(BigDecimal.valueOf(order.getRentalDays()), 0, java.math.RoundingMode.HALF_UP)
                    : BigDecimal.ZERO;
            lateFee = dailyRate.multiply(BigDecimal.valueOf(lateDays))
                    .multiply(BigDecimal.valueOf(0.20))
                    .setScale(0, java.math.RoundingMode.HALF_UP);
        }

        if (req != null && req.inspectionPhotos() != null && !req.inspectionPhotos().isEmpty()) {
            String joined = req.inspectionPhotos().stream()
                    .filter(Objects::nonNull)
                    .map(String::trim)
                    .filter(s -> !s.isBlank())
                    .collect(java.util.stream.Collectors.joining("\n"));
            order.setInspectionPhotosJson(joined.isBlank() ? null : joined);
        }

        order.setLateFeeAmount(lateFee);
        BigDecimal totalCharges = totalDeduction.add(lateFee);
        BigDecimal refund = order.getTotalDepositFee().subtract(totalCharges).max(BigDecimal.ZERO);
        BigDecimal extraPayable = totalCharges.subtract(order.getTotalDepositFee()).max(BigDecimal.ZERO);
        LocalDateTime now = LocalDateTime.now();
        order.setFinalRefundAmount(refund);
        order.setExtraPayableAmount(extraPayable);
        order.setDepositRefunded(refund.compareTo(BigDecimal.ZERO) == 0);
        order.setRefundStatus(extraPayable.compareTo(BigDecimal.ZERO) > 0
                ? "EXTRA_PAYMENT_REQUIRED"
                : (refund.compareTo(BigDecimal.ZERO) > 0 ? "REFUND_REQUIRED" : "NONE"));
        order.setReturnedAt(now);
        order.setStatus("SETTLED");
        order.setUpdatedAt(now);
        GearRentalOrder saved = rentalOrderRepository.save(order);
        broadcastStatusChange(saved);
        return rentalService.toDto(saved);
    }

    @Transactional(readOnly = true)
    public GearRentalOrderDto findOrderByCodeForAdmin(String orderCode) {
        if (orderCode == null || orderCode.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Vui lòng nhập hoặc quét mã đơn thuê.");
        }
        GearRentalOrder order = rentalOrderRepository.findByOrderCodeIgnoreCase(orderCode.trim())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy đơn thuê mã '" + orderCode.trim() + "'."));
        return rentalService.toDto(order);
    }

    @Transactional
    public GearRentalOrderDto confirmDepositRefund(String adminEmail, Long orderId, BigDecimal refundAmount, String referenceCode, String note) {
        User admin = userRepository.findByEmail(adminEmail)
                .filter(u -> Boolean.TRUE.equals(u.getIsActive()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
        if (admin.getRole() == null || !"ROLE_ADMIN".equals(admin.getRole().getName())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Chỉ quản trị viên mới được xác nhận hoàn cọc.");
        }
        GearRentalOrder order = rentalOrderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy đơn thuê đồ."));
        if (!"SETTLED".equals(order.getStatus()) && !"CANCELLED".equals(order.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Đơn thuê đồ chưa ở trạng thái có thể hoàn cọc.");
        }
        if (Boolean.TRUE.equals(order.getDepositRefunded())) {
            return rentalService.toDto(order);
        }
        if (refundAmount != null && refundAmount.compareTo(BigDecimal.ZERO) >= 0) {
            order.setFinalRefundAmount(refundAmount);
        }
        order.setDepositRefunded(true);
        order.setRefundStatus("REFUNDED");
        if (referenceCode != null && !referenceCode.isBlank()) {
            order.setRefundReferenceCode(referenceCode.trim());
        }
        order.setUpdatedAt(LocalDateTime.now());
        GearRentalOrder saved = rentalOrderRepository.save(order);
        broadcastStatusChange(saved);
        return rentalService.toDto(saved);
    }

    private void authorizeGuideOrAdmin(String email, Long scheduleId) {
        User user = userRepository.findByEmail(email)
                .filter(u -> Boolean.TRUE.equals(u.getIsActive()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
        if (user.getRole() != null && "ROLE_ADMIN".equals(user.getRole().getName())) return;
        var guide = guideRepository.findByUserId(user.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN, "Tài khoản chưa liên kết hồ sơ HDV."));
        boolean assigned = assignmentRepository.existsByScheduleIdAndGuideId(scheduleId, guide.getId());
        if (!assigned) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Bạn không được phân công dẫn lịch khởi hành này.");
        }
    }

    private void authorizeOrderActor(String email, GearRentalOrder order) {
        User user = userRepository.findByEmail(email)
                .filter(u -> Boolean.TRUE.equals(u.getIsActive()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
        if (user.getRole() != null && "ROLE_ADMIN".equals(user.getRole().getName())) return;
        if (order.getBooking() == null) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Đơn thuê lẻ do quản trị viên xử lý.");
        }
        authorizeGuideOrAdmin(email, order.getBooking().getSchedule().getId());
    }

    private void broadcastStatusChange(GearRentalOrder order) {
        try {
            if (webSocketHandler != null) {
                Map<String, Object> payload = new HashMap<>();
                payload.put("orderId", order.getId());
                payload.put("orderCode", order.getOrderCode());
                payload.put("status", order.getStatus());
                payload.put("finalRefundAmount", order.getFinalRefundAmount());
                webSocketHandler.broadcast("GEAR_RENTAL_STATUS_CHANGED", payload);
                webSocketHandler.broadcast("GEAR_STOCK_UPDATED", Map.of("orderId", order.getId()));
            }
        } catch (Exception ignored) {}
    }

    @Transactional
    public Map<String, Object> importGears(List<SaveGearItemRequest> requests) {
        if (requests == null || requests.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Danh sách import không được trống.");
        }
        int created = 0;
        int updated = 0;
        List<String> errors = new ArrayList<>();
        LocalDateTime now = LocalDateTime.now();

        for (int i = 0; i < requests.size(); i++) {
            SaveGearItemRequest req = requests.get(i);
            int rowNum = i + 1;
            if (req == null || req.code() == null || req.code().isBlank() || req.name() == null || req.name().isBlank()) {
                errors.add("Dòng " + rowNum + ": thiếu mã hoặc tên vật dụng.");
                continue;
            }
            String code = req.code().trim().toUpperCase(Locale.ROOT);
            Optional<GearItem> existingOpt = gearItemRepository.findByCode(code);
            if (existingOpt.isPresent()) {
                GearItem existing = existingOpt.get();
                existing.setName(req.name().trim());
                if (req.category() != null && !req.category().isBlank()) existing.setCategory(req.category().trim().toUpperCase(Locale.ROOT));
                if (req.aiTag() != null) existing.setAiTag(req.aiTag().isBlank() ? null : req.aiTag().trim());
                if (req.description() != null) existing.setDescription(req.description());
                if (req.specifications() != null) existing.setSpecifications(req.specifications());
                if (req.imageUrl() != null && !req.imageUrl().isBlank()) existing.setImageUrl(req.imageUrl().trim());
                if (req.rentalPricePerDay() != null) existing.setRentalPricePerDay(req.rentalPricePerDay());
                if (req.depositFee() != null) existing.setDepositFee(req.depositFee());
                if (req.totalStock() != null) existing.setTotalStock(Math.max(0, req.totalStock()));
                if (req.conditionStatus() != null && !req.conditionStatus().isBlank()) existing.setConditionStatus(normalizeCondition(req.conditionStatus()));
                if (req.expiryDate() != null) existing.setExpiryDate(req.expiryDate());
                if (req.isActive() != null) existing.setIsActive(req.isActive());
                existing.setUpdatedAt(now);
                gearItemRepository.save(existing);
                updated++;
            } else {
                GearItem createdItem = GearItem.builder()
                        .code(code)
                        .name(req.name().trim())
                        .category(req.category() != null && !req.category().isBlank() ? req.category().trim().toUpperCase(Locale.ROOT) : "CAMPING")
                        .aiTag(req.aiTag() != null && !req.aiTag().isBlank() ? req.aiTag().trim() : null)
                        .description(req.description())
                        .specifications(req.specifications())
                        .imageUrl(req.imageUrl() != null && !req.imageUrl().isBlank() ? req.imageUrl().trim() : null)
                        .rentalPricePerDay(req.rentalPricePerDay() != null ? req.rentalPricePerDay() : BigDecimal.ZERO)
                        .depositFee(req.depositFee() != null ? req.depositFee() : BigDecimal.ZERO)
                        .totalStock(req.totalStock() != null ? Math.max(0, req.totalStock()) : 0)
                        .conditionStatus(normalizeCondition(req.conditionStatus()))
                        .expiryDate(req.expiryDate())
                        .isActive(req.isActive() == null || req.isActive())
                        .createdAt(now)
                        .updatedAt(now)
                        .build();
                gearItemRepository.save(createdItem);
                applyVariantsOnCreateOrUpdate(createdItem, req, now);
                gearItemRepository.save(createdItem);
                created++;
            }
        }
        if (created + updated > 0) {
            broadcastGearCatalog(null, "IMPORTED");
        }
        return Map.of(
                "imported", created + updated,
                "created", created,
                "updated", updated,
                "errors", errors
        );
    }

    private String normalizeCondition(String raw) {
        if (raw == null || raw.isBlank()) return "NEW";
        String upper = raw.trim().toUpperCase(Locale.ROOT);
        return switch (upper) {
            case "NEW", "GOOD", "FAIR", "MAINTENANCE" -> upper;
            default -> "NEW";
        };
    }

    private void broadcastGearCatalog(Long gearId, String action) {
        try {
            Map<String, Object> payload = new HashMap<>();
            if (gearId != null) payload.put("gearId", gearId);
            payload.put("action", action);
            webSocketHandler.broadcast("GEAR_CATALOG_UPDATED", payload);
        } catch (Exception ignored) {}
    }

    private void applyVariantsOnCreateOrUpdate(GearItem item, SaveGearItemRequest req, LocalDateTime now) {
        List<SaveGearItemRequest.SaveGearVariantRequest> reqVariants = req.variants();
        List<GearVariant> existingVariants = gearVariantRepository.findByGearItemIdOrderBySortOrderAscIdAsc(item.getId());

        if (reqVariants == null || reqVariants.isEmpty()) {
            if (existingVariants.isEmpty()) {
                GearVariant def = GearVariant.builder()
                        .gearItem(item)
                        .sku(item.getCode() + "-STD")
                        .label("Tiêu chuẩn")
                        .rentalPricePerDay(req.rentalPricePerDay() != null ? req.rentalPricePerDay() : BigDecimal.ZERO)
                        .depositFee(req.depositFee() != null ? req.depositFee() : BigDecimal.ZERO)
                        .totalStock(req.totalStock() != null ? Math.max(0, req.totalStock()) : 0)
                        .conditionStatus(normalizeCondition(req.conditionStatus()))
                        .isActive(true)
                        .sortOrder(0)
                        .createdAt(now)
                        .updatedAt(now)
                        .build();
                GearVariant savedDef = gearVariantRepository.save(def);
                item.getVariants().add(savedDef);
            }
            syncItemAggregates(item);
            return;
        }

        Set<String> seenLabels = new HashSet<>();
        Set<String> seenSkus = new HashSet<>();
        Map<Long, GearVariant> existingById = new HashMap<>();
        for (GearVariant ev : existingVariants) {
            existingById.put(ev.getId(), ev);
        }

        Set<Long> retainedIds = new HashSet<>();
        List<GearVariant> updatedList = new ArrayList<>();

        for (int i = 0; i < reqVariants.size(); i++) {
            var vReq = reqVariants.get(i);
            if (vReq.label() == null || vReq.label().isBlank() || vReq.sku() == null || vReq.sku().isBlank()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Tên phân loại (label) và SKU của biến thể không được để trống.");
            }
            String label = vReq.label().trim();
            String sku = vReq.sku().trim().toUpperCase(Locale.ROOT);
            if (!seenLabels.add(label.toLowerCase(Locale.ROOT))) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "Trùng tên biến thể '" + label + "' trong cùng sản phẩm.");
            }
            if (!seenSkus.add(sku.toLowerCase(Locale.ROOT))) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "Trùng mã SKU '" + sku + "' trong danh sách biến thể.");
            }

            BigDecimal price = vReq.rentalPricePerDay() != null ? vReq.rentalPricePerDay() : BigDecimal.ZERO;
            BigDecimal deposit = vReq.depositFee() != null ? vReq.depositFee() : BigDecimal.ZERO;
            int stock = vReq.totalStock() != null ? vReq.totalStock() : 0;
            if (price.compareTo(BigDecimal.ZERO) < 0 || deposit.compareTo(BigDecimal.ZERO) < 0 || stock < 0) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Giá thuê, tiền cọc và tồn kho của biến thể '" + label + "' không được âm.");
            }

            Optional<GearVariant> skuConflict = gearVariantRepository.findBySkuIgnoreCase(sku);
            if (skuConflict.isPresent() && (vReq.id() == null || !Objects.equals(skuConflict.get().getId(), vReq.id()))) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "Mã SKU '" + sku + "' đã tồn tại trên hệ thống.");
            }

            GearVariant target;
            if (vReq.id() != null && existingById.containsKey(vReq.id())) {
                target = existingById.get(vReq.id());
                retainedIds.add(target.getId());
            } else {
                target = GearVariant.builder()
                        .gearItem(item)
                        .createdAt(now)
                        .build();
            }

            target.setSku(sku);
            target.setLabel(label);
            target.setRentalPricePerDay(price);
            target.setDepositFee(deposit);
            target.setTotalStock(stock);
            target.setConditionStatus(normalizeCondition(vReq.conditionStatus()));
            target.setIsActive(vReq.isActive() == null || vReq.isActive());
            target.setSortOrder(vReq.sortOrder() != null ? vReq.sortOrder() : i);
            target.setUpdatedAt(now);

            updatedList.add(gearVariantRepository.save(target));
        }

        // Handle removed variants explicitly (no orphanRemoval = true)
        for (GearVariant existing : existingVariants) {
            if (!retainedIds.contains(existing.getId())) {
                if (gearRentalItemRepository.existsByGearVariantId(existing.getId())) {
                    existing.setIsActive(false);
                    existing.setUpdatedAt(now);
                    updatedList.add(gearVariantRepository.save(existing));
                } else {
                    item.getVariants().remove(existing);
                    gearVariantRepository.delete(existing);
                }
            }
        }

        item.setVariants(updatedList);
        syncItemAggregates(item);
    }

    private void syncItemAggregates(GearItem item) {
        List<GearVariant> active = item.getVariants() == null ? List.of() : item.getVariants().stream()
                .filter(v -> Boolean.TRUE.equals(v.getIsActive()))
                .toList();
        if (active.isEmpty()) {
            item.setTotalStock(0);
            item.setMinRentalPricePerDay(item.getRentalPricePerDay());
            item.setMaxRentalPricePerDay(item.getRentalPricePerDay());
            return;
        }
        int totalStock = active.stream().mapToInt(v -> v.getTotalStock() != null ? v.getTotalStock() : 0).sum();
        BigDecimal minPrice = active.stream()
                .map(GearVariant::getRentalPricePerDay)
                .filter(Objects::nonNull)
                .min(BigDecimal::compareTo)
                .orElse(BigDecimal.ZERO);
        BigDecimal maxPrice = active.stream()
                .map(GearVariant::getRentalPricePerDay)
                .filter(Objects::nonNull)
                .max(BigDecimal::compareTo)
                .orElse(minPrice);
        BigDecimal minDeposit = active.stream()
                .map(GearVariant::getDepositFee)
                .filter(Objects::nonNull)
                .min(BigDecimal::compareTo)
                .orElse(BigDecimal.ZERO);

        item.setTotalStock(totalStock);
        item.setRentalPricePerDay(minPrice);
        item.setMinRentalPricePerDay(minPrice);
        item.setMaxRentalPricePerDay(maxPrice);
        item.setDepositFee(minDeposit);
    }

    private GearItemDto toAdminDto(GearItem g) {
        List<GearVariant> allVariants = g.getVariants() != null ? g.getVariants()
                : gearVariantRepository.findByGearItemIdOrderBySortOrderAscIdAsc(g.getId());
        List<GearVariantDto> variantDtos = allVariants.stream()
                .map(v -> new GearVariantDto(
                        v.getId(),
                        v.getSku(),
                        v.getLabel(),
                        v.getRentalPricePerDay(),
                        v.getDepositFee(),
                        v.getTotalStock(),
                        Boolean.TRUE.equals(v.getIsActive()) && !"MAINTENANCE".equalsIgnoreCase(v.getConditionStatus())
                                ? v.getTotalStock() : 0,
                        v.getConditionStatus() != null ? v.getConditionStatus() : "NEW",
                        v.getIsActive(),
                        v.getSortOrder()
                ))
                .toList();

        List<String> labels = variantDtos.stream()
                .filter(v -> Boolean.TRUE.equals(v.isActive()))
                .map(GearVariantDto::label)
                .toList();

        BigDecimal minPrice = g.getMinRentalPricePerDay() != null ? g.getMinRentalPricePerDay() : g.getRentalPricePerDay();
        BigDecimal maxPrice = g.getMaxRentalPricePerDay() != null ? g.getMaxRentalPricePerDay() : minPrice;

        return new GearItemDto(
                g.getId(), g.getCode(), g.getName(), g.getCategory(), g.getAiTag(),
                g.getDescription(), g.getSpecifications(), g.getImageUrl(),
                g.getRentalPricePerDay(), g.getDepositFee(), g.getTotalStock(),
                g.getTotalStock(), g.getIsActive(),
                g.getConditionStatus() != null ? g.getConditionStatus() : "NEW",
                g.getExpiryDate(),
                g.getTurnaroundDays() != null ? g.getTurnaroundDays() : 1,
                minPrice,
                maxPrice,
                labels.size() > 1,
                labels,
                variantDtos
        );
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getGearRentalStats() {
        List<GearRentalOrder> allOrders = rentalOrderRepository.findAllByOrderByCreatedAtDesc();
        java.time.LocalDate todayVn = java.time.LocalDate.now(java.time.ZoneId.of("Asia/Ho_Chi_Minh"));

        long confirmedCount = 0;
        long deliveredCount = 0;
        long overdueCount = 0;
        long pendingDepositCount = 0;
        long noShowCount = 0;
        BigDecimal totalRentalRevenue = BigDecimal.ZERO;
        BigDecimal heldDeposit = BigDecimal.ZERO;
        BigDecimal pendingDepositRefund = BigDecimal.ZERO;
        BigDecimal extraPayableTotal = BigDecimal.ZERO;

        Map<String, Integer> gearCounts = new HashMap<>();
        for (GearRentalOrder o : allOrders) {
            String st = o.getStatus();
            if ("CONFIRMED".equals(st)) confirmedCount++;
            if ("DELIVERED".equals(st)) {
                deliveredCount++;
                if (o.getRentalEndDate() != null && todayVn.isAfter(o.getRentalEndDate())) {
                    overdueCount++;
                }
            }
            if ("NO_SHOW".equals(st)) noShowCount++;
            if (Set.of("CONFIRMED", "DELIVERED", "RETURNED", "SETTLED", "NO_SHOW").contains(st)) {
                totalRentalRevenue = totalRentalRevenue.add(o.getTotalRentalFee() != null ? o.getTotalRentalFee() : BigDecimal.ZERO);
                if (o.getItems() != null) {
                    for (GearRentalItem item : o.getItems()) {
                        String name = item.getGearItem() != null ? item.getGearItem().getName() : "Trang bị";
                        gearCounts.merge(name, item.getQuantity() != null ? item.getQuantity() : 1, Integer::sum);
                    }
                }
            }
            if (Set.of("CONFIRMED", "DELIVERED", "RETURNED").contains(st)) {
                heldDeposit = heldDeposit.add(o.getTotalDepositFee() != null ? o.getTotalDepositFee() : BigDecimal.ZERO);
            }
            if ("SETTLED".equals(st) && !Boolean.TRUE.equals(o.getDepositRefunded())
                    && o.getFinalRefundAmount() != null && o.getFinalRefundAmount().compareTo(BigDecimal.ZERO) > 0) {
                pendingDepositCount++;
                pendingDepositRefund = pendingDepositRefund.add(o.getFinalRefundAmount());
            }
            if (o.getExtraPayableAmount() != null && o.getExtraPayableAmount().compareTo(BigDecimal.ZERO) > 0) {
                extraPayableTotal = extraPayableTotal.add(o.getExtraPayableAmount());
            }
        }

        List<Map<String, Object>> topGears = gearCounts.entrySet().stream()
                .sorted((a, b) -> Integer.compare(b.getValue(), a.getValue()))
                .limit(5)
                .map(e -> Map.<String, Object>of("name", e.getKey(), "rentedQty", e.getValue()))
                .toList();

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("totalOrders", allOrders.size());
        result.put("confirmedOrders", confirmedCount);
        result.put("deliveredOrders", deliveredCount);
        result.put("overdueOrders", overdueCount);
        result.put("pendingDepositRefundOrders", pendingDepositCount);
        result.put("noShowOrders", noShowCount);
        result.put("totalRentalRevenue", totalRentalRevenue);
        result.put("heldDepositAmount", heldDeposit);
        result.put("pendingDepositRefundAmount", pendingDepositRefund);
        result.put("extraPayableTotal", extraPayableTotal);
        result.put("topGears", topGears);
        return result;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getGearInventoryLogs(Long gearItemId) {
        return inventoryLogRepository.findTop50ByGearItemIdOrderByCreatedAtDesc(gearItemId).stream()
                .map(l -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("id", l.getId());
                    row.put("variantLabel", l.getGearVariant() != null ? l.getGearVariant().getLabel() : "Mặc định");
                    row.put("changeType", l.getChangeType());
                    row.put("quantityDelta", l.getQuantityDelta());
                    row.put("previousStock", l.getPreviousStock());
                    row.put("newStock", l.getNewStock());
                    row.put("reason", l.getReason());
                    row.put("orderCode", l.getOrderCode());
                    row.put("actorEmail", l.getActorEmail());
                    row.put("supplierName", l.getSupplierName());
                    row.put("unitCost", l.getUnitCost());
                    row.put("createdAt", l.getCreatedAt());
                    return row;
                })
                .toList();
    }

    @Transactional
    public GearItemDto adjustGearStock(String actorEmail, Long gearItemId, Long variantId, int delta, String changeType, String reason) {
        return adjustGearStock(actorEmail, gearItemId, variantId, delta, changeType, reason, null, null);
    }

    @Transactional
    public GearItemDto adjustGearStock(String actorEmail, Long gearItemId, Long variantId, int delta,
                                       String changeType, String reason, Long supplierId, BigDecimal unitCost) {
        GearItem item = gearItemRepository.findById(gearItemId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy vật dụng."));
        GearVariant variant = variantId != null
                ? gearVariantRepository.findById(variantId)
                        .filter(v -> Objects.equals(v.getGearItem().getId(), gearItemId))
                        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy biến thể."))
                : item.getVariants().stream().findFirst()
                        .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Vật dụng chưa có biến thể."));

        int prev = variant.getTotalStock() != null ? variant.getTotalStock() : 0;
        int next = Math.max(0, prev + delta);
        variant.setTotalStock(next);
        if ("MAINTENANCE_OUT".equalsIgnoreCase(changeType) && delta > 0) {
            int maint = variant.getMaintenanceStock() != null ? variant.getMaintenanceStock() : 0;
            variant.setMaintenanceStock(Math.max(0, maint - delta));
            if ("MAINTENANCE".equalsIgnoreCase(variant.getConditionStatus()) && next > 0) {
                variant.setConditionStatus("GOOD");
            }
        }
        variant.setUpdatedAt(LocalDateTime.now());
        gearVariantRepository.save(variant);

        int total = item.getVariants().stream()
                .filter(v -> Boolean.TRUE.equals(v.getIsActive()))
                .mapToInt(v -> Objects.equals(v.getId(), variant.getId()) ? next : (v.getTotalStock() != null ? v.getTotalStock() : 0))
                .sum();
        item.setTotalStock(total);
        item.setUpdatedAt(LocalDateTime.now());
        gearItemRepository.save(item);

        String supplierName = null;
        if (supplierId != null && supplierRepository != null) {
            supplierName = supplierRepository.findById(supplierId).map(GearSupplier::getName).orElse(null);
        }

        inventoryLogRepository.save(GearInventoryLog.builder()
                .gearItem(item)
                .gearVariant(variant)
                .changeType(changeType != null && !changeType.isBlank() ? changeType.trim().toUpperCase(Locale.ROOT) : "ADJUSTMENT")
                .quantityDelta(next - prev)
                .previousStock(prev)
                .newStock(next)
                .reason(reason != null && !reason.isBlank() ? reason.trim() : "Điều chỉnh tồn kho thủ công")
                .actorEmail(actorEmail)
                .supplierId(supplierId)
                .supplierName(supplierName)
                .unitCost(unitCost != null && unitCost.compareTo(BigDecimal.ZERO) > 0 ? unitCost : null)
                .createdAt(LocalDateTime.now())
                .build());

        broadcastGearCatalog(item.getId(), "UPDATED");
        return toAdminDto(item);
    }

    @Transactional(readOnly = true)
    public List<GearSupplier> listSuppliers() {
        return supplierRepository == null ? List.of() : supplierRepository.findAllByOrderByNameAsc();
    }

    @Transactional
    public GearSupplier createSupplier(GearSupplier req) {
        if (req == null || req.getName() == null || req.getName().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Tên nhà cung cấp không được trống.");
        }
        LocalDateTime now = LocalDateTime.now();
        GearSupplier s = GearSupplier.builder()
                .name(req.getName().trim())
                .phone(req.getPhone() != null ? req.getPhone().trim() : null)
                .email(req.getEmail() != null ? req.getEmail().trim() : null)
                .address(req.getAddress() != null ? req.getAddress().trim() : null)
                .warrantyPolicy(req.getWarrantyPolicy() != null ? req.getWarrantyPolicy().trim() : null)
                .isActive(req.getIsActive() == null || req.getIsActive())
                .createdAt(now)
                .updatedAt(now)
                .build();
        return supplierRepository.save(s);
    }

    @Transactional
    public GearSupplier updateSupplier(Long id, GearSupplier req) {
        GearSupplier s = supplierRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy nhà cung cấp."));
        if (req.getName() != null && !req.getName().isBlank()) s.setName(req.getName().trim());
        if (req.getPhone() != null) s.setPhone(req.getPhone().trim());
        if (req.getEmail() != null) s.setEmail(req.getEmail().trim());
        if (req.getAddress() != null) s.setAddress(req.getAddress().trim());
        if (req.getWarrantyPolicy() != null) s.setWarrantyPolicy(req.getWarrantyPolicy().trim());
        if (req.getIsActive() != null) s.setIsActive(req.getIsActive());
        s.setUpdatedAt(LocalDateTime.now());
        return supplierRepository.save(s);
    }
}
