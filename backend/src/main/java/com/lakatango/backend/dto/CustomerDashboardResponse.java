package com.lakatango.backend.dto;

import java.math.BigDecimal;
import java.util.List;

public record CustomerDashboardResponse(
        long activeOrders,
        BigDecimal volumeThisMonthKg,
        Long arrivingToday,
        long awaitingPayment,
        List<OrderResponse> recentOrders) {
}
