package com.lakatango.backend.repository;

import com.lakatango.backend.entity.ProductCrate;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ProductCrateRepository extends JpaRepository<ProductCrate, Long> {

    List<ProductCrate> findByProduct_Id(Long productId);

    List<ProductCrate> findByProduct_IdAndStatus(
            Long productId,
            ProductCrate.Status status
    );

    long countByProduct_IdAndStatus(Long productId, ProductCrate.Status status);

    Optional<ProductCrate> findByIdAndProduct_Id(Long crateId, Long productId);

    boolean existsByIdAndProduct_Id(Long crateId, Long productId);

    @Query("select crate.product.id from ProductCrate crate where crate.id = :crateId")
    Optional<Long> findProductIdByCrateId(@Param("crateId") Long crateId);

    @Query("select crate.status as status, count(crate) as crateCount "
            + "from ProductCrate crate group by crate.status")
    List<DashboardCrateStatusCount> getDashboardStatusCounts();

    interface DashboardCrateStatusCount {
        ProductCrate.Status getStatus();
        long getCrateCount();
    }

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select crate from ProductCrate crate "
            + "where crate.id = :crateId and crate.product.id = :productId")
    Optional<ProductCrate> findByIdAndProductIdForUpdate(
            @Param("crateId") Long crateId,
            @Param("productId") Long productId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select crate from ProductCrate crate where crate.id = :crateId")
    Optional<ProductCrate> findByIdForUpdate(@Param("crateId") Long crateId);
}
