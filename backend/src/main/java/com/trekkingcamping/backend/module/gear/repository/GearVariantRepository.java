package com.trekkingcamping.backend.module.gear.repository;

import com.trekkingcamping.backend.module.gear.entity.GearVariant;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface GearVariantRepository extends JpaRepository<GearVariant, Long> {

    List<GearVariant> findByGearItemIdOrderBySortOrderAscIdAsc(Long gearItemId);

    Optional<GearVariant> findBySkuIgnoreCase(String sku);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT v FROM GearVariant v JOIN FETCH v.gearItem WHERE v.id IN :ids ORDER BY v.id ASC")
    List<GearVariant> findAllByIdInForUpdate(@Param("ids") List<Long> ids);
}
