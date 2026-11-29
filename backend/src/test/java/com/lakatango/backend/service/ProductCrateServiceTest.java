package com.lakatango.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.lakatango.backend.entity.Product;
import com.lakatango.backend.entity.ProductCrate;
import com.lakatango.backend.repository.ProductCrateRepository;
import com.lakatango.backend.repository.ProductRepository;
import jakarta.persistence.EntityNotFoundException;
import java.math.BigDecimal;
import java.util.Optional;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.InOrder;

class ProductCrateServiceTest {

    private static final Long PRODUCT_ID = 10L;
    private static final Long CRATE_ID = 20L;

    private ProductCrateRepository productCrateRepository;
    private ProductRepository productRepository;
    private ProductCrateService productCrateService;

    @BeforeEach
    void setUp() {
        productCrateRepository = mock(ProductCrateRepository.class);
        productRepository = mock(ProductRepository.class);
        productCrateService = new ProductCrateService(productCrateRepository, productRepository);
    }

    @Test
    void registersCrateWithItsActualWeight() {
        Product product = product(PRODUCT_ID);
        stubProductLock(product);
        when(productCrateRepository.save(any(ProductCrate.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        when(productCrateRepository.countByProduct_IdAndStatus(
                PRODUCT_ID, ProductCrate.Status.AVAILABLE)).thenReturn(1L);
        when(productRepository.save(any(Product.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        BigDecimal weight = new BigDecimal("28.57");

        ProductCrate crate = productCrateService.registerCrate(PRODUCT_ID, weight);

        assertEquals(weight, crate.getWeightKg());
        assertSame(product, crate.getProduct());
        assertNotNull(crate.getCreatedAt());
        verify(productCrateRepository).save(crate);
        InOrder lockOrder = inOrder(productRepository, productCrateRepository);
        lockOrder.verify(productRepository).findByIdForUpdate(PRODUCT_ID);
        lockOrder.verify(productCrateRepository).save(crate);
        verify(productCrateRepository, never()).findByIdForUpdate(CRATE_ID);
    }

    @Test
    void newlyRegisteredCrateStartsAvailable() {
        Product product = product(PRODUCT_ID);
        stubProductLock(product);
        when(productCrateRepository.save(any(ProductCrate.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        when(productCrateRepository.countByProduct_IdAndStatus(
                PRODUCT_ID, ProductCrate.Status.AVAILABLE)).thenReturn(1L);

        ProductCrate crate = productCrateService.registerCrate(
                PRODUCT_ID,
                new BigDecimal("12.34"));

        assertEquals(ProductCrate.Status.AVAILABLE, crate.getStatus());
    }

    @Test
    void batchRegistersActualWeightsAsAvailableAndSynchronizesAvailableCount() {
        Product product = product(PRODUCT_ID);
        stubProductLock(product);
        when(productCrateRepository.saveAll(any()))
                .thenAnswer(invocation -> invocation.getArgument(0));
        when(productCrateRepository.countByProduct_IdAndStatus(
                PRODUCT_ID, ProductCrate.Status.AVAILABLE)).thenReturn(5L);
        when(productRepository.save(any(Product.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        List<BigDecimal> weights = List.of(
                new BigDecimal("22.50"),
                new BigDecimal("23.75"),
                new BigDecimal("24.25"));

        List<ProductCrate> crates = productCrateService.registerCrates(PRODUCT_ID, weights);

        assertEquals(3, crates.size());
        for (int index = 0; index < crates.size(); index++) {
            assertEquals(weights.get(index), crates.get(index).getWeightKg());
            assertSame(product, crates.get(index).getProduct());
            assertEquals(ProductCrate.Status.AVAILABLE, crates.get(index).getStatus());
            assertNotNull(crates.get(index).getCreatedAt());
        }
        assertEquals(5, product.getStockQuantity());
        verify(productCrateRepository).countByProduct_IdAndStatus(
                PRODUCT_ID, ProductCrate.Status.AVAILABLE);
        verify(productRepository).save(product);
    }

    @Test
    void batchRejectsInvalidWeightBeforeLookingUpProduct() {
        assertThrows(
                IllegalArgumentException.class,
                () -> productCrateService.registerCrates(
                        PRODUCT_ID,
                        List.of(new BigDecimal("20.00"), new BigDecimal("0.001"))));

        verify(productRepository, never()).findByIdForUpdate(PRODUCT_ID);
        verify(productCrateRepository, never()).saveAll(any());
    }

    @Test
    void batchRejectsMissingProductWithoutSavingCrates() {
        when(productRepository.findByIdForUpdate(PRODUCT_ID)).thenReturn(Optional.empty());

        assertThrows(
                EntityNotFoundException.class,
                () -> productCrateService.registerCrates(
                        PRODUCT_ID, List.of(new BigDecimal("20.00"))));

        verify(productCrateRepository, never()).saveAll(any());
    }

    @Test
    void registeringCrateSynchronizesStockFromRepositoryCount() {
        Product product = product(PRODUCT_ID);
        stubProductLock(product);
        when(productCrateRepository.save(any(ProductCrate.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        when(productCrateRepository.countByProduct_IdAndStatus(
                PRODUCT_ID, ProductCrate.Status.AVAILABLE)).thenReturn(6L);
        when(productRepository.save(any(Product.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        productCrateService.registerCrate(PRODUCT_ID, new BigDecimal("10.00"));

        assertEquals(6, product.getStockQuantity());
        verify(productCrateRepository).countByProduct_IdAndStatus(
                PRODUCT_ID, ProductCrate.Status.AVAILABLE);
        verify(productRepository).save(product);
    }

    @Test
    void registerCrateRejectsNullWeight() {
        assertThrows(
                IllegalArgumentException.class,
                () -> productCrateService.registerCrate(PRODUCT_ID, null));

        verify(productRepository, never()).findByIdForUpdate(PRODUCT_ID);
    }

    @Test
    void registerCrateRejectsZeroWeight() {
        assertThrows(
                IllegalArgumentException.class,
                () -> productCrateService.registerCrate(PRODUCT_ID, BigDecimal.ZERO));

        verify(productRepository, never()).findByIdForUpdate(PRODUCT_ID);
    }

    @Test
    void registerCrateRejectsNegativeWeight() {
        assertThrows(
                IllegalArgumentException.class,
                () -> productCrateService.registerCrate(
                        PRODUCT_ID,
                        new BigDecimal("-0.01")));

        verify(productRepository, never()).findByIdForUpdate(PRODUCT_ID);
    }

    @Test
    void registerCrateRejectsWeightThatWouldBeRoundedByTheDatabase() {
        assertThrows(
                IllegalArgumentException.class,
                () -> productCrateService.registerCrate(
                        PRODUCT_ID,
                        new BigDecimal("28.575")));

        verify(productRepository, never()).findByIdForUpdate(PRODUCT_ID);
    }

    @Test
    void registerCrateRejectsMissingProduct() {
        when(productRepository.findByIdForUpdate(PRODUCT_ID)).thenReturn(Optional.empty());

        assertThrows(
                EntityNotFoundException.class,
                () -> productCrateService.registerCrate(
                        PRODUCT_ID,
                        new BigDecimal("10.00")));

        verify(productCrateRepository, never()).save(any(ProductCrate.class));
    }

    @Test
    void availableToReservedSynchronizesDecreasedCount() {
        assertStatusChangeUsesAvailableCount(
                ProductCrate.Status.AVAILABLE,
                ProductCrate.Status.RESERVED,
                4L);
    }

    @Test
    void availableToSoldSynchronizesDecreasedCount() {
        assertStatusChangeUsesAvailableCount(
                ProductCrate.Status.AVAILABLE,
                ProductCrate.Status.SOLD,
                4L);
    }

    @Test
    void reservedToAvailableSynchronizesIncreasedCount() {
        assertStatusChangeUsesAvailableCount(
                ProductCrate.Status.RESERVED,
                ProductCrate.Status.AVAILABLE,
                8L);
    }

    @Test
    void soldToAvailableSynchronizesIncreasedCount() {
        assertStatusChangeUsesAvailableCount(
                ProductCrate.Status.SOLD,
                ProductCrate.Status.AVAILABLE,
                8L);
    }

    @Test
    void reservedToSoldSynchronizesUnchangedAvailableCount() {
        assertStatusChangeUsesAvailableCount(
                ProductCrate.Status.RESERVED,
                ProductCrate.Status.SOLD,
                7L);
    }

    @Test
    void settingSameStatusDoesNotChangeStock() {
        Product product = product(PRODUCT_ID);
        product.setStockQuantity(7);
        ProductCrate crate = crate(product, ProductCrate.Status.AVAILABLE);
        stubStatusUpdate(product, crate);

        ProductCrate updated = productCrateService.updateCrateStatus(
                CRATE_ID,
                ProductCrate.Status.AVAILABLE);

        assertSame(crate, updated);
        assertEquals(7, product.getStockQuantity());
        verify(productCrateRepository, never()).countByProduct_IdAndStatus(
                PRODUCT_ID, ProductCrate.Status.AVAILABLE);
        verify(productCrateRepository, never()).save(any(ProductCrate.class));
        verify(productRepository, never()).save(any(Product.class));
    }

    @Test
    void updateCrateStatusRejectsNullStatus() {
        assertThrows(
                IllegalArgumentException.class,
                () -> productCrateService.updateCrateStatus(CRATE_ID, null));

        verify(productCrateRepository, never()).findByIdForUpdate(CRATE_ID);
    }

    @Test
    void updateCrateStatusRejectsMissingCrate() {
        when(productCrateRepository.findByIdForUpdate(CRATE_ID)).thenReturn(Optional.empty());

        assertThrows(
                EntityNotFoundException.class,
                () -> productCrateService.updateCrateStatus(
                        CRATE_ID,
                        ProductCrate.Status.SOLD));
    }

    @Test
    void getCrateByIdAndProductIdUsesProductScopedRepositoryLookup() {
        ProductCrate crate = crate(product(PRODUCT_ID), ProductCrate.Status.AVAILABLE);
        when(productCrateRepository.findByIdAndProduct_Id(CRATE_ID, PRODUCT_ID))
                .thenReturn(Optional.of(crate));

        ProductCrate found = productCrateService.getCrateByIdAndProductId(CRATE_ID, PRODUCT_ID);

        assertSame(crate, found);
        verify(productCrateRepository).findByIdAndProduct_Id(CRATE_ID, PRODUCT_ID);
    }

    private void assertStatusChangeUsesAvailableCount(
            ProductCrate.Status previousStatus,
            ProductCrate.Status newStatus,
            long availableCount) {
        Product product = product(PRODUCT_ID);
        product.setStockQuantity(99);
        ProductCrate crate = crate(product, previousStatus);
        stubStatusUpdate(product, crate);
        when(productCrateRepository.save(crate)).thenReturn(crate);
        when(productCrateRepository.countByProduct_IdAndStatus(
                PRODUCT_ID, ProductCrate.Status.AVAILABLE)).thenReturn(availableCount);
        when(productRepository.save(product)).thenReturn(product);

        ProductCrate updated = productCrateService.updateCrateStatus(CRATE_ID, newStatus);

        assertEquals(newStatus, updated.getStatus());
        assertSame(product, updated.getProduct());
        assertEquals(Math.toIntExact(availableCount), product.getStockQuantity());
        InOrder lockOrder = inOrder(productCrateRepository, productRepository);
        lockOrder.verify(productCrateRepository).findByIdForUpdate(CRATE_ID);
        lockOrder.verify(productRepository).findByIdForUpdate(PRODUCT_ID);
        verify(productCrateRepository).countByProduct_IdAndStatus(
                PRODUCT_ID, ProductCrate.Status.AVAILABLE);
        verify(productRepository).save(product);
    }

    private void stubProductLock(Product product) {
        when(productRepository.findByIdForUpdate(PRODUCT_ID)).thenReturn(Optional.of(product));
    }

    private void stubStatusUpdate(Product product, ProductCrate crate) {
        when(productCrateRepository.findByIdForUpdate(CRATE_ID)).thenReturn(Optional.of(crate));
        stubProductLock(product);
    }

    private Product product(Long id) {
        Product product = new Product();
        product.setId(id);
        return product;
    }

    private ProductCrate crate(Product product, ProductCrate.Status status) {
        ProductCrate crate = new ProductCrate();
        crate.setId(CRATE_ID);
        crate.setProduct(product);
        crate.setWeightKg(new BigDecimal("20.00"));
        crate.setStatus(status);
        return crate;
    }
}
