package com.trekkingcamping.backend.module.promotion.service;

import com.trekkingcamping.backend.module.promotion.entity.PromotionVoucher;
import com.trekkingcamping.backend.module.promotion.repository.PromotionVoucherRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

@Service
public class PromotionService {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    private final PromotionVoucherRepository voucherRepository;

    public PromotionService(PromotionVoucherRepository voucherRepository) {
        this.voucherRepository = voucherRepository;
    }

    public record SaveVoucherRequest(
            String code,
            String title,
            String description,
            String discountType,
            BigDecimal discountValue,
            BigDecimal maxDiscountAmount,
            BigDecimal minOrderAmount,
            String scope,
            Integer usageLimit,
            LocalDate validFrom,
            LocalDate validTo,
            Boolean isActive
    ) {}

    public record ValidateVoucherResult(
            String code,
            String title,
            String discountType,
            BigDecimal discountValue,
            String scope,
            BigDecimal discountAmount,
            BigDecimal finalAmount
    ) {}

    @Transactional(readOnly = true)
    public List<PromotionVoucher> listPublicVouchers(String scope) {
        LocalDate today = LocalDate.now(VN_ZONE);
        String targetScope = scope == null ? "" : scope.trim().toUpperCase(Locale.ROOT);
        return voucherRepository.findByIsActiveTrueOrderByIdDesc().stream()
                .filter(v -> v.getValidFrom() == null || !today.isBefore(v.getValidFrom()))
                .filter(v -> v.getValidTo() == null || !today.isAfter(v.getValidTo()))
                .filter(v -> v.getUsageLimit() == null || (v.getUsedCount() != null ? v.getUsedCount() : 0) < v.getUsageLimit())
                .filter(v -> targetScope.isEmpty() || "ALL".equals(targetScope) || "ALL".equals(v.getScope()) || targetScope.equals(v.getScope()))
                .toList();
    }

    @Transactional(readOnly = true)
    public ValidateVoucherResult validateVoucher(String rawCode, String targetScope, BigDecimal orderAmount) {
        PromotionVoucher voucher = requireEligibleVoucher(rawCode, targetScope, orderAmount);
        BigDecimal discount = computeDiscount(voucher, orderAmount);
        BigDecimal base = orderAmount != null ? orderAmount.max(BigDecimal.ZERO) : BigDecimal.ZERO;
        return new ValidateVoucherResult(
                voucher.getCode(),
                voucher.getTitle(),
                voucher.getDiscountType(),
                voucher.getDiscountValue(),
                voucher.getScope(),
                discount,
                base.subtract(discount).max(BigDecimal.ZERO)
        );
    }

    @Transactional
    public BigDecimal applyAndConsumeVoucher(String rawCode, String targetScope, BigDecimal orderAmount) {
        if (rawCode == null || rawCode.isBlank()) return BigDecimal.ZERO;
        PromotionVoucher voucher = requireEligibleVoucher(rawCode, targetScope, orderAmount);
        BigDecimal discount = computeDiscount(voucher, orderAmount);
        voucher.setUsedCount((voucher.getUsedCount() != null ? voucher.getUsedCount() : 0) + 1);
        voucher.setUpdatedAt(LocalDateTime.now());
        voucherRepository.save(voucher);
        return discount;
    }

    @Transactional(readOnly = true)
    public List<PromotionVoucher> listAllForAdmin() {
        return voucherRepository.findAllByOrderByIdDesc();
    }

    @Transactional
    public PromotionVoucher createVoucher(SaveVoucherRequest req) {
        if (req == null || req.code() == null || req.code().isBlank() || req.title() == null || req.title().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Mã giảm giá và tiêu đề không được trống.");
        }
        String normCode = req.code().trim().toUpperCase(Locale.ROOT);
        if (voucherRepository.findByCodeIgnoreCase(normCode).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Mã giảm giá '" + normCode + "' đã tồn tại.");
        }
        LocalDateTime now = LocalDateTime.now();
        PromotionVoucher voucher = PromotionVoucher.builder()
                .code(normCode)
                .title(req.title().trim())
                .description(req.description() != null ? req.description().trim() : null)
                .discountType(normalizeType(req.discountType()))
                .discountValue(req.discountValue() != null ? req.discountValue().max(BigDecimal.ZERO) : BigDecimal.ZERO)
                .maxDiscountAmount(req.maxDiscountAmount() != null ? req.maxDiscountAmount().max(BigDecimal.ZERO) : null)
                .minOrderAmount(req.minOrderAmount() != null ? req.minOrderAmount().max(BigDecimal.ZERO) : BigDecimal.ZERO)
                .scope(normalizeScope(req.scope()))
                .usageLimit(req.usageLimit() != null && req.usageLimit() > 0 ? req.usageLimit() : null)
                .usedCount(0)
                .validFrom(req.validFrom())
                .validTo(req.validTo())
                .isActive(req.isActive() == null || req.isActive())
                .createdAt(now)
                .updatedAt(now)
                .build();
        return voucherRepository.save(voucher);
    }

