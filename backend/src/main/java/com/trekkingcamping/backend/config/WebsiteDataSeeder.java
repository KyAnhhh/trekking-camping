package com.trekkingcamping.backend.config;

import com.trekkingcamping.backend.module.gear.entity.GearSupplier;
import com.trekkingcamping.backend.module.gear.repository.GearSupplierRepository;
import com.trekkingcamping.backend.module.review.entity.TourReview;
import com.trekkingcamping.backend.module.review.repository.TourReviewRepository;
import com.trekkingcamping.backend.module.tour.entity.AdventureProfile;
import com.trekkingcamping.backend.module.tour.entity.Tour;
import com.trekkingcamping.backend.module.tour.entity.TourImage;
import com.trekkingcamping.backend.module.tour.entity.TourItinerary;
import com.trekkingcamping.backend.module.tour.entity.TourSchedule;
import com.trekkingcamping.backend.module.tour.repository.TourImageRepository;
import com.trekkingcamping.backend.module.tour.repository.TourItineraryRepository;
import com.trekkingcamping.backend.module.tour.repository.TourRepository;
import com.trekkingcamping.backend.module.tour.repository.TourScheduleRepository;
import com.trekkingcamping.backend.module.user.entity.Role;
import com.trekkingcamping.backend.module.user.entity.User;
import com.trekkingcamping.backend.module.user.repository.RoleRepository;
import com.trekkingcamping.backend.module.user.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Component
public class WebsiteDataSeeder implements CommandLineRunner {

    private final GearSupplierRepository supplierRepository;
    private final TourRepository tourRepository;
    private final TourScheduleRepository scheduleRepository;
    private final TourImageRepository tourImageRepository;
    private final TourItineraryRepository itineraryRepository;
    private final TourReviewRepository reviewRepository;
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final JdbcTemplate jdbc;

    public WebsiteDataSeeder(GearSupplierRepository supplierRepository,
                             TourRepository tourRepository,
                             TourScheduleRepository scheduleRepository,
                             TourImageRepository tourImageRepository,
                             TourItineraryRepository itineraryRepository,
                             TourReviewRepository reviewRepository,
                             UserRepository userRepository,
                             RoleRepository roleRepository,
                             PasswordEncoder passwordEncoder,
                             JdbcTemplate jdbc) {
        this.supplierRepository = supplierRepository;
        this.tourRepository = tourRepository;
        this.scheduleRepository = scheduleRepository;
        this.tourImageRepository = tourImageRepository;
        this.itineraryRepository = itineraryRepository;
        this.reviewRepository = reviewRepository;
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
        this.jdbc = jdbc;
    }

    @Override
    @Transactional
    public void run(String... args) {
        seedSuppliers();
        seedToursAndDetails();
    }

    private void seedSuppliers() {
        if (supplierRepository.count() > 0) return;
        LocalDateTime now = LocalDateTime.now();
        supplierRepository.saveAll(List.of(
                GearSupplier.builder()
                        .name("Humtto Outdoor Vietnam")
                        .phone("0901234561")
                        .email("supply@humtto.vn")
                        .address("128 Nguyễn Trãi, Thanh Xuân, Hà Nội")
                        .warrantyPolicy("Bảo hành keo đế & khóa dây giày 6 tháng, đổi mới lỗi NSX.")
                        .isActive(true)
                        .createdAt(now)
                        .updatedAt(now)
                        .build(),
                GearSupplier.builder()
                        .name("Naturehike Official Store")
                        .phone("0902345672")
                        .email("b2b@naturehike.vn")
                        .address("45 Lê Văn Lương, Cầu Giấy, Hà Nội")
                        .warrantyPolicy("Bảo hành khung nhôm lều & đường ép seam chống nước 12 tháng.")
                        .isActive(true)
                        .createdAt(now)
                        .updatedAt(now)
                        .build(),
                GearSupplier.builder()
                        .name("Petzl & Black Diamond VN")
                        .phone("0903456783")
                        .email("partner@petzl-outdoor.vn")
                        .address("82 Hai Bà Trưng, Quận 1, TP. Hồ Chí Minh")
                        .warrantyPolicy("Bảo hành đèn pin, pin sạc và đai an toàn 24 tháng chính hãng.")
                        .isActive(true)
                        .createdAt(now)
                        .updatedAt(now)
                        .build()
        ));
    }

