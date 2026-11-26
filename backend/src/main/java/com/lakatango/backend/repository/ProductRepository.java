package com.lakatango.backend.repository;

import com.lakatango.backend.entity.Product;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProductRepository extends JpaRepository<Product, Long> {

    /** Returns only products currently marked as available. */
    List<Product> findByIsAvailableTrue();

    /** Finds products whose names contain the given text, ignoring letter case. */
    List<Product> findByNameContainingIgnoreCase(String name);

    /** Searches by name and excludes products that are not available. */
    List<Product> findByIsAvailableTrueAndNameContainingIgnoreCase(String name);
}
