package com.trekkingcamping.backend.module.admin.service;

import com.trekkingcamping.backend.module.booking.entity.*;
import com.trekkingcamping.backend.module.booking.repository.*;
import com.trekkingcamping.backend.module.booking.service.*;
import com.trekkingcamping.backend.module.review.entity.TourReview;
import com.trekkingcamping.backend.module.review.repository.TourReviewRepository;
import com.trekkingcamping.backend.module.user.repository.UserRepository;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
public class AdminOperationsService {
    public record MonthlyRevenue(String month, String label, BigDecimal amount, long orderCount) {}
    public record TourRevenue(String tourTitle, BigDecimal amount, long orderCount) {}
    public record Overview(Map<String,Long> bookings,long awaitingReview,long pendingPayments,long refundRequired,
            BigDecimal successfulAmount,BigDecimal refundRequiredAmount,long visibleReviews,long hiddenReviews,
            List<MonthlyRevenue> monthlyRevenue, List<TourRevenue> tourRevenue) {}
    public record PageResult<T>(List<T> items,int page,int totalPages,long totalElements) {
        public static <T> PageResult<T> of(Page<T> p) { return new PageResult<>(p.getContent(),p.getNumber(),p.getTotalPages(),p.getTotalElements()); }
    }
    public record BookingRow(Long id,String code,String tour,String contactName,String status,String participationStatus,
            LocalDate departureDate,Integer people,BigDecimal amount,LocalDateTime deadline) {}
    public record PaymentRow(Long id,Long bookingId,String bookingCode,String orderId,String method,String status,
            BigDecimal amount,LocalDateTime paidAt,Boolean checkoutExpired,boolean canReconcile,
            String paymentTarget,Long gearRentalOrderId,String gearOrderCode,
            BigDecimal refundAmount,String refundReferenceCode,String refundNote,
            String refundBankName,String refundAccountNumber,String refundAccountName,
            LocalDateTime refundedAt,String refundedBy) {}
    public record ConfirmRefundInput(BigDecimal refundAmount,String refundReferenceCode,String refundNote) {}
    public record ReviewRow(Long id,Long bookingId,Long tourId,String tour,String author,Integer rating,String comment,
            boolean approved,LocalDateTime createdAt) {}
    public record Moderation(Boolean expectedApproved,Boolean approved) {}
    public record Reconciliation(Long id,Long bookingId,String status) {}
    public record ResolveInput(String status) {}
    private final BookingRepository bookings;private final PaymentTransactionRepository payments;
    private final TourReviewRepository reviews;private final UserRepository users;
    private final VnpayPaymentService vnpay;private final MomoPaymentService momo;private final VnpayGateway gateway;
    private final MomoPaymentStore store;
    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.trekkingcamping.backend.module.gear.repository.GearRentalOrderRepository gearRentalOrders;
    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.trekkingcamping.backend.module.notification.service.NotificationService notifications;
    @org.springframework.beans.factory.annotation.Autowired(required = false)
    private com.trekkingcamping.backend.module.booking.websocket.BookingWebSocketHandler webSocketHandler;
    public AdminOperationsService(BookingRepository bookings,PaymentTransactionRepository payments,TourReviewRepository reviews,
            UserRepository users,VnpayPaymentService vnpay,MomoPaymentService momo,VnpayGateway gateway,MomoPaymentStore store) {
        this.bookings=bookings;this.payments=payments;this.reviews=reviews;this.users=users;
        this.vnpay=vnpay;this.momo=momo;this.gateway=gateway;this.store=store;
    }
    @Transactional(readOnly=true)
    public Overview overview(String email) {
        admin(email);
        Map<String,Long> counts=new LinkedHashMap<>();
        for(String state:List.of("PENDING","CONFIRMED","COMPLETED","CANCELLED"))counts.put(state,0L);
        for(Object[] row:bookings.statusCounts())counts.put(Objects.toString(row[0],"UNKNOWN"),((Number)row[1]).longValue());
        long visible=reviews.countByIsApprovedTrue();

        List<PaymentTransaction> successfulPayments = payments.findByStatus("SUCCESS");
        LocalDate currentMonth = LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh")).withDayOfMonth(1);
        Map<String, BigDecimal> monthAmounts = new LinkedHashMap<>();
        Map<String, Long> monthCounts = new LinkedHashMap<>();
        DateTimeFormatter keyFmt = DateTimeFormatter.ofPattern("yyyy-MM");
        DateTimeFormatter labelFmt = DateTimeFormatter.ofPattern("'Tháng' M/yy");

        for (int i = 5; i >= 0; i--) {
            LocalDate m = currentMonth.minusMonths(i);
            String k = m.format(keyFmt);
            monthAmounts.put(k, BigDecimal.ZERO);
            monthCounts.put(k, 0L);
        }

        Map<String, BigDecimal> tourAmounts = new HashMap<>();
        Map<String, Long> tourCounts = new HashMap<>();

        for (PaymentTransaction p : successfulPayments) {
            if (p.getPaidAt() != null) {
                String k = p.getPaidAt().format(keyFmt);
                if (monthAmounts.containsKey(k)) {
                    monthAmounts.put(k, monthAmounts.get(k).add(p.getAmount() != null ? p.getAmount() : BigDecimal.ZERO));
                    monthCounts.put(k, monthCounts.get(k) + 1);
                }
            }
            if (p.getBooking() != null && p.getBooking().getSchedule() != null && p.getBooking().getSchedule().getTour() != null) {
                String tourTitle = p.getBooking().getSchedule().getTour().getTitle();
                tourAmounts.put(tourTitle, tourAmounts.getOrDefault(tourTitle, BigDecimal.ZERO).add(p.getAmount() != null ? p.getAmount() : BigDecimal.ZERO));
                tourCounts.put(tourTitle, tourCounts.getOrDefault(tourTitle, 0L) + 1);
            }
        }

        List<MonthlyRevenue> monthlyRevenue = monthAmounts.entrySet().stream()
                .map(e -> {
                    LocalDate m = LocalDate.parse(e.getKey() + "-01");
                    return new MonthlyRevenue(e.getKey(), m.format(labelFmt), e.getValue(), monthCounts.get(e.getKey()));
                })
                .toList();

        List<TourRevenue> tourRevenue = tourAmounts.entrySet().stream()
                .sorted((a, b) -> b.getValue().compareTo(a.getValue()))
                .limit(5)
                .map(e -> new TourRevenue(e.getKey(), e.getValue(), tourCounts.get(e.getKey())))
                .toList();

        return new Overview(counts,bookings.countByStatusAndParticipationStatus("PENDING","REVIEW_REQUIRED"),
                payments.countByStatus("PENDING"),payments.countByStatus("REFUND_REQUIRED"),
                payments.totalAmountByStatus("SUCCESS"),payments.totalAmountByStatus("REFUND_REQUIRED"),visible,reviews.count()-visible,
                monthlyRevenue, tourRevenue);
    }
    @Transactional(readOnly=true)
    public PageResult<BookingRow> bookings(String email,String queue,int page) {
        admin(email);allowed(queue,Set.of("ALL","PENDING","REVIEW_REQUIRED","CONFIRMED","COMPLETED","CANCELLED"));
        Specification<Booking> spec=(root,q,cb)->"ALL".equals(queue)?cb.conjunction():"REVIEW_REQUIRED".equals(queue)?
                cb.and(cb.equal(root.get("status"),"PENDING"),cb.equal(root.get("participationStatus"),queue)):cb.equal(root.get("status"),queue);
        return PageResult.of(bookings.findAll(spec,page(page)).map(b->new BookingRow(b.getId(),b.getBookingCode(),b.getSchedule().getTour().getTitle(),
                b.getContactName(),b.getStatus(),b.getParticipationStatus(),b.getSchedule().getDepartureDate(),b.getNumberOfPax(),b.getTotalAmount(),b.getParticipationDeadline())));
    }
    @Transactional(readOnly=true)
    public PageResult<PaymentRow> payments(String email,String status,int page) {
        admin(email);allowed(status,Set.of("ALL","ACTION_REQUIRED","PENDING","SUCCESS","FAILED","EXPIRED","REFUND_REQUIRED","REFUNDED"));
        Specification<PaymentTransaction> spec=(root,q,cb)->"ALL".equals(status)?cb.conjunction():"ACTION_REQUIRED".equals(status)?cb.or(cb.equal(root.get("status"),"PENDING"),cb.equal(root.get("status"),"REFUND_REQUIRED")):cb.equal(root.get("status"),status);
        return PageResult.of(payments.findAll(spec,page(page)).map(p->{
            Boolean expired=null;
            if("VNPAY_SANDBOX".equals(p.getPaymentMethod()) && "PENDING".equals(p.getStatus()))try { expired=gateway.expired(p.getTransactionCode()); }catch(RuntimeException ignored) {}
            Long bookingId = p.getBooking() != null ? p.getBooking().getId() : null;
            String bookingCode = p.getBooking() != null ? p.getBooking().getBookingCode() : null;
            Long gearOrderId = p.getGearRentalOrder() != null ? p.getGearRentalOrder().getId() : null;
            String gearOrderCode = p.getGearRentalOrder() != null ? p.getGearRentalOrder().getOrderCode() : null;
            String target = p.getPaymentTarget() != null ? p.getPaymentTarget() : (gearOrderId != null ? "GEAR_RENTAL" : "TOUR_BOOKING");
            String bankName = p.getRefundBankName() != null ? p.getRefundBankName() : (p.getGearRentalOrder() != null ? p.getGearRentalOrder().getRefundBankName() : null);
            String accNum = p.getRefundAccountNumber() != null ? p.getRefundAccountNumber() : (p.getGearRentalOrder() != null ? p.getGearRentalOrder().getRefundAccountNumber() : null);
            String accName = p.getRefundAccountName() != null ? p.getRefundAccountName() : (p.getGearRentalOrder() != null ? p.getGearRentalOrder().getRefundAccountName() : null);
            return new PaymentRow(p.getId(),bookingId,bookingCode,p.getTransactionCode(),p.getPaymentMethod(),p.getStatus(),
                    p.getAmount(),p.getPaidAt(),expired,"PENDING".equals(p.getStatus()) && Set.of("VNPAY_SANDBOX","MOMO_SANDBOX").contains(Objects.toString(p.getPaymentMethod(),"")),
                    target,gearOrderId,gearOrderCode,p.getRefundAmount(),p.getRefundReferenceCode(),p.getRefundNote(),
                    bankName,accNum,accName,p.getRefundedAt(),p.getRefundedBy());
        }));
    }

