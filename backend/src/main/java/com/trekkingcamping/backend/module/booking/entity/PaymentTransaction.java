package com.trekkingcamping.backend.module.booking.entity;

import com.trekkingcamping.backend.module.gear.entity.GearRentalOrder;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "payment_transactions")
public class PaymentTransaction {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "booking_id")
    private Booking booking;

    @ManyToOne
    @JoinColumn(name = "gear_rental_order_id")
    private GearRentalOrder gearRentalOrder;

    @Column(name = "payment_target", length = 30)
    private String paymentTarget = "TOUR_BOOKING"; // TOUR_BOOKING | GEAR_RENTAL

    @Column(name = "transaction_code")
    private String transactionCode;

    @Column(name = "payment_method")
    private String paymentMethod;

    private BigDecimal amount;
    private String status;

    @Column(name = "paid_at")
    private LocalDateTime paidAt;

    @Column(name = "refund_amount", precision = 12, scale = 2)
    private BigDecimal refundAmount;

    @Column(name = "refund_reference_code", length = 120)
    private String refundReferenceCode;

    @Column(name = "refund_note", length = 500)
    private String refundNote;

    @Column(name = "refunded_at")
    private LocalDateTime refundedAt;

    @Column(name = "refunded_by", length = 150)
    private String refundedBy;

    @Column(name = "refund_bank_name", length = 120)
    private String refundBankName;

    @Column(name = "refund_account_number", length = 60)
    private String refundAccountNumber;

    @Column(name = "refund_account_name", length = 150)
    private String refundAccountName;

    public PaymentTransaction() {}

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Booking getBooking() { return booking; }
    public void setBooking(Booking booking) { this.booking = booking; }
    public GearRentalOrder getGearRentalOrder() { return gearRentalOrder; }
    public void setGearRentalOrder(GearRentalOrder gearRentalOrder) { this.gearRentalOrder = gearRentalOrder; }
    public String getPaymentTarget() { return paymentTarget; }
    public void setPaymentTarget(String paymentTarget) { this.paymentTarget = paymentTarget; }
    public String getTransactionCode() { return transactionCode; }
    public void setTransactionCode(String transactionCode) { this.transactionCode = transactionCode; }
    public String getPaymentMethod() { return paymentMethod; }
    public void setPaymentMethod(String paymentMethod) { this.paymentMethod = paymentMethod; }
    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal amount) { this.amount = amount; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public LocalDateTime getPaidAt() { return paidAt; }
    public void setPaidAt(LocalDateTime paidAt) { this.paidAt = paidAt; }
    public BigDecimal getRefundAmount() { return refundAmount; }
    public void setRefundAmount(BigDecimal refundAmount) { this.refundAmount = refundAmount; }
    public String getRefundReferenceCode() { return refundReferenceCode; }
    public void setRefundReferenceCode(String refundReferenceCode) { this.refundReferenceCode = refundReferenceCode; }
    public String getRefundNote() { return refundNote; }
    public void setRefundNote(String refundNote) { this.refundNote = refundNote; }
    public LocalDateTime getRefundedAt() { return refundedAt; }
    public void setRefundedAt(LocalDateTime refundedAt) { this.refundedAt = refundedAt; }
    public String getRefundedBy() { return refundedBy; }
    public void setRefundedBy(String refundedBy) { this.refundedBy = refundedBy; }
    public String getRefundBankName() { return refundBankName; }
    public void setRefundBankName(String refundBankName) { this.refundBankName = refundBankName; }
    public String getRefundAccountNumber() { return refundAccountNumber; }
    public void setRefundAccountNumber(String refundAccountNumber) { this.refundAccountNumber = refundAccountNumber; }
    public String getRefundAccountName() { return refundAccountName; }
    public void setRefundAccountName(String refundAccountName) { this.refundAccountName = refundAccountName; }
}