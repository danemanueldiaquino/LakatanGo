package com.lakatango.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.lakatango.backend.entity.CustomerNotification;
import com.lakatango.backend.entity.Order;
import com.lakatango.backend.entity.User;
import com.lakatango.backend.repository.CustomerNotificationRepository;
import com.lakatango.backend.repository.UserRepository;
import jakarta.persistence.EntityNotFoundException;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.mockito.Mockito;

class CustomerNotificationServiceTest {
    private CustomerNotificationRepository notificationRepository;
    private UserRepository userRepository;
    private CustomerNotificationService service;

    @BeforeEach
    void setUp() {
        notificationRepository = Mockito.mock(CustomerNotificationRepository.class);
        userRepository = Mockito.mock(UserRepository.class);
        service = new CustomerNotificationService(notificationRepository, userRepository);
    }

    @Test
    void listsAndCountsNotificationsOnlyForAuthenticatedCustomer() {
        User customer = customer(12L, "customer@example.com");
        when(userRepository.findByEmail(customer.getEmail())).thenReturn(Optional.of(customer));
        when(notificationRepository.findTop50ByUser_IdOrderByCreatedAtDesc(12L))
                .thenReturn(List.of(new CustomerNotification()));
        when(notificationRepository.countByUser_IdAndReadFalse(12L)).thenReturn(1L);

        assertEquals(1, service.getNotifications(customer.getEmail()).size());
        assertEquals(1L, service.getUnreadCount(customer.getEmail()));
        verify(notificationRepository).findTop50ByUser_IdOrderByCreatedAtDesc(12L);
        verify(notificationRepository).countByUser_IdAndReadFalse(12L);
    }

    @Test
    void cannotMarkAnotherCustomersNotificationAsRead() {
        User customer = customer(12L, "customer@example.com");
        when(userRepository.findByEmail(customer.getEmail())).thenReturn(Optional.of(customer));
        when(notificationRepository.findByIdAndUser_Id(55L, 12L)).thenReturn(Optional.empty());

        assertThrows(EntityNotFoundException.class,
                () -> service.markRead(customer.getEmail(), 55L));
        verify(notificationRepository).findByIdAndUser_Id(55L, 12L);
    }

    @Test
    void markAllReadUsesAuthenticatedCustomerId() {
        User customer = customer(12L, "customer@example.com");
        when(userRepository.findByEmail(customer.getEmail())).thenReturn(Optional.of(customer));

        service.markAllRead(customer.getEmail());

        verify(notificationRepository).markAllReadByUserId(12L);
    }

    @Test
    void createsAllSupportedEventTypesForTheOrderCustomer() {
        User customer = customer(12L, "customer@example.com");
        Order order = new Order();
        order.setId(55L);
        order.setUser(customer);
        order.setExpectedDeliveryDate(java.time.LocalDate.of(2026, 12, 4));
        order.setPaymentMethod("GCASH");
        when(notificationRepository.save(any(CustomerNotification.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        service.orderSubmitted(order);
        service.orderStatusChanged(order, "APPROVED");
        service.orderStatusChanged(order, "REJECTED");
        service.paymentMarkedPaid(order);
        order.setPaymentMethod("COD");
        service.paymentMarkedPaid(order);
        service.deliveryScheduled(order);
        service.deliveryDateChanged(order);
        service.deliveryStatusChanged(order, "PREPARING");
        service.deliveryStatusChanged(order, "OUT_FOR_DELIVERY");
        service.deliveryStatusChanged(order, "DELIVERED");

        ArgumentCaptor<CustomerNotification> notifications =
                ArgumentCaptor.forClass(CustomerNotification.class);
        verify(notificationRepository, times(10)).save(notifications.capture());
        assertEquals(List.of(
                "ORDER_SUBMITTED",
                "ORDER_APPROVED",
                "ORDER_REJECTED",
                "GCASH_PAYMENT_VERIFIED",
                "COD_PAYMENT_PAID",
                "DELIVERY_SCHEDULED",
                "DELIVERY_DATE_CHANGED",
                "ORDER_PREPARING",
                "ORDER_OUT_FOR_DELIVERY",
                "ORDER_DELIVERED"),
                notifications.getAllValues().stream()
                        .map(CustomerNotification::getNotificationType)
                        .collect(Collectors.toList()));
        notifications.getAllValues().forEach(notification -> {
            assertEquals(customer, notification.getUser());
            assertEquals(order, notification.getRelatedOrder());
        });
    }

    private static User customer(Long id, String email) {
        User user = new User();
        user.setId(id);
        user.setEmail(email);
        user.setName("Customer");
        user.setRole("CUSTOMER");
        return user;
    }
}
