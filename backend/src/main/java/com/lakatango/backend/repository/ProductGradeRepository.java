package com.lakatango.backend.repository;

import com.lakatango.backend.entities.ProductGrade;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProductGradeRepository extends JpaRepository<ProductGrade, Long> {

    List<ProductGrade> findByIsActive(boolean isActive);

    Optional<ProductGrade> findByCode(String code);

    boolean existsByCode(String code);

    boolean existsByNameIgnoreCase(String name);
}
