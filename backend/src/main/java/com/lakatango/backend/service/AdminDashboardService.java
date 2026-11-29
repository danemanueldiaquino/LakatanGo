package com.lakatango.backend.service;

import com.lakatango.backend.dto.AdminDashboardResponse;
import com.lakatango.backend.entity.ProductCrate;
import com.lakatango.backend.repository.OrderRepository;
import com.lakatango.backend.repository.ProductCrateRepository;
import com.lakatango.backend.repository.ProductRepository;
import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminDashboardService {
    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;
    private final ProductCrateRepository crateRepository;

    public AdminDashboardService(OrderRepository orderRepository,
            ProductRepository productRepository, ProductCrateRepository crateRepository) {
        this.orderRepository = orderRepository;
        this.productRepository = productRepository;
        this.crateRepository = crateRepository;
    }

    @Transactional(readOnly = true)
    public AdminDashboardResponse getDashboard(String requestedPeriod) {
        Period period = Period.from(requestedPeriod);
        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        LocalDate startDate = period.startDate(today);
        LocalDate endDate = period.endDate(today);
        OffsetDateTime start = startDate.atStartOfDay().atOffset(ZoneOffset.UTC);
        OffsetDateTime end = endDate.atStartOfDay().atOffset(ZoneOffset.UTC);

        OrderRepository.DashboardOrderSummary summary = orderRepository.getDashboardSummary();
        OrderRepository.DashboardDeliverySummary deliverySummary =
                orderRepository.getDeliveryDashboardSummary(today);
        Map<ProductCrate.Status, Long> crateCounts = new EnumMap<>(ProductCrate.Status.class);
        for (ProductCrateRepository.DashboardCrateStatusCount count
                : crateRepository.getDashboardStatusCounts()) {
            crateCounts.put(count.getStatus(), count.getCrateCount());
        }

        Map<LocalDate, BigDecimal> salesByDate = new HashMap<>();
        for (OrderRepository.DashboardSalesBucket bucket
                : orderRepository.getCompletedSalesByBucket(period.bucket, start, end)) {
            LocalDate date = period.align(bucket.getBucket()
                    .atZone(ZoneOffset.UTC).toLocalDate());
            salesByDate.put(date, bucket.getTotal());
        }

        List<AdminDashboardResponse.SalesBucket> sales = period.dates(startDate)
                .stream()
                .map(date -> new AdminDashboardResponse.SalesBucket(
                        date.toString(), salesByDate.getOrDefault(date, BigDecimal.ZERO)))
                .toList();
        List<AdminDashboardResponse.RecentOrder> recentOrders =
                orderRepository.findTop8ByOrderByOrderDateDesc().stream()
                        .map(order -> new AdminDashboardResponse.RecentOrder(
                                order.getId(),
                                order.getCustomerName(),
                                order.getOrderDate(),
                                order.getTotalPrice(),
                                order.getStatus(),
                                order.getPaymentStatus()))
                        .toList();

        return new AdminDashboardResponse(
                new AdminDashboardResponse.Statistics(
                        productRepository.count(),
                        crateCounts.getOrDefault(ProductCrate.Status.AVAILABLE, 0L),
                        summary.getPendingOrders(),
                        summary.getApprovedOrders(),
                        summary.getCompletedOrders(),
                        summary.getCompletedSales()),
                new AdminDashboardResponse.Payments(
                        summary.getGcashPendingVerification(),
                        summary.getCodUnpaid(),
                        summary.getPaidOrders(),
                        summary.getLegacyUnrecorded()),
                new AdminDashboardResponse.Inventory(
                        crateCounts.getOrDefault(ProductCrate.Status.AVAILABLE, 0L),
                        crateCounts.getOrDefault(ProductCrate.Status.RESERVED, 0L),
                        crateCounts.getOrDefault(ProductCrate.Status.SOLD, 0L),
                        productRepository.countProductsWithoutAvailableCrates(
                                ProductCrate.Status.AVAILABLE)),
                new AdminDashboardResponse.Deliveries(
                        deliverySummary.getScheduledToday(),
                        deliverySummary.getPreparing(),
                        deliverySummary.getOutForDelivery(),
                        deliverySummary.getCompleted()),
                period.name().toLowerCase(Locale.ROOT),
                sales,
                recentOrders);
    }

    private enum Period {
        DAILY("day", 7),
        WEEKLY("week", 8),
        MONTHLY("month", 12);

        private final String bucket;
        private final int count;

        Period(String bucket, int count) {
            this.bucket = bucket;
            this.count = count;
        }

        private static Period from(String value) {
            try {
                return valueOf(value.strip().toUpperCase(Locale.ROOT));
            } catch (IllegalArgumentException | NullPointerException exception) {
                throw new IllegalArgumentException(
                        "Period must be daily, weekly, or monthly.");
            }
        }

        private LocalDate startDate(LocalDate today) {
            return switch (this) {
                case DAILY -> today.minusDays(count - 1L);
                case WEEKLY -> today.with(DayOfWeek.MONDAY).minusWeeks(count - 1L);
                case MONTHLY -> today.withDayOfMonth(1).minusMonths(count - 1L);
            };
        }

        private LocalDate endDate(LocalDate today) {
            return switch (this) {
                case DAILY -> today.plusDays(1);
                case WEEKLY -> today.with(DayOfWeek.MONDAY).plusWeeks(1);
                case MONTHLY -> today.withDayOfMonth(1).plusMonths(1);
            };
        }

        private LocalDate align(LocalDate date) {
            return switch (this) {
                case DAILY -> date;
                case WEEKLY -> date.with(DayOfWeek.MONDAY);
                case MONTHLY -> date.withDayOfMonth(1);
            };
        }

        private List<LocalDate> dates(LocalDate start) {
            return java.util.stream.IntStream.range(0, count)
                    .mapToObj(index -> switch (this) {
                        case DAILY -> start.plusDays(index);
                        case WEEKLY -> start.plusWeeks(index);
                        case MONTHLY -> start.plusMonths(index);
                    })
                    .toList();
        }
    }
}
