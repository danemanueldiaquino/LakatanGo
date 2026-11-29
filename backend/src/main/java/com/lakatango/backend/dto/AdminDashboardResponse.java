package com.lakatango.backend.dto;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;

public record AdminDashboardResponse(
        Statistics statistics,
        Payments payments,
        Inventory inventory,
        Deliveries deliveries,
        String period,
        List<SalesBucket> sales,
        List<RecentOrder> recentOrders) {

    public record Statistics(
            long totalProducts,
            long totalAvailableCrates,
            long pendingOrders,
            long approvedOrders,
            long completedOrders,
            BigDecimal totalSales) {
    }

    public record Payments(
            long gcashPendingVerification,
            long codUnpaid,
            long paidOrders,
            long legacyUnrecorded) {
    }

    public record Inventory(
            long availableCrates,
            long reservedCrates,
            long soldCrates,
            long productsWithNoAvailableCrates) {
    }

    public record Deliveries(
            long scheduledToday,
            long preparing,
            long outForDelivery,
            long completed) {
    }

    public record SalesBucket(String date, BigDecimal total) {
    }

    public record RecentOrder(
            Long id,
            String customerName,
            OffsetDateTime orderDate,
            BigDecimal totalPrice,
            String status,
            String paymentStatus) {
    }
}
