package com.trekkingcamping.backend.module.gear.service;

import com.trekkingcamping.backend.module.booking.entity.Booking;
import com.trekkingcamping.backend.module.booking.entity.PaymentTransaction;
import com.trekkingcamping.backend.module.booking.repository.BookingRepository;
import com.trekkingcamping.backend.module.booking.repository.PaymentTransactionRepository;
import com.trekkingcamping.backend.module.booking.websocket.BookingWebSocketHandler;
import com.trekkingcamping.backend.module.gear.dto.CreateRentalOrderRequest;
import com.trekkingcamping.backend.module.gear.dto.GearRentalOrderDto;
import com.trekkingcamping.backend.module.gear.entity.GearItem;
import com.trekkingcamping.backend.module.gear.entity.GearRentalItem;
import com.trekkingcamping.backend.module.gear.entity.GearRentalOrder;
import com.trekkingcamping.backend.module.gear.entity.GearVariant;
import com.trekkingcamping.backend.module.gear.repository.GearItemRepository;
import com.trekkingcamping.backend.module.gear.repository.GearRentalOrderRepository;
import com.trekkingcamping.backend.module.gear.repository.GearVariantRepository;
import com.trekkingcamping.backend.module.promotion.service.PromotionService;
import com.trekkingcamping.backend.module.user.entity.User;
import com.trekkingcamping.backend.module.user.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Service
public class GearRentalService {

    private static final int HOLD_MINUTES = 15;

    private final GearItemRepository gearItemRepository;
    private final GearVariantRepository gearVariantRepository;
    private final GearRentalOrderRepository rentalOrderRepository;
    private final GearInventoryService inventoryService;
    private final UserRepository userRepository;
    private final BookingRepository bookingRepository;
    private final PaymentTransactionRepository paymentTransactionRepository;
    private final BookingWebSocketHandler webSocketHandler;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private PromotionService promotionService;

    @org.springframework.beans.factory.annotation.Autowired
    public GearRentalService(GearItemRepository gearItemRepository,
                             GearVariantRepository gearVariantRepository,
                             GearRentalOrderRepository rentalOrderRepository,
                             GearInventoryService inventoryService,
                             UserRepository userRepository,
                             BookingRepository bookingRepository,
                             PaymentTransactionRepository paymentTransactionRepository,
                             BookingWebSocketHandler webSocketHandler) {
        this.gearItemRepository = gearItemRepository;
        this.gearVariantRepository = gearVariantRepository;
        this.rentalOrderRepository = rentalOrderRepository;
        this.inventoryService = inventoryService;
        this.userRepository = userRepository;
        this.bookingRepository = bookingRepository;
        this.paymentTransactionRepository = paymentTransactionRepository;
        this.webSocketHandler = webSocketHandler;
    }

    public GearRentalService(GearItemRepository gearItemRepository,
                             GearRentalOrderRepository rentalOrderRepository,
                             GearInventoryService inventoryService,
                             UserRepository userRepository,
                             BookingRepository bookingRepository,
                             BookingWebSocketHandler webSocketHandler) {
        this(gearItemRepository, null, rentalOrderRepository, inventoryService, userRepository, bookingRepository, null, webSocketHandler);
    }

    @Transactional
    public GearRentalOrderDto createRentalOrder(String userEmail, CreateRentalOrderRequest request) {
        User user = requireUser(userEmail);
        if (request == null || request.items() == null || request.items().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Vui lòng chọn ít nhất 1 vật dụng cần thuê.");
        }

        Booking linkedBooking = null;
        LocalDate startDate = request.startDate();
        LocalDate endDate = request.endDate();

        if (request.bookingId() != null) {
            linkedBooking = bookingRepository.findById(request.bookingId())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy đơn đặt tour."));
            if (!Objects.equals(linkedBooking.getUser().getId(), user.getId())) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Bạn không có quyền gắn đồ thuê vào đơn đặt tour này.");
            }
            if ("CANCELLED".equalsIgnoreCase(linkedBooking.getStatus())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Đơn đặt tour đã bị hủy, không thể gắn thuê đồ.");
            }
            if (startDate == null) startDate = linkedBooking.getSchedule().getDepartureDate();
            if (endDate == null) endDate = linkedBooking.getSchedule().getReturnDate();
        }

