package com.lakatango.backend.service;

import com.lakatango.backend.entity.Product;
import com.lakatango.backend.entities.ProductGrade;
import com.lakatango.backend.repository.ProductGradeRepository;
import com.lakatango.backend.repository.ProductRepository;
import jakarta.persistence.EntityNotFoundException;
import java.math.BigDecimal;
import java.util.List;
import java.util.Locale;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProductService {

    private static final int DEFAULT_MINIMUM_ORDER_QUANTITY = 1;
    private static final String PRODUCT_UNIT = "kg";

    private final ProductRepository productRepository;
    private final ProductGradeRepository productGradeRepository;
    private final ProductCrateService productCrateService;

    public ProductService(
            ProductRepository productRepository,
            ProductGradeRepository productGradeRepository,
            ProductCrateService productCrateService) {
        this.productRepository = productRepository;
        this.productGradeRepository = productGradeRepository;
        this.productCrateService = productCrateService;
    }

    @Transactional(readOnly = true)
    public List<Product> getAllProducts() {
        return productRepository.findAll();
    }

    @Transactional(readOnly = true)
    public List<Product> getAvailableProducts() {
        return productRepository.findByIsAvailableTrue();
    }

    @Transactional(readOnly = true)
    public Product getProductById(Long productId) {
        return findProduct(productId);
    }

    @Transactional(readOnly = true)
    public List<Product> getProductsByGradeId(Long gradeId) {
        return productRepository.findByGrade_Id(gradeId);
    }

    @Transactional(readOnly = true)
    public List<Product> getAvailableProductsByGradeId(Long gradeId) {
        return productRepository.findByIsAvailableTrueAndGrade_Id(gradeId);
    }

    @Transactional(readOnly = true)
    public List<Product> searchProductsByName(String name) {
        return productRepository.findByNameContainingIgnoreCase(name);
    }

    @Transactional(readOnly = true)
    public List<Product> searchAvailableProductsByName(String name) {
        return productRepository.findByIsAvailableTrueAndNameContainingIgnoreCase(name);
    }

    @Transactional
    public Product createProduct(
            String name,
            String description,
            BigDecimal pricePerKilogram,
            String unit,
            Long gradeId,
            Integer minimumOrderQuantity) {
        return createProduct(
                name,
                description,
                pricePerKilogram,
                unit,
                gradeId,
                minimumOrderQuantity,
                List.of());
    }

    @Transactional
    public Product createProduct(
            String name,
            String description,
            BigDecimal pricePerKilogram,
            String unit,
            Long gradeId,
            Integer minimumOrderQuantity,
            List<BigDecimal> initialCrateWeightsKg) {
        String validatedName = validateName(name);
        BigDecimal validatedPrice = validatePrice(pricePerKilogram);
        String validatedUnit = validateUnit(unit);
        ProductGrade grade = findActiveGrade(gradeId);
        int validatedMinimumOrderQuantity = validateMinimumOrderQuantity(
                minimumOrderQuantity == null
                        ? DEFAULT_MINIMUM_ORDER_QUANTITY
                        : minimumOrderQuantity);

        Product product = new Product();
        product.setName(validatedName);
        product.setDescription(description);
        product.setPrice(validatedPrice);
        product.setUnit(validatedUnit);
        product.setGrade(grade);
        product.setMinimumOrderQuantity(validatedMinimumOrderQuantity);
        product.setStockQuantity(0);
        product.setIsAvailable(false);

        Product savedProduct = productRepository.save(product);
        if (initialCrateWeightsKg != null && !initialCrateWeightsKg.isEmpty()) {
            productCrateService.registerCrates(savedProduct.getId(), initialCrateWeightsKg);
        }
        return savedProduct;
    }

    @Transactional
    public Product updateProduct(
            Long productId,
            String name,
            String description,
            BigDecimal pricePerKilogram,
            String unit,
            Long gradeId,
            Integer minimumOrderQuantity) {
        Product product = findProduct(productId);
        String validatedName = validateName(name);
        BigDecimal validatedPrice = validatePrice(pricePerKilogram);
        String validatedUnit = validateUnit(unit);
        ProductGrade grade = findActiveGrade(gradeId);
        int validatedMinimumOrderQuantity = validateMinimumOrderQuantity(minimumOrderQuantity);

        product.setName(validatedName);
        product.setDescription(description);
        product.setPrice(validatedPrice);
        product.setUnit(validatedUnit);
        product.setGrade(grade);
        product.setMinimumOrderQuantity(validatedMinimumOrderQuantity);

        return productRepository.save(product);
    }

    @Transactional
    public Product updateProductAvailability(Long productId, boolean isAvailable) {
        Product product = findProduct(productId);
        product.setIsAvailable(isAvailable);
        return productRepository.save(product);
    }

    private Product findProduct(Long productId) {
        return productRepository.findById(productId)
                .orElseThrow(() -> new EntityNotFoundException(
                        "Product with ID " + productId + " was not found."));
    }

    private ProductGrade findActiveGrade(Long gradeId) {
        if (gradeId == null) {
            throw new IllegalArgumentException("Product grade is required.");
        }

        ProductGrade grade = productGradeRepository.findById(gradeId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Product grade with ID " + gradeId + " does not exist."));

        if (!Boolean.TRUE.equals(grade.getIsActive())) {
            throw new IllegalArgumentException(
                    "Product grade with ID " + gradeId + " is inactive.");
        }

        return grade;
    }

    private static String validateName(String name) {
        if (name == null || name.isBlank()) {
            throw new IllegalArgumentException("Product name is required.");
        }

        return name.strip();
    }

    private static BigDecimal validatePrice(BigDecimal pricePerKilogram) {
        if (pricePerKilogram == null || pricePerKilogram.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Product price per kilogram must be greater than zero.");
        }

        return pricePerKilogram;
    }

    private static String validateUnit(String unit) {
        if (unit == null || !PRODUCT_UNIT.equals(unit.strip().toLowerCase(Locale.ROOT))) {
            throw new IllegalArgumentException("Product unit must be kg.");
        }

        return PRODUCT_UNIT;
    }

    private static int validateMinimumOrderQuantity(Integer minimumOrderQuantity) {
        if (minimumOrderQuantity == null || minimumOrderQuantity < 1) {
            throw new IllegalArgumentException(
                    "Minimum order quantity must be at least one crate.");
        }

        return minimumOrderQuantity;
    }
}
