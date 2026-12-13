package com.trekkingcamping.backend.module.promotion.repository;

import com.trekkingcamping.backend.module.promotion.entity.PromotionVoucher;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PromotionVoucherRepository extends JpaRepository<PromotionVoucher, Long> {
    Optional<PromotionVoucher> findByCodeIgnoreCase(String code);
    List<PromotionVoucher> findAllByOrderByIdDesc();
    List<PromotionVoucher> findByIsActiveTrueOrderByIdDesc();
}
