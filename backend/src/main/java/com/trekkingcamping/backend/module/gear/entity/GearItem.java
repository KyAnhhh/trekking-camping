package com.trekkingcamping.backend.module.gear.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.BatchSize;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "gear_items", indexes = {
        @Index(name = "idx_gear_item_category", columnList = "category,is_active"),
        @Index(name = "idx_gear_item_ai_tag", columnList = "ai_tag")
})
public class GearItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 50)
    private String code;

    @Column(nullable = false, length = 180)
    private String name;

    @Column(nullable = false, length = 50)
    private String category; // FOOTWEAR, CAMPING, BACKPACK, SAFETY, CLOTHING, NUTRITION

    @Column(name = "ai_tag", length = 64)
    private String aiTag; // Maps to YOLO26 classes (e.g., giay-leo-nui, gay-trekking, leu-trai...)

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(columnDefinition = "TEXT")
    private String specifications;

    @Column(name = "image_url", length = 500)
    private String imageUrl;

    @Column(name = "rental_price_per_day", nullable = false, precision = 12, scale = 2)
    @Builder.Default
    private BigDecimal rentalPricePerDay = BigDecimal.ZERO;

    @Column(name = "min_rental_price_per_day", precision = 12, scale = 2)
    private BigDecimal minRentalPricePerDay;

    @Column(name = "max_rental_price_per_day", precision = 12, scale = 2)
    private BigDecimal maxRentalPricePerDay;

    @Column(name = "deposit_fee", nullable = false, precision = 12, scale = 2)
    @Builder.Default
    private BigDecimal depositFee = BigDecimal.ZERO;

    @Column(name = "total_stock", nullable = false)
    @Builder.Default
    private Integer totalStock = 0;

    @OneToMany(mappedBy = "gearItem", cascade = {CascadeType.PERSIST, CascadeType.MERGE})
    @OrderBy("sortOrder ASC, id ASC")
    @BatchSize(size = 50)
    @Builder.Default
    private List<GearVariant> variants = new ArrayList<>();

    @Column(name = "condition_status", length = 30)
    @Builder.Default
    private String conditionStatus = "NEW"; // NEW, GOOD, FAIR, MAINTENANCE

    @Column(name = "expiry_date")
    private LocalDate expiryDate;

    @Column(name = "turnaround_days", nullable = false, columnDefinition = "integer not null default 1")
    @Builder.Default
    private Integer turnaroundDays = 1;

    @Column(name = "is_active", nullable = false)
    @Builder.Default
    private Boolean isActive = true;

    @Column(name = "created_at")
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "updated_at")
    @Builder.Default
    private LocalDateTime updatedAt = LocalDateTime.now();
}