        LocalDate[] range = inventoryService.validateExplicitDateRange(startDate, endDate);
        startDate = range[0];
        endDate = range[1];
        int rentalDays = (int) ChronoUnit.DAYS.between(startDate, endDate) + 1;

        // Resolve & aggregate quantities by gearVariantId in deterministic order to prevent deadlocks
        Map<Long, Integer> qtyByVariantId = new TreeMap<>();
        for (var itemReq : request.items()) {
            if (itemReq.quantity() == null || itemReq.quantity() <= 0) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Số lượng vật dụng thuê phải lớn hơn 0.");
            }
            Long variantId = itemReq.gearVariantId();
            if (variantId == null && itemReq.gearItemId() != null && gearVariantRepository != null) {
                variantId = gearVariantRepository.findByGearItemIdOrderBySortOrderAscIdAsc(itemReq.gearItemId())
                        .stream()
                        .filter(v -> Boolean.TRUE.equals(v.getIsActive()))
                        .map(GearVariant::getId)
                        .findFirst()
                        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                                "Vật dụng ID " + itemReq.gearItemId() + " chưa có biến thể khả dụng."));
            }
            if (variantId == null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Vui lòng chọn biến thể vật dụng cần thuê.");
            }
            qtyByVariantId.merge(variantId, itemReq.quantity(), Integer::sum);
        }

        List<Long> sortedVariantIds = new ArrayList<>(qtyByVariantId.keySet());
        // Pessimistic write lock (SELECT ... FOR UPDATE) on target GearVariant rows ordered by id ASC
        List<GearVariant> lockedVariants = gearVariantRepository.findAllByIdInForUpdate(sortedVariantIds);
        if (lockedVariants.size() != sortedVariantIds.size()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Một hoặc nhiều biến thể vật dụng không tồn tại.");
        }

        Map<Long, GearVariant> variantMap = new HashMap<>();
        Set<Long> itemIdsForBroadcast = new LinkedHashSet<>();
        for (GearVariant v : lockedVariants) {
            GearItem parent = v.getGearItem();
            if (!Boolean.TRUE.equals(parent.getIsActive()) || !Boolean.TRUE.equals(v.getIsActive())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        String.format("'%s (%s)' hiện ngừng cho thuê.", parent.getName(), v.getLabel()));
            }
            if ("MAINTENANCE".equalsIgnoreCase(v.getConditionStatus())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        String.format("'%s (%s)' đang bảo dưỡng, tạm thời không thể thuê.", parent.getName(), v.getLabel()));
            }
            variantMap.put(v.getId(), v);
            itemIdsForBroadcast.add(parent.getId());
        }

        // Verify date-range availability under lock
        for (var entry : qtyByVariantId.entrySet()) {
            GearVariant variant = variantMap.get(entry.getKey());
            GearItem gear = variant.getGearItem();
            int requestedQty = entry.getValue();
            int available = inventoryService.getAvailableStockForVariant(variant, startDate, endDate);
            if (requestedQty > available) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        String.format("'%s - %s' chỉ còn %d chiếc khả dụng trong khoảng %s đến %s (bạn yêu cầu %d).",
                                gear.getName(), variant.getLabel(), available, startDate, endDate, requestedQty));
            }
        }

        LocalDateTime now = LocalDateTime.now();
        String orderCode = "GR" + now.format(DateTimeFormatter.ofPattern("yyMMddHHmmss"))
                + "-" + UUID.randomUUID().toString().substring(0, 4).toUpperCase(Locale.ROOT);

        String pickupMethod = request.pickupMethod() != null ? request.pickupMethod().trim().toUpperCase(Locale.ROOT) : "BASECAMP";
        if (!Set.of("BASECAMP", "WAREHOUSE", "DELIVERY").contains(pickupMethod)) {
            pickupMethod = "BASECAMP";
        }
        String pickupLocation = request.pickupLocation() != null && !request.pickupLocation().isBlank()
                ? request.pickupLocation().trim() : null;
        String shippingAddress = request.shippingAddress() != null && !request.shippingAddress().isBlank()
                ? request.shippingAddress().trim() : null;
        String recipientPhone = request.recipientPhone() != null && !request.recipientPhone().isBlank()
                ? request.recipientPhone().trim() : null;
        if ("DELIVERY".equals(pickupMethod) && (shippingAddress == null || recipientPhone == null)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Vui lòng nhập đầy đủ địa chỉ giao hàng và số điện thoại người nhận.");
        }

        GearRentalOrder order = GearRentalOrder.builder()
                .orderCode(orderCode)
                .user(user)
                .booking(linkedBooking)
                .rentalStartDate(startDate)
                .rentalEndDate(endDate)
                .rentalDays(rentalDays)
                .status("PENDING_PAYMENT")
                .holdExpiresAt(now.plusMinutes(HOLD_MINUTES))
                .pickupMethod(pickupMethod)
                .pickupLocation(pickupLocation)
                .pickupNote(request.pickupNote() != null ? request.pickupNote().trim() : null)
                .shippingAddress(shippingAddress)
                .recipientPhone(recipientPhone)
                .createdAt(now)
                .updatedAt(now)
                .build();

        BigDecimal grossRentalFee = BigDecimal.ZERO;
        BigDecimal totalDepositFee = BigDecimal.ZERO;

        for (var entry : qtyByVariantId.entrySet()) {
            GearVariant variant = variantMap.get(entry.getKey());
            GearItem gear = variant.getGearItem();
            int qty = entry.getValue();

            BigDecimal itemRental = variant.getRentalPricePerDay()
                    .multiply(BigDecimal.valueOf(qty))
                    .multiply(BigDecimal.valueOf(rentalDays));
            BigDecimal itemDeposit = variant.getDepositFee()
                    .multiply(BigDecimal.valueOf(qty));

            grossRentalFee = grossRentalFee.add(itemRental);
            totalDepositFee = totalDepositFee.add(itemDeposit);

            order.addItem(GearRentalItem.builder()
                    .gearItem(gear)
                    .gearVariant(variant)
                    .variantLabel(variant.getLabel())
                    .variantSku(variant.getSku())
                    .quantity(qty)
                    .unitPricePerDay(variant.getRentalPricePerDay())
                    .unitDepositFee(variant.getDepositFee())
                    .returnCondition("PENDING")
                    .deductionAmount(BigDecimal.ZERO)
                    .build());
        }

        BigDecimal discountRate = rentalDays >= 5 ? BigDecimal.valueOf(0.25)
                : rentalDays >= 3 ? BigDecimal.valueOf(0.15) : BigDecimal.ZERO;
        BigDecimal durationDiscount = grossRentalFee.multiply(discountRate)
                .setScale(0, java.math.RoundingMode.HALF_UP);
        BigDecimal afterDurationDiscount = grossRentalFee.subtract(durationDiscount).max(BigDecimal.ZERO);

        BigDecimal voucherDiscount = BigDecimal.ZERO;
        String appliedVoucher = null;
        if (request.voucherCode() != null && !request.voucherCode().isBlank() && promotionService != null) {
            voucherDiscount = promotionService.applyAndConsumeVoucher(request.voucherCode(), "GEAR", afterDurationDiscount);
            appliedVoucher = request.voucherCode().trim().toUpperCase(Locale.ROOT);
        }

        BigDecimal discountAmount = durationDiscount.add(voucherDiscount);
        BigDecimal totalRentalFee = grossRentalFee.subtract(discountAmount).max(BigDecimal.ZERO);
        BigDecimal shippingFee = "DELIVERY".equals(pickupMethod)
                ? (totalRentalFee.compareTo(BigDecimal.valueOf(500_000)) >= 0 ? BigDecimal.ZERO : BigDecimal.valueOf(40_000))
                : BigDecimal.ZERO;

        order.setDiscountAmount(discountAmount);
        order.setVoucherCode(appliedVoucher);
        order.setTotalRentalFee(totalRentalFee);
        order.setTotalDepositFee(totalDepositFee);
        order.setShippingFee(shippingFee);
        order.setTotalPayable(totalRentalFee.add(totalDepositFee).add(shippingFee));

        GearRentalOrder saved = rentalOrderRepository.save(order);
        broadcastStockUpdate(new ArrayList<>(itemIdsForBroadcast), startDate, endDate);
        return toDto(saved);
    }

    @Transactional(readOnly = true)
    public List<GearRentalOrderDto> getMyOrders(String userEmail) {
        User user = requireUser(userEmail);
        return rentalOrderRepository.findByUserIdOrderByCreatedAtDesc(user.getId())
                .stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public GearRentalOrderDto getOrderDetail(String userEmail, Long orderId) {
        User user = requireUser(userEmail);
        GearRentalOrder order = rentalOrderRepository.findById(orderId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy đơn thuê đồ."));
        boolean isAdminOrGuide = user.getRole() != null
                && Set.of("ROLE_ADMIN", "ROLE_GUIDE").contains(user.getRole().getName());
        if (!isAdminOrGuide && !Objects.equals(order.getUser().getId(), user.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Bạn không có quyền xem đơn thuê đồ này.");
        }
        return toDto(order);
    }

    @Transactional
    public GearRentalOrderDto cancelRentalOrder(String actorEmail, Long orderId) {
        return cancelRentalOrder(actorEmail, orderId, null, null, null);
    }

    @Transactional
    public GearRentalOrderDto cancelRentalOrder(
            String actorEmail, Long orderId,
            String bankName, String accountNumber, String accountName) {
        User user = requireUser(actorEmail);
        GearRentalOrder order = rentalOrderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy đơn thuê đồ."));
        boolean isAdmin = user.getRole() != null && "ROLE_ADMIN".equals(user.getRole().getName());
        if (!isAdmin && !Objects.equals(order.getUser().getId(), user.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Bạn không có quyền hủy đơn thuê đồ này.");
        }
        return cancelOrderInternal(order, false, bankName, accountNumber, accountName);
    }

    @Transactional
    public void cascadeCancelForBooking(Long bookingId) {
        cascadeCancelForBooking(bookingId, null, null, null);
    }

    @Transactional
    public void cascadeCancelForBooking(Long bookingId, String bankName, String accountNumber, String accountName) {
        if (bookingId == null) return;
        List<GearRentalOrder> linked = rentalOrderRepository.findByBookingIdAndStatusIn(
                bookingId, List.of("PENDING_PAYMENT", "CONFIRMED"));
        for (GearRentalOrder order : linked) {
            cancelOrderInternal(order, true, bankName, accountNumber, accountName);
        }
    }

    private GearRentalOrderDto cancelOrderInternal(
            GearRentalOrder order, boolean cascadeFromTour,
            String bankName, String accountNumber, String accountName) {
        if ("CANCELLED".equals(order.getStatus())) {
            return toDto(order);
        }
        if (Set.of("DELIVERED", "RETURNED", "SETTLED").contains(order.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Đơn thuê đồ đã bàn giao hoặc đã nghiệm thu hoàn trả, không thể hủy.");
        }
        LocalDate today = LocalDate.now(java.time.ZoneId.of("Asia/Ho_Chi_Minh"));
        if ("CONFIRMED".equals(order.getStatus()) && !cascadeFromTour && !today.isBefore(order.getRentalStartDate())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Đã đến hoặc qua ngày nhận đồ, không thể hủy đơn thuê đồ.");
        }

        LocalDateTime now = LocalDateTime.now();
        if ("CONFIRMED".equals(order.getStatus()) && paymentTransactionRepository != null) {
            long daysUntilStart = ChronoUnit.DAYS.between(today, order.getRentalStartDate());
            boolean fullRefund = cascadeFromTour || daysUntilStart >= 2;
            BigDecimal refundableRental = fullRefund
                    ? order.getTotalRentalFee()
                    : order.getTotalRentalFee().multiply(BigDecimal.valueOf(0.5)).setScale(0, java.math.RoundingMode.HALF_UP);
            BigDecimal shippingRefund = order.getShippingFee() != null ? order.getShippingFee() : BigDecimal.ZERO;
            BigDecimal refundTotal = fullRefund
                    ? order.getTotalPayable()
                    : refundableRental.add(order.getTotalDepositFee()).add(shippingRefund).min(order.getTotalPayable());
            String refundReason = cascadeFromTour
                    ? "Hoàn 100% tiền thuê + cọc do hủy đơn tour gắn kèm."
                    : (fullRefund
                    ? "Hoàn 100% tiền thuê + cọc (hủy trước ngày nhận đồ >= 48 giờ)."
                    : "Hoàn 100% cọc + 50% tiền thuê do hủy trong vòng 24–48 giờ trước ngày nhận.");

            String cleanBank = bankName != null && !bankName.isBlank() ? bankName.trim() : null;
            String cleanAcc = accountNumber != null && !accountNumber.isBlank() ? accountNumber.trim() : null;
            String cleanHolder = accountName != null && !accountName.isBlank() ? accountName.trim() : null;
            if (!cascadeFromTour && (cleanBank == null || cleanAcc == null || cleanHolder == null)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Vui lòng nhập đầy đủ Tên ngân hàng, Số tài khoản và Tên chủ tài khoản để nhận hoàn tiền.");
            }

            List<PaymentTransaction> txs = paymentTransactionRepository.findByGearRentalOrderIdOrderByIdDesc(order.getId());
            boolean hasPaid = false;
            for (PaymentTransaction p : txs) {
                if ("SUCCESS".equals(p.getStatus())) {
                    p.setStatus("REFUND_REQUIRED");
                    p.setRefundAmount(refundTotal);
                    p.setRefundNote(refundReason);
                    if (cleanBank != null) p.setRefundBankName(cleanBank);
                    if (cleanAcc != null) p.setRefundAccountNumber(cleanAcc);
                    if (cleanHolder != null) p.setRefundAccountName(cleanHolder);
                    paymentTransactionRepository.save(p);
                    hasPaid = true;
                }
            }
            if (hasPaid) {
                order.setRefundStatus("REFUND_REQUIRED");
                order.setFinalRefundAmount(refundTotal);
                if (cleanBank != null) order.setRefundBankName(cleanBank);
                if (cleanAcc != null) order.setRefundAccountNumber(cleanAcc);
                if (cleanHolder != null) order.setRefundAccountName(cleanHolder);
                try {
                    if (webSocketHandler != null) {
                        webSocketHandler.broadcast("PAYMENT_REFUND_REQUIRED", Map.of(
                                "rentalOrderId", order.getId(),
                                "orderCode", order.getOrderCode(),
                                "amount", refundTotal,
                                "status", "REFUND_REQUIRED",
                                "message", "Đơn thuê đồ " + order.getOrderCode() + " cần hoàn tiền " + refundTotal + " đ"
                        ));
                    }
                } catch (Exception ignored) {}
            }
        }

        order.setStatus("CANCELLED");
        order.setHoldExpiresAt(null);
        order.setUpdatedAt(now);
        GearRentalOrder saved = rentalOrderRepository.save(order);

        List<Long> itemIds = saved.getItems().stream()
                .map(i -> i.getGearItem().getId())
                .toList();
        broadcastStockUpdate(itemIds, saved.getRentalStartDate(), saved.getRentalEndDate());
        try {
            if (webSocketHandler != null) {
                webSocketHandler.broadcast("GEAR_RENTAL_STATUS_CHANGED", Map.of(
                        "orderId", saved.getId(),
                        "orderCode", saved.getOrderCode(),
                        "status", saved.getStatus()
                ));
            }
        } catch (Exception ignored) {}
        return toDto(saved);
    }

    @Transactional
    public GearRentalOrderDto extendRentalOrder(String userEmail, Long orderId, LocalDate newEndDate) {
        User user = requireUser(userEmail);
        GearRentalOrder order = rentalOrderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy đơn thuê đồ."));
        if (!Objects.equals(order.getUser().getId(), user.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Bạn không có quyền gia hạn đơn thuê đồ này.");
        }
        if (!"DELIVERED".equals(order.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Chỉ có thể gia hạn đơn đang ở trạng thái Đã bàn giao (DELIVERED).");
        }
        if (newEndDate == null || !newEndDate.isAfter(order.getRentalEndDate())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ngày trả mới phải sau ngày trả hiện tại.");
        }

        LocalDate extraStart = order.getRentalEndDate().plusDays(1);
        int extraDays = (int) ChronoUnit.DAYS.between(order.getRentalEndDate(), newEndDate);

        List<Long> variantIds = order.getItems().stream()
                .map(i -> i.getGearVariant() != null ? i.getGearVariant().getId() : null)
                .filter(Objects::nonNull)
                .distinct()
                .sorted()
                .toList();

        if (!variantIds.isEmpty() && gearVariantRepository != null) {
            List<GearVariant> lockedVariants = gearVariantRepository.findAllByIdInForUpdate(variantIds);
            Map<Long, GearVariant> vMap = new HashMap<>();
            for (GearVariant v : lockedVariants) vMap.put(v.getId(), v);

            for (GearRentalItem item : order.getItems()) {
                if (item.getGearVariant() == null) continue;
                GearVariant v = vMap.get(item.getGearVariant().getId());
                if (v == null || !Boolean.TRUE.equals(v.getIsActive())) {
                    throw new ResponseStatusException(HttpStatus.CONFLICT, "Biến thể '" + item.getVariantLabel() + "' không còn khả dụng để gia hạn.");
                }
                int available = inventoryService.getAvailableStockForVariant(v, extraStart, newEndDate);
                if (item.getQuantity() > available) {
                    throw new ResponseStatusException(HttpStatus.CONFLICT,
                            String.format("'%s - %s' chỉ còn %d chiếc trống từ %s đến %s, không đủ để gia hạn.",
                                    item.getGearItem().getName(), item.getVariantLabel(), available, extraStart, newEndDate));
                }
            }
        }

        BigDecimal extraRentalFee = BigDecimal.ZERO;
        for (GearRentalItem item : order.getItems()) {
            extraRentalFee = extraRentalFee.add(
                    item.getUnitPricePerDay()
                            .multiply(BigDecimal.valueOf(item.getQuantity()))
                            .multiply(BigDecimal.valueOf(extraDays))
            );
        }

        order.setRentalEndDate(newEndDate);
        order.setRentalDays(order.getRentalDays() + extraDays);
        order.setTotalRentalFee(order.getTotalRentalFee().add(extraRentalFee));
        order.setTotalPayable(order.getTotalRentalFee().add(order.getTotalDepositFee()));
        order.setUpdatedAt(LocalDateTime.now());

        GearRentalOrder saved = rentalOrderRepository.save(order);
        List<Long> itemIds = saved.getItems().stream().map(i -> i.getGearItem().getId()).toList();
        broadcastStockUpdate(itemIds, extraStart, newEndDate);
        return toDto(saved);
    }

    public GearRentalOrderDto toDto(GearRentalOrder order) {
        List<GearRentalOrderDto.OrderItemDto> itemDtos = order.getItems().stream()
                .map(i -> new GearRentalOrderDto.OrderItemDto(
                        i.getId(),
                        i.getGearItem().getId(),
                        i.getGearVariant() != null ? i.getGearVariant().getId() : null,
                        i.getGearItem().getCode(),
                        i.getGearItem().getName(),
                        i.getVariantLabel() != null ? i.getVariantLabel()
                                : (i.getGearVariant() != null ? i.getGearVariant().getLabel() : null),
                        i.getVariantSku() != null ? i.getVariantSku()
                                : (i.getGearVariant() != null ? i.getGearVariant().getSku() : null),
                        i.getGearItem().getCategory(),
                        i.getGearItem().getImageUrl(),
                        i.getQuantity(),
                        i.getUnitPricePerDay(),
                        i.getUnitDepositFee(),
                        i.getReturnCondition(),
                        i.getDeductionAmount(),
                        i.getInspectionNote()
                ))
                .toList();

        List<String> deliveryPhotos = parsePhotoLines(order.getDeliveryPhotosJson());
        List<String> photos = parsePhotoLines(order.getInspectionPhotosJson());

        return new GearRentalOrderDto(
                order.getId(),
                order.getOrderCode(),
                order.getBooking() != null ? order.getBooking().getId() : null,
                order.getBooking() != null ? order.getBooking().getBookingCode() : null,
                order.getRentalStartDate(),
                order.getRentalEndDate(),
                order.getRentalDays(),
                order.getTotalRentalFee(),
                order.getDiscountAmount() != null ? order.getDiscountAmount() : BigDecimal.ZERO,
                order.getVoucherCode(),
                order.getLateFeeAmount() != null ? order.getLateFeeAmount() : BigDecimal.ZERO,
                order.getTotalDepositFee(),
                order.getTotalPayable(),
                order.getFinalRefundAmount(),
                order.getDepositRefunded(),
                order.getRefundStatus(),
                order.getRefundBankName(),
                order.getRefundAccountNumber(),
                order.getRefundAccountName(),
                order.getRefundReferenceCode(),
                order.getStatus(),
                order.getHoldExpiresAt(),
                order.getPickupMethod() != null ? order.getPickupMethod() : "BASECAMP",
                order.getPickupLocation(),
                order.getPickupNote(),
                order.getShippingFee() != null ? order.getShippingFee() : BigDecimal.ZERO,
                order.getShippingAddress(),
                order.getRecipientPhone(),
                order.getExtraPayableAmount() != null ? order.getExtraPayableAmount() : BigDecimal.ZERO,
                deliveryPhotos,
                photos,
                order.getCreatedAt(),
                itemDtos
        );
    }

    private List<String> parsePhotoLines(String raw) {
        if (raw == null || raw.isBlank()) return List.of();
        return Arrays.stream(raw.split("\\r?\\n"))
                .map(String::trim)
                .filter(s -> !s.isBlank())
                .toList();
    }

    private void broadcastStockUpdate(List<Long> gearItemIds, LocalDate startDate, LocalDate endDate) {
        try {
            if (webSocketHandler != null) {
                webSocketHandler.broadcast("GEAR_STOCK_UPDATED", Map.of(
                        "gearItemIds", gearItemIds,
                        "startDate", startDate.toString(),
                        "endDate", endDate.toString()
                ));
            }
        } catch (Exception ignored) {}
    }

    private User requireUser(String email) {
        if (email == null || email.isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Vui lòng đăng nhập.");
        }
        return userRepository.findByEmail(email)
                .filter(u -> Boolean.TRUE.equals(u.getIsActive()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Tài khoản không hợp lệ."));
    }
}
