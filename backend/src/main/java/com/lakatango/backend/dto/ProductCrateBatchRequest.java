package com.lakatango.backend.dto;

import java.math.BigDecimal;
import java.util.List;

public class ProductCrateBatchRequest {

    private List<BigDecimal> weightsKg;

    public List<BigDecimal> getWeightsKg() {
        return weightsKg;
    }

    public void setWeightsKg(List<BigDecimal> weightsKg) {
        this.weightsKg = weightsKg;
    }
}