    @Transactional
    public PromotionVoucher updateVoucher(Long id, SaveVoucherRequest req) {
        PromotionVoucher voucher = voucherRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy mã giảm giá."));
        if (req.title() != null && !req.title().isBlank()) voucher.setTitle(req.title().trim());
        if (req.description() != null) voucher.setDescription(req.description().trim());
        if (req.discountType() != null) voucher.setDiscountType(normalizeType(req.discountType()));
        if (req.discountValue() != null) voucher.setDiscountValue(req.discountValue().max(BigDecimal.ZERO));
        voucher.setMaxDiscountAmount(req.maxDiscountAmount() != null ? req.maxDiscountAmount().max(BigDecimal.ZERO) : null);
        if (req.minOrderAmount() != null) voucher.setMinOrderAmount(req.minOrderAmount().max(BigDecimal.ZERO));
        if (req.scope() != null) voucher.setScope(normalizeScope(req.scope()));
        voucher.setUsageLimit(req.usageLimit() != null && req.usageLimit() > 0 ? req.usageLimit() : null);
        voucher.setValidFrom(req.validFrom());
        voucher.setValidTo(req.validTo());
        if (req.isActive() != null) voucher.setIsActive(req.isActive());
        voucher.setUpdatedAt(LocalDateTime.now());
        return voucherRepository.save(voucher);
    }

    @Transactional
    public PromotionVoucher toggleActive(Long id) {
        PromotionVoucher voucher = voucherRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy mã giảm giá."));
        voucher.setIsActive(!Boolean.TRUE.equals(voucher.getIsActive()));
        voucher.setUpdatedAt(LocalDateTime.now());
        return voucherRepository.save(voucher);
    }

    private PromotionVoucher requireEligibleVoucher(String rawCode, String targetScope, BigDecimal orderAmount) {
        if (rawCode == null || rawCode.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Vui lòng nhập mã giảm giá.");
        }
        String code = rawCode.trim().toUpperCase(Locale.ROOT);
        PromotionVoucher voucher = voucherRepository.findByCodeIgnoreCase(code)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Mã giảm giá '" + code + "' không tồn tại."));
        if (!Boolean.TRUE.equals(voucher.getIsActive())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Mã giảm giá '" + code + "' hiện đang tạm khóa.");
        }
        LocalDate today = LocalDate.now(VN_ZONE);
        if (voucher.getValidFrom() != null && today.isBefore(voucher.getValidFrom())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Mã giảm giá '" + code + "' chưa đến ngày áp dụng.");
        }
        if (voucher.getValidTo() != null && today.isAfter(voucher.getValidTo())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Mã giảm giá '" + code + "' đã hết hạn.");
        }
        int used = voucher.getUsedCount() != null ? voucher.getUsedCount() : 0;
        if (voucher.getUsageLimit() != null && used >= voucher.getUsageLimit()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Mã giảm giá '" + code + "' đã hết lượt sử dụng.");
        }
        String scope = targetScope == null ? "ALL" : targetScope.trim().toUpperCase(Locale.ROOT);
        if (!"ALL".equals(voucher.getScope()) && !voucher.getScope().equalsIgnoreCase(scope)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "TOUR".equals(voucher.getScope())
                            ? "Mã '" + code + "' chỉ áp dụng cho đơn đặt Tour."
                            : "Mã '" + code + "' chỉ áp dụng cho đơn Thuê đồ.");
        }
        BigDecimal amount = orderAmount != null ? orderAmount : BigDecimal.ZERO;
        if (voucher.getMinOrderAmount() != null && amount.compareTo(voucher.getMinOrderAmount()) < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Đơn hàng cần tối thiểu " + voucher.getMinOrderAmount().longValue() + " đ để dùng mã '" + code + "'.");
        }
        return voucher;
    }

    private BigDecimal computeDiscount(PromotionVoucher voucher, BigDecimal orderAmount) {
        if (orderAmount == null || orderAmount.compareTo(BigDecimal.ZERO) <= 0) return BigDecimal.ZERO;
        BigDecimal discount;
        if ("FIXED".equalsIgnoreCase(voucher.getDiscountType())) {
            discount = voucher.getDiscountValue();
        } else {
            discount = orderAmount.multiply(voucher.getDiscountValue())
                    .divide(BigDecimal.valueOf(100), 0, RoundingMode.HALF_UP);
            if (voucher.getMaxDiscountAmount() != null && voucher.getMaxDiscountAmount().compareTo(BigDecimal.ZERO) > 0) {
                discount = discount.min(voucher.getMaxDiscountAmount());
            }
        }
        return discount.min(orderAmount).max(BigDecimal.ZERO);
    }

    private String normalizeType(String type) {
        if (type != null && "FIXED".equalsIgnoreCase(type.trim())) return "FIXED";
        return "PERCENT";
    }

    private String normalizeScope(String scope) {
        if (scope == null) return "ALL";
        String upper = scope.trim().toUpperCase(Locale.ROOT);
        return Set.of("ALL", "TOUR", "GEAR").contains(upper) ? upper : "ALL";
    }
}
