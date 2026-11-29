package com.lakatango.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.lakatango.backend.entity.ProductCrate;
import com.lakatango.backend.repository.OrderRepository;
import com.lakatango.backend.repository.ProductCrateRepository;
import com.lakatango.backend.repository.ProductRepository;
import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class AdminDashboardServiceTest {
    private OrderRepository orderRepository;
    private ProductRepository productRepository;
    private ProductCrateRepository crateRepository;
    private AdminDashboardService dashboardService;
    private OrderRepository.DashboardOrderSummary summary;

    @BeforeEach
    void setUp() {
        orderRepository = mock(OrderRepository.class);
        productRepository = mock(ProductRepository.class);
        crateRepository = mock(ProductCrateRepository.class);
        dashboardService = new AdminDashboardService(
                orderRepository, productRepository, crateRepository);
        summary = mock(OrderRepository.DashboardOrderSummary.class);
        when(orderRepository.getDashboardSummary()).thenReturn(summary);
        var deliverySummary = mock(OrderRepository.DashboardDeliverySummary.class);
        when(orderRepository.getDeliveryDashboardSummary(
                org.mockito.ArgumentMatchers.any(LocalDate.class))).thenReturn(deliverySummary);
        when(summary.getCompletedSales()).thenReturn(new BigDecimal("1250.75"));
        when(productRepository.count()).thenReturn(6L);
        when(productRepository.countProductsWithoutAvailableCrates(
                ProductCrate.Status.AVAILABLE)).thenReturn(2L);
        List<ProductCrateRepository.DashboardCrateStatusCount> crateCounts = List.of(
                crateCount(ProductCrate.Status.AVAILABLE, 9),
                crateCount(ProductCrate.Status.RESERVED, 3),
                crateCount(ProductCrate.Status.SOLD, 4));
        when(crateRepository.getDashboardStatusCounts()).thenReturn(crateCounts);
        when(orderRepository.findTop8ByOrderByOrderDateDesc()).thenReturn(List.of());
        when(orderRepository.getCompletedSalesByBucket(
                org.mockito.ArgumentMatchers.anyString(),
                org.mockito.ArgumentMatchers.any(OffsetDateTime.class),
                org.mockito.ArgumentMatchers.any(OffsetDateTime.class)))
                .thenReturn(List.of());
    }

    @Test
    void combinesStatusAndPaymentCountsWithStoredCompletedOrderTotals() {
        when(summary.getPendingOrders()).thenReturn(5L);
        when(summary.getApprovedOrders()).thenReturn(2L);
        when(summary.getCompletedOrders()).thenReturn(7L);
        when(summary.getGcashPendingVerification()).thenReturn(3L);
        when(summary.getCodUnpaid()).thenReturn(4L);
        when(summary.getPaidOrders()).thenReturn(6L);
        when(summary.getLegacyUnrecorded()).thenReturn(1L);

        var dashboard = dashboardService.getDashboard("daily");

        assertEquals(6L, dashboard.statistics().totalProducts());
        assertEquals(9L, dashboard.statistics().totalAvailableCrates());
        assertEquals(5L, dashboard.statistics().pendingOrders());
        assertEquals(2L, dashboard.statistics().approvedOrders());
        assertEquals(7L, dashboard.statistics().completedOrders());
        assertEquals(new BigDecimal("1250.75"), dashboard.statistics().totalSales());
        assertEquals(3L, dashboard.payments().gcashPendingVerification());
        assertEquals(4L, dashboard.payments().codUnpaid());
        assertEquals(6L, dashboard.payments().paidOrders());
        assertEquals(1L, dashboard.payments().legacyUnrecorded());
        assertEquals(9L, dashboard.inventory().availableCrates());
        assertEquals(3L, dashboard.inventory().reservedCrates());
        assertEquals(4L, dashboard.inventory().soldCrates());
        assertEquals(2L, dashboard.inventory().productsWithNoAvailableCrates());
        assertEquals(0L, dashboard.deliveries().scheduledToday());
        assertEquals(7, dashboard.sales().size());
    }

    @Test
    void includesDeliveryCountsInTheAdminDashboard() {
        var deliverySummary = mock(OrderRepository.DashboardDeliverySummary.class);
        when(orderRepository.getDeliveryDashboardSummary(
                org.mockito.ArgumentMatchers.any(LocalDate.class))).thenReturn(deliverySummary);
        when(deliverySummary.getScheduledToday()).thenReturn(2L);
        when(deliverySummary.getPreparing()).thenReturn(3L);
        when(deliverySummary.getOutForDelivery()).thenReturn(4L);
        when(deliverySummary.getCompleted()).thenReturn(5L);

        var dashboard = dashboardService.getDashboard("daily");

        assertEquals(2L, dashboard.deliveries().scheduledToday());
        assertEquals(3L, dashboard.deliveries().preparing());
        assertEquals(4L, dashboard.deliveries().outForDelivery());
        assertEquals(5L, dashboard.deliveries().completed());
    }

    @Test
    void usesUtcHalfOpenDateRangesAndReturnsEmptyBucketsAsZeroes() {
        LocalDate today = LocalDate.now(ZoneOffset.UTC);

        var daily = dashboardService.getDashboard("daily");
        var weekly = dashboardService.getDashboard("weekly");
        var monthly = dashboardService.getDashboard("monthly");

        assertEquals(7, daily.sales().size());
        assertEquals(8, weekly.sales().size());
        assertEquals(12, monthly.sales().size());
        assertEquals(7, daily.sales().stream()
                .filter(bucket -> BigDecimal.ZERO.equals(bucket.total())).count());
        verify(orderRepository).getCompletedSalesByBucket(
                "day",
                today.minusDays(6).atStartOfDay().atOffset(ZoneOffset.UTC),
                today.plusDays(1).atStartOfDay().atOffset(ZoneOffset.UTC));
        verify(orderRepository).getCompletedSalesByBucket(
                "week",
                today.with(DayOfWeek.MONDAY).minusWeeks(7)
                        .atStartOfDay().atOffset(ZoneOffset.UTC),
                today.with(DayOfWeek.MONDAY).plusWeeks(1)
                        .atStartOfDay().atOffset(ZoneOffset.UTC));
        verify(orderRepository).getCompletedSalesByBucket(
                "month",
                today.withDayOfMonth(1).minusMonths(11)
                        .atStartOfDay().atOffset(ZoneOffset.UTC),
                today.withDayOfMonth(1).plusMonths(1)
                        .atStartOfDay().atOffset(ZoneOffset.UTC));
    }

    @Test
    void rejectsUnsupportedSalesPeriods() {
        org.junit.jupiter.api.Assertions.assertThrows(
                IllegalArgumentException.class,
                () -> dashboardService.getDashboard("yearly"));
    }

    @Test
    void includesCompletedSalesReturnedForTheirUtcBucket() {
        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        var bucket = mock(OrderRepository.DashboardSalesBucket.class);
        when(bucket.getBucket()).thenReturn(
                today.atTime(23, 45).toInstant(ZoneOffset.UTC));
        when(bucket.getTotal()).thenReturn(new BigDecimal("84.50"));
        when(orderRepository.getCompletedSalesByBucket(
                org.mockito.ArgumentMatchers.eq("day"),
                org.mockito.ArgumentMatchers.any(OffsetDateTime.class),
                org.mockito.ArgumentMatchers.any(OffsetDateTime.class)))
                .thenReturn(List.of(bucket));

        var dashboard = dashboardService.getDashboard("daily");

        var todaySales = dashboard.sales().get(dashboard.sales().size() - 1);
        assertEquals(today.toString(), todaySales.date());
        assertEquals(new BigDecimal("84.50"), todaySales.total());
    }

    @Test
    void separatesDailyBucketsAndPreservesTheRepositorySumForOrdersInOneBucket() {
        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        var priorDay = salesBucket(
                today.minusDays(1),
                new BigDecimal("12.50").add(new BigDecimal("8.25")));
        var todayBucket = salesBucket(today, new BigDecimal("31.00"));
        when(orderRepository.getCompletedSalesByBucket(
                org.mockito.ArgumentMatchers.eq("day"),
                org.mockito.ArgumentMatchers.any(OffsetDateTime.class),
                org.mockito.ArgumentMatchers.any(OffsetDateTime.class)))
                .thenReturn(List.of(priorDay, todayBucket));

        var dashboard = dashboardService.getDashboard("daily");

        assertEquals(new BigDecimal("20.75"), dashboard.sales().get(5).total());
        assertEquals(new BigDecimal("31.00"), dashboard.sales().get(6).total());
    }

    @Test
    void returnsZeroCountsAndSeriesForAnEmptyDatabase() {
        when(summary.getCompletedSales()).thenReturn(BigDecimal.ZERO);
        when(productRepository.count()).thenReturn(0L);
        when(productRepository.countProductsWithoutAvailableCrates(
                ProductCrate.Status.AVAILABLE)).thenReturn(0L);
        when(crateRepository.getDashboardStatusCounts()).thenReturn(List.of());
        when(orderRepository.findTop8ByOrderByOrderDateDesc()).thenReturn(List.of());

        var dashboard = dashboardService.getDashboard("monthly");

        assertEquals(0L, dashboard.statistics().totalProducts());
        assertEquals(0L, dashboard.statistics().completedOrders());
        assertEquals(BigDecimal.ZERO, dashboard.statistics().totalSales());
        assertEquals(0L, dashboard.inventory().availableCrates());
        assertEquals(0L, dashboard.inventory().productsWithNoAvailableCrates());
        assertEquals(12, dashboard.sales().size());
        assertEquals(12L, dashboard.sales().stream()
                .filter(bucket -> BigDecimal.ZERO.equals(bucket.total())).count());
        assertEquals(List.of(), dashboard.recentOrders());
    }

    private ProductCrateRepository.DashboardCrateStatusCount crateCount(
            ProductCrate.Status status, long count) {
        var row = mock(ProductCrateRepository.DashboardCrateStatusCount.class);
        when(row.getStatus()).thenReturn(status);
        when(row.getCrateCount()).thenReturn(count);
        return row;
    }

    private OrderRepository.DashboardSalesBucket salesBucket(
            LocalDate date, BigDecimal total) {
        var bucket = mock(OrderRepository.DashboardSalesBucket.class);
        Instant timestamp = date.atStartOfDay().toInstant(ZoneOffset.UTC);
        when(bucket.getBucket()).thenReturn(timestamp);
        when(bucket.getTotal()).thenReturn(total);
        return bucket;
    }
}
