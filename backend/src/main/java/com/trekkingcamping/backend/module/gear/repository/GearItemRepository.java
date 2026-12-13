package com.trekkingcamping.backend.module.gear.repository;

import com.trekkingcamping.backend.module.gear.entity.GearItem;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface GearItemRepository extends JpaRepository<GearItem, Long> {

    List<GearItem> findByIsActiveTrueOrderByIdAsc();

    Optional<GearItem> findByCode(String code);

    List<GearItem> findByAiTagInAndIsActiveTrue(List<String> aiTags);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT g FROM GearItem g WHERE g.id IN :ids ORDER BY g.id ASC")
    List<GearItem> findAllByIdInForUpdate(@Param("ids") List<Long> ids);
}
