package com.lakatango.backend.repository;

import com.lakatango.backend.entity.Product;
import com.lakatango.backend.entity.ProductCrate;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ProductRepository extends JpaRepository<Product, Long> {

    @Override
    @EntityGraph(attributePaths = "grade")
    Optional<Product> findById(Long id);

    @Override
    @EntityGraph(attributePaths = "grade")
    List<Product> findAll();

    @Query("select count(product) from Product product where not exists "
            + "(select crate.id from ProductCrate crate where crate.product = product "
            + "and crate.status = :availableStatus)")
    long countProductsWithoutAvailableCrates(
            @Param("availableStatus") ProductCrate.Status availableStatus);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select product from Product product where product.id = :productId")
    Optional<Product> findByIdForUpdate(@Param("productId") Long productId);

    /** Returns only products currently marked as available. */
    @EntityGraph(attributePaths = "grade")
    List<Product> findByIsAvailableTrue();

    /** Finds products with the given grade ID. */
    @EntityGraph(attributePaths = "grade")
    List<Product> findByGrade_Id(Long gradeId);

    /** Finds products whose names contain the given text, ignoring letter case. */
    @EntityGraph(attributePaths = "grade")
    List<Product> findByNameContainingIgnoreCase(String name);

    /** Searches by name and excludes products that are not available. */
    @EntityGraph(attributePaths = "grade")
    List<Product> findByIsAvailableTrueAndNameContainingIgnoreCase(String name);

    /** Returns available products with the given grade ID. */
    @EntityGraph(attributePaths = "grade")
    List<Product> findByIsAvailableTrueAndGrade_Id(Long gradeId);

    /** Finds products with the given grade code. */
    List<Product> findByGrade_Code(String code);
}
