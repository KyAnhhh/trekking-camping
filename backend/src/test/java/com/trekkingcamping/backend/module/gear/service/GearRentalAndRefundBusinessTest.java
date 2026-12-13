package com.trekkingcamping.backend.module.gear.service;

import com.trekkingcamping.backend.module.admin.service.AdminOperationsService;
import com.trekkingcamping.backend.module.booking.entity.Booking;
import com.trekkingcamping.backend.module.booking.entity.PaymentTransaction;
import com.trekkingcamping.backend.module.booking.repository.BookingRepository;
import com.trekkingcamping.backend.module.booking.repository.PaymentTransactionRepository;
import com.trekkingcamping.backend.module.booking.service.MomoPaymentService;
import com.trekkingcamping.backend.module.booking.service.MomoPaymentStore;
import com.trekkingcamping.backend.module.booking.service.VnpayGateway;
import com.trekkingcamping.backend.module.booking.service.VnpayPaymentService;
import com.trekkingcamping.backend.module.booking.websocket.BookingWebSocketHandler;
import com.trekkingcamping.backend.module.gear.dto.CreateRentalOrderRequest;
import com.trekkingcamping.backend.module.gear.entity.GearItem;
import com.trekkingcamping.backend.module.gear.entity.GearRentalItem;
import com.trekkingcamping.backend.module.gear.entity.GearRentalOrder;
import com.trekkingcamping.backend.module.gear.entity.GearVariant;
import com.trekkingcamping.backend.module.gear.repository.GearItemRepository;
import com.trekkingcamping.backend.module.gear.repository.GearRentalOrderRepository;
import com.trekkingcamping.backend.module.gear.repository.GearVariantRepository;
import com.trekkingcamping.backend.module.review.repository.TourReviewRepository;
import com.trekkingcamping.backend.module.user.entity.Role;
import com.trekkingcamping.backend.module.user.entity.User;
import com.trekkingcamping.backend.module.user.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class GearRentalAndRefundBusinessTest {

    @Mock private GearItemRepository gearItemRepository;
    @Mock private GearVariantRepository gearVariantRepository;
    @Mock private GearRentalOrderRepository rentalOrderRepository;
    @Mock private GearInventoryService inventoryService;
    @Mock private UserRepository userRepository;
    @Mock private BookingRepository bookingRepository;
    @Mock private PaymentTransactionRepository paymentTransactionRepository;
    @Mock private BookingWebSocketHandler webSocketHandler;
    @Mock private TourReviewRepository tourReviewRepository;
    @Mock private VnpayPaymentService vnpayPaymentService;
    @Mock private MomoPaymentService momoPaymentService;
    @Mock private VnpayGateway vnpayGateway;
    @Mock private MomoPaymentStore momoPaymentStore;

    @Test
    void tcBe08_createRentalOrderRejectsWhenStockUnderPessimisticLockInsufficient() {
        GearRentalService rentalService = new GearRentalService(
                gearItemRepository, gearVariantRepository, rentalOrderRepository,
                inventoryService, userRepository, bookingRepository,
                paymentTransactionRepository, webSocketHandler
        );

        User client = new User();
        client.setId(7L);
        client.setEmail("phankyanh@example.com");
        when(userRepository.findByEmail("phankyanh@example.com")).thenReturn(Optional.of(client));

        LocalDate start = LocalDate.now().plusDays(5);
        LocalDate end = start.plusDays(2);
        when(inventoryService.validateExplicitDateRange(start, end)).thenReturn(new LocalDate[]{start, end});

        GearItem tent = GearItem.builder().id(1L).code("TENT-01").name("Lều 2 người").isActive(true).build();
        GearVariant variant = GearVariant.builder()
                .id(101L)
                .gearItem(tent)
                .label("Standard")
                .sku("TENT-STD")
                .totalStock(3)
                .conditionStatus("NEW")
                .isActive(true)
                .rentalPricePerDay(BigDecimal.valueOf(80000))
                .depositFee(BigDecimal.valueOf(300000))
                .build();

        when(gearVariantRepository.findAllByIdInForUpdate(List.of(101L))).thenReturn(List.of(variant));
        when(inventoryService.getAvailableStockForVariant(variant, start, end)).thenReturn(1);

        CreateRentalOrderRequest request = new CreateRentalOrderRequest(
                null, start, end, "BASECAMP", null, null, null, null, null,
                List.of(new CreateRentalOrderRequest.ItemRequest(1L, 101L, 2))
        );

        assertThatThrownBy(() -> rentalService.createRentalOrder("phankyanh@example.com", request))
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(ex -> assertThat(((ResponseStatusException) ex).getStatusCode()).isEqualTo(HttpStatus.CONFLICT));

        verify(gearVariantRepository).findAllByIdInForUpdate(List.of(101L));
        verify(rentalOrderRepository, never()).save(any());
    }

    @Test
    void tcBe09_schedulerReleasesExpiredPendingHoldAndBroadcastsStockUpdate() {
        GearHoldExpirationScheduler scheduler = new GearHoldExpirationScheduler(rentalOrderRepository, webSocketHandler);
        GearRentalOrder expiredOrder = GearRentalOrder.builder()
                .id(55L)
                .orderCode("GR-EXP-01")
                .status("PENDING_PAYMENT")
                .holdExpiresAt(LocalDateTime.now().minusMinutes(5))
                .build();
        when(rentalOrderRepository.findExpiredPendingOrders(any(LocalDateTime.class))).thenReturn(List.of(expiredOrder));

        scheduler.releaseExpiredHolds();

        assertThat(expiredOrder.getStatus()).isEqualTo("CANCELLED");
        verify(rentalOrderRepository).saveAll(List.of(expiredOrder));
        verify(webSocketHandler).broadcast(eq("GEAR_STOCK_UPDATED"), anyMap());
    }

    @Test
    void tcBe10_cascadeCancelForBookingCancelsConfirmedGearRentalAndMarks100PercentRefund() {
        GearRentalService rentalService = new GearRentalService(
                gearItemRepository, gearVariantRepository, rentalOrderRepository,
                inventoryService, userRepository, bookingRepository,
                paymentTransactionRepository, webSocketHandler
        );

        User client = new User();
        client.setId(7L);
        client.setEmail("phankyanh@example.com");
        Booking booking = new Booking();
        booking.setId(12L);
        booking.setBookingCode("BK-12");

        GearItem boots = GearItem.builder().id(2L).code("BOOTS-01").name("Giày trekking").isActive(true).build();
        GearRentalOrder order = GearRentalOrder.builder()
                .id(88L)
                .orderCode("GR-88")
                .user(client)
                .booking(booking)
                .rentalStartDate(LocalDate.now().plusDays(1))
                .rentalEndDate(LocalDate.now().plusDays(3))
                .rentalDays(3)
                .status("CONFIRMED")
                .totalRentalFee(BigDecimal.valueOf(240000))
                .totalDepositFee(BigDecimal.valueOf(500000))
                .shippingFee(BigDecimal.ZERO)
                .totalPayable(BigDecimal.valueOf(740000))
                .build();
        order.addItem(GearRentalItem.builder()
                .gearItem(boots)
                .quantity(1)
                .unitPricePerDay(BigDecimal.valueOf(80000))
                .unitDepositFee(BigDecimal.valueOf(500000))
                .build());

        PaymentTransaction paidTx = new PaymentTransaction();
        paidTx.setId(300L);
        paidTx.setTransactionCode("VNPAY-300");
        paidTx.setStatus("SUCCESS");
        paidTx.setAmount(BigDecimal.valueOf(740000));
        paidTx.setGearRentalOrder(order);

        when(rentalOrderRepository.findByBookingIdAndStatusIn(12L, List.of("PENDING_PAYMENT", "CONFIRMED")))
                .thenReturn(List.of(order));
        when(paymentTransactionRepository.findByGearRentalOrderIdOrderByIdDesc(88L)).thenReturn(List.of(paidTx));
        when(rentalOrderRepository.save(any(GearRentalOrder.class))).thenAnswer(inv -> inv.getArgument(0));

        rentalService.cascadeCancelForBooking(12L, "Vietcombank", "0123456789", "PHAN KY ANH");

        assertThat(order.getStatus()).isEqualTo("CANCELLED");
        assertThat(order.getRefundStatus()).isEqualTo("REFUND_REQUIRED");
        assertThat(order.getFinalRefundAmount()).isEqualByComparingTo("740000");
        assertThat(order.getRefundBankName()).isEqualTo("Vietcombank");
        assertThat(order.getRefundAccountNumber()).isEqualTo("0123456789");

        assertThat(paidTx.getStatus()).isEqualTo("REFUND_REQUIRED");
        assertThat(paidTx.getRefundAmount()).isEqualByComparingTo("740000");
        verify(paymentTransactionRepository).save(paidTx);
    }

    @Test
    void tcBe11_adminConfirmRefundUpdatesTransactionAndGearOrderToRefunded() {
        AdminOperationsService adminService = new AdminOperationsService(
                bookingRepository, paymentTransactionRepository, tourReviewRepository,
                userRepository, vnpayPaymentService, momoPaymentService, vnpayGateway, momoPaymentStore
        );
        ReflectionTestUtils.setField(adminService, "gearRentalOrders", rentalOrderRepository);
        ReflectionTestUtils.setField(adminService, "webSocketHandler", webSocketHandler);

        Role adminRole = new Role();
        adminRole.setName("ROLE_ADMIN");
        User admin = new User();
        admin.setEmail("admin@trekkingcamping.com");
        admin.setIsActive(true);
        admin.setRole(adminRole);
        when(userRepository.findByEmail("admin@trekkingcamping.com")).thenReturn(Optional.of(admin));

        GearRentalOrder rentalOrder = GearRentalOrder.builder()
                .id(88L)
                .orderCode("GR-88")
                .refundBankName("Vietcombank")
                .refundAccountNumber("0123456789")
                .refundAccountName("PHAN KY ANH")
                .build();

        PaymentTransaction tx = new PaymentTransaction();
        tx.setId(300L);
        tx.setTransactionCode("VNPAY-300");
        tx.setPaymentMethod("VNPAY_SANDBOX");
        tx.setStatus("REFUND_REQUIRED");
        tx.setAmount(BigDecimal.valueOf(740000));
        tx.setRefundAmount(BigDecimal.valueOf(740000));
        tx.setGearRentalOrder(rentalOrder);
        when(paymentTransactionRepository.findById(300L)).thenReturn(Optional.of(tx));

        var result = adminService.confirmRefund(
                "admin@trekkingcamping.com",
                300L,
                new AdminOperationsService.ConfirmRefundInput(BigDecimal.valueOf(740000), "FT26342001", "Đã CK hoàn")
        );

        assertThat(result.status()).isEqualTo("REFUNDED");
        assertThat(result.refundReferenceCode()).isEqualTo("FT26342001");
        assertThat(tx.getStatus()).isEqualTo("REFUNDED");
        assertThat(tx.getRefundedBy()).isEqualTo("admin@trekkingcamping.com");
        assertThat(rentalOrder.getRefundStatus()).isEqualTo("REFUNDED");
        assertThat(rentalOrder.getDepositRefunded()).isTrue();
        verify(paymentTransactionRepository).save(tx);
        verify(rentalOrderRepository).save(rentalOrder);
        verify(webSocketHandler).broadcast(eq("PAYMENT_REFUNDED"), anyMap());
    }
}
