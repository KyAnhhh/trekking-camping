package com.trekkingcamping.backend.module.gear.service;

import com.trekkingcamping.backend.module.gear.dto.GearReviewDto;
import com.trekkingcamping.backend.module.gear.entity.GearItem;
import com.trekkingcamping.backend.module.gear.entity.GearRentalOrder;
import com.trekkingcamping.backend.module.gear.entity.GearReview;
import com.trekkingcamping.backend.module.gear.repository.GearItemRepository;
import com.trekkingcamping.backend.module.gear.repository.GearRentalOrderRepository;
import com.trekkingcamping.backend.module.gear.repository.GearReviewRepository;
import com.trekkingcamping.backend.module.user.entity.User;
import com.trekkingcamping.backend.module.user.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.*;

@Service
public class GearReviewService {

    private final GearReviewRepository reviewRepository;
    private final GearItemRepository gearItemRepository;
    private final GearRentalOrderRepository orderRepository;
    private final UserRepository userRepository;

    public GearReviewService(GearReviewRepository reviewRepository,
                             GearItemRepository gearItemRepository,
                             GearRentalOrderRepository orderRepository,
                             UserRepository userRepository) {
        this.reviewRepository = reviewRepository;
        this.gearItemRepository = gearItemRepository;
        this.orderRepository = orderRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public GearReviewDto getReviewsForGear(Long gearItemId) {
        List<GearReview> list = reviewRepository.findByGearItemIdOrderByCreatedAtDesc(gearItemId);
        double avg = list.isEmpty() ? 0.0
                : Math.round((list.stream().mapToInt(GearReview::getRating).average().orElse(0.0)) * 10.0) / 10.0;

        Map<String, Integer> fitCounts = new LinkedHashMap<>();
        fitCounts.put("SMALL", 0);
        fitCounts.put("TRUE_TO_SIZE", 0);
        fitCounts.put("LARGE", 0);
        for (GearReview r : list) {
            String key = r.getFitFeedback() != null ? r.getFitFeedback() : "TRUE_TO_SIZE";
            fitCounts.merge(key, 1, Integer::sum);
        }

        List<GearReviewDto.ReviewRow> rows = list.stream()
                .map(r -> new GearReviewDto.ReviewRow(
                        r.getId(),
                        r.getUser() != null && r.getUser().getFullName() != null ? r.getUser().getFullName() : "Khách hàng",
                        r.getRating(),
                        r.getFitFeedback(),
                        r.getComment(),
                        r.getCreatedAt()
                ))
                .toList();

        return new GearReviewDto(gearItemId, avg, list.size(), fitCounts, rows);
    }

    @Transactional
    public GearReviewDto.ReviewRow createReview(String userEmail, Long gearItemId, GearReviewDto.CreateReviewRequest req) {
        if (userEmail == null || userEmail.isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Vui lòng đăng nhập.");
        }
        User user = userRepository.findByEmail(userEmail)
                .filter(u -> Boolean.TRUE.equals(u.getIsActive()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Tài khoản không hợp lệ."));

        if (req == null || req.rentalOrderId() == null || req.rating() == null || req.rating() < 1 || req.rating() > 5) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Thông tin đánh giá không hợp lệ (1-5 sao).");
        }

        GearItem item = gearItemRepository.findById(gearItemId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy vật dụng."));

        GearRentalOrder order = orderRepository.findById(req.rentalOrderId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy đơn thuê."));

        if (!Objects.equals(order.getUser().getId(), user.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Bạn không có quyền đánh giá cho đơn thuê này.");
        }
        if (!Set.of("RETURNED", "SETTLED").contains(order.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Chỉ có thể đánh giá sau khi đã hoàn trả và nghiệm thu đơn thuê.");
        }
        boolean hasItem = order.getItems().stream()
                .anyMatch(i -> i.getGearItem() != null && Objects.equals(i.getGearItem().getId(), gearItemId));
        if (!hasItem) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Đơn thuê này không chứa sản phẩm được chọn.");
        }
        if (reviewRepository.existsByGearItemIdAndRentalOrderIdAndUserId(gearItemId, order.getId(), user.getId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Bạn đã đánh giá sản phẩm này cho đơn thuê trên.");
        }

        String fit = req.fitFeedback() != null ? req.fitFeedback().trim().toUpperCase(Locale.ROOT) : "TRUE_TO_SIZE";
        if (!Set.of("SMALL", "TRUE_TO_SIZE", "LARGE").contains(fit)) fit = "TRUE_TO_SIZE";

        GearReview saved = reviewRepository.save(GearReview.builder()
                .gearItem(item)
                .rentalOrder(order)
                .user(user)
                .rating(req.rating())
                .fitFeedback(fit)
                .comment(req.comment() != null ? req.comment().trim() : null)
                .createdAt(LocalDateTime.now())
                .build());

        return new GearReviewDto.ReviewRow(
                saved.getId(),
                user.getFullName() != null ? user.getFullName() : user.getEmail(),
                saved.getRating(),
                saved.getFitFeedback(),
                saved.getComment(),
                saved.getCreatedAt()
        );
    }
}