    private void seedToursAndDetails() {
        LocalDate today = LocalDate.now();
        User demoReviewer = ensureDemoReviewer();

        record TourSeed(
                String title, String slug, String location, int days, int nights, int difficulty,
                BigDecimal price, int maxCap, String summary, String desc, String safety,
                String insurance, String hotline, String gear, String distanceKm, int maxAltitudeM,
                String assemblyPoint, List<String> imageUrls, String reviewText, List<String> reviewPhotos
        ) {}

        List<TourSeed> seeds = List.of(
                new TourSeed(
                        "Chinh Phục Đỉnh Fansipan: Nóc Nhà Đông Dương",
                        "chinh-phuc-fansipan",
                        "Sa Pa, Lào Cai",
                        2, 1, 3,
                        BigDecimal.valueOf(3_850_000),
                        16,
                        "Hành trình chinh phục độ cao 3.143m qua rừng trúc Hoàng Liên và biển mây Tây Bắc.",
                        "Cung đường Trạm Tôn – Đỉnh Fansipan phù hợp cho người đã có nền tảng thể lực tốt, bao gồm HDV chuyên trách, Porter, lều trại 2 lớp và bữa ăn nóng trên núi.",
                        "Giữ ấm khi lên độ cao >2.800m, uống nước từng ngụm nhỏ, mang giày trekking bám đá.",
                        "Bảo hiểm du lịch mạo hiểm mức bồi thường tối đa 100.000.000 đ/người.",
                        "1900-636-888",
                        "Giày trekking cổ cao, gậy leo núi, áo khoác giữ nhiệt, đèn pin đội đầu.",
                        "22", 3143, "Bến xe Sa Pa",
                        List.of(
                                "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1400&q=80",
                                "https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1400&q=80"
                        ),
                        "Chuyến đi chạm nóc nhà Đông Dương quá xứng đáng! HDV chốt đoàn cực kỳ sát sao, bữa tối lẩu nóng ở điểm nghỉ 2.800m giúp cả team hồi sức rất nhanh.",
                        List.of(
                                "https://images.unsplash.com/photo-1551632811-561732d1e306?auto=format&fit=crop&w=900&q=80",
                                "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=900&q=80"
                        )
                ),
                new TourSeed(
                        "Tà Năng - Phan Dũng: Băng Rừng Cỏ Lau",
                        "ta-nang-phan-dung",
                        "Lâm Đồng - Bình Thuận",
                        3, 2, 2,
                        BigDecimal.valueOf(2_800_000),
                        18,
                        "Cung đường trekking đẹp nhất Việt Nam nối liền cao nguyên Lâm Viên xuống duyên hải miền Trung.",
                        "Trải nghiệm băng qua những đồi cỏ cháy, rừng thông bạt ngàn và đêm cắm trại ngắm sao giữa đỉnh Lính.",
                        "Chuẩn bị 2–3L nước mỗi ngày, bôi kem chống nắng và thuốc chống côn trùng.",
                        "Bảo hiểm du lịch mạo hiểm mức bồi thường tối đa 100.000.000 đ/người.",
                        "1900-636-888",
                        "Giày trekking thoáng khí, balo trợ lực 40L, túi nước 2L, mũ rộng vành.",
                        "35", 1100, "Ngã ba Tà Hine, Đức Trọng",
                        List.of(
                                "https://images.unsplash.com/photo-1501555088652-021faa106b9b?auto=format&fit=crop&w=1400&q=80",
                                "https://images.unsplash.com/photo-1478131143081-80f7f84ca84d?auto=format&fit=crop&w=1400&q=80"
                        ),
                        "Những triền đồi cỏ lau nối tiếp nhau đẹp như phim. Thuê sẵn balo trợ lực và túi nước tại kho nên đi nhẹ nhàng hơn hẳn.",
                        List.of(
                                "https://images.unsplash.com/photo-1501555088652-021faa106b9b?auto=format&fit=crop&w=900&q=80",
                                "https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?auto=format&fit=crop&w=900&q=80"
                        )
                ),
                new TourSeed(
                        "Cắm Trại Săn Mây Đỉnh Lạc Dương",
                        "cam-trai-san-may-lac-duong",
                        "Lạc Dương, Đà Lạt",
                        2, 1, 1,
                        BigDecimal.valueOf(1_450_000),
                        20,
                        "Chuyến đi cuối tuần nhẹ nhàng cho người mới, đón bình minh giữa thung lũng mây Đà Lạt.",
                        "Đi bộ xuyên rừng thông thoai thoải, thưởng thức BBQ tối bên bếp lửa và thức dậy giữa biển mây bồng bềnh.",
                        "Nhiệt độ ban đêm khoảng 12–15°C, cần mang thêm áo len hoặc áo giữ nhiệt.",
                        "Bảo hiểm du lịch tiêu chuẩn mức bồi thường tối đa 50.000.000 đ/người.",
                        "1900-636-888",
                        "Giày thể thao bám đường, áo khoác ấm, túi ngủ cá nhân.",
                        "8", 1750, "Quảng trường Lâm Viên, Đà Lạt",
                        List.of(
                                "https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?auto=format&fit=crop&w=1400&q=80",
                                "https://images.unsplash.com/photo-1523987355523-c7b5b0dd90a7?auto=format&fit=crop&w=1400&q=80"
                        ),
                        "Lần đầu đi cắm trại mà cực kỳ chill. Lều Naturehike sạch sẽ, sáng mở cửa lều là thấy biển mây ngay trước mắt.",
                        List.of(
                                "https://images.unsplash.com/photo-1523987355523-c7b5b0dd90a7?auto=format&fit=crop&w=900&q=80"
                        )
                ),
                new TourSeed(
                        "Lảo Thẩn: Đón Bình Minh Trên Biển Mây Y Tý",
                        "lao-than-bien-may-y-ty",
                        "Bát Xát, Lào Cai",
                        2, 1, 2,
                        BigDecimal.valueOf(2_450_000),
                        16,
                        "Nóc nhà Y Tý 2.860m với biển mây dày đặc quanh năm và những triền cỏ cháy ngoạn mục.",
                        "Cung đường lý tưởng để làm quen với trekking độ cao Tây Bắc, độ dốc vừa phải và tầm nhìn 360 độ tại chóp Lảo Thẩn.",
                        "Tránh tách đoàn trong sương mù, luôn mang theo áo mưa bộ và đèn pin.",
                        "Bảo hiểm du lịch mạo hiểm mức bồi thường tối đa 100.000.000 đ/người.",
                        "1900-636-888",
                        "Giày trekking chống nước, gậy leo núi, áo gió, đèn pin đội đầu.",
                        "16", 2860, "Trung tâm Y Tý, Bát Xát",
                        List.of(
                                "https://images.unsplash.com/photo-1454496522488-7a8e488e8606?auto=format&fit=crop&w=1400&q=80",
                                "https://images.unsplash.com/photo-1483728642387-6c3bdd6c93e5?auto=format&fit=crop&w=1400&q=80"
                        ),
                        "Biển mây Y Tý lúc 5h30 sáng thực sự choáng ngợp. Đường đi vừa sức, HDV chụp ảnh siêu có tâm.",
                        List.of(
                                "https://images.unsplash.com/photo-1454496522488-7a8e488e8606?auto=format&fit=crop&w=900&q=80"
                        )
                ),
                new TourSeed(
                        "Bạch Mộc Lương Tử: Sống Lưng Khủng Long & Muối",
                        "bach-moc-luong-tu",
                        "Bát Xát - Phong Thổ",
                        3, 2, 3,
                        BigDecimal.valueOf(4_250_000),
                        14,
                        "Chinh phục đỉnh Ky Quan San 3.046m với cung sống lưng khủng long và lán nghỉ Núi Muối huyền thoại.",
                        "Hành trình 3 ngày 2 đêm xuyên rừng thảo quả, leo vách đá dựng đứng và săn biển mây cuồn cuộn tại độ cao 2.100m – 3.046m.",
                        "Yêu cầu thể lực tốt; chuẩn bị găng tay bám đá và giày cổ cao chống trượt.",
                        "Bảo hiểm du lịch mạo hiểm mức bồi thường tối đa 100.000.000 đ/người.",
                        "1900-636-888",
                        "Giày cổ cao bám đá, gậy trekking, áo giữ nhiệt -5°C, đèn pin 350lm.",
                        "28", 3046, "Bản Kỳ Quan San, Sàng Ma Sáo",
                        List.of(
                                "https://images.unsplash.com/photo-1486870591958-9b9d0d1dda99?auto=format&fit=crop&w=1400&q=80",
                                "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=1400&q=80"
                        ),
                        "Đỉnh Núi Muối ngắm bình minh đẹp nghẹt thở. Cảm ơn team Trek & Camp đã lo chu đáo từ gậy leo núi tới túi ngủ âm độ.",
                        List.of(
                                "https://images.unsplash.com/photo-1486870591958-9b9d0d1dda99?auto=format&fit=crop&w=900&q=80"
                        )
                ),
                new TourSeed(
                        "Vườn Quốc Gia Bidoup - Núi Bà: Rừng Rêu Nguyên Sinh",
                        "bidoup-nui-ba",
                        "Lạc Dương, Lâm Đồng",
                        2, 1, 1,
                        BigDecimal.valueOf(1_950_000),
                        18,
                        "Khám phá rừng thông hai lá dẹt, cây Pơ-mu ngàn năm tuổi và thảm rêu cổ tích mát rượi.",
                        "Cung trekking nhẹ nhàng xuyên lõi Vườn Quốc Gia Bidoup, kết hợp vượt suối bằng phà kéo tay và cắm trại bên dòng Đa Nhim.",
                        "Mang xà cạp chống vắt vào mùa mưa, giữ im lặng khi đi qua khu bảo tồn.",
                        "Bảo hiểm du lịch sinh thái mức bồi thường tối đa 50.000.000 đ/người.",
                        "1900-636-888",
                        "Giày trekking chống nước, xà cạp chống vắt, áo mưa bộ.",
                        "14", 2287, "Trạm Kiểm lâm K'Long K'Lanh",
                        List.of(
                                "https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=1400&q=80",
                                "https://images.unsplash.com/photo-1511497584788-876760111969?auto=format&fit=crop&w=1400&q=80"
                        ),
                        "Rừng rêu mát rượi cả ngày, không khí cực kỳ trong lành. Rất hợp cho nhóm bạn muốn trốn nắng thành phố.",
                        List.of(
                                "https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=900&q=80"
                        )
                )
        );

        for (TourSeed seed : seeds) {
            Tour tour = tourRepository.findBySlug(seed.slug()).orElseGet(() -> {
                Tour t = new Tour();
                t.setTitle(seed.title());
                t.setSlug(seed.slug());
                t.setLocation(seed.location());
                t.setDurationDays(seed.days());
                t.setDurationNights(seed.nights());
                t.setDifficultyLevel(seed.difficulty());
                t.setPricePerPax(seed.price());
                t.setMaxCapacity(seed.maxCap());
                t.setSummary(seed.summary());
                t.setDescription(seed.desc());
                t.setSafetyTips(seed.safety());
                t.setInsuranceInfo(seed.insurance());
                t.setEmergencyHotline(seed.hotline());
                t.setRequiredGear(seed.gear());
                t.setIsActive(true);
                AdventureProfile ap = new AdventureProfile();
                ap.setDistanceKm(new BigDecimal(seed.distanceKm()));
                ap.setMaxAltitudeM(seed.maxAltitudeM());
                ap.setAssemblyPoint(seed.assemblyPoint());
                ap.setRecommendedMonths("Tháng 9 – Tháng 4");
                ap.setCustomersPerGuide(5);
                t.setAdventureProfile(ap);
                return tourRepository.save(t);
            });

            if (tourImageRepository.findByTourIdOrderByIsCoverDescIdAsc(tour.getId()).isEmpty()) {
                for (int i = 0; i < seed.imageUrls().size(); i++) {
                    TourImage img = new TourImage();
                    img.setTour(tour);
                    img.setImageUrl(seed.imageUrls().get(i));
                    img.setIsCover(i == 0);
                    tourImageRepository.save(img);
                }
            }

            if (itineraryRepository.findByTourIdOrderByDayNumberAsc(tour.getId()).isEmpty()) {
                for (int d = 1; d <= seed.days(); d++) {
                    TourItinerary it = new TourItinerary();
                    it.setTour(tour);
                    it.setDayNumber(d);
                    it.setTitle(d == 1
                            ? "Ngày 1: Tập trung – Khởi hành xuyên rừng & Dựng trại"
                            : d == seed.days()
                            ? "Ngày " + d + ": Đón bình minh, chạm đỉnh & Trở về"
                            : "Ngày " + d + ": Vượt sống lưng núi & Cắm trại độ cao");
                    it.setDescription(d == 1
                            ? "Kiểm tra trang bị tại điểm hẹn, nhận đồ thuê bổ sung, trekking qua rừng nguyên sinh và thưởng thức bữa tối BBQ ấm cúng tại campsite."
                            : "Thức dậy sớm ngắm biển mây, chinh phục chóp đỉnh, dùng bữa trưa dã chiến và di chuyển về điểm tập kết an toàn.");
                    itineraryRepository.save(it);
                }
            }

            if (scheduleRepository.findByTourId(tour.getId()).isEmpty()) {
                for (int offset : new int[]{7, 14, 21}) {
                    TourSchedule s = new TourSchedule();
                    s.setTour(tour);
                    LocalDate dep = today.plusDays(offset);
                    s.setDepartureDate(dep);
                    s.setReturnDate(dep.plusDays(Math.max(1, seed.days() - 1)));
                    s.setAvailableSlots(seed.maxCap());
                    s.setGuideName("Nguyễn Minh Quân");
                    s.setGuidePhone("0909888777");
                    s.setPickupAt(dep.atTime(5, 30));
                    s.setPickupPoint(seed.assemblyPoint());
                    s.setStatus("OPEN");
                    scheduleRepository.save(s);
                }
            }

            if (reviewRepository.countByTourIdAndIsApprovedTrue(tour.getId()) == 0
                    && demoReviewer != null) {
                TourReview rev = new TourReview();
                rev.setTour(tour);
                rev.setUser(demoReviewer);
                rev.setRating(5);
                rev.setComment(seed.reviewText());
                rev.setIsVerifiedBuyer(true);
                rev.setIsApproved(true);
                rev.setCreatedAt(LocalDateTime.now().minusDays(2));
                TourReview savedRev = reviewRepository.save(rev);

                for (String photoUrl : seed.reviewPhotos()) {
                    jdbc.update("INSERT INTO review_photos(review_id, url, approved) VALUES(?, ?, true)",
                            savedRev.getId(), photoUrl);
                }
            }
        }
    }

    private User ensureDemoReviewer() {
        return userRepository.findByEmail("trekker.demo@trekking.vn").orElseGet(() -> {
            Role role = roleRepository.findByName("ROLE_USER").orElse(null);
            if (role == null) return null;
            User u = new User();
            u.setEmail("trekker.demo@trekking.vn");
            u.setPassword(passwordEncoder.encode("Demo@123456"));
            u.setFullName("Minh Anh (Trekker)");
            u.setPhone("0909112233");
            u.setRole(role);
            u.setIsActive(true);
            return userRepository.save(u);
        });
    }
}
