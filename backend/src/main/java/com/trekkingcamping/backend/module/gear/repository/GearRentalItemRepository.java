package com.trekkingcamping.backend.module.gear.repository;

import com.trekkingcamping.backend.module.gear.entity.GearRentalItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface GearRentalItemRepository extends JpaRepository<GearRentalItem, Long> {

    @Query("SELECT COALESCE(SUM(gri.quantity), 0) FROM GearRentalItem gri " +
           "JOIN gri.rentalOrder gro " +
           "WHERE gri.gearItem.id = :gearItemId " +
           "AND gro.rentalStartDate <= :endDate " +
           "AND gro.rentalEndDate >= :startDate " +
           "AND (gro.status IN ('CONFIRMED', 'DELIVERED') OR (gro.status = 'PENDING_PAYMENT' AND gro.holdExpiresAt > :now))")
    Long sumReservedQuantity(@Param("gearItemId") Long gearItemId,
                             @Param("startDate") LocalDate startDate,
                             @Param("endDate") LocalDate endDate,
                             @Param("now") LocalDateTime now);

    @Query("SELECT gri.gearItem.id, COALESCE(SUM(gri.quantity), 0) FROM GearRentalItem gri " +
           "JOIN gri.rentalOrder gro " +
           "WHERE gro.rentalStartDate <= :endDate " +
           "AND gro.rentalEndDate >= :startDate " +
           "AND (gro.status IN ('CONFIRMED', 'DELIVERED') OR (gro.status = 'PENDING_PAYMENT' AND gro.holdExpiresAt > :now)) " +
           "GROUP BY gri.gearItem.id")
    List<Object[]> sumReservedQuantitiesBatch(@Param("startDate") LocalDate startDate,
                                              @Param("endDate") LocalDate endDate,
                                              @Param("now") LocalDateTime now);

    @Query("SELECT COALESCE(SUM(gri.quantity), 0) FROM GearRentalItem gri " +
           "JOIN gri.rentalOrder gro " +
           "WHERE gri.gearVariant.id = :gearVariantId " +
           "AND gro.rentalStartDate <= :endDate " +
           "AND gro.rentalEndDate >= :startDate " +
           "AND (gro.status IN ('CONFIRMED', 'DELIVERED') OR (gro.status = 'PENDING_PAYMENT' AND gro.holdExpiresAt > :now))")
    Long sumReservedQuantityByVariant(@Param("gearVariantId") Long gearVariantId,
                                      @Param("startDate") LocalDate startDate,
                                      @Param("endDate") LocalDate endDate,
                                      @Param("now") LocalDateTime now);

    @Query("SELECT gri.gearVariant.id, COALESCE(SUM(gri.quantity), 0) FROM GearRentalItem gri " +
           "JOIN gri.rentalOrder gro " +
           "WHERE gri.gearVariant IS NOT NULL " +
           "AND gro.rentalStartDate <= :endDate " +
           "AND gro.rentalEndDate >= :startDate " +
           "AND (gro.status IN ('CONFIRMED', 'DELIVERED') OR (gro.status = 'PENDING_PAYMENT' AND gro.holdExpiresAt > :now)) " +
           "GROUP BY gri.gearVariant.id")
    List<Object[]> sumReservedQuantitiesByVariantBatch(@Param("startDate") LocalDate startDate,
                                                       @Param("endDate") LocalDate endDate,
                                                       @Param("now") LocalDateTime now);

    boolean existsByGearVariantId(Long gearVariantId);

    List<GearRentalItem> findByGearVariantIsNull();
}
