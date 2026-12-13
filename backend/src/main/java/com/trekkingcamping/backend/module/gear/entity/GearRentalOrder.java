package com.trekkingcamping.backend.module.gear.entity;

import com.trekkingcamping.backend.module.booking.entity.Booking;
import com.trekkingcamping.backend.module.user.entity.User;
import jakarta.persistence.*;
import lombok.*;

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
@Table(name = "gear_rental_orders", indexes = {
        @Index(name = "idx_gear_order_dates_status", columnList = "status,rental_start_date,rental_end_date"),
        @Index(name = "idx_gear_order_hold_expires", columnList = "status,hold_expires_at"),
        @Index(name = "idx_gear_order_booking", columnList = "booking_id")
})
public class GearRentalOrder {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "order_code", nullable = false, unique = true, length = 50)
    private String orderCode;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "booking_id")
    private Booking booking;

    @Column(name = "rental_start_date", nullable = false)
    private LocalDate rentalStartDate;

    @Column(name = "rental_end_date", nullable = false)
    private LocalDate rentalEndDate;

    @Column(name = "rental_days", nullable = false)
    private Integer rentalDays;

    @Column(name = "total_rental_fee", nullable = false, precision = 12, scale = 2)
    @Builder.Default
    private BigDecimal totalRentalFee = BigDecimal.ZERO;

    @Column(name = "discount_amount", nullable = false, precision = 12, scale = 2, columnDefinition = "numeric(12,2) not null default 0")
    @Builder.Default
    private BigDecimal discountAmount = BigDecimal.ZERO;

    @Column(name = "voucher_code", length = 50)
    private String voucherCode;

    @Column(name = "late_fee_amount", nullable = false, precision = 12, scale = 2, columnDefinition = "numeric(12,2) not null default 0")
    @Builder.Default
    private BigDecimal lateFeeAmount = BigDecimal.ZERO;

    @Column(name = "total_deposit_fee", nullable = false, precision = 12, scale = 2)
    @Builder.Default
    private BigDecimal totalDepositFee = BigDecimal.ZERO;

    @Column(name = "total_payable", nullable = false, precision = 12, scale = 2)
    @Builder.Default
    private BigDecimal totalPayable = BigDecimal.ZERO;

    @Column(name = "final_refund_amount", precision = 12, scale = 2)
    private BigDecimal finalRefundAmount;

    @Column(name = "deposit_refunded", nullable = false, columnDefinition = "boolean default false")
    @Builder.Default
    private Boolean depositRefunded = false;

    @Column(name = "refund_status", length = 30)
    @Builder.Default
    private String refundStatus = "NONE"; // NONE, REFUND_REQUIRED, REFUNDED

    @Column(name = "refund_bank_name", length = 120)
    private String refundBankName;

    @Column(name = "refund_account_number", length = 60)
    private String refundAccountNumber;

    @Column(name = "refund_account_name", length = 150)
    private String refundAccountName;

    @Column(name = "refund_reference_code", length = 120)
    private String refundReferenceCode;

    @Column(nullable = false, length = 30)
    @Builder.Default
    private String status = "PENDING_PAYMENT"; // PENDING_PAYMENT, CONFIRMED, DELIVERED, RETURNED, SETTLED, CANCELLED

    @Column(name = "hold_expires_at")
    private LocalDateTime holdExpiresAt;

    @Column(name = "pickup_method", length = 30)
    @Builder.Default
    private String pickupMethod = "BASECAMP"; // BASECAMP, WAREHOUSE, DELIVERY

    @Column(name = "pickup_location", length = 250)
    private String pickupLocation;

    @Column(name = "pickup_note", length = 500)
    private String pickupNote;

    @Column(name = "shipping_fee", nullable = false, precision = 12, scale = 2, columnDefinition = "numeric(12,2) not null default 0")
    @Builder.Default
    private BigDecimal shippingFee = BigDecimal.ZERO;

    @Column(name = "shipping_address", length = 350)
    private String shippingAddress;

    @Column(name = "recipient_phone", length = 30)
    private String recipientPhone;

    @Column(name = "extra_payable_amount", nullable = false, precision = 12, scale = 2, columnDefinition = "numeric(12,2) not null default 0")
    @Builder.Default
    private BigDecimal extraPayableAmount = BigDecimal.ZERO;

    @Column(name = "delivery_photos_json", columnDefinition = "TEXT")
    private String deliveryPhotosJson;

    @Column(name = "inspection_photos_json", columnDefinition = "TEXT")
    private String inspectionPhotosJson;

    @Column(name = "delivered_at")
    private LocalDateTime deliveredAt;

    @Column(name = "returned_at")
    private LocalDateTime returnedAt;

    @OneToMany(mappedBy = "rentalOrder", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<GearRentalItem> items = new ArrayList<>();

    @Column(name = "created_at")
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "updated_at")
    @Builder.Default
    private LocalDateTime updatedAt = LocalDateTime.now();

    public void addItem(GearRentalItem item) {
        items.add(item);
        item.setRentalOrder(this);
    }
}
