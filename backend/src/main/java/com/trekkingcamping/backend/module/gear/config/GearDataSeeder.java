package com.trekkingcamping.backend.module.gear.config;

import com.trekkingcamping.backend.module.gear.entity.GearBundle;
import com.trekkingcamping.backend.module.gear.entity.GearBundleItem;
import com.trekkingcamping.backend.module.gear.entity.GearItem;
import com.trekkingcamping.backend.module.gear.entity.GearRentalItem;
import com.trekkingcamping.backend.module.gear.entity.GearVariant;
import com.trekkingcamping.backend.module.gear.repository.GearBundleRepository;
import com.trekkingcamping.backend.module.gear.repository.GearItemRepository;
import com.trekkingcamping.backend.module.gear.repository.GearRentalItemRepository;
import com.trekkingcamping.backend.module.gear.repository.GearVariantRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

@Component
public class GearDataSeeder implements CommandLineRunner {

    private final GearItemRepository gearItemRepository;
    private final GearVariantRepository gearVariantRepository;
    private final GearRentalItemRepository gearRentalItemRepository;
    private final GearBundleRepository gearBundleRepository;

    public GearDataSeeder(GearItemRepository gearItemRepository,
                          GearVariantRepository gearVariantRepository,
                          GearRentalItemRepository gearRentalItemRepository,
                          GearBundleRepository gearBundleRepository) {
        this.gearItemRepository = gearItemRepository;
        this.gearVariantRepository = gearVariantRepository;
        this.gearRentalItemRepository = gearRentalItemRepository;
        this.gearBundleRepository = gearBundleRepository;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (gearItemRepository.count() == 0) {
            seedBaseItems();
        }
        seedExtraItems();
        backfillVariantsForItems();
        backfillLegacyRentalItems();
        seedBundles();
    }

