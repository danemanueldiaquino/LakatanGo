package com.lakatango.backend.repository;

import com.lakatango.backend.entity.Order;
import jakarta.persistence.LockModeType;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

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

    List<Order> findByStatusOrderByOrderDateDesc(String status);

    List<Order> findTop5ByUser_IdOrderByOrderDateDesc(Long userId);

    @Query("""
            select count(orderEntity)
            from Order orderEntity
            where orderEntity.user.id = :userId
                and orderEntity.status in ('PENDING', 'APPROVED')
            """)
    long countCustomerActiveOrders(@Param("userId") Long userId);

    @Query(value = """
            select coalesce(sum(item.crate_weight_kg), 0)
            from order_items item
            join orders order_entity on order_entity.id = item.order_id
            where order_entity.user_id = :userId
                and order_entity.order_date >= :start
                and order_entity.order_date < :end
            """, nativeQuery = true)
    BigDecimal sumCustomerCrateWeightForPeriod(
            @Param("userId") Long userId,
            @Param("start") OffsetDateTime start,
            @Param("end") OffsetDateTime end);

    @Query(value = """
            select count(*)
            from orders
            where user_id = :userId
                and ((payment_method = 'GCASH'
                        and payment_status = 'PENDING_VERIFICATION')
                    or (payment_method = 'COD'
                        and payment_status = 'UNPAID'))
            """, nativeQuery = true)
    long countCustomerAwaitingPayment(@Param("userId") Long userId);

    @Query("""
            select count(orderEntity)
            from Order orderEntity
            where orderEntity.user.id = :userId
                and orderEntity.status = 'APPROVED'
                and orderEntity.expectedDeliveryDate = :today
                and orderEntity.deliveryStatus in ('SCHEDULED', 'PREPARING', 'OUT_FOR_DELIVERY')
            """)
    long countCustomerArrivingToday(
            @Param("userId") Long userId, @Param("today") LocalDate today);

    @Query(value = """
            select count(*) filter (where status = 'APPROVED'
                    and expected_delivery_date = :today
                    and delivery_status in ('SCHEDULED', 'PREPARING', 'OUT_FOR_DELIVERY'))
                    as "scheduledToday",
                count(*) filter (where status = 'APPROVED'
                    and delivery_status = 'PREPARING') as "preparing",
                count(*) filter (where status = 'APPROVED'
                    and delivery_status = 'OUT_FOR_DELIVERY') as "outForDelivery",
                count(*) filter (where delivery_status = 'DELIVERED'
                    and status = 'COMPLETED') as "completed"
            from orders
            """, nativeQuery = true)
    DashboardDeliverySummary getDeliveryDashboardSummary(@Param("today") LocalDate today);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select orderEntity from Order orderEntity where orderEntity.id = :orderId")
    Optional<Order> findByIdForUpdate(@Param("orderId") Long orderId);

    @Query(value = """
            select count(*) as "totalOrders",
                count(*) filter (where status = 'PENDING') as "pendingOrders",
                count(*) filter (where status = 'APPROVED') as "approvedOrders",
                count(*) filter (where status = 'COMPLETED') as "completedOrders",
                coalesce(sum(total_price) filter (where status = 'COMPLETED'), 0) as "completedSales",
                count(*) filter (where payment_method = 'GCASH'
                    and payment_status = 'PENDING_VERIFICATION') as "gcashPendingVerification",
                count(*) filter (where payment_method = 'COD'
                    and payment_status = 'UNPAID') as "codUnpaid",
                count(*) filter (where payment_status = 'PAID') as "paidOrders",
                count(*) filter (where payment_method is null
                    or payment_status is null) as "legacyUnrecorded"
            from orders
            """, nativeQuery = true)
    DashboardOrderSummary getDashboardSummary();

    @Query(value = """
            select date_trunc(:bucket, order_date at time zone 'UTC') at time zone 'UTC' as bucket,
                coalesce(sum(total_price), 0) as total
            from orders
            where status = 'COMPLETED'
                and order_date >= :start
                and order_date < :end
            group by bucket
            order by bucket
            """, nativeQuery = true)
    List<DashboardSalesBucket> getCompletedSalesByBucket(
            @Param("bucket") String bucket,
            @Param("start") OffsetDateTime start,
            @Param("end") OffsetDateTime end);

    List<DashboardRecentOrder> findTop8ByOrderByOrderDateDesc();

    interface DashboardOrderSummary {
        long getTotalOrders();
        long getPendingOrders();
        long getApprovedOrders();
        long getCompletedOrders();
        BigDecimal getCompletedSales();
        long getGcashPendingVerification();
        long getCodUnpaid();
        long getPaidOrders();
        long getLegacyUnrecorded();
    }

    interface DashboardDeliverySummary {
        long getScheduledToday();
        long getPreparing();
        long getOutForDelivery();
        long getCompleted();
    }

    interface DashboardSalesBucket {
        Instant getBucket();
        BigDecimal getTotal();
    }

    interface DashboardRecentOrder {
        Long getId();
        String getCustomerName();
        OffsetDateTime getOrderDate();
        BigDecimal getTotalPrice();
        String getStatus();
        String getPaymentStatus();
    }
}
