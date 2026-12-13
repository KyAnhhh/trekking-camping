package com.trekkingcamping.backend.module.gear.repository;

import com.trekkingcamping.backend.module.gear.entity.GearRentalOrder;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface GearRentalOrderRepository extends JpaRepository<GearRentalOrder, Long> {

    @EntityGraph(attributePaths = {"items", "items.gearItem", "items.gearVariant", "booking"})
    List<GearRentalOrder> findByUserIdOrderByCreatedAtDesc(Long userId);

    @EntityGraph(attributePaths = {"items", "items.gearItem", "items.gearVariant", "booking", "user"})
    Optional<GearRentalOrder> findById(Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT o FROM GearRentalOrder o WHERE o.id = :id")
    Optional<GearRentalOrder> findByIdForUpdate(@Param("id") Long id);

    @Query("SELECT o FROM GearRentalOrder o WHERE o.status = 'PENDING_PAYMENT' AND o.holdExpiresAt IS NOT NULL AND o.holdExpiresAt < :now")
    List<GearRentalOrder> findExpiredPendingOrders(@Param("now") LocalDateTime now);

    @EntityGraph(attributePaths = {"items", "items.gearItem"})
    List<GearRentalOrder> findByBookingIdAndStatusIn(Long bookingId, List<String> statuses);

    @EntityGraph(attributePaths = {"items", "items.gearItem", "booking", "user"})
    @Query("SELECT o FROM GearRentalOrder o WHERE o.booking IS NOT NULL AND o.booking.schedule.id = :scheduleId AND o.status IN ('CONFIRMED', 'DELIVERED', 'RETURNED', 'SETTLED') ORDER BY o.id DESC")
    List<GearRentalOrder> findByScheduleIdForGuide(@Param("scheduleId") Long scheduleId);

    @EntityGraph(attributePaths = {"items", "items.gearItem", "items.gearVariant", "booking", "user"})
    List<GearRentalOrder> findAllByOrderByCreatedAtDesc();

    @EntityGraph(attributePaths = {"items", "items.gearItem", "items.gearVariant", "booking", "user"})
    Optional<GearRentalOrder> findByOrderCodeIgnoreCase(String orderCode);
}
