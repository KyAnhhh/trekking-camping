package com.trekkingcamping.backend.module.booking.controller;

import com.trekkingcamping.backend.common.dto.ApiResponse;
import com.trekkingcamping.backend.config.VnpayProperties;
import com.trekkingcamping.backend.module.booking.service.VnpayPaymentService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.net.URI;

@RestController
@RequestMapping("/api/payments/vnpay")
public class VnpayPaymentController {
    private final VnpayPaymentService service;
    private final VnpayProperties config;
    public VnpayPaymentController(VnpayPaymentService service, VnpayProperties config) { this.service = service; this.config = config; }
    public record StartRequest(Long bookingId, Long rentalOrderId) {
        public StartRequest(Long bookingId) { this(bookingId, null); }
    }
    @PostMapping("/start")
    public ApiResponse<VnpayPaymentService.Checkout> start(@AuthenticationPrincipal String email,
            @RequestBody StartRequest body, HttpServletRequest request) {
        if (body.rentalOrderId() != null && body.rentalOrderId() > 0) {
            return new ApiResponse<>(1000, "Thành công", service.startGearRental(email, body.rentalOrderId(), request.getRemoteAddr()));
        }
        if (body.bookingId() == null || body.bookingId() <= 0) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Mã đơn thanh toán không hợp lệ.");
        return new ApiResponse<>(1000, "Thành công", service.start(email, body.bookingId(), request.getRemoteAddr()));
    }
    @GetMapping("/{orderId}/status")
    public ApiResponse<VnpayPaymentService.Checkout> status(@AuthenticationPrincipal String email, @PathVariable String orderId) {
        return new ApiResponse<>(1000, "Thành công", service.status(email, orderId));
    }
    @PostMapping("/{orderId}/refresh")
    public ApiResponse<VnpayPaymentService.Checkout> refresh(@AuthenticationPrincipal String email, @PathVariable String orderId, HttpServletRequest request) {
        return new ApiResponse<>(1000, "Thành công", service.refresh(email, orderId, request.getRemoteAddr()));
    }
    @GetMapping("/return")
    public ResponseEntity<Void> returned(HttpServletRequest request) {
        config.requireCheckout(); // Validate the configured redirect, never accept a URL from query params.
        var result = service.returned(request.getParameterMap());
        return ResponseEntity.status(HttpStatus.SEE_OTHER)
                .header("Referrer-Policy", "no-referrer").cacheControl(CacheControl.noStore())
                .location(URI.create(config.getFrontendUrl() + "/payment/vnpay/return?orderId=" + result.orderId())).build();
    }

    @GetMapping("/ipn")
    public ResponseEntity<java.util.Map<String, String>> ipn(HttpServletRequest request) {
        try {
            service.returned(request.getParameterMap());
            return ResponseEntity.ok(java.util.Map.of("RspCode", "00", "Message", "Confirm Success"));
        } catch (ResponseStatusException ex) {
            String code = ex.getStatusCode().value() == 400 ? "97" : "99";
            return ResponseEntity.ok(java.util.Map.of("RspCode", code, "Message", ex.getReason() != null ? ex.getReason() : "Invalid request"));
        } catch (Exception ex) {
            return ResponseEntity.ok(java.util.Map.of("RspCode", "99", "Message", "Unknown error"));
        }
    }
}
