package com.lakatango.backend.dto;

import com.lakatango.backend.entity.ProductCrate;
import java.math.BigDecimal;
import java.time.OffsetDateTime;

public class ProductCrateResponse {

    private final Long id;
    private final Long productId;
    private final BigDecimal weightKg;
    private final ProductCrate.Status status;
    private final OffsetDateTime createdAt;

    public ProductCrateResponse(
            Long id,
            Long productId,
            BigDecimal weightKg,
            ProductCrate.Status status,
            OffsetDateTime createdAt) {
        this.id = id;
        this.productId = productId;
        this.weightKg = weightKg;
        this.status = status;
        this.createdAt = createdAt;
    }

    public Long getId() {
        return id;
    }

    public Long getProductId() {
        return productId;
    }

    public BigDecimal getWeightKg() {
        return weightKg;
    }

    public ProductCrate.Status getStatus() {
        return status;
    }

    public OffsetDateTime getCreatedAt() {
        return createdAt;
    }
}
