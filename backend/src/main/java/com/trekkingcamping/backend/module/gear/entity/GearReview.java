package com.trekkingcamping.backend.module.gear.entity;

import com.trekkingcamping.backend.module.user.entity.User;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "gear_reviews",
        uniqueConstraints = {
                @UniqueConstraint(name = "uk_gear_review_order_item_user", columnNames = {"gear_item_id", "rental_order_id", "user_id"})
        },
        indexes = {
                @Index(name = "idx_gear_review_item", columnList = "gear_item_id,created_at")
        })
public class GearReview {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "gear_item_id", nullable = false)
    private GearItem gearItem;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "rental_order_id", nullable = false)
    private GearRentalOrder rentalOrder;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false)
    private Integer rating; // 1..5

    @Column(name = "fit_feedback", length = 30)
    @Builder.Default
    private String fitFeedback = "TRUE_TO_SIZE"; // SMALL, TRUE_TO_SIZE, LARGE

    @Column(columnDefinition = "TEXT")
    private String comment;

    @Column(name = "created_at")
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();
}
