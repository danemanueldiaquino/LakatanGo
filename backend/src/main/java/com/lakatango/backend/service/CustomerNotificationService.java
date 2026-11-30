package com.lakatango.backend.service;

import com.lakatango.backend.dto.CustomerNotificationResponse;
import com.lakatango.backend.entity.CustomerNotification;
import com.lakatango.backend.entity.Order;
import com.lakatango.backend.entity.User;
import com.lakatango.backend.repository.CustomerNotificationRepository;
import com.lakatango.backend.repository.UserRepository;
import jakarta.persistence.EntityNotFoundException;
import java.util.List;
import java.util.Locale;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CustomerNotificationService {
    private final CustomerNotificationRepository notificationRepository;
    private final UserRepository userRepository;

    public CustomerNotificationService(CustomerNotificationRepository notificationRepository,
            UserRepository userRepository) {
        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<CustomerNotificationResponse> getNotifications(String authenticatedEmail) {
        User user = findUser(authenticatedEmail);
        return notificationRepository.findTop50ByUser_IdOrderByCreatedAtDesc(user.getId()).stream()
                .map(CustomerNotificationResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public long getUnreadCount(String authenticatedEmail) {
        return notificationRepository.countByUser_IdAndReadFalse(findUser(authenticatedEmail).getId());
    }

    @Transactional
    public CustomerNotificationResponse markRead(String authenticatedEmail, Long notificationId) {
        User user = findUser(authenticatedEmail);
        CustomerNotification notification = notificationRepository
                .findByIdAndUser_Id(notificationId, user.getId())
                .orElseThrow(() -> new EntityNotFoundException("Notification was not found."));
        notification.setRead(true);
        return CustomerNotificationResponse.from(notificationRepository.save(notification));
    }

    @Transactional
    public void markAllRead(String authenticatedEmail) {
        notificationRepository.markAllReadByUserId(findUser(authenticatedEmail).getId());
    }

    @Transactional
    public void orderSubmitted(Order order) {
        create(order, "ORDER_SUBMITTED", "Order submitted",
                "Your order #" + order.getId() + " has been submitted and is awaiting review.");
    }

    @Transactional
    public void orderStatusChanged(Order order, String status) {
        if ("APPROVED".equals(status)) {
            create(order, "ORDER_APPROVED", "Order approved",
                    "Your order #" + order.getId() + " has been approved.");
        } else if ("REJECTED".equals(status)) {
            create(order, "ORDER_REJECTED", "Order rejected",
                    "Your order #" + order.getId() + " was not approved.");
        }
    }

    @Transactional
    public void paymentMarkedPaid(Order order) {
        if ("GCASH".equals(order.getPaymentMethod())) {
            create(order, "GCASH_PAYMENT_VERIFIED", "GCash payment verified",
                    "Your GCash payment for order #" + order.getId() + " has been verified.");
        } else if ("COD".equals(order.getPaymentMethod())) {
            create(order, "COD_PAYMENT_PAID", "Cash payment recorded",
                    "Payment for order #" + order.getId() + " has been marked as paid.");
        }
    }

    @Transactional
    public void deliveryScheduled(Order order) {
        create(order, "DELIVERY_SCHEDULED", "Delivery scheduled",
                "Delivery for order #" + order.getId() + " is scheduled for "
                        + order.getExpectedDeliveryDate() + ".");
    }

    @Transactional
    public void deliveryDateChanged(Order order) {
        create(order, "DELIVERY_DATE_CHANGED", "Delivery date updated",
                "Delivery for order #" + order.getId() + " is now scheduled for "
                        + order.getExpectedDeliveryDate() + ".");
    }

    @Transactional
    public void deliveryStatusChanged(Order order, String status) {
        String normalized = status.toUpperCase(Locale.ROOT);
        switch (normalized) {
            case "PREPARING" -> create(order, "ORDER_PREPARING", "Order preparation started",
                    "Your order #" + order.getId() + " is being prepared.");
            case "OUT_FOR_DELIVERY" -> create(order, "ORDER_OUT_FOR_DELIVERY", "Order out for delivery",
                    "Your order #" + order.getId() + " is on its way.");
            case "DELIVERED" -> create(order, "ORDER_DELIVERED", "Order delivered",
                    "Your order #" + order.getId() + " has been delivered.");
            default -> { }
        }
    }

    private void create(Order order, String type, String title, String message) {
        if (order.getUser() == null) {
            throw new IllegalStateException("Cannot notify an order without an associated customer.");
        }
        CustomerNotification notification = new CustomerNotification();
        notification.setUser(order.getUser());
        notification.setRelatedOrder(order);
        notification.setNotificationType(type);
        notification.setTitle(title);
        notification.setMessage(message);
        notification.setRead(false);
        notificationRepository.save(notification);
    }

    private User findUser(String authenticatedEmail) {
        return userRepository.findByEmail(authenticatedEmail)
                .orElseThrow(() -> new EntityNotFoundException("Authenticated user was not found."));
    }
}
