package com.lakatango.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.lakatango.backend.entity.Product;
import com.lakatango.backend.entities.ProductGrade;
import com.lakatango.backend.repository.ProductGradeRepository;
import com.lakatango.backend.repository.ProductRepository;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class ProductServiceTest {

    private ProductRepository productRepository;
    private ProductGradeRepository productGradeRepository;
    private ProductCrateService productCrateService;
    private ProductService productService;

    @BeforeEach
    void setUp() {
        productRepository = mock(ProductRepository.class);
        productGradeRepository = mock(ProductGradeRepository.class);
        productCrateService = mock(ProductCrateService.class);
        productService = new ProductService(
                productRepository, productGradeRepository, productCrateService);
    }

    @Test
    void createProductUsesValidatedValuesAndStartsUnavailableWithZeroStock() {
        ProductGrade grade = grade(10L, true);
        when(productGradeRepository.findById(10L)).thenReturn(Optional.of(grade));
        when(productRepository.save(any(Product.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        Product product = productService.createProduct(
                "  Lakatan  ",
                "Fresh Lakatan bananas",
                new BigDecimal("125.00"),
                "KG",
                10L,
                null);

        assertEquals("Lakatan", product.getName());
        assertEquals(new BigDecimal("125.00"), product.getPrice());
        assertEquals("kg", product.getUnit());
        assertEquals(grade, product.getGrade());
        assertEquals(1, product.getMinimumOrderQuantity());
        assertEquals(0, product.getStockQuantity());
        assertFalse(product.getIsAvailable());
        verify(productRepository).save(product);
    }

    @Test
    void createProductRegistersEachInitialCrate() {
        when(productGradeRepository.findById(10L)).thenReturn(Optional.of(grade(10L, true)));
        when(productRepository.save(any(Product.class))).thenAnswer(invocation -> {
            Product product = invocation.getArgument(0);
            product.setId(42L);
            return product;
        });
        List<BigDecimal> weights = List.of(
                new BigDecimal("21.50"),
                new BigDecimal("23.25"),
                new BigDecimal("24.00"));

        Product product = productService.createProduct(
                "Lakatan", null, new BigDecimal("100.00"), "kg", 10L, 1, weights);

        assertEquals(42L, product.getId());
        verify(productCrateService).registerCrates(42L, weights);
    }

    @Test
    void createProductAllowsNoInitialCrates() {
        when(productGradeRepository.findById(10L)).thenReturn(Optional.of(grade(10L, true)));
        when(productRepository.save(any(Product.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        productService.createProduct(
                "Lakatan", null, new BigDecimal("100.00"), "kg", 10L, 1, List.of());

        verify(productCrateService, never()).registerCrates(any(), any());
    }

    @Test
    void createProductRejectsBlankName() {
        assertThrows(
                IllegalArgumentException.class,
                () -> productService.createProduct(
                        "  ", null, new BigDecimal("100.00"), "kg", 10L, 1));

        verify(productRepository, never()).save(any(Product.class));
    }

    @Test
    void createProductRejectsZeroPrice() {
        assertThrows(
                IllegalArgumentException.class,
                () -> productService.createProduct(
                        "Lakatan", null, BigDecimal.ZERO, "kg", 10L, 1));

        verify(productRepository, never()).save(any(Product.class));
    }

    @Test
    void createProductRejectsNegativePrice() {
        assertThrows(
                IllegalArgumentException.class,
                () -> productService.createProduct(
                        "Lakatan", null, new BigDecimal("-0.01"), "kg", 10L, 1));

        verify(productRepository, never()).save(any(Product.class));
    }

    @Test
    void createProductRejectsMissingGrade() {
        when(productGradeRepository.findById(10L)).thenReturn(Optional.empty());

        IllegalArgumentException exception = assertThrows(
                IllegalArgumentException.class,
                () -> productService.createProduct(
                        "Lakatan", null, new BigDecimal("100.00"), "kg", 10L, 1));

        assertTrue(exception.getMessage().contains("does not exist"));
        verify(productRepository, never()).save(any(Product.class));
    }

    @Test
    void createProductRejectsInactiveGrade() {
        when(productGradeRepository.findById(10L)).thenReturn(Optional.of(grade(10L, false)));

        IllegalArgumentException exception = assertThrows(
                IllegalArgumentException.class,
                () -> productService.createProduct(
                        "Lakatan", null, new BigDecimal("100.00"), "kg", 10L, 1));

        assertTrue(exception.getMessage().contains("inactive"));
        verify(productRepository, never()).save(any(Product.class));
    }

    @Test
    void createProductRejectsMinimumOrderQuantityBelowOne() {
        when(productGradeRepository.findById(10L)).thenReturn(Optional.of(grade(10L, true)));

        assertThrows(
                IllegalArgumentException.class,
                () -> productService.createProduct(
                        "Lakatan", null, new BigDecimal("100.00"), "kg", 10L, 0));

        verify(productRepository, never()).save(any(Product.class));
    }

    @Test
    void updateProductDoesNotOverwriteStockQuantity() {
        Product product = new Product();
        product.setId(20L);
        product.setStockQuantity(7);
        product.setIsAvailable(true);
        when(productRepository.findById(20L)).thenReturn(Optional.of(product));
        when(productGradeRepository.findById(10L)).thenReturn(Optional.of(grade(10L, true)));
        when(productRepository.save(any(Product.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        Product updated = productService.updateProduct(
                20L,
                "Lakatan",
                "Updated description",
                new BigDecimal("130.00"),
                "kg",
                10L,
                2);

        assertEquals(7, updated.getStockQuantity());
        assertEquals(new BigDecimal("130.00"), updated.getPrice());
        assertEquals(2, updated.getMinimumOrderQuantity());
    }

    @Test
    void updateProductAvailabilityChangesOnlyTheProductAvailabilityFlag() {
        Product product = new Product();
        product.setId(20L);
        product.setStockQuantity(3);
        product.setIsAvailable(false);
        when(productRepository.findById(20L)).thenReturn(Optional.of(product));
        when(productRepository.save(any(Product.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        Product updated = productService.updateProductAvailability(20L, true);

        assertTrue(updated.getIsAvailable());
        assertEquals(3, updated.getStockQuantity());
        verify(productRepository).save(product);
    }

    @Test
    void searchesOnlyAvailableProductsForCatalogNameSearch() {
        List<Product> products = List.of(new Product());
        when(productRepository.findByIsAvailableTrueAndNameContainingIgnoreCase("mango"))
                .thenReturn(products);

        assertEquals(products, productService.searchAvailableProductsByName("mango"));

        verify(productRepository).findByIsAvailableTrueAndNameContainingIgnoreCase("mango");
        verify(productRepository, never()).findByNameContainingIgnoreCase("mango");
    }

    private ProductGrade grade(Long id, boolean active) {
        ProductGrade grade = new ProductGrade();
        grade.setId(id);
        grade.setCode("CUSTOM");
        grade.setName("Customer grade");
        grade.setIsActive(active);
        return grade;
    }
}