    private void seedBaseItems() {
        List<GearItem> seedItems = List.of(
                GearItem.builder()
                        .code("GEAR-BOOTS-01")
                        .name("Giày Trekking Cổ Cao Chống Thấm Humtto")
                        .category("FOOTWEAR")
                        .aiTag("giay-leo-nui")
                        .description("Giày leo núi cổ cao bảo vệ mắt cá chân, đế cao su gai sâu Vibram chống trơn trượt trên đá ướt và bùn lầy.")
                        .specifications("Size 36-44 • Chống nước màng Gore-Tex • Trọng lượng 850g/đôi")
                        .imageUrl("/images/gears/trekking-boots.jpg")
                        .rentalPricePerDay(BigDecimal.valueOf(90000))
                        .depositFee(BigDecimal.valueOf(400000))
                        .totalStock(30)
                        .isActive(true)
                        .build(),
                GearItem.builder()
                        .code("GEAR-POLE-01")
                        .name("Gậy Trekking Carbon Siêu Nhẹ Naturehike (Cặp)")
                        .category("FOOTWEAR")
                        .aiTag("gay-trekking")
                        .description("Cặp gậy trợ lực hợp kim Carbon giảm 25% áp lực lên khớp gối khi lên và xuống dốc gắt.")
                        .specifications("Chiều dài 62-135cm • Khóa gạt nhanh • Đầu bọc cao su bám đá")
                        .imageUrl("/images/gears/trekking-poles.jpg")
                        .rentalPricePerDay(BigDecimal.valueOf(40000))
                        .depositFee(BigDecimal.valueOf(200000))
                        .totalStock(50)
                        .isActive(true)
                        .build(),
                GearItem.builder()
                        .code("GEAR-TENT-01")
                        .name("Lều Cắm Trại 2 Lớp Chống Mưa PU3000mm")
                        .category("CAMPING")
                        .aiTag("leu-trai")
                        .description("Lều 2 lớp chịu gió núi, lớp ngoài chống thấm tuyệt đối PU3000mm kèm cọc neo gió nhôm.")
                        .specifications("2 Người / 4 Người • Khung hợp kim nhôm 7001 • Chống mưa PU3000mm")
                        .imageUrl("/images/gears/camping-tent.jpg")
                        .rentalPricePerDay(BigDecimal.valueOf(180000))
                        .depositFee(BigDecimal.valueOf(600000))
                        .totalStock(25)
                        .isActive(true)
                        .build(),
                GearItem.builder()
                        .code("GEAR-BAG-01")
                        .name("Balo Leo Núi Trợ Lực Khung Nhôm")
                        .category("BACKPACK")
                        .aiTag("tas-gunung")
                        .description("Balo trekking chuyên dụng có đai hông trợ lực và thanh đệm lưng thoáng khí, kèm áo trùm mưa.")
                        .specifications("Dung tích 35L / 50L / 65L • Vải Nylon chống rách Ripstop • Kèm raincover")
                        .imageUrl("/images/gears/hiking-backpack.jpg")
                        .rentalPricePerDay(BigDecimal.valueOf(55000))
                        .depositFee(BigDecimal.valueOf(250000))
                        .totalStock(35)
                        .isActive(true)
                        .build(),
                GearItem.builder()
                        .code("GEAR-HEADLAMP-01")
                        .name("Đèn Pin Đội Đầu LED 400 Lumens + Pin Dự Phòng")
                        .category("SAFETY")
                        .aiTag("alat-penerangan")
                        .description("Đèn pin đội đầu giải phóng hai tay khi đi rừng đêm hoặc summit đỉnh lúc rạng đông.")
                        .specifications("Độ sáng 400 lm • Chuẩn chống nước IPX6 • Chiếu xa 80m • Pin sạc USB-C")
                        .imageUrl("/images/gears/headlamp.jpg")
                        .rentalPricePerDay(BigDecimal.valueOf(30000))
                        .depositFee(BigDecimal.valueOf(100000))
                        .totalStock(60)
                        .isActive(true)
                        .build(),
                GearItem.builder()
                        .code("GEAR-JACKET-01")
                        .name("Áo Khoác Gió Gore-Tex 3 Lớp Cản Gió Giữ Nhiệt")
                        .category("CLOTHING")
                        .aiTag("jaket")
                        .description("Áo khoác ngoài chống gió rét vùng núi cao và chống mưa phùn, có mũ trùm bảo vệ gáy.")
                        .specifications("Size S-XL • Chống thấm 10.000mm • Thoáng khí dưới cánh tay")
                        .imageUrl("/images/gears/outer-jacket.jpg")
                        .rentalPricePerDay(BigDecimal.valueOf(80000))
                        .depositFee(BigDecimal.valueOf(350000))
                        .totalStock(25)
                        .isActive(true)
                        .build(),
                GearItem.builder()
                        .code("GEAR-WATER-01")
                        .name("Túi Nước Dã Ngoại Hydration Bladder 2.0L")
                        .category("NUTRITION")
                        .aiTag("air-mineral")
                        .description("Túi nước mềm luồn trong balo có ống hút tiện lợi giúp bổ sung nước liên tục khi đang di chuyển.")
                        .specifications("Dung tích 2.0L • Nhựa TPU an toàn không BPA • Khóa chống rò rỉ")
                        .imageUrl("/images/gears/hydration-bladder.jpg")
                        .rentalPricePerDay(BigDecimal.valueOf(25000))
                        .depositFee(BigDecimal.valueOf(100000))
                        .totalStock(45)
                        .isActive(true)
                        .build(),
                GearItem.builder()
                        .code("GEAR-FIRSTAID-01")
                        .name("Bộ Túi Sơ Cứu Y Tế & Xịt Chống Vắt Rừng")
                        .category("SAFETY")
                        .aiTag("hop-y-te")
                        .description("Túi y tế nhỏ gọn gồm băng gạc vô trùng, thuốc sát trùng, urgo, còi sinh tồn và chai xịt chống vắt.")
                        .specifications("18 món y tế thiết yếu • Túi chống nước • Kèm còi cứu hộ 120dB")
                        .imageUrl("/images/gears/first-aid-kit.jpg")
                        .rentalPricePerDay(BigDecimal.valueOf(20000))
                        .depositFee(BigDecimal.valueOf(80000))
                        .totalStock(50)
                        .isActive(true)
                        .build(),
                GearItem.builder()
                        .code("GEAR-SLEEPBAG-01")
                        .name("Túi Ngủ Lông Vũ Naturehike")
                        .category("CAMPING")
                        .aiTag("tui-ngu")
                        .description("Túi ngủ giữ nhiệt chuyên dụng cho các cung núi cao phía Bắc mùa lạnh hoặc ngủ lán 2.800m.")
                        .specifications("Bản 5°C & -5°C • Trọng lượng 1.1kg • Nén gọn")
                        .imageUrl("/images/gears/sleeping-bag.jpg")
                        .rentalPricePerDay(BigDecimal.valueOf(90000))
                        .depositFee(BigDecimal.valueOf(400000))
                        .totalStock(40)
                        .isActive(true)
                        .build(),
                GearItem.builder()
                        .code("GEAR-MAT-01")
                        .name("Thảm Xốp Foil Nhôm Cách Nhiệt Lót Lều")
                        .category("CAMPING")
                        .aiTag("tham-cach-nhiet")
                        .description("Thảm lót cách nhiệt phản xạ nhiệt cơ thể và ngăn hơi ẩm lạnh từ mặt đất bốc lên.")
                        .specifications("Kích thước 200x150cm • Xốp IXPE phủ bạc 2 mặt • Siêu nhẹ 350g")
                        .imageUrl("/images/gears/insulated-mat.jpg")
                        .rentalPricePerDay(BigDecimal.valueOf(20000))
                        .depositFee(BigDecimal.valueOf(50000))
                        .totalStock(60)
                        .isActive(true)
                        .build()
        );

        gearItemRepository.saveAll(seedItems);
    }

