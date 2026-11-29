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
