package com.lakatango.backend.repository;

import com.lakatango.backend.entity.Order;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.Query;

public interface OrderRepository extends JpaRepository<Order, Long> {

    /** Returns orders associated with the given user's ID. */
    List<Order> findByUser_Id(Long userId);

    /** Returns orders that have the given status. */
    List<Order> findByStatus(String status);

    /** Returns the given user's orders that have the specified status. */
    List<Order> findByUser_IdAndStatus(Long userId, String status);

    /** Returns all orders with the newest order date first. */
    List<Order> findAllByOrderByOrderDateDesc();

    List<Order> findByUser_IdOrderByOrderDateDesc(Long userId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select orderEntity from Order orderEntity where orderEntity.id = :orderId")
    Optional<Order> findByIdForUpdate(@Param("orderId") Long orderId);
}