    private void seedExtraItems() {
        List<GearItem> extraItems = List.of(
                GearItem.builder()
                        .code("GEAR-COOKSET-01")
                        .name("Bộ Bếp Gas Dã Ngoại & Nồi Gấp Gọn Fire-Maple")
                        .category("CAMPING")
                        .aiTag("bep-da-ngoai")
                        .description("Bếp đánh lửa áp điện chống gió kèm bộ nồi hợp kim nhôm siêu nhẹ cho 2-4 người.")
                        .specifications("Công suất 3000W • Trọng lượng 480g • Kèm hộp bảo vệ")
                        .imageUrl("https://images.unsplash.com/photo-1510312305653-8ed496efae75?auto=format&fit=crop&w=900&q=80")
                        .rentalPricePerDay(BigDecimal.valueOf(50000))
                        .depositFee(BigDecimal.valueOf(200000))
                        .totalStock(20)
                        .isActive(true)
                        .build(),
                GearItem.builder()
                        .code("GEAR-TARP-01")
                        .name("Tăng Che Mưa Nắng Naturehike Hexagon 4x5m")
                        .category("CAMPING")
                        .aiTag("tang-che")
                        .description("Tăng bạt chống tia UV UPF50+ và chống mưa PU3000mm cho khu sinh hoạt chung.")
                        .specifications("Diện tích 4x5m • Kèm 2 cọc nhôm 2.4m & 8 cọc ghim")
                        .imageUrl("https://images.unsplash.com/photo-1478131143081-80f7f84ca84d?auto=format&fit=crop&w=900&q=80")
                        .rentalPricePerDay(BigDecimal.valueOf(65000))
                        .depositFee(BigDecimal.valueOf(250000))
                        .totalStock(18)
                        .isActive(true)
                        .build(),
                GearItem.builder()
                        .code("GEAR-GAITER-01")
                        .name("Xà Cạp Chống Vắt & Bùn Lầy Cổ Cao")
                        .category("FOOTWEAR")
                        .aiTag("xa-cap")
                        .description("Vải Oxford 600D chống thấm, ôm sát cổ giày ngăn vắt, bùn đất và sỏi đá lọt vào giày.")
                        .specifications("Free size • Dây đai TPU dưới đế giày bền bỉ")
                        .imageUrl("https://images.unsplash.com/photo-1551632811-561732d1e306?auto=format&fit=crop&w=900&q=80")
                        .rentalPricePerDay(BigDecimal.valueOf(25000))
                        .depositFee(BigDecimal.valueOf(80000))
                        .totalStock(40)
                        .isActive(true)
                        .build(),
                GearItem.builder()
                        .code("GEAR-RAINCOAT-01")
                        .name("Bộ Áo Mưa Rời Givi Chống Thấm 10.000mm")
                        .category("CLOTHING")
                        .aiTag("ao-mua")
                        .description("Bộ quần áo mưa tách rời gọn nhẹ, đường may ép seam chống thấm tuyệt đối khi leo núi.")
                        .specifications("Chống nước 10.000mm • Phản quang ban đêm")
                        .imageUrl("https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=900&q=80")
                        .rentalPricePerDay(BigDecimal.valueOf(45000))
                        .depositFee(BigDecimal.valueOf(180000))
                        .totalStock(30)
                        .isActive(true)
                        .build()
        );

        for (GearItem extra : extraItems) {
            if (gearItemRepository.findByCode(extra.getCode()).isEmpty()) {
                gearItemRepository.save(extra);
            }
        }
    }

