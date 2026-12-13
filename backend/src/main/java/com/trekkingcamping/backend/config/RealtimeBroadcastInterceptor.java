package com.trekkingcamping.backend.config;

import com.trekkingcamping.backend.module.booking.websocket.BookingWebSocketHandler;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

import java.util.Map;
import java.util.Set;

@Component
public class RealtimeBroadcastInterceptor implements HandlerInterceptor {

    private static final Set<String> MUTATION_METHODS = Set.of("POST", "PUT", "PATCH", "DELETE");
    private final BookingWebSocketHandler webSocketHandler;

    public RealtimeBroadcastInterceptor(BookingWebSocketHandler webSocketHandler) {
        this.webSocketHandler = webSocketHandler;
    }

    @Override
    public void afterCompletion(HttpServletRequest request, HttpServletResponse response, Object handler, Exception ex) {
        if (ex != null) return;
        int status = response.getStatus();
        if (status < 200 || status >= 300) return;
        String method = request.getMethod();
        if (method == null || !MUTATION_METHODS.contains(method.toUpperCase())) return;

        String uri = request.getRequestURI();
        if (uri == null || !uri.startsWith("/api/")) return;
        if (uri.startsWith("/api/chat")
                || uri.startsWith("/api/auth")
                || uri.startsWith("/api/ai")
                || uri.equals("/api/gear-rentals/check-availability")
                || uri.equals("/api/gears/ai-suggestions")) {
            return;
        }

        String eventType = resolveEventType(uri);
        if (eventType == null) return;

        try {
            webSocketHandler.broadcast(eventType, Map.of(
                    "path", uri,
                    "method", method,
                    "timestamp", System.currentTimeMillis()
            ));
        } catch (Exception ignored) {}
    }

    private String resolveEventType(String uri) {
        if (uri.startsWith("/api/admin/gears")) return "GEAR_CATALOG_UPDATED";
        if (uri.startsWith("/api/admin/gear-rentals") || uri.startsWith("/api/gear-rentals")) return "GEAR_RENTAL_UPDATED";
        if (uri.startsWith("/api/admin/payments") || uri.startsWith("/api/payments")) return "PAYMENT_UPDATED";
        if (uri.startsWith("/api/admin/reviews") || uri.startsWith("/api/reviews")) return "REVIEW_UPDATED";
        if (uri.startsWith("/api/admin/guides")
                || uri.startsWith("/api/admin/guide-assignments")
                || uri.startsWith("/api/admin/guide-reports")
                || (uri.startsWith("/api/admin/schedules") && uri.contains("/guides"))
                || uri.startsWith("/api/guide")) return "GUIDE_UPDATED";
        if (uri.startsWith("/api/admin/users") || uri.startsWith("/api/users")) return "USER_UPDATED";
        if (uri.startsWith("/api/admin/knowledge")) return "KNOWLEDGE_UPDATED";
        if (uri.startsWith("/api/tours") || uri.startsWith("/api/admin/tours")) return "TOUR_UPDATED";
        if (uri.startsWith("/api/bookings") || uri.startsWith("/api/admin/bookings")) return "BOOKING_UPDATED";
        if (uri.startsWith("/api/notifications")) return "NOTIFICATION_UPDATED";
        if (uri.startsWith("/api/admin/")) return "ADMIN_DATA_UPDATED";
        return null;
    }
}
