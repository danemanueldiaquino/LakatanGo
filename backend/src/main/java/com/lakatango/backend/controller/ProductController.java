package com.lakatango.backend.controller;

import com.lakatango.backend.dto.CreateProductRequest;
import com.lakatango.backend.dto.ProductCrateResponse;
import com.lakatango.backend.dto.ProductGradeResponse;
import com.lakatango.backend.dto.ProductResponse;
import com.lakatango.backend.dto.UpdateProductAvailabilityRequest;
import com.lakatango.backend.dto.UpdateProductRequest;
import com.lakatango.backend.entity.Product;
import com.lakatango.backend.repository.ProductGradeRepository;
import com.lakatango.backend.service.ProductCrateService;
import com.lakatango.backend.service.ProductService;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class ProductController {

    private final ProductService productService;
    private final ProductCrateService productCrateService;
    private final ProductGradeRepository productGradeRepository;

    public ProductController(
            ProductService productService,
            ProductCrateService productCrateService,
            ProductGradeRepository productGradeRepository) {
        this.productService = productService;
        this.productCrateService = productCrateService;
        this.productGradeRepository = productGradeRepository;
    }

    @GetMapping("/products")
    public List<ProductResponse> getAvailableProducts() {
        return toResponses(productService.getAvailableProducts());
    }

    @GetMapping("/products/{id}")
    public ProductResponse getProductById(@PathVariable Long id) {
        requirePositiveId(id);
        return toResponse(productService.getProductById(id));
    }

    @GetMapping("/products/search")
    public List<ProductResponse> searchAvailableProducts(@RequestParam String name) {
        if (name.isBlank()) {
            throw new IllegalArgumentException("Product name search term is required.");
        }
        return toResponses(productService.searchAvailableProductsByName(name.strip()));
    }

    @GetMapping("/products/grades/{gradeId}")
    public List<ProductResponse> getAvailableProductsByGrade(@PathVariable Long gradeId) {
        requirePositiveId(gradeId);
        return toResponses(productService.getAvailableProductsByGradeId(gradeId));
    }

    @GetMapping("/products/{productId}/crates/available")
    @PreAuthorize("hasRole('CUSTOMER')")
    public List<ProductCrateResponse> getAvailableCratesForCustomer(
            @PathVariable Long productId) {
        requirePositiveId(productId);
        Product product = productService.getProductById(productId);
        if (!Boolean.TRUE.equals(product.getIsAvailable())) {
            return List.of();
        }

        return productCrateService.getAvailableCratesForProduct(productId).stream()
                .map(crate -> new ProductCrateResponse(
                        crate.getId(),
                        crate.getProduct().getId(),
                        crate.getWeightKg(),
                        crate.getStatus(),
                        crate.getCreatedAt()))
                .toList();
    }

    @GetMapping("/admin/products")
    @PreAuthorize("hasRole('ADMIN')")
    public List<ProductResponse> getAllProducts() {
        return toResponses(productService.getAllProducts());
    }

    @GetMapping("/admin/product-grades")
    @PreAuthorize("hasRole('ADMIN')")
    public List<ProductGradeResponse> getProductGrades() {
        return productGradeRepository.findAll().stream()
                .map(ProductGradeResponse::from)
                .toList();
    }

    @PostMapping("/admin/products")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ProductResponse> createProduct(
            @RequestBody CreateProductRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Product information is required.");
        }
        Product product = productService.createProduct(
                request.getName(),
                request.getDescription(),
                request.getPricePerKilogram(),
                request.getUnit(),
                request.getGradeId(),
                request.getMinimumOrderQuantity(),
                request.getInitialCrateWeightsKg());
        return ResponseEntity.status(HttpStatus.CREATED).body(toResponse(product));
    }

    @PutMapping("/admin/products/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ProductResponse updateProduct(
            @PathVariable Long id,
            @RequestBody UpdateProductRequest request) {
        requirePositiveId(id);
        if (request == null) {
            throw new IllegalArgumentException("Product information is required.");
        }
        return toResponse(productService.updateProduct(
                id,
                request.getName(),
                request.getDescription(),
                request.getPricePerKilogram(),
                request.getUnit(),
                request.getGradeId(),
                request.getMinimumOrderQuantity()));
    }

    @PatchMapping("/admin/products/{id}/availability")
    @PreAuthorize("hasRole('ADMIN')")
    public ProductResponse updateProductAvailability(
            @PathVariable Long id,
            @RequestBody UpdateProductAvailabilityRequest request) {
        requirePositiveId(id);
        if (request == null || request.getIsAvailable() == null) {
            throw new IllegalArgumentException("Product availability is required.");
        }
        return toResponse(productService.updateProductAvailability(id, request.getIsAvailable()));
    }

    private static void requirePositiveId(Long id) {
        if (id == null || id <= 0) {
            throw new IllegalArgumentException("Product ID must be greater than zero.");
        }
    }

    private static List<ProductResponse> toResponses(List<Product> products) {
        return products.stream().map(ProductResponse::from).toList();
    }

    private static ProductResponse toResponse(Product product) {
        return ProductResponse.from(product);
    }
}
