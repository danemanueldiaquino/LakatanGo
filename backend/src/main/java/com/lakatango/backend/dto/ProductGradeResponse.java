package com.lakatango.backend.dto;

import com.lakatango.backend.entities.ProductGrade;

public record ProductGradeResponse(
        Long id,
        String code,
        String name,
        String description,
        Boolean isActive) {

    public static ProductGradeResponse from(ProductGrade grade) {
        return new ProductGradeResponse(
                grade.getId(),
                grade.getCode(),
                grade.getName(),
                grade.getDescription(),
                grade.getIsActive());
    }
}
