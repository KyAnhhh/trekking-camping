package com.trekkingcamping.backend.module.gear.repository;

import com.trekkingcamping.backend.module.gear.entity.GearInventoryLog;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface GearInventoryLogRepository extends JpaRepository<GearInventoryLog, Long> {

    @EntityGraph(attributePaths = {"gearItem", "gearVariant"})
    List<GearInventoryLog> findTop50ByGearItemIdOrderByCreatedAtDesc(Long gearItemId);

    @EntityGraph(attributePaths = {"gearItem", "gearVariant"})
    List<GearInventoryLog> findTop30ByOrderByCreatedAtDesc();
}
