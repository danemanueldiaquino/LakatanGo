package com.lakatango.backend.repository;

import com.lakatango.backend.entity.OrderItem;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OrderItemRepository extends JpaRepository<OrderItem, Long> {

    /** Returns all order items associated with the given order's ID. */
    List<OrderItem> findByOrder_Id(Long orderId);
}
