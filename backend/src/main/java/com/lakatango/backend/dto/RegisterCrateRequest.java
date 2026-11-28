package com.lakatango.backend.dto;

import java.math.BigDecimal;

public class RegisterCrateRequest {

    private BigDecimal weightKg;

    public RegisterCrateRequest() {
    }

    public BigDecimal getWeightKg() {
        return weightKg;
    }

    public void setWeightKg(BigDecimal weightKg) {
        this.weightKg = weightKg;
    }
}
