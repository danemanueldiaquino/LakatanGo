package com.lakatango.backend.controller;

import com.lakatango.backend.dto.ProductCrateBatchRequest;
import com.lakatango.backend.dto.ProductCrateResponse;
import com.lakatango.backend.dto.RegisterCrateRequest;
import com.lakatango.backend.dto.UpdateCrateStatusRequest;
import com.lakatango.backend.entity.ProductCrate;
import com.lakatango.backend.service.ProductCrateService;
import com.lakatango.backend.service.ProductService;
import java.math.BigDecimal;
import java.util.List;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/products/{productId}/crates")
@PreAuthorize("hasRole('ADMIN')")
public class ProductCrateController {

    private final ProductCrateService productCrateService;
    private final ProductService productService;

    public ProductCrateController(
            ProductCrateService productCrateService,
            ProductService productService) {
        this.productCrateService = productCrateService;
        this.productService = productService;
    }

    @PostMapping
    public ResponseEntity<ProductCrateResponse> registerCrate(
            @PathVariable Long productId,
            @RequestBody RegisterCrateRequest request) {
        requirePositiveId(productId, "Product");
        if (request == null) {
            throw new IllegalArgumentException("Crate weight is required.");
        }
        if (request.getWeightKg() == null
                || request.getWeightKg().compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Crate weight must be greater than zero.");
        }

        ProductCrate crate = productCrateService.registerCrate(productId, request.getWeightKg());
        return ResponseEntity.status(HttpStatus.CREATED).body(toResponse(crate));
    }

    @PostMapping("/batch")
    public ResponseEntity<Long> registerCrates(
            @PathVariable Long productId,
            @RequestBody ProductCrateBatchRequest request) {
        requirePositiveId(productId, "Product");
        if (request == null || request.getWeightsKg() == null) {
            throw new IllegalArgumentException("Crate weights are required.");
        }
        productCrateService.registerCrates(productId, request.getWeightsKg());
        return ResponseEntity.ok(productCrateService.countAvailableCrates(productId));
    }

    @GetMapping
    public List<ProductCrateResponse> getCratesForProduct(@PathVariable Long productId) {
        requirePositiveId(productId, "Product");
        productService.getProductById(productId);
        return toResponses(productCrateService.getCratesForProduct(productId));
    }

    @GetMapping("/available")
    public List<ProductCrateResponse> getAvailableCratesForProduct(
            @PathVariable Long productId) {
        requirePositiveId(productId, "Product");
        productService.getProductById(productId);
        return toResponses(productCrateService.getAvailableCratesForProduct(productId));
    }

    @GetMapping("/count")
    public long countAvailableCrates(@PathVariable Long productId) {
        requirePositiveId(productId, "Product");
        productService.getProductById(productId);
        return productCrateService.countAvailableCrates(productId);
    }

    @GetMapping("/{crateId}")
    public ProductCrateResponse getCrateById(
            @PathVariable Long productId,
            @PathVariable Long crateId) {
        requirePositiveId(productId, "Product");
        requirePositiveId(crateId, "Crate");
        return toResponse(productCrateService.getCrateByIdAndProductId(crateId, productId));
    }

    @PatchMapping("/{crateId}/status")
    public ProductCrateResponse updateCrateStatus(
            @PathVariable Long productId,
            @PathVariable Long crateId,
            @RequestBody UpdateCrateStatusRequest request) {
        requirePositiveId(productId, "Product");
        requirePositiveId(crateId, "Crate");
        if (request == null || request.getStatus() == null) {
            throw new IllegalArgumentException("Crate status is required.");
        }
        ProductCrate.Status status = parseStatus(request.getStatus());

        productCrateService.getCrateByIdAndProductId(crateId, productId);
        return toResponse(productCrateService.updateCrateStatus(crateId, status));
    }

    private static void requirePositiveId(Long id, String name) {
        if (id == null || id <= 0) {
            throw new IllegalArgumentException(name + " ID must be greater than zero.");
        }
    }

    private static ProductCrate.Status parseStatus(String status) {
        try {
            return ProductCrate.Status.valueOf(status);
        } catch (IllegalArgumentException exception) {
            throw new IllegalArgumentException(
                    "Crate status must be AVAILABLE, RESERVED, or SOLD.");
        }
    }

    private static List<ProductCrateResponse> toResponses(List<ProductCrate> crates) {
        return crates.stream()
                .map(ProductCrateController::toResponse)
                .collect(Collectors.toList());
    }

    private static ProductCrateResponse toResponse(ProductCrate crate) {
        return new ProductCrateResponse(
                crate.getId(),
                crate.getProduct().getId(),
                crate.getWeightKg(),
                crate.getStatus(),
                crate.getCreatedAt());
    }
}