    @Transactional
    public PaymentRow confirmRefund(String email, Long transactionId, ConfirmRefundInput input) {
        admin(email);
        PaymentTransaction p = payments.findById(transactionId).orElseThrow(AdminOperationsService::missing);
        if (!"REFUND_REQUIRED".equals(p.getStatus())) {
            throw conflict("Chỉ có thể xác nhận hoàn tiền cho giao dịch đang ở trạng thái REFUND_REQUIRED.");
        }
        BigDecimal finalRefund = input != null && input.refundAmount() != null
                ? input.refundAmount()
                : (p.getRefundAmount() != null ? p.getRefundAmount() : p.getAmount());
        if (finalRefund == null || finalRefund.compareTo(BigDecimal.ZERO) < 0 || (p.getAmount() != null && finalRefund.compareTo(p.getAmount()) > 0)) {
            throw new IllegalArgumentException("Số tiền hoàn không hợp lệ.");
        }
        String refCode = input != null && input.refundReferenceCode() != null ? input.refundReferenceCode().trim() : null;
        String note = input != null && input.refundNote() != null ? input.refundNote().trim() : p.getRefundNote();

        LocalDateTime now = LocalDateTime.now();
        p.setStatus("REFUNDED");
        p.setRefundAmount(finalRefund);
        p.setRefundReferenceCode(refCode);
        p.setRefundNote(note);
        p.setRefundedAt(now);
        p.setRefundedBy(email);
        payments.save(p);

        if (p.getGearRentalOrder() != null && gearRentalOrders != null) {
            var order = p.getGearRentalOrder();
            order.setDepositRefunded(true);
            order.setRefundStatus("REFUNDED");
            order.setFinalRefundAmount(finalRefund);
            if (refCode != null && !refCode.isBlank()) {
                order.setRefundReferenceCode(refCode);
            }
            order.setUpdatedAt(now);
            gearRentalOrders.save(order);
        }

        if (p.getBooking() != null && notifications != null) {
            notifications.booking(p.getBooking(), "PAYMENT:" + p.getTransactionCode() + ":REFUNDED",
                    "Đã hoàn tiền giao dịch " + p.getTransactionCode(),
                    "Quản trị viên đã xác nhận hoàn " + finalRefund + " đ" + (refCode != null && !refCode.isBlank() ? " (Mã GD: " + refCode + ")" : "") + ".");
        }

        try {
            if (webSocketHandler != null) {
                Map<String, Object> payload = new HashMap<>();
                payload.put("transactionId", p.getId());
                payload.put("orderId", p.getTransactionCode());
                payload.put("bookingId", p.getBooking() != null ? p.getBooking().getId() : null);
                payload.put("gearRentalOrderId", p.getGearRentalOrder() != null ? p.getGearRentalOrder().getId() : null);
                payload.put("refundAmount", finalRefund);
                payload.put("refundReferenceCode", refCode);
                payload.put("status", "REFUNDED");
                payload.put("message", "Đã xác nhận hoàn tiền " + finalRefund + " đ cho giao dịch " + p.getTransactionCode());
                webSocketHandler.broadcast("PAYMENT_REFUNDED", payload);
            }
        } catch (Exception ignored) {}

        Long bookingId = p.getBooking() != null ? p.getBooking().getId() : null;
        String bookingCode = p.getBooking() != null ? p.getBooking().getBookingCode() : null;
        Long gearOrderId = p.getGearRentalOrder() != null ? p.getGearRentalOrder().getId() : null;
        String gearOrderCode = p.getGearRentalOrder() != null ? p.getGearRentalOrder().getOrderCode() : null;
        String target = p.getPaymentTarget() != null ? p.getPaymentTarget() : (gearOrderId != null ? "GEAR_RENTAL" : "TOUR_BOOKING");
        String bankName = p.getRefundBankName() != null ? p.getRefundBankName() : (p.getGearRentalOrder() != null ? p.getGearRentalOrder().getRefundBankName() : null);
        String accNum = p.getRefundAccountNumber() != null ? p.getRefundAccountNumber() : (p.getGearRentalOrder() != null ? p.getGearRentalOrder().getRefundAccountNumber() : null);
        String accName = p.getRefundAccountName() != null ? p.getRefundAccountName() : (p.getGearRentalOrder() != null ? p.getGearRentalOrder().getRefundAccountName() : null);
        return new PaymentRow(p.getId(), bookingId, bookingCode, p.getTransactionCode(), p.getPaymentMethod(), p.getStatus(),
                p.getAmount(), p.getPaidAt(), null, false, target, gearOrderId, gearOrderCode,
                p.getRefundAmount(), p.getRefundReferenceCode(), p.getRefundNote(),
                bankName, accNum, accName, p.getRefundedAt(), p.getRefundedBy());
    }
    // External query runs outside a DB transaction. Existing stores verify results and lock rows when applying them.
    public Reconciliation reconcile(String email,Long id,String ip) {
        admin(email);var p=payments.findById(id).orElseThrow(AdminOperationsService::missing);
        if(!"PENDING".equals(p.getStatus()))throw conflict("Giao dịch không còn chờ đối soát. Hãy tải lại danh sách.");
        if("VNPAY_SANDBOX".equals(p.getPaymentMethod())) { var r=vnpay.refresh(email,p.getTransactionCode(),ip);return new Reconciliation(id,r.bookingId(),r.status()); }
        if("MOMO_SANDBOX".equals(p.getPaymentMethod())) { var r=momo.refresh(email,p.getTransactionCode());return new Reconciliation(id,r.bookingId(),r.status()); }
        throw conflict("Phương thức này chưa hỗ trợ đối soát tự động.");
    }
    @Transactional
    public Reconciliation resolve(String email,Long id,ResolveInput input) {
        admin(email);
        if(input==null || input.status()==null || input.status().isBlank())throw new IllegalArgumentException("Thiếu trạng thái đối soát.");
        String target=input.status().trim().toUpperCase();
        allowed(target,Set.of("SUCCESS","FAILED","EXPIRED"));
        var p=payments.findById(id).orElseThrow(AdminOperationsService::missing);
        if(!"PENDING".equals(p.getStatus()))throw conflict("Giao dịch không còn ở trạng thái chờ đối soát.");
        if(store==null)throw conflict("Payment store chưa được cấu hình.");
        var attempt=store.applyManualResolution(p.getTransactionCode(),target);
        return new Reconciliation(id,attempt.bookingId(),attempt.status());
    }
    @Transactional(readOnly=true)
    public PageResult<ReviewRow> reviews(String email,String visibility,int page) {
        admin(email);allowed(visibility,Set.of("ALL","VISIBLE","HIDDEN"));
        Specification<TourReview> spec=(root,q,cb)->"ALL".equals(visibility)?cb.conjunction():
                cb.equal(cb.coalesce(root.<Boolean>get("isApproved"),false),"VISIBLE".equals(visibility));
        return PageResult.of(reviews.findAll(spec,page(page)).map(this::review));
    }
    @Transactional
    public ReviewRow moderate(String email,Long id,Moderation input) {
        admin(email);if(input==null || input.approved()==null || input.expectedApproved()==null)throw new IllegalArgumentException("Thiếu trạng thái đánh giá.");
        var r=reviews.locked(id).orElseThrow(AdminOperationsService::missing);
        if(Boolean.TRUE.equals(r.getIsApproved())!=input.expectedApproved())throw conflict("Đánh giá đã thay đổi. Tải lại trước khi xử lý.");
        r.setIsApproved(input.approved());reviews.save(r);return review(r);
    }
    private ReviewRow review(TourReview r) {
        return new ReviewRow(r.getId(),r.getBooking()==null?null:r.getBooking().getId(),r.getTour().getId(),r.getTour().getTitle(),
                r.getUser()==null?"Khách du lịch":Objects.toString(r.getUser().getFullName(),"Khách du lịch"),r.getRating(),r.getComment(),Boolean.TRUE.equals(r.getIsApproved()),r.getCreatedAt());
    }
    private void admin(String email) {
        if(email==null || email.isBlank())throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,"Vui lòng đăng nhập.");
        var user=users.findByEmail(email).orElseThrow(()->new ResponseStatusException(HttpStatus.UNAUTHORIZED,"Không tìm thấy tài khoản."));
        if(!Boolean.TRUE.equals(user.getIsActive()) || user.getRole()==null || !"ROLE_ADMIN".equals(user.getRole().getName()))
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Chỉ quản trị viên được thực hiện thao tác này.");
    }
    private static PageRequest page(int page) { if(page<0 || page>10000)throw new IllegalArgumentException("Trang không hợp lệ.");return PageRequest.of(page,20,Sort.by(Sort.Direction.DESC,"id")); }
    private static void allowed(String value,Set<String> values) { if(value==null || !values.contains(value))throw new IllegalArgumentException("Bộ lọc không hợp lệ."); }
    private static ResponseStatusException missing() { return new ResponseStatusException(HttpStatus.NOT_FOUND,"Không tìm thấy dữ liệu."); }
    private static ResponseStatusException conflict(String message) { return new ResponseStatusException(HttpStatus.CONFLICT,message); }
}