    private void backfillVariantsForItems() {
        LocalDateTime now = LocalDateTime.now();
        List<GearItem> allItems = gearItemRepository.findAll();

        for (GearItem item : allItems) {
            List<GearVariant> existing = gearVariantRepository.findByGearItemIdOrderBySortOrderAscIdAsc(item.getId());
            if (!existing.isEmpty()) {
                syncAggregates(item, existing);
                continue;
            }

            List<GearVariant> created = switch (item.getCode()) {
                case "GEAR-BOOTS-01" -> buildBootVariants(item, now);
                case "GEAR-JACKET-01" -> buildJacketVariants(item, now);
                case "GEAR-TENT-01" -> List.of(
                        buildVariant(item, "GEAR-TENT-01-2P", "Lều 2 Người", 180000, 600000, 15, 0, now),
                        buildVariant(item, "GEAR-TENT-01-4P", "Lều 4 Người", 260000, 900000, 10, 1, now)
                );
                case "GEAR-BAG-01" -> List.of(
                        buildVariant(item, "GEAR-BAG-01-35L", "35L", 55000, 250000, 10, 0, now),
                        buildVariant(item, "GEAR-BAG-01-50L", "50L", 70000, 350000, 15, 1, now),
                        buildVariant(item, "GEAR-BAG-01-65L", "65L", 90000, 450000, 10, 2, now)
                );
                case "GEAR-SLEEPBAG-01" -> List.of(
                        buildVariant(item, "GEAR-SLEEPBAG-01-5C", "5°C (Mùa hè)", 90000, 400000, 20, 0, now),
                        buildVariant(item, "GEAR-SLEEPBAG-01-M5C", "-5°C (Mùa đông)", 120000, 500000, 20, 1, now)
                );
                case "GEAR-RAINCOAT-01" -> List.of(
                        buildVariant(item, "GEAR-RAINCOAT-01-ML", "Size M/L", 45000, 180000, 15, 0, now),
                        buildVariant(item, "GEAR-RAINCOAT-01-XL", "Size XL", 45000, 180000, 15, 1, now)
                );
                default -> List.of(
                        GearVariant.builder()
                                .gearItem(item)
                                .sku(item.getCode() + "-STD")
                                .label("Tiêu chuẩn")
                                .rentalPricePerDay(item.getRentalPricePerDay() != null ? item.getRentalPricePerDay() : BigDecimal.ZERO)
                                .depositFee(item.getDepositFee() != null ? item.getDepositFee() : BigDecimal.ZERO)
                                .totalStock(item.getTotalStock() != null ? item.getTotalStock() : 0)
                                .conditionStatus(item.getConditionStatus() != null ? item.getConditionStatus() : "NEW")
                                .isActive(true)
                                .sortOrder(0)
                                .createdAt(now)
                                .updatedAt(now)
                                .build()
                );
            };

            List<GearVariant> saved = gearVariantRepository.saveAll(created);
            syncAggregates(item, saved);
        }
    }

    private void backfillLegacyRentalItems() {
        List<GearRentalItem> legacyItems = gearRentalItemRepository.findByGearVariantIsNull();
        if (legacyItems.isEmpty()) return;

        for (GearRentalItem gri : legacyItems) {
            if (gri.getGearItem() == null) continue;
            List<GearVariant> variants = gearVariantRepository.findByGearItemIdOrderBySortOrderAscIdAsc(gri.getGearItem().getId());
            if (!variants.isEmpty()) {
                GearVariant def = variants.get(0);
                gri.setGearVariant(def);
                if (gri.getVariantLabel() == null) gri.setVariantLabel(def.getLabel());
                if (gri.getVariantSku() == null) gri.setVariantSku(def.getSku());
                gearRentalItemRepository.save(gri);
            }
        }
    }

    private List<GearVariant> buildBootVariants(GearItem item, LocalDateTime now) {
        int[][] sizes = {{36, 2}, {37, 3}, {38, 4}, {39, 5}, {40, 5}, {41, 4}, {42, 4}, {43, 2}, {44, 1}};
        List<GearVariant> list = new ArrayList<>();
        for (int i = 0; i < sizes.length; i++) {
            int sz = sizes[i][0];
            int stock = sizes[i][1];
            list.add(buildVariant(item, "GEAR-BOOTS-01-" + sz, "Size " + sz, 90000, 400000, stock, i, now));
        }
        return list;
    }

    private List<GearVariant> buildJacketVariants(GearItem item, LocalDateTime now) {
        String[] sizes = {"S", "M", "L", "XL"};
        int[] stocks = {5, 8, 7, 5};
        List<GearVariant> list = new ArrayList<>();
        for (int i = 0; i < sizes.length; i++) {
            list.add(buildVariant(item, "GEAR-JACKET-01-" + sizes[i], "Size " + sizes[i], 80000, 350000, stocks[i], i, now));
        }
        return list;
    }

