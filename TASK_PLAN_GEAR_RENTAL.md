# KẾ HOẠCH TRIỂN KHAI PHÂN HỆ THUÊ ĐỒ DÃ NGOẠI (GEAR RENTAL)

## I. KIỂM TOÁN HIỆN TRẠNG MÃ NGUỒN (CODEBASE AUDIT)

### 1. Backend (Spring Boot)
- **`TourGear.java` & `TourGearRepository.java`**: Ánh xạ bảng `tour_gears` (`id`, `tour_id`, `gear_name`, `is_provided`, `rental_price`). Chưa có quản lý tồn kho, tiền cọc, danh mục, hình ảnh hay mã liên kết AI.
- **`TripPreparationService.java`**: Sinh checklist 5 nhóm (`CLOTHING`, `FOOTWEAR`, `CAMPING`, `NUTRITION`, `SAFETY`) và tra cứu giá thuê qua `rentalLookup`.
- **`GearVisionService.java`**:
  - Tier-1 (Edge YOLOv8/YOLO26 port `8001`): Nhận diện cố định 8 class code: `giay-leo-nui`, `tas-gunung`, `jaket`, `alat-penerangan`, `gay-trekking`, `leu-trai`, `air-mineral`, `hop-y-te`.
  - Tier-2 (Gemini Multimodal Vision): Trả về `missingItems` dạng `List<String>`.
- **Thanh toán & WebSocket**: `VnpayPaymentController`, `MomoPaymentController`, `PaymentTransaction` hiện gắn với `booking_id`. `BookingWebSocketHandler` (`/ws/booking`) hỗ trợ `broadcast(type, payload)`.

### 2. Frontend (React)
- Các file placeholder `0 bytes`: `frontend/src/api/gearService.js`, `frontend/src/components/gear/GearCard.jsx`, `frontend/src/pages/client/GearRental.jsx`.
- `AppRoutes.jsx` & `HeaderNavigation.jsx` chưa có route `/gear-rental`.
- Các điểm tích hợp sẵn sàng: `GearVisionPage.jsx`, `GearVisionCheck.jsx`, `TripPreparation.jsx`, `GuideTrip.jsx`.

---

## II. THIẾT KẾ CƠ SỞ DỮ LIỆU (DATABASE SCHEMA & ERD)

```mermaid
erDiagram
    GEAR_ITEMS ||--o{ GEAR_RENTAL_ITEMS : "được thuê trong"
    GEAR_RENTAL_ORDERS ||--|{ GEAR_RENTAL_ITEMS : "bao gồm"
    USERS ||--o{ GEAR_RENTAL_ORDERS : "đặt thuê"
    BOOKINGS ||--o{ GEAR_RENTAL_ORDERS : "kèm theo (nullable)"
    GEAR_RENTAL_ORDERS ||--o{ PAYMENT_TRANSACTIONS : "thanh toán"

    GEAR_ITEMS {
        bigint id PK
        varchar code UK
        varchar name
        varchar category
        varchar ai_tag
        text description
        text specifications
        varchar image_url
        decimal rental_price_per_day
        decimal deposit_fee
        int total_stock
        boolean is_active
    }

    GEAR_RENTAL_ORDERS {
        bigint id PK
        varchar order_code UK
        bigint user_id FK
        bigint booking_id FK "NULL nếu thuê lẻ"
        date rental_start_date
        date rental_end_date
        int rental_days
        decimal total_rental_fee
        decimal total_deposit_fee
        decimal final_refund_amount
        varchar status "PENDING_PAYMENT, CONFIRMED, DELIVERED, RETURNED, SETTLED, CANCELLED"
        timestamp hold_expires_at
        varchar pickup_note
        timestamp created_at
    }

    GEAR_RENTAL_ITEMS {
        bigint id PK
        bigint rental_order_id FK
        bigint gear_item_id FK
        int quantity
        decimal unit_price_per_day
        decimal unit_deposit_fee
        varchar return_condition "PENDING, INTACT, DAMAGED, LOST"
        decimal deduction_amount
        varchar inspection_note
    }
```

### Tương thích ngược
- Giữ nguyên bảng `tour_gears` và `TourGear.java`, bổ sung tùy chọn liên kết `gear_item_id` nếu cần.
- `TripPreparationService` vẫn giữ nguyên logic sinh checklist hiện tại, đồng thời kiểm tra các đơn `gear_rental_orders` đã xác nhận của `bookingId` để đánh dấu trạng thái đã thuê.

---

## III. SEED DATA MẪU CHO BẢNG `gear_items` (KHỚP 8 CLASS YOLO26 + ĐỒ CẮM TRẠI)

