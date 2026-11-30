package com.lakatango.backend.dto;

import com.lakatango.backend.entity.CustomerNotification;
import java.time.OffsetDateTime;

public record CustomerNotificationResponse(
        Long id,
        String title,
        String message,
        String notificationType,
        Long relatedOrderId,
        boolean isRead,
        OffsetDateTime createdAt) {

    public static CustomerNotificationResponse from(CustomerNotification notification) {
        return new CustomerNotificationResponse(
                notification.getId(),
                notification.getTitle(),
                notification.getMessage(),
                notification.getNotificationType(),
                notification.getRelatedOrder() == null
                        ? null : notification.getRelatedOrder().getId(),
                notification.isRead(),
                notification.getCreatedAt());
    }
}
