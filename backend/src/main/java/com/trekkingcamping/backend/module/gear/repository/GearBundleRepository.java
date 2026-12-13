package com.trekkingcamping.backend.module.gear.repository;

import com.trekkingcamping.backend.module.gear.entity.GearBundle;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface GearBundleRepository extends JpaRepository<GearBundle, Long> {

    @EntityGraph(attributePaths = {"items", "items.gearItem"})
    List<GearBundle> findByIsActiveTrueOrderByIdAsc();

    @EntityGraph(attributePaths = {"items", "items.gearItem"})
    List<GearBundle> findAllByOrderByIdAsc();

    @EntityGraph(attributePaths = {"items", "items.gearItem"})
    Optional<GearBundle> findWithItemsById(Long id);

    Optional<GearBundle> findByCode(String code);
}
