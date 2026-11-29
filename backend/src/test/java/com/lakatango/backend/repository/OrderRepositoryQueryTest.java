package com.lakatango.backend.repository;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assertions.assertEquals;

import java.lang.reflect.Method;
import java.util.Locale;
import org.springframework.data.repository.query.Param;
import org.junit.jupiter.api.Test;
import org.springframework.data.jpa.repository.Query;

class OrderRepositoryQueryTest {

    @Test
    void customerDashboardAggregatesOnlyAuthenticatedCustomerOrdersAndKnownWeights()
            throws ReflectiveOperationException {
        Method activeMethod = OrderRepository.class.getMethod(
                "countCustomerActiveOrders", Long.class);
        String activeSql = activeMethod.getAnnotation(Query.class).value()
                .replaceAll("\\s+", " ")
                .toUpperCase(Locale.ROOT);
        assertTrue(activeSql.contains("ORDERENTITY.USER.ID = :USERID"));
        assertTrue(activeSql.contains("ORDERENTITY.STATUS IN ('PENDING', 'APPROVED')"));

        Method weightMethod = OrderRepository.class.getMethod(
                "sumCustomerCrateWeightForPeriod",
                Long.class,
                java.time.OffsetDateTime.class,
                java.time.OffsetDateTime.class);
        String weightSql = weightMethod.getAnnotation(Query.class).value()
                .replaceAll("\\s+", " ")
                .toLowerCase(Locale.ROOT);
        assertTrue(weightMethod.getAnnotation(Query.class).nativeQuery());
        assertTrue(weightSql.contains("sum(item.crate_weight_kg)"));
        assertTrue(weightSql.contains("order_entity.user_id = :userid"));
        assertTrue(weightSql.contains("order_entity.order_date >= :start"));
        assertTrue(weightSql.contains("order_entity.order_date < :end"));
        assertTrue(weightSql.contains("coalesce(sum(item.crate_weight_kg), 0)"));
        assertTrue(!weightSql.contains("item.quantity"));

        Method paymentMethod = OrderRepository.class.getMethod(
                "countCustomerAwaitingPayment", Long.class);
        String paymentSql = paymentMethod.getAnnotation(Query.class).value()
                .replaceAll("\\s+", " ")
                .toUpperCase(Locale.ROOT);
        assertTrue(paymentMethod.getAnnotation(Query.class).nativeQuery());
        assertTrue(paymentSql.contains("USER_ID = :USERID"));
        assertTrue(paymentSql.contains("PAYMENT_METHOD = 'GCASH'"));
        assertTrue(paymentSql.contains("PAYMENT_STATUS = 'PENDING_VERIFICATION'"));
        assertTrue(paymentSql.contains("PAYMENT_METHOD = 'COD'"));
        assertTrue(paymentSql.contains("PAYMENT_STATUS = 'UNPAID'"));
        assertTrue(!paymentSql.contains("PAYMENT_STATUS = 'PAID'"));
        assertTrue(!paymentSql.contains("PAYMENT_METHOD IS NULL"));
        assertTrue(!paymentSql.contains("PAYMENT_STATUS IS NULL"));
    }

    @Test
    void deliveryDashboardCountsOnlyActiveApprovedDeliveryStatuses()
            throws ReflectiveOperationException {
        Method adminMethod = OrderRepository.class.getMethod(
                "getDeliveryDashboardSummary", java.time.LocalDate.class);
        String adminSql = adminMethod.getAnnotation(Query.class).value()
                .replaceAll("\\s+", " ")
                .toUpperCase(Locale.ROOT);
        assertTrue(adminMethod.getAnnotation(Query.class).nativeQuery());
        assertTrue(adminSql.contains("STATUS = 'APPROVED'"));
        assertTrue(adminSql.contains("EXPECTED_DELIVERY_DATE = :TODAY"));
        assertTrue(adminSql.contains("'SCHEDULED', 'PREPARING', 'OUT_FOR_DELIVERY'"));
        assertTrue(adminSql.contains("DELIVERY_STATUS = 'DELIVERED'"));
        assertTrue(adminSql.contains("STATUS = 'COMPLETED'"));

        Method customerMethod = OrderRepository.class.getMethod(
                "countCustomerArrivingToday", Long.class, java.time.LocalDate.class);
        String customerJpql = customerMethod.getAnnotation(Query.class).value()
                .replaceAll("\\s+", " ")
                .toUpperCase(Locale.ROOT);
        assertTrue(customerJpql.contains("ORDERENTITY.USER.ID = :USERID"));
        assertTrue(customerJpql.contains("ORDERENTITY.STATUS = 'APPROVED'"));
        assertTrue(customerJpql.contains("ORDERENTITY.EXPECTEDDELIVERYDATE = :TODAY"));
        assertTrue(customerJpql.contains(
                "ORDERENTITY.DELIVERYSTATUS IN ('SCHEDULED', 'PREPARING', 'OUT_FOR_DELIVERY')"));
    }

    @Test
    void completedSalesGroupsByTheExactUtcBucketExpressionAndSumsStoredTotals()
            throws ReflectiveOperationException {
        Method queryMethod = OrderRepository.class.getMethod(
                "getCompletedSalesByBucket",
                String.class,
                java.time.OffsetDateTime.class,
                java.time.OffsetDateTime.class);
        String sql = queryMethod.getAnnotation(Query.class).value()
                .replaceAll("\\s+", " ")
                .toLowerCase(Locale.ROOT);
        String bucketExpression =
                "date_trunc(:bucket, order_date at time zone 'utc') at time zone 'utc'";

        assertTrue(sql.contains("select " + bucketExpression + " as bucket"));
        assertTrue(sql.contains("group by bucket"));
        assertTrue(sql.contains("order by bucket"));
        assertEquals("bucket", queryMethod.getParameters()[0].getAnnotation(Param.class).value());
        assertEquals("start", queryMethod.getParameters()[1].getAnnotation(Param.class).value());
        assertEquals("end", queryMethod.getParameters()[2].getAnnotation(Param.class).value());
        assertTrue(sql.contains("sum(total_price)"));
        assertTrue(sql.contains("where status = 'completed'"));
        assertTrue(sql.contains("order_date >= :start"));
        assertTrue(sql.contains("order_date < :end"));
    }
}
