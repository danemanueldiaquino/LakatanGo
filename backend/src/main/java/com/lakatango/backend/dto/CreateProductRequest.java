package com.lakatango.backend.dto;

import java.math.BigDecimal;
import java.util.List;

public class CreateProductRequest {

    private String name;
    private String description;
    private BigDecimal pricePerKilogram;
    private String unit;
    private Long gradeId;
    private Integer minimumOrderQuantity;
    private List<BigDecimal> initialCrateWeightsKg;

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public BigDecimal getPricePerKilogram() {
        return pricePerKilogram;
    }

    public void setPricePerKilogram(BigDecimal pricePerKilogram) {
        this.pricePerKilogram = pricePerKilogram;
    }

    public String getUnit() {
        return unit;
    }

    public void setUnit(String unit) {
        this.unit = unit;
    }

    public Long getGradeId() {
        return gradeId;
    }

    public void setGradeId(Long gradeId) {
        this.gradeId = gradeId;
    }

    public Integer getMinimumOrderQuantity() {
        return minimumOrderQuantity;
    }

    public void setMinimumOrderQuantity(Integer minimumOrderQuantity) {
        this.minimumOrderQuantity = minimumOrderQuantity;
    }

    public List<BigDecimal> getInitialCrateWeightsKg() {
        return initialCrateWeightsKg;
    }

    public void setInitialCrateWeightsKg(List<BigDecimal> initialCrateWeightsKg) {
        this.initialCrateWeightsKg = initialCrateWeightsKg;
    }
}
