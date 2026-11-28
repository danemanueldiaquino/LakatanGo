package com.lakatango.backend.dto;

import com.lakatango.backend.entity.Product;
import com.lakatango.backend.entities.ProductGrade;
import java.math.BigDecimal;

public class ProductResponse {

    private final Long id;
    private final String name;
    private final String description;
    private final BigDecimal pricePerKilogram;
    private final String unit;
    private final Long gradeId;
    private final String gradeCode;
    private final String gradeName;
    private final Integer minimumOrderQuantity;
    private final Integer availableStock;
    private final Boolean isAvailable;

    private ProductResponse(
            Long id,
            String name,
            String description,
            BigDecimal pricePerKilogram,
            String unit,
            Long gradeId,
            String gradeCode,
            String gradeName,
            Integer minimumOrderQuantity,
            Integer availableStock,
            Boolean isAvailable) {
        this.id = id;
        this.name = name;
        this.description = description;
        this.pricePerKilogram = pricePerKilogram;
        this.unit = unit;
        this.gradeId = gradeId;
        this.gradeCode = gradeCode;
        this.gradeName = gradeName;
        this.minimumOrderQuantity = minimumOrderQuantity;
        this.availableStock = availableStock;
        this.isAvailable = isAvailable;
    }

    public static ProductResponse from(Product product) {
        ProductGrade grade = product.getGrade();
        return new ProductResponse(
                product.getId(),
                product.getName(),
                product.getDescription(),
                product.getPrice(),
                product.getUnit(),
                grade == null ? null : grade.getId(),
                grade == null ? null : grade.getCode(),
                grade == null ? null : grade.getName(),
                product.getMinimumOrderQuantity(),
                product.getStockQuantity(),
                product.getIsAvailable());
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public String getDescription() {
        return description;
    }

    public BigDecimal getPricePerKilogram() {
        return pricePerKilogram;
    }

    public String getUnit() {
        return unit;
    }

    public Long getGradeId() {
        return gradeId;
    }

    public String getGradeCode() {
        return gradeCode;
    }

    public String getGradeName() {
        return gradeName;
    }

    public Integer getMinimumOrderQuantity() {
        return minimumOrderQuantity;
    }

    public Integer getAvailableStock() {
        return availableStock;
    }

    public Boolean getIsAvailable() {
        return isAvailable;
    }
}
