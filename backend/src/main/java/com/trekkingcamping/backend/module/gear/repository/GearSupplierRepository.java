package com.trekkingcamping.backend.module.gear.repository;

import com.trekkingcamping.backend.module.gear.entity.GearSupplier;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface GearSupplierRepository extends JpaRepository<GearSupplier, Long> {
    List<GearSupplier> findAllByOrderByNameAsc();
    List<GearSupplier> findByIsActiveTrueOrderByNameAsc();
}
