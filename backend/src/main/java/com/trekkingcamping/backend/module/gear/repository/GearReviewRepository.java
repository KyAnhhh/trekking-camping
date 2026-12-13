package com.trekkingcamping.backend.module.gear.repository;

import com.trekkingcamping.backend.module.gear.entity.GearReview;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface GearReviewRepository extends JpaRepository<GearReview, Long> {

    @EntityGraph(attributePaths = {"user"})
    List<GearReview> findByGearItemIdOrderByCreatedAtDesc(Long gearItemId);

    boolean existsByGearItemIdAndRentalOrderIdAndUserId(Long gearItemId, Long rentalOrderId, Long userId);
}
