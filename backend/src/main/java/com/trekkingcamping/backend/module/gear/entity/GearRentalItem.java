package com.trekkingcamping.backend.module.gear.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "gear_rental_items", indexes = {
        @Index(name = "idx_gear_rental_item_order", columnList = "rental_order_id"),
        @Index(name = "idx_gear_rental_item_gear", columnList = "gear_item_id")
})
public class GearRentalItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "rental_order_id", nullable = false)
    private GearRentalOrder rentalOrder;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "gear_item_id", nullable = false)
    private GearItem gearItem;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "gear_variant_id")
    private GearVariant gearVariant;

    @Column(name = "variant_label", length = 100)
    private String variantLabel;

    @Column(name = "variant_sku", length = 80)
    private String variantSku;

    @Column(nullable = false)
    private Integer quantity;

    @Column(name = "unit_price_per_day", nullable = false, precision = 12, scale = 2)
    private BigDecimal unitPricePerDay;

    @Column(name = "unit_deposit_fee", nullable = false, precision = 12, scale = 2)
    private BigDecimal unitDepositFee;

    @Column(name = "return_condition", nullable = false, length = 30)
    @Builder.Default
    private String returnCondition = "PENDING"; // PENDING, INTACT, DAMAGED, LOST

    @Column(name = "deduction_amount", nullable = false, precision = 12, scale = 2)
    @Builder.Default
    private BigDecimal deductionAmount = BigDecimal.ZERO;

    @Column(name = "inspection_note", length = 500)
    private String inspectionNote;
}