| `code` | `name` | `category` | `ai_tag` | `rental_price_per_day` (VNĐ) | `deposit_fee` (VNĐ) | `total_stock` |
| :--- | :--- | :--- | :--- | ---: | ---: | ---: |
| `GEAR-BOOTS-01` | Giày Trekking Cổ Cao Chống Thấm Humtto | `FOOTWEAR` | `giay-leo-nui` | 90,000 | 400,000 | 30 |
| `GEAR-POLE-01` | Gậy Trekking Carbon Siêu Nhẹ Naturehike (Cặp) | `FOOTWEAR` | `gay-trekking` | 40,000 | 200,000 | 50 |
| `GEAR-TENT-01` | Lều Cắm Trại 2 Lớp Chống Mưa PU3000mm (2 Người) | `CAMPING` | `leu-trai` | 180,000 | 600,000 | 25 |
| `GEAR-BAG-01` | Balo Leo Núi Trợ Lực Khung Nhôm 50L | `BACKPACK` | `tas-gunung` | 70,000 | 350,000 | 35 |
| `GEAR-HEADLAMP-01` | Đèn Pin Đội Đầu LED 400 Lumens + Pin Dự Phòng | `SAFETY` | `alat-penerangan` | 30,000 | 100,000 | 60 |
| `GEAR-JACKET-01` | Áo Khoác Gió Gore-Tex 3 Lớp Cản Gió Giữ Nhiệt | `CLOTHING` | `jaket` | 80,000 | 350,000 | 25 |
| `GEAR-WATER-01` | Túi Nước Dã Ngoại Hydration Bladder 2.0L | `NUTRITION` | `air-mineral` | 25,000 | 100,000 | 45 |
| `GEAR-FIRSTAID-01` | Bộ Túi Sơ Cứu Y Tế & Xịt Chống Vắt Rừng | `SAFETY` | `hop-y-te` | 20,000 | 80,000 | 50 |
| `GEAR-SLEEPBAG-01` | Túi Ngủ Lông Vũ Âm Độ (-5°C) Naturehike | `CAMPING` | `tui-ngu` | 120,000 | 500,000 | 40 |
| `GEAR-MAT-01` | Thảm Xốp Foil Nhôm Cách Nhiệt Lót Lều | `CAMPING` | `tham-cach-nhiet` | 20,000 | 50,000 | 60 |

---

## IV. THUẬT TOÁN KIỂM TRA TỒN KHO THEO KHOẢNG NGÀY

Hai khoảng ngày `[S1, E1]` và `[S2, E2]` giao nhau khi `S1 <= E2 AND E1 >= S2`.

```sql
SELECT 
    gi.id AS gear_item_id,
    gi.total_stock - COALESCE(SUM(
        CASE 
            WHEN gro.status IN ('CONFIRMED', 'DELIVERED')
                 OR (gro.status = 'PENDING_PAYMENT' AND gro.hold_expires_at > NOW())
            THEN gri.quantity
            ELSE 0
        END
    ), 0) AS available_stock
FROM gear_items gi
LEFT JOIN gear_rental_items gri ON gri.gear_item_id = gi.id
LEFT JOIN gear_rental_orders gro ON gro.id = gri.rental_order_id
    AND gro.rental_start_date <= :requestedEndDate
    AND gro.rental_end_date >= :requestedStartDate
WHERE gi.is_active = TRUE
  AND (:gearItemId IS NULL OR gi.id = :gearItemId)
GROUP BY gi.id, gi.total_stock;
```

- Khi tạo đơn (`POST /api/gear-rentals`), sử dụng khóa bi quan `SELECT ... FOR UPDATE` (`@Lock(LockModeType.PESSIMISTIC_WRITE)`) trên các `GearItem` liên quan để chống race condition.
- Đơn `PENDING_PAYMENT` giữ chỗ trong **15 phút** (`holdExpiresAt`). Job `@Scheduled` tự động hủy các đơn quá hạn và bắn WebSocket `GEAR_STOCK_UPDATED`.

---

## V. ĐẶC TẢ RESTFUL API & WEBSOCKET

### Client API (`/api/gears` & `/api/gear-rentals`)
- `GET /api/gears?category=&keyword=&startDate=&endDate=` — Lấy danh mục đồ & tồn kho khả dụng theo ngày.
- `GET /api/gears/{id}?startDate=&endDate=` — Chi tiết món đồ.
- `POST /api/gear-rentals/check-availability` — Kiểm tra tồn kho giỏ hàng trước khi đặt.
- `POST /api/gear-rentals` — Tạo đơn thuê giữ chỗ 15 phút.
- `GET /api/gear-rentals/my-orders` — Lịch sử đơn thuê của khách hàng.
- `GET /api/gear-rentals/{id}` — Chi tiết 1 đơn thuê.
- `POST /api/payments/vnpay/start` & `POST /api/payments/momo/start` — Hỗ trợ `bookingId` hoặc `rentalOrderId`.

### AI Upsell API
- `POST /api/gears/ai-suggestions` — Map `missingItems` / `detectedCodes` sang danh sách `GearItemDto` còn hàng.

### Guide & Admin API
- `POST /api/admin/gears`, `PUT /api/admin/gears/{id}`, `GET /api/admin/gear-rentals`
- `GET /api/guide/schedules/{scheduleId}/gears`
- `POST /api/guide/gear-rentals/{orderId}/deliver`
- `POST /api/guide/gear-rentals/{orderId}/inspect`

### WebSocket (`/ws/booking`)
- `GEAR_STOCK_UPDATED`
- `GEAR_RENTAL_PAID`
- `GEAR_RENTAL_STATUS_CHANGED`

---

## VI. LỘ TRÌNH TRIỂN KHAI (4 GIAI ĐOẠN)

1. **Phase 1: Database & Backend Core** — Entity, Repository, Seed Data, `GearInventoryService`, `GearRentalService`, `GearHoldExpirationScheduler`, `GearController`, `GearRentalController`, mở rộng `PaymentTransaction` + VNPay/MoMo + WebSocket `GEAR_RENTAL_PAID`.
2. **Phase 2: Client Catalog & Booking Flow** — `gearService.js`, `GearCard.jsx`, `GearRental.jsx`, `MyGearRentals.jsx`, cập nhật `AppRoutes.jsx` & `HeaderNavigation.jsx`.
3. **Phase 3: AI Vision Upsell & Đồng bộ Trip Preparation** — `GearAiSuggestionService`, `AiGearUpsellBar.jsx` trong `GearVisionCheck.jsx`, đồng bộ `TripPreparationService` & `TripPreparation.jsx`.
4. **Phase 4: Admin Inventory & Guide Handover** — `AdminGearController`, `GuideGearController`, `AdminGears.jsx`, `GuideGearPanel.jsx` trên `GuideTrip.jsx`.
