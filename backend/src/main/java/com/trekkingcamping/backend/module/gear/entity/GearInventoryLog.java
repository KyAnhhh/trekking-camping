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
@Table(name = "gear_inventory_logs", indexes = {
        @Index(name = "idx_gear_inv_log_item", columnList = "gear_item_id,created_at"),
        @Index(name = "idx_gear_inv_log_variant", columnList = "gear_variant_id")
})
public class GearInventoryLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "gear_item_id", nullable = false)
    private GearItem gearItem;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "gear_variant_id")
    private GearVariant gearVariant;

    @Column(name = "change_type", nullable = false, length = 30)
    private String changeType; // RESTOCK, DAMAGED, LOST, MAINTENANCE_IN, MAINTENANCE_OUT, ADJUSTMENT

    @Column(name = "quantity_delta", nullable = false)
    private Integer quantityDelta;

    @Column(name = "previous_stock", nullable = false)
    private Integer previousStock;

    @Column(name = "new_stock", nullable = false)
    private Integer newStock;

    @Column(length = 500)
    private String reason;

    @Column(name = "order_code", length = 50)
    private String orderCode;

    @Column(name = "actor_email", length = 150)
    private String actorEmail;

    @Column(name = "supplier_id")
    private Long supplierId;

    @Column(name = "supplier_name", length = 160)
    private String supplierName;

    @Column(name = "unit_cost", precision = 12, scale = 2)
    private BigDecimal unitCost;

    @Column(name = "created_at", nullable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();
}