    private GearVariant buildVariant(GearItem item, String sku, String label,
                                     long price, long deposit, int stock, int sortOrder, LocalDateTime now) {
        return GearVariant.builder()
                .gearItem(item)
                .sku(sku)
                .label(label)
                .rentalPricePerDay(BigDecimal.valueOf(price))
                .depositFee(BigDecimal.valueOf(deposit))
                .totalStock(stock)
                .conditionStatus("NEW")
                .isActive(true)
                .sortOrder(sortOrder)
                .createdAt(now)
                .updatedAt(now)
                .build();
    }

    private void syncAggregates(GearItem item, List<GearVariant> variants) {
        List<GearVariant> active = variants.stream().filter(v -> Boolean.TRUE.equals(v.getIsActive())).toList();
        if (active.isEmpty()) return;
        int totalStock = active.stream().mapToInt(v -> v.getTotalStock() != null ? v.getTotalStock() : 0).sum();
        BigDecimal minPrice = active.stream().map(GearVariant::getRentalPricePerDay).filter(Objects::nonNull).min(BigDecimal::compareTo).orElse(BigDecimal.ZERO);
        BigDecimal maxPrice = active.stream().map(GearVariant::getRentalPricePerDay).filter(Objects::nonNull).max(BigDecimal::compareTo).orElse(minPrice);
        BigDecimal minDeposit = active.stream().map(GearVariant::getDepositFee).filter(Objects::nonNull).min(BigDecimal::compareTo).orElse(BigDecimal.ZERO);

        item.setTotalStock(totalStock);
        item.setRentalPricePerDay(minPrice);
        item.setMinRentalPricePerDay(minPrice);
        item.setMaxRentalPricePerDay(maxPrice);
        item.setDepositFee(minDeposit);
        gearItemRepository.save(item);
    }

    private void seedBundles() {
        createBundleIfPresent(
                "BUNDLE-BEGINNER",
                "Combo Người Mới 2N1Đ",
                "Trọn bộ cơ bản cho cung đường nhẹ cuối tuần: Giày leo núi, Gậy carbon, Balo trợ lực và Đèn pin đội đầu.",
                15,
                List.of("GEAR-BOOTS-01", "GEAR-POLE-01", "GEAR-BAG-01", "GEAR-HEADLAMP-01")
        );
        createBundleIfPresent(
                "BUNDLE-CAMP",
                "Combo Cắm Trại Ngủ Lều",
                "Đầy đủ lều 2 lớp chống mưa, túi ngủ lông vũ, thảm cách nhiệt và đèn pin cho đêm ngủ giữa rừng.",
                15,
                List.of("GEAR-TENT-01", "GEAR-SLEEPBAG-01", "GEAR-MAT-01", "GEAR-HEADLAMP-01")
        );
        createBundleIfPresent(
                "BUNDLE-SUMMIT",
                "Combo Chinh Phục Đỉnh Cao",
                "Trang bị chuyên sâu cho cung dài & rét: Giày cổ cao, Áo khoác Gore-Tex, Gậy carbon, Balo trợ lực và Đèn pin.",
                15,
                List.of("GEAR-BOOTS-01", "GEAR-JACKET-01", "GEAR-POLE-01", "GEAR-BAG-01", "GEAR-HEADLAMP-01")
        );
        createBundleIfPresent(
                "BUNDLE-CAMP-CHILL",
                "Combo Cắm Trại Cuối Tuần",
                "Đầy đủ lều 2 lớp, tăng che nắng mưa, bộ bếp dã ngoại và đèn pin cho nhóm 2-4 người.",
                18,
                List.of("GEAR-TENT-01", "GEAR-TARP-01", "GEAR-COOKSET-01", "GEAR-HEADLAMP-01")
        );
    }

    private void createBundleIfPresent(String code, String name, String desc, int discountPercent, List<String> itemCodes) {
        if (gearBundleRepository.findByCode(code).isPresent()) return;
        GearBundle bundle = GearBundle.builder()
                .code(code)
                .name(name)
                .description(desc)
                .discountPercent(discountPercent)
                .isActive(true)
                .createdAt(LocalDateTime.now())
                .build();
        for (String itemCode : itemCodes) {
            gearItemRepository.findByCode(itemCode).ifPresent(item ->
                    bundle.getItems().add(GearBundleItem.builder()
                            .bundle(bundle)
                            .gearItem(item)
                            .quantity(1)
                            .build())
            );
        }
        if (!bundle.getItems().isEmpty()) {
            gearBundleRepository.save(bundle);
        }
    }
}
