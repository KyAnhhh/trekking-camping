package com.trekkingcamping.backend.module.gear.service;

import com.trekkingcamping.backend.module.booking.websocket.BookingWebSocketHandler;
import com.trekkingcamping.backend.module.gear.entity.GearRentalOrder;
import com.trekkingcamping.backend.module.gear.repository.GearRentalOrderRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Component
public class GearHoldExpirationScheduler {

    private static final Logger log = LoggerFactory.getLogger(GearHoldExpirationScheduler.class);

    private final GearRentalOrderRepository rentalOrderRepository;
    private final BookingWebSocketHandler webSocketHandler;

    public GearHoldExpirationScheduler(GearRentalOrderRepository rentalOrderRepository,
                                       BookingWebSocketHandler webSocketHandler) {
        this.rentalOrderRepository = rentalOrderRepository;
        this.webSocketHandler = webSocketHandler;
    }

    @Scheduled(fixedDelay = 60000)
    @Transactional
    public void releaseExpiredHolds() {
        LocalDateTime now = LocalDateTime.now();
        List<GearRentalOrder> expired = rentalOrderRepository.findExpiredPendingOrders(now);
        if (expired.isEmpty()) {
            return;
        }

        for (GearRentalOrder order : expired) {
            order.setStatus("CANCELLED");
            order.setUpdatedAt(now);
        }
        rentalOrderRepository.saveAll(expired);
        log.info("Released {} expired gear rental hold(s).", expired.size());

        try {
            if (webSocketHandler != null) {
                webSocketHandler.broadcast("GEAR_STOCK_UPDATED", Map.of(
                        "releasedCount", expired.size(),
                        "reason", "HOLD_EXPIRED"
                ));
            }
        } catch (Exception ignored) {}
    }
}
