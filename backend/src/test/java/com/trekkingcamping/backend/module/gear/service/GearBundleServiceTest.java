package com.trekkingcamping.backend.module.gear.service;

import com.trekkingcamping.backend.module.gear.dto.GearBundleDto;
import com.trekkingcamping.backend.module.gear.dto.GearItemDto;
import com.trekkingcamping.backend.module.gear.dto.SaveGearBundleRequest;
import com.trekkingcamping.backend.module.gear.entity.GearBundle;
import com.trekkingcamping.backend.module.gear.entity.GearItem;
import com.trekkingcamping.backend.module.gear.repository.GearBundleRepository;
import com.trekkingcamping.backend.module.gear.repository.GearItemRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class GearBundleServiceTest {

    @Mock
    private GearBundleRepository bundleRepository;

    @Mock
    private GearItemRepository gearItemRepository;

    @Mock
    private GearInventoryService inventoryService;

    private GearBundleService service;

    @BeforeEach
    void setUp() {
        service = new GearBundleService(bundleRepository, gearItemRepository, inventoryService);
    }

    private void stubInventory(GearItem item) {
        LocalDate today = LocalDate.now();
        when(inventoryService.normalizeDateRange(any(), any())).thenReturn(new LocalDate[]{today, today.plusDays(1)});
        when(inventoryService.fetchReservedByVariantBatch(any(), any(), any())).thenReturn(Map.of());
        when(inventoryService.toDto(eq(item), any())).thenReturn(new GearItemDto(
                item.getId(),
                item.getCode(),
                item.getName(),
                "CAMPING",
                null,
                null,
                null,
                null,
                BigDecimal.valueOf(50000),
                BigDecimal.valueOf(200000),
                10,
                10,
                item.getIsActive(),
                "NEW",
                null,
                1,
                BigDecimal.valueOf(50000),
                BigDecimal.valueOf(50000),
                false,
                List.of(),
                List.of()
        ));
    }

    @Test
    void createBundle_normalizesCodeAndMergesDuplicateItems() {
        GearItem tent = GearItem.builder().id(1L).code("TENT-01").name("Lều 2 người").isActive(true).build();
        when(bundleRepository.findByCode("COMBO-01")).thenReturn(Optional.empty());
        when(gearItemRepository.findById(1L)).thenReturn(Optional.of(tent));
        when(bundleRepository.save(any(GearBundle.class))).thenAnswer(inv -> {
            GearBundle b = inv.getArgument(0);
            b.setId(10L);
            return b;
        });
        stubInventory(tent);

        SaveGearBundleRequest request = new SaveGearBundleRequest(
                " combo-01 ",
                "Combo Săn Mây",
                "Đủ đồ cơ bản",
                15,
                true,
                List.of(
                        new SaveGearBundleRequest.ItemRequest(1L, 1),
                        new SaveGearBundleRequest.ItemRequest(1L, 2)
                )
        );

        GearBundleDto dto = service.createBundle(request);
        assertThat(dto.id()).isEqualTo(10L);
        assertThat(dto.code()).isEqualTo("COMBO-01");
        assertThat(dto.discountPercent()).isEqualTo(15);
        assertThat(dto.isActive()).isTrue();
        assertThat(dto.items()).hasSize(1);
        assertThat(dto.items().get(0).quantity()).isEqualTo(3);
    }

    @Test
    void createBundle_rejectsDuplicateCodeAndInvalidDiscount() {
        when(bundleRepository.findByCode("COMBO-01")).thenReturn(Optional.of(new GearBundle()));
        SaveGearBundleRequest duplicate = new SaveGearBundleRequest(
                "combo-01", "Combo", "", 10, true, List.of(new SaveGearBundleRequest.ItemRequest(1L, 1))
        );
        assertThatThrownBy(() -> service.createBundle(duplicate))
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(ex -> assertThat(((ResponseStatusException) ex).getStatusCode()).isEqualTo(HttpStatus.CONFLICT));

        when(bundleRepository.findByCode("COMBO-02")).thenReturn(Optional.empty());
        SaveGearBundleRequest badDiscount = new SaveGearBundleRequest(
                "combo-02", "Combo", "", 95, true, List.of(new SaveGearBundleRequest.ItemRequest(1L, 1))
        );
        assertThatThrownBy(() -> service.createBundle(badDiscount))
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(ex -> assertThat(((ResponseStatusException) ex).getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST));
    }

    @Test
    void updateBundle_replacesItemsAndTogglesActive() {
        GearItem poles = GearItem.builder().id(2L).code("POLE-01").name("Gậy leo núi").isActive(true).build();
        GearBundle existing = GearBundle.builder()
                .id(5L)
                .code("COMBO-05")
                .name("Old")
                .discountPercent(10)
                .isActive(true)
                .items(new ArrayList<>())
                .build();
        when(bundleRepository.findWithItemsById(5L)).thenReturn(Optional.of(existing));
        when(gearItemRepository.findById(2L)).thenReturn(Optional.of(poles));
        when(bundleRepository.save(existing)).thenReturn(existing);
        stubInventory(poles);

        SaveGearBundleRequest updateReq = new SaveGearBundleRequest(
                "COMBO-05",
                "Combo Đỉnh Cao",
                "Cập nhật mô tả",
                20,
                false,
                List.of(new SaveGearBundleRequest.ItemRequest(2L, 2))
        );

        GearBundleDto dto = service.updateBundle(5L, updateReq);
        assertThat(dto.name()).isEqualTo("Combo Đỉnh Cao");
        assertThat(dto.discountPercent()).isEqualTo(20);
        assertThat(dto.isActive()).isFalse();
        assertThat(dto.items()).hasSize(1);
        assertThat(dto.items().get(0).gearItemId()).isEqualTo(2L);
    }

    @Test
    void deleteBundle_throwsNotFoundWhenMissingAndDeletesWhenPresent() {
        when(bundleRepository.existsById(99L)).thenReturn(false);
        assertThatThrownBy(() -> service.deleteBundle(99L))
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(ex -> assertThat(((ResponseStatusException) ex).getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND));

        when(bundleRepository.existsById(12L)).thenReturn(true);
        service.deleteBundle(12L);
        verify(bundleRepository).deleteById(12L);
    }
}
