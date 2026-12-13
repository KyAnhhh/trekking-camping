package com.trekkingcamping.backend.module.promotion.config;

import com.trekkingcamping.backend.module.promotion.entity.PromotionVoucher;
import com.trekkingcamping.backend.module.promotion.repository.PromotionVoucherRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Component
public class PromotionDataSeeder implements CommandLineRunner {

    private final PromotionVoucherRepository voucherRepository;

    public PromotionDataSeeder(PromotionVoucherRepository voucherRepository) {
        this.voucherRepository = voucherRepository;
    }

    @Override
    public void run(String... args) {
        LocalDate today = LocalDate.now();
        LocalDateTime now = LocalDateTime.now();
        if (voucherRepository.count() == 0) {
            voucherRepository.saveAll(List.of(
                    PromotionVoucher.builder()
                            .code("TREKNEW10")
                            .title("Chào bạn mới: Giảm 10% toàn sàn")
                            .description("Áp dụng cho cả đơn đặt Tour và đơn Thuê trang bị từ 300.000 đ (giảm tối đa 200.000 đ).")
                            .discountType("PERCENT")
                            .discountValue(BigDecimal.valueOf(10))
                            .maxDiscountAmount(BigDecimal.valueOf(200_000))
                            .minOrderAmount(BigDecimal.valueOf(300_000))
                            .scope("ALL")
                            .usageLimit(500)
                            .validFrom(today.minusDays(1))
                            .validTo(today.plusMonths(6))
                            .isActive(true)
                            .createdAt(now)
                            .updatedAt(now)
                            .build(),
                    PromotionVoucher.builder()
                            .code("GEAR20")
                            .title("Ưu đãi Thuê đồ: Giảm 20%")
                            .description("Giảm 20% tiền thuê trang bị cho đơn thuê từ 200.000 đ (tối đa 150.000 đ).")
                            .discountType("PERCENT")
                            .discountValue(BigDecimal.valueOf(20))
                            .maxDiscountAmount(BigDecimal.valueOf(150_000))
                            .minOrderAmount(BigDecimal.valueOf(200_000))
                            .scope("GEAR")
                            .usageLimit(300)
                            .validFrom(today.minusDays(1))
                            .validTo(today.plusMonths(6))
                            .isActive(true)
                            .createdAt(now)
                            .updatedAt(now)
                            .build(),
                    PromotionVoucher.builder()
                            .code("SUMMIT150K")
                            .title("Chinh phục đỉnh cao: Giảm 150.000 đ")
                            .description("Giảm trực tiếp 150.000 đ cho đơn đặt Tour có giá trị từ 1.500.000 đ.")
                            .discountType("FIXED")
                            .discountValue(BigDecimal.valueOf(150_000))
                            .minOrderAmount(BigDecimal.valueOf(1_500_000))
                            .scope("TOUR")
                            .usageLimit(200)
                            .validFrom(today.minusDays(1))
                            .validTo(today.plusMonths(6))
                            .isActive(true)
                            .createdAt(now)
                            .updatedAt(now)
                            .build()
            ));
        }
        if (voucherRepository.findByCodeIgnoreCase("CAMPWEEKEND").isEmpty()) {
            voucherRepository.save(PromotionVoucher.builder()
                    .code("CAMPWEEKEND")
                    .title("Ưu đãi Cuối Tuần: Giảm 100.000 đ")
                    .description("Giảm trực tiếp 100.000 đ cho đơn Tour hoặc Thuê đồ từ 700.000 đ.")
                    .discountType("FIXED")
                    .discountValue(BigDecimal.valueOf(100_000))
                    .minOrderAmount(BigDecimal.valueOf(700_000))
                    .scope("ALL")
                    .usageLimit(250)
                    .validFrom(today.minusDays(1))
                    .validTo(today.plusMonths(6))
                    .isActive(true)
                    .createdAt(now)
                    .updatedAt(now)
                    .build());
        }
    }
}
