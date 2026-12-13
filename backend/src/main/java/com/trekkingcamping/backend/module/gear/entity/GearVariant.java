package com.trekkingcamping.backend.module.gear.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "gear_variants",
        uniqueConstraints = {
                @UniqueConstraint(name = "uk_gear_variant_item_label", columnNames = {"gear_item_id", "label"})
        },
        indexes = {
                @Index(name = "idx_gear_variant_item", columnList = "gear_item_id,is_active")
        })
public class GearVariant {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "gear_item_id", nullable = false)
    private GearItem gearItem;

    @Column(nullable = false, unique = true, length = 80)
    private String sku;

    @Column(nullable = false, length = 100)
    private String label;

    @Column(name = "rental_price_per_day", nullable = false, precision = 12, scale = 2)
    @Builder.Default
    private BigDecimal rentalPricePerDay = BigDecimal.ZERO;

    @Column(name = "deposit_fee", nullable = false, precision = 12, scale = 2)
    @Builder.Default
    private BigDecimal depositFee = BigDecimal.ZERO;

    @Column(name = "total_stock", nullable = false)
    @Builder.Default
    private Integer totalStock = 0;

    @Column(name = "maintenance_stock", nullable = false, columnDefinition = "integer not null default 0")
    @Builder.Default
    private Integer maintenanceStock = 0;

    @Column(name = "condition_status", length = 30)
    @Builder.Default
    private String conditionStatus = "NEW"; // NEW, GOOD, FAIR, MAINTENANCE

    @Column(name = "is_active", nullable = false)
    @Builder.Default
    private Boolean isActive = true;

    @Column(name = "sort_order", nullable = false)
    @Builder.Default
    private Integer sortOrder = 0;

    @Column(name = "created_at")
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "updated_at")
    @Builder.Default
    private LocalDateTime updatedAt = LocalDateTime.now();
}
